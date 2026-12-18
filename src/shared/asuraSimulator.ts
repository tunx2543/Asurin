import { DEBIUM_COLOR_STONES } from './asuraSystemsData';
import { CLASSES, JOBS, JOB_ORDER, MONSTERS } from './gameData';
import {
  calculateDamage,
  calculateDerivedStats,
  createEmptyEquippedGear,
  ELEMENT_OPTIONS,
  getEffectiveCastTimeMs,
  getElementMultiplier,
  getEquipmentStatTotals,
  getItemDef,
  getJobActiveSkills,
  getSkillEffectiveStats,
  inferSkillElement,
  normalizeElementName,
} from './rules';
import type {
  BaseStats,
  BuffProfileId,
  DebiumColorId,
  DerivedStats,
  EquippedGear,
  JobId,
  PlayerState,
  WeaponElement,
} from './types';

export interface AsuraSimConfig {
  jobId: JobId;
  level: number;
  rebirthCount?: number;
  c3Awakened?: boolean;
  baseStats: BaseStats;
  weaponItemId?: string;
  weaponPlus: number;
  weaponDebiumColor?: DebiumColorId;
  armorPlus?: number;
  armorDebiumColor?: DebiumColorId;
  weaponElement: WeaponElement;
  armorElement: WeaponElement;
  buffProfile?: BuffProfileId | null;
  skillId?: string | null;
  skillLevel?: number;
  monsterId: string;
  maxDurationSec?: number;
  seed?: number;
}

export interface AsuraSimLogEntry {
  timeSec: number;
  actor: 'player' | 'monster' | 'system';
  text: string;
  tone: 'normal' | 'crit' | 'weak' | 'resist' | 'heal' | 'miss' | 'boss' | 'danger';
}

export interface AsuraSimResult {
  config: AsuraSimConfig;
  jobName: string;
  monsterName: string;
  monsterLevel: number;
  monsterMaxHp: number;
  monsterElement: WeaponElement;
  effectiveAttackElement: WeaponElement;
  effectiveDefenseElement: WeaponElement;
  elementRelation: 'weak' | 'resist' | 'neutral' | 'heal';
  elementMultiplier: number;
  sameElementHealWarning: boolean;
  derived: DerivedStats;
  outcome: 'victory' | 'defeat' | 'timeout';
  durationSec: number;
  playerActions: number;
  playerHits: number;
  playerCrits: number;
  playerMisses: number;
  totalDamageDealt: number;
  totalMonsterHealedBySameElem: number;
  totalDamageTaken: number;
  monsterAttacks: number;
  playerDodges: number;
  playerBlocks: number;
  playerDps: number;
  monsterDps: number;
  hitRatePct: number;
  critRatePct: number;
  evadeRatePct: number;
  remainingPlayerHp: number;
  remainingMonsterHp: number;
  bossShieldTriggered: boolean;
  bossEnrageTriggered: boolean;
  logs: AsuraSimLogEntry[];
}

export interface AsuraAuditCheck {
  id: string;
  category: 'element' | 'debium' | 'caps' | 'balance';
  title: string;
  passed: boolean;
  detail: string;
}

export interface AsuraSystemAuditReport {
  timestamp: number;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  checks: AsuraAuditCheck[];
}

function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1337;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSimGearForConfig(config: AsuraSimConfig): EquippedGear {
  const job = JOBS[config.jobId] ?? CLASSES.cadet;
  const equipped = createEmptyEquippedGear();
  const weaponId = config.weaponItemId || job.starterWeaponId || 'wp_iron_sword';
  equipped.weapon = {
    uid: 'sim_weapon',
    itemId: weaponId,
    quantity: 1,
    plusLevel: Math.max(0, Math.min(16, Math.floor(config.weaponPlus || 0))),
    debiumColor: config.weaponDebiumColor,
  };
  const armorId = config.level >= 21 ? 'arm_asura_plate' : 'arm_traveler';
  equipped.armor = {
    uid: 'sim_armor',
    itemId: armorId,
    quantity: 1,
    plusLevel: Math.max(0, Math.min(16, Math.floor(config.armorPlus ?? Math.min(16, config.weaponPlus || 0)))),
    debiumColor: config.armorDebiumColor ?? config.weaponDebiumColor,
  };
  return equipped;
}

export function buildSimConfigFromPlayer(player: PlayerState, monsterId?: string): AsuraSimConfig {
  const defaultMonster =
    monsterId && MONSTERS[monsterId]
      ? monsterId
      : Object.keys(MONSTERS).find((id) => !MONSTERS[id].isBoss && MONSTERS[id].level >= Math.max(1, player.level - 5)) ??
        'slime_green';
  return {
    jobId: player.classId,
    level: player.level,
    rebirthCount: player.rebirthCount ?? 0,
    c3Awakened: Boolean(player.c3UnlockedJobs?.includes(player.classId)),
    baseStats: {
      str: player.baseStats.str ?? 5,
      agi: player.baseStats.agi ?? 5,
      vit: player.baseStats.vit ?? 5,
      int: player.baseStats.int ?? 5,
      dex: player.baseStats.dex ?? 5,
      luk: player.baseStats.luk ?? 5,
    },
    weaponItemId: player.equipped.weapon?.itemId ?? JOBS[player.classId]?.starterWeaponId,
    weaponPlus: player.equipped.weapon?.plusLevel ?? 0,
    weaponDebiumColor: player.equipped.weapon?.debiumColor ?? 'red',
    armorPlus: player.equipped.armor?.plusLevel ?? 0,
    armorDebiumColor: player.equipped.armor?.debiumColor ?? 'green',
    weaponElement: player.activeElement ?? 'ปกติ',
    armorElement: 'ปกติ',
    buffProfile: player.buffUntil > Date.now() ? (player.activeBuffProfile ?? null) : null,
    skillId: null,
    skillLevel: 1,
    monsterId: defaultMonster,
    maxDurationSec: 90,
    seed: 2026,
  };
}

export function simulateCombatEncounter(rawConfig: AsuraSimConfig): AsuraSimResult {
  const config: AsuraSimConfig = {
    ...rawConfig,
    level: Math.max(1, Math.min(99, Math.floor(rawConfig.level || 1))),
    weaponPlus: Math.max(0, Math.min(16, Math.floor(rawConfig.weaponPlus || 0))),
    maxDurationSec: Math.max(10, Math.min(180, Math.floor(rawConfig.maxDurationSec ?? 90))),
    seed: rawConfig.seed ?? 2026,
  };

  const job = JOBS[config.jobId] ?? CLASSES.cadet;
  const monster = MONSTERS[config.monsterId] ?? MONSTERS.slime_green;
  const equipped = buildSimGearForConfig(config);
  const c3List = config.c3Awakened ? [config.jobId] : [];
  const effectiveStats: BaseStats = {
    str: (config.baseStats.str ?? 5) + (config.rebirthCount ?? 0) * 5,
    agi: (config.baseStats.agi ?? 5) + (config.rebirthCount ?? 0) * 5,
    vit: (config.baseStats.vit ?? 5) + (config.rebirthCount ?? 0) * 5,
    int: (config.baseStats.int ?? 5) + (config.rebirthCount ?? 0) * 5,
    dex: (config.baseStats.dex ?? 5) + (config.rebirthCount ?? 0) * 5,
    luk: (config.baseStats.luk ?? 5) + (config.rebirthCount ?? 0) * 5,
  };

  const derived = calculateDerivedStats(
    effectiveStats,
    config.level,
    equipped,
    config.jobId,
    config.buffProfile ?? false,
    [],
    job.race,
    undefined,
    null,
    0,
    undefined,
    c3List,
  );

  const selectedSkill = config.skillId
    ? getJobActiveSkills(config.jobId).find((s) => s.id === config.skillId)
    : undefined;
  const effSkill = selectedSkill ? getSkillEffectiveStats(selectedSkill, config.skillLevel ?? 5) : null;

  const effectiveAttackElement: WeaponElement = selectedSkill
    ? selectedSkill.element ?? inferSkillElement(selectedSkill.name, config.weaponElement)
    : config.weaponElement;
  const effectiveDefenseElement: WeaponElement =
    config.armorElement && config.armorElement !== 'ปกติ'
      ? config.armorElement
      : derived.defenseElement ?? 'ปกติ';
  const monsterElement = normalizeElementName(monster.element);

  const elemCheck = getElementMultiplier(effectiveAttackElement, monsterElement);
  const sameElementHealWarning = elemCheck.relation === 'heal';

  const rng = createSeededRng(config.seed!);
  const logs: AsuraSimLogEntry[] = [];
  const pushLog = (entry: AsuraSimLogEntry) => {
    if (logs.length < 80) logs.push(entry);
  };

  let playerHp = derived.maxHp;
  let monsterHp = monster.maxHp;
  let bossShieldHp = 0;
  let bossPhase = 1;
  let bossShieldTriggered = false;
  let bossEnrageTriggered = false;

  const playerCastMs = selectedSkill
    ? getEffectiveCastTimeMs(selectedSkill.castTimeMs, effectiveStats.dex, derived.castSpeedPct ?? 0)
    : 0;
  const playerIntervalMs = selectedSkill && effSkill
    ? Math.max(450, Math.max(effSkill.cooldownMs, playerCastMs + 250))
    : Math.max(300, derived.attackCooldownMs);
  const monsterIntervalMs = Math.max(600, monster.attackCooldownMs || 1400);

  const maxTimeMs = (config.maxDurationSec ?? 90) * 1000;
  let nextPlayerAt = 0;
  let nextMonsterAt = monsterIntervalMs;
  let nextRegenAt = 2000;
  let timeMs = 0;

  let playerActions = 0;
  let playerHits = 0;
  let playerCrits = 0;
  let playerMisses = 0;
  let totalDamageDealt = 0;
  let totalMonsterHealedBySameElem = 0;
  let totalDamageTaken = 0;
  let monsterAttacks = 0;
  let playerDodges = 0;
  let playerBlocks = 0;

  pushLog({
    timeSec: 0,
    actor: 'system',
    text: `เริ่มจำลอง: ${job.name} Lv.${config.level} (${effectiveAttackElement}) ปะทะ ${monster.name} Lv.${monster.level} (${monsterElement}, HP ${monster.maxHp.toLocaleString()})`,
    tone: 'normal',
  });

  if (sameElementHealWarning) {
    pushLog({
      timeSec: 0,
      actor: 'system',
      text: `คำเตือนธาตุเดียวกัน! โจมตีด้วย ${effectiveAttackElement} ใส่มอนสเตอร์ ${monsterElement} จะฟื้นฟู HP +50%`,
      tone: 'heal',
    });
  }

  while (timeMs <= maxTimeMs && playerHp > 0 && monsterHp > 0) {
    const nextEvent = Math.min(nextPlayerAt, nextMonsterAt, nextRegenAt);
    if (nextEvent > maxTimeMs) break;
    timeMs = nextEvent;
    const timeSec = Number((timeMs / 1000).toFixed(2));

    if (timeMs >= nextRegenAt) {
      if (playerHp > 0 && playerHp < derived.maxHp && (derived.hpRegenBonus ?? 0) > 0) {
        playerHp = Math.min(derived.maxHp, playerHp + Math.round(derived.hpRegenBonus ?? 0));
      }
      nextRegenAt += 2000;
      continue;
    }

    if (nextPlayerAt <= nextMonsterAt) {
      playerActions += 1;
      const isMagic = selectedSkill ? selectedSkill.isMagic : job.isMagicBasic;
      const hits = selectedSkill ? Math.max(1, Math.min(6, selectedSkill.hitCount ?? 1)) : 1;
      const skillMult = effSkill ? effSkill.multiplier / hits : 1;
      const effMobDef = selectedSkill?.specialMechanic === 'armor_pierce' ? Math.round(monster.def * 0.45) : monster.def;

      let actionDmg = 0;
      let actionHeal = 0;
      let anyHit = false;
      let anyCrit = false;

      for (let h = 0; h < hits; h += 1) {
        const res = calculateDamage({
          atkPower: isMagic ? derived.matk : derived.atk,
          targetDef: effMobDef,
          attackerHit: derived.hit + (selectedSkill ? 18 : 0),
          targetFlee: monster.flee,
          critChance: derived.critChance + (selectedSkill ? 0.05 : 0),
          critMultiplier: derived.critMultiplier,
          skillMultiplier: skillMult,
          isMagic,
          attackerElement: effectiveAttackElement,
          targetElement: monsterElement,
          rng,
        });
        if (!res.isMiss) {
          anyHit = true;
          if (res.elementRelation === 'heal') {
            actionHeal += res.healTargetAmount;
          } else {
            actionDmg += res.damage;
            if (res.isCrit) anyCrit = true;
          }
        }
      }

      if (!anyHit) {
        playerMisses += 1;
        pushLog({ timeSec, actor: 'player', text: `โจมตีพลาด (MISS)`, tone: 'miss' });
      } else if (actionHeal > 0) {
        playerHits += 1;
        const before = monsterHp;
        monsterHp = Math.min(monster.maxHp, monsterHp + actionHeal);
        totalMonsterHealedBySameElem += monsterHp - before;
        pushLog({
          timeSec,
          actor: 'player',
          text: `ธาตุเดียวกัน! ฟื้นฟู HP มอนสเตอร์ +${actionHeal.toLocaleString()}`,
          tone: 'heal',
        });
      } else {
        playerHits += 1;
        if (anyCrit) playerCrits += 1;
        let finalDealt = actionDmg;
        if (bossShieldHp > 0) {
          const absorbed = Math.min(bossShieldHp, finalDealt);
          bossShieldHp -= absorbed;
          finalDealt -= absorbed;
        }
        monsterHp = Math.max(0, monsterHp - finalDealt);
        totalDamageDealt += actionDmg;

        const label = selectedSkill ? selectedSkill.name : 'โจมตีปกติ';
        const tone = anyCrit
          ? 'crit'
          : elemCheck.relation === 'weak'
            ? 'weak'
            : elemCheck.relation === 'resist'
              ? 'resist'
              : 'normal';
        pushLog({
          timeSec,
          actor: 'player',
          text: `${label}: ${actionDmg.toLocaleString()}${anyCrit ? '!' : ''}${elemCheck.relation === 'weak' ? ' (แพ้ธาตุ!)' : elemCheck.relation === 'resist' ? ' (ต้านธาตุ)' : ''}`,
          tone,
        });

        // Authentic Asura Boss Phases
        if (monster.isBoss && monsterHp > 0) {
          const ratio = monsterHp / monster.maxHp;
          if (bossPhase < 2 && ratio <= 0.65) {
            bossPhase = 2;
            bossShieldTriggered = true;
            bossShieldHp = Math.round(monster.maxHp * 0.14);
            pushLog({
              timeSec,
              actor: 'monster',
              text: `${monster.name} เปิดโล่บอส ระยะที่ 2 (${bossShieldHp.toLocaleString()} HP)!`,
              tone: 'boss',
            });
          } else if (bossPhase < 3 && ratio <= 0.3) {
            bossPhase = 3;
            bossEnrageTriggered = true;
            pushLog({
              timeSec,
              actor: 'monster',
              text: `${monster.name} คลั่งเต็มพิกัด ระยะที่ 3 (+22% ATK)!`,
              tone: 'boss',
            });
          }
        }
      }
      nextPlayerAt += playerIntervalMs;
    } else {
      monsterAttacks += 1;
      const isMagicMob = monster.behavior === 'kiter';
      const bossMult = bossPhase === 3 ? 1.22 : 1;
      const mRes = calculateDamage({
        atkPower: Math.round(monster.atk * bossMult),
        targetDef: isMagicMob ? derived.mdef : derived.def,
        attackerHit: 85 + monster.level * 3,
        targetFlee: derived.flee,
        critChance: 0.06,
        skillMultiplier: monster.isBoss && bossPhase === 3 ? 1.35 : 1,
        isMagic: isMagicMob,
        attackerElement: monsterElement,
        targetElement: effectiveDefenseElement,
        targetCritResistPct: derived.critResistPct,
        targetMagicDodgePct: derived.magicDodgePct,
        rng,
      });

      if (mRes.isMiss) {
        playerDodges += 1;
        pushLog({
          timeSec,
          actor: 'monster',
          text: `${monster.name} โจมตีพลาด (${isMagicMob ? 'MAGIC DODGE' : 'DODGE'})`,
          tone: 'miss',
        });
      } else if (mRes.elementRelation === 'heal') {
        playerHp = Math.min(derived.maxHp, playerHp + mRes.healTargetAmount);
        pushLog({
          timeSec,
          actor: 'monster',
          text: `เกราะธาตุ ${effectiveDefenseElement} ดูดซับการโจมตี +${mRes.healTargetAmount} HP!`,
          tone: 'heal',
        });
      } else {
        let taken = mRes.damage;
        let blocked = false;
        if (derived.blockChancePct && derived.blockChancePct > 0 && rng() * 100 < derived.blockChancePct) {
          taken = Math.max(1, Math.round(taken * 0.35));
          blocked = true;
          playerBlocks += 1;
        }
        playerHp = Math.max(0, playerHp - taken);
        totalDamageTaken += taken;
        pushLog({
          timeSec,
          actor: 'monster',
          text: `${monster.name} โจมตี${blocked ? ' (BLOCK!)' : ''} -${taken.toLocaleString()} HP`,
          tone: blocked ? 'resist' : 'danger',
        });
      }
      nextMonsterAt += monsterIntervalMs;
    }
  }

  const elapsedSec = Math.max(0.1, Number((timeMs / 1000).toFixed(2)));
  const outcome: 'victory' | 'defeat' | 'timeout' =
    monsterHp <= 0 ? 'victory' : playerHp <= 0 ? 'defeat' : 'timeout';

  return {
    config,
    jobName: job.name,
    monsterName: monster.name,
    monsterLevel: monster.level,
    monsterMaxHp: monster.maxHp,
    monsterElement,
    effectiveAttackElement,
    effectiveDefenseElement,
    elementRelation: elemCheck.relation,
    elementMultiplier: elemCheck.multiplier,
    sameElementHealWarning,
    derived,
    outcome,
    durationSec: elapsedSec,
    playerActions,
    playerHits,
    playerCrits,
    playerMisses,
    totalDamageDealt,
    totalMonsterHealedBySameElem,
    totalDamageTaken,
    monsterAttacks,
    playerDodges,
    playerBlocks,
    playerDps: Math.round(totalDamageDealt / elapsedSec),
    monsterDps: Math.round(totalDamageTaken / elapsedSec),
    hitRatePct: playerActions > 0 ? Math.round((playerHits / playerActions) * 100) : 0,
    critRatePct: playerHits > 0 ? Math.round((playerCrits / playerHits) * 100) : 0,
    evadeRatePct: monsterAttacks > 0 ? Math.round((playerDodges / monsterAttacks) * 100) : 0,
    remainingPlayerHp: playerHp,
    remainingMonsterHp: monsterHp,
    bossShieldTriggered,
    bossEnrageTriggered,
    logs,
  };
}

export function runAsuraSystemAudit(): AsuraSystemAuditReport {
  const checks: AsuraAuditCheck[] = [];

  // 1. 8x8 Element matrix integrity
  const weakPairs: Array<[WeaponElement, WeaponElement, number]> = [
    ['ธาตุไฟ', 'ธาตุดิน', 1.85],
    ['ธาตุดิน', 'ธาตุลม', 1.85],
    ['ธาตุลม', 'ธาตุน้ำ', 1.85],
    ['ธาตุน้ำ', 'ธาตุไฟ', 1.85],
    ['ธาตุแสง', 'ธาตุมืด', 1.75],
    ['ธาตุมืด', 'ธาตุแสง', 1.75],
  ];
  const weakPass = weakPairs.every(([a, d, m]) => {
    const r = getElementMultiplier(a, d);
    return r.relation === 'weak' && r.multiplier === m;
  });
  checks.push({
    id: 'elem_weak_cycle',
    category: 'element',
    title: 'ตารางแพ้ทาง 8 ธาตุ (ดิน-น้ำ-ลม-ไฟ และ แสง-มืด)',
    passed: weakPass,
    detail: weakPass ? '6 คู่ชนะทางคำนวณถูกต้อง (1.75x - 1.85x)' : 'พบความผิดพลาดในคู่แพ้ทางธาตุ',
  });

  const naturalElements: WeaponElement[] = ['ธาตุไฟ', 'ธาตุน้ำ', 'ธาตุดิน', 'ธาตุลม'];
  const sameHealPass = naturalElements.every((el) => {
    const r = getElementMultiplier(el, el);
    return r.relation === 'heal' && r.multiplier === -0.5;
  });
  checks.push({
    id: 'elem_same_heal',
    category: 'element',
    title: 'กฎธาตุธรรมชาติเดียวกันฮีลเป้าหมาย +50%',
    passed: sameHealPass,
    detail: sameHealPass ? 'ไฟ/น้ำ/ดิน/ลม ชนธาตุเดียวกันเปลี่ยนเป็นฟื้นฟูเลือด +50%' : 'กฎฮีลธาตุเดียวกันไม่ทำงาน',
  });

  // 2. All 7 Debium colors produce real stats
  const equippedBase = createEmptyEquippedGear();
  equippedBase.weapon = { uid: 'w', itemId: 'wp_iron_sword', quantity: 1, plusLevel: 10 };
  const baseDerived = calculateDerivedStats({ str: 20, agi: 20, vit: 20, int: 20, dex: 20, luk: 20 }, 50, equippedBase, 'berserker');
  let debiumPass = true;
  const debiumDetails: string[] = [];
  for (const stone of DEBIUM_COLOR_STONES) {
    const eq = createEmptyEquippedGear();
    eq.weapon = { uid: 'w', itemId: 'wp_iron_sword', quantity: 1, plusLevel: 10, debiumColor: stone.colorId };
    eq.armor = { uid: 'a', itemId: 'arm_asura_plate', quantity: 1, plusLevel: 10, debiumColor: stone.colorId };
    const d = calculateDerivedStats({ str: 20, agi: 20, vit: 20, int: 20, dex: 20, luk: 20 }, 50, eq, 'berserker');
    let ok = false;
    if (stone.colorId === 'red') ok = d.atk > baseDerived.atk && d.matk > baseDerived.matk;
    if (stone.colorId === 'purple') ok = (d.castSpeedPct ?? 0) > (baseDerived.castSpeedPct ?? 0) && (d.mpRegenBonus ?? 0) > 0;
    if (stone.colorId === 'blue') ok = d.flee > baseDerived.flee && d.def > baseDerived.def && d.mdef > baseDerived.mdef;
    if (stone.colorId === 'green') ok = d.maxHp > baseDerived.maxHp && (d.hpRegenBonus ?? 0) > 0;
    if (stone.colorId === 'yellow') ok = d.hit > baseDerived.hit && (d.magicDodgePct ?? 0) > 0;
    if (stone.colorId === 'orange') ok = (d.blockChancePct ?? 0) > 0 && (d.critResistPct ?? 0) > (baseDerived.critResistPct ?? 0);
    if (stone.colorId === 'rainbow') ok = (d.expRatePct ?? 0) > 0 && d.atk > baseDerived.atk;
    if (!ok) debiumPass = false;
    debiumDetails.push(`${stone.colorId}:${ok ? 'OK' : 'FAIL'}`);
  }
  checks.push({
    id: 'debium_7_colors',
    category: 'debium',
    title: 'ดีเบียม 7 สีให้โบนัสสเตตัสจริงแตกต่างกันครบทุกสี',
    passed: debiumPass,
    detail: debiumDetails.join(' · '),
  });

  // 3. Authentic stat caps (ASPD <= 216, Cast Reduction <= 50%)
  const capGear = createEmptyEquippedGear();
  capGear.weapon = { uid: 'w', itemId: 'wp_shadow_dagger', quantity: 1, plusLevel: 16, debiumColor: 'purple' };
  capGear.armor = { uid: 'a', itemId: 'arm_asura_plate', quantity: 1, plusLevel: 16, debiumColor: 'purple' };
  const capStats = calculateDerivedStats(
    { str: 50, agi: 150, vit: 50, int: 120, dex: 150, luk: 120 },
    99,
    capGear,
    'assassin',
    'c3_overdrive',
    [],
    'human',
    undefined,
    null,
    0,
    undefined,
    ['assassin'],
  );
  const effectiveCastTest = getEffectiveCastTimeMs(2000, 150, 99);
  const capsPass = (capStats.aspdScore ?? 0) <= 216 && (capStats.castSpeedPct ?? 0) <= 50 && effectiveCastTest >= 1000;
  checks.push({
    id: 'stat_caps',
    category: 'caps',
    title: 'เพดานค่าพลังแท้จริง (ASPD ≤ 216 · ลดร่าย ≤ 50%)',
    passed: capsPass,
    detail: `ASPD=${capStats.aspdScore}/216 · CastReduction=${capStats.castSpeedPct}%/50% · Cast2000ms->${effectiveCastTest}ms`,
  });

  // 4. Simulation sanity check across representative jobs
  const simPairs: Array<{ job: JobId; elem: WeaponElement; stats: BaseStats; monster: string }> = [
    { job: 'berserker', elem: 'ปกติ', stats: { str: 65, agi: 35, vit: 35, int: 10, dex: 30, luk: 20 }, monster: 'slime_green' },
    { job: 'wizard', elem: 'ธาตุไฟ', stats: { str: 10, agi: 20, vit: 25, int: 75, dex: 45, luk: 20 }, monster: 'slime_green' },
    { job: 'sharpshooter', elem: 'ปกติ', stats: { str: 20, agi: 55, vit: 20, int: 10, dex: 70, luk: 35 }, monster: 'slime_green' },
    { job: 'warlord', elem: 'ปกติ', stats: { str: 70, agi: 40, vit: 40, int: 15, dex: 35, luk: 25 }, monster: 'slime_green' },
  ];
  let simPass = true;
  const simSummaries: string[] = [];
  for (const sp of simPairs) {
    const res = simulateCombatEncounter({
      jobId: sp.job,
      level: 50,
      baseStats: sp.stats,
      weaponPlus: 8,
      weaponDebiumColor: 'red',
      weaponElement: sp.elem,
      armorElement: 'ปกติ',
      monsterId: sp.monster,
      seed: 101,
    });
    const ok = res.outcome === 'victory' && res.playerDps > 0;
    if (!ok) simPass = false;
    simSummaries.push(`${sp.job}:${res.playerDps}dps/${res.durationSec}s`);
  }
  checks.push({
    id: 'sim_balance_jobs',
    category: 'balance',
    title: 'จำลองการต่อสู้สายอาชีพหลัก (กายภาพ/เวท/ไกล/อสุรา)',
    passed: simPass,
    detail: simSummaries.join(' · '),
  });

  // 5. All 22 jobs valid starter gear & skills
  const jobsValid = JOB_ORDER.every((jid) => {
    const j = JOBS[jid];
    return Boolean(j && j.skills.length >= 4 && getItemDef(j.starterWeaponId));
  });
  checks.push({
    id: 'jobs_integrity',
    category: 'balance',
    title: 'ความสมบูรณ์ของ 22 อาชีพ สกิล และอาวุธเริ่มต้น',
    passed: jobsValid,
    detail: `${JOB_ORDER.length} อาชีพตรวจสอบครบถ้วน`,
  });

  const passedChecks = checks.filter((c) => c.passed).length;
  return {
    timestamp: Date.now(),
    totalChecks: checks.length,
    passedChecks,
    failedChecks: checks.length - passedChecks,
    checks,
  };
}
