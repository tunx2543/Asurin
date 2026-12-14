import { CLASSES, ITEMS, JOBS, MAPS } from './gameData';
import { DEBIUM_UPGRADE_TABLE } from './wikiCatalog';
import type {
  BaseStats,
  ClassId,
  DerivedStats,
  EquippedGear,
  FashionLoadout,
  InventoryItem,
  ItemDef,
  JobId,
  MapId,
  PlayerState,
  RaceId,
  SpiritBonus,
  WeaponElement,
} from './types';

export const ELEMENT_OPTIONS: WeaponElement[] = [
  'ปกติ',
  'ธาตุไฟ',
  'ธาตุน้ำ',
  'ธาตุดิน',
  'ธาตุลม',
  'ธาตุแสง',
  'ธาตุมืด',
];

export function getElementMultiplier(
  atkElem?: string,
  defElem?: string,
): { multiplier: number; relation: 'weak' | 'resist' | 'neutral' } {
  const atk = (atkElem || 'ปกติ').trim();
  const def = (defElem || 'ปกติ').trim();
  if (
    atk === 'ปกติ' ||
    def === 'ปกติ' ||
    atk === 'ไม่ระบุธาตุ' ||
    def === 'ไม่ระบุธาตุ' ||
    atk === 'ไร้ธาตุ' ||
    def === 'ไร้ธาตุ'
  ) {
    return { multiplier: 1, relation: 'neutral' };
  }
  if (
    (atk === 'ธาตุไฟ' && def === 'ธาตุดิน') ||
    (atk === 'ธาตุดิน' && def === 'ธาตุลม') ||
    (atk === 'ธาตุลม' && def === 'ธาตุน้ำ') ||
    (atk === 'ธาตุน้ำ' && def === 'ธาตุไฟ') ||
    (atk === 'ธาตุแสง' && def === 'ธาตุมืด') ||
    (atk === 'ธาตุมืด' && def === 'ธาตุแสง')
  ) {
    return { multiplier: 1.35, relation: 'weak' };
  }
  if (
    (def === 'ธาตุไฟ' && atk === 'ธาตุดิน') ||
    (def === 'ธาตุดิน' && atk === 'ธาตุลม') ||
    (def === 'ธาตุลม' && atk === 'ธาตุน้ำ') ||
    (def === 'ธาตุน้ำ' && atk === 'ธาตุไฟ')
  ) {
    return { multiplier: 0.78, relation: 'resist' };
  }
  if (atk === def) {
    return { multiplier: 0.85, relation: 'resist' };
  }
  return { multiplier: 1, relation: 'neutral' };
}

export function inferSkillElement(
  skillName: string,
  fallbackElement: WeaponElement = 'ปกติ',
): WeaponElement {
  const lower = skillName.toLowerCase();
  if (/ไฟ|เพลิง|อัคคี|fire|flame|inferno|meteor/.test(lower)) return 'ธาตุไฟ';
  if (/น้ำ|เหมันต์|วารี|แข็ง|frost|ice|aqua/.test(lower)) return 'ธาตุน้ำ';
  if (/ดิน|หิน|พสุธา|earth|quake/.test(lower)) return 'ธาตุดิน';
  if (/ลม|วายุ|พายุ|สายฟ้า|อสนี|wind|gale|thunder|tempest/.test(lower)) return 'ธาตุลม';
  if (/แสง|ศักดิ์สิทธิ์|สวรรค์|เทพ|สุริย|holy|nova|light|sun/.test(lower)) return 'ธาตุแสง';
  if (/มืด|ทมิฬ|เงา|วิญญาณ|คำสาป|ปิศาจ|shadow|dark|curse|void|soul/.test(lower)) return 'ธาตุมืด';
  return fallbackElement;
}

export function expRequiredForLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return Math.floor(70 * Math.pow(lv, 1.48) + 35 * lv);
}

export function createDefaultFashion(override?: Partial<FashionLoadout>): FashionLoadout {
  return {
    gender: override?.gender ?? 'm',
    hairStyle: override?.hairStyle ?? 0,
    hairColor: override?.hairColor ?? '#1f2430',
    costumeId: override?.costumeId ?? null,
    helmetId: override?.helmetId ?? null,
    maskId: override?.maskId ?? null,
    wingId: override?.wingId ?? null,
    mountId: override?.mountId ?? null,
    auraId: override?.auraId ?? null,
  };
}

export function calculateSpiritBonuses(collectedSpirits: JobId[], race: RaceId): SpiritBonus {
  const total: SpiritBonus = {
    hpMax: 0,
    mpMax: 0,
    atk: 0,
    matk: 0,
    hit: 0,
    flee: 0,
    critPct: 0,
    critDmgPct: 0,
    def: 0,
    mdef: 0,
  };

  const seen = new Set<JobId>();
  for (const jobId of collectedSpirits) {
    if (seen.has(jobId)) continue;
    seen.add(jobId);
    const job = JOBS[jobId];
    if (!job || job.race !== race) continue;
    total.hpMax += job.spiritBonus.hpMax;
    total.mpMax += job.spiritBonus.mpMax;
    total.atk += job.spiritBonus.atk;
    total.matk += job.spiritBonus.matk;
    total.hit += job.spiritBonus.hit;
    total.flee += job.spiritBonus.flee;
    total.critPct += job.spiritBonus.critPct;
    total.critDmgPct += job.spiritBonus.critDmgPct;
    total.def += job.spiritBonus.def;
    total.mdef += job.spiritBonus.mdef;
  }

  return total;
}

export function canAdvanceJob(
  player: Pick<PlayerState, 'race' | 'classId' | 'level' | 'unlockedJobs'>,
  targetJobId: JobId,
): { ok: boolean; reason?: string } {
  const job = JOBS[targetJobId];
  if (!job) return { ok: false, reason: 'ไม่พบข้อมูลสายอาชีพนี้' };
  if (job.race !== player.race) {
    return {
      ok: false,
      reason: `อาชีพ ${job.name} เฉพาะเผ่า${job.race === 'human' ? 'มนุษย์' : 'อสุรา'}เท่านั้น`,
    };
  }
  if (player.classId === targetJobId) {
    return { ok: false, reason: 'กำลังสวมใส่อาชีพนี้อยู่แล้ว' };
  }

  const unlocked = new Set<JobId>([...player.unlockedJobs, player.classId]);
  if (unlocked.has(targetJobId)) {
    return { ok: true };
  }

  if (player.level < job.minLevel) {
    return { ok: false, reason: `ต้องมีเลเวลอย่างน้อย Lv.${job.minLevel}` };
  }

  for (const reqJob of job.requiredJobs) {
    if (!unlocked.has(reqJob)) {
      const reqName = JOBS[reqJob]?.name ?? reqJob;
      return { ok: false, reason: `ต้องผ่านอาชีพ ${reqName} ก่อน` };
    }
  }

  return { ok: true };
}

export function canDrawSpirit(
  player: Pick<PlayerState, 'race' | 'classId' | 'unlockedJobs' | 'collectedSpirits'>,
  jobId: JobId,
): { ok: boolean; reason?: string } {
  const job = JOBS[jobId];
  if (!job) return { ok: false, reason: 'ไม่พบข้อมูลดวงจิตอาชีพ' };
  if (job.race !== player.race) {
    return { ok: false, reason: 'ไม่สามารถดึงดวงจิตต่างเผ่าได้' };
  }
  if (player.collectedSpirits.includes(jobId)) {
    return { ok: false, reason: 'ดึงดวงจิตแห่งอาชีพนี้ไปแล้ว' };
  }
  const unlocked = new Set<JobId>([...player.unlockedJobs, player.classId]);
  if (!unlocked.has(jobId)) {
    return { ok: false, reason: `ต้องเปลี่ยนเป็นอาชีพ ${job.name} ก่อนจึงจะดึงดวงจิตได้` };
  }
  return { ok: true };
}

export function canEquipItemForJob(itemDef: ItemDef, jobId: JobId): boolean {
  if (!itemDef.equipSlot) return false;
  if (itemDef.equipSlot !== 'weapon') return true;
  if (itemDef.allowedClasses && itemDef.allowedClasses.length > 0) {
    return itemDef.allowedClasses.includes(jobId);
  }
  const job = JOBS[jobId];
  if (!job) return true;
  const arch = itemDef.weaponArchetype;
  if (!arch) return true;
  if (job.tier === 'T0') return true;
  if (job.id === 'centurion' || job.id === 'shaman' || job.id === 'paladin' || job.id === 'cleric') {
    return true;
  }
  if (job.isMagicBasic) {
    return arch === 'magic' || arch === 'hybrid';
  }
  if (job.attackRange >= 200) {
    return arch === 'ranged' || arch === 'melee';
  }
  return arch === 'melee' || arch === 'hybrid';
}

export function getEquipmentStatTotals(equipped: EquippedGear): {
  atk: number;
  matk: number;
  def: number;
  bonusStats: BaseStats;
} {
  const bonusStats: BaseStats = { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };
  let atk = 0;
  let matk = 0;
  let def = 0;

  const slots: Array<InventoryItem | null> = [equipped.weapon, equipped.armor, equipped.accessory];
  for (const invItem of slots) {
    if (!invItem) continue;
    const itemDef = ITEMS[invItem.itemId];
    if (!itemDef) continue;

    const plus = Math.max(0, invItem.plusLevel || 0);
    // +N upgrade scaling: +5 ATK/MATK per +1 on weapon, +3 DEF per +1 on armor/acc
    if (itemDef.equipSlot === 'weapon') {
      atk += (itemDef.atkBonus ?? 0) + (itemDef.atkBonus ? plus * 5 : 0);
      matk += (itemDef.matkBonus ?? 0) + (itemDef.matkBonus ? plus * 5 : 0);
      if (!itemDef.atkBonus && !itemDef.matkBonus) atk += plus * 4;
    } else {
      def += (itemDef.defBonus ?? 0) + plus * 3;
    }

    if (itemDef.statBonuses) {
      bonusStats.str += itemDef.statBonuses.str ?? 0;
      bonusStats.agi += itemDef.statBonuses.agi ?? 0;
      bonusStats.vit += itemDef.statBonuses.vit ?? 0;
      bonusStats.int += itemDef.statBonuses.int ?? 0;
      bonusStats.dex += itemDef.statBonuses.dex ?? 0;
      bonusStats.luk = (bonusStats.luk ?? 0) + (itemDef.statBonuses.luk ?? 0);
    }
  }

  return { atk, matk, def, bonusStats };
}

export function calculateDerivedStats(
  baseStats: BaseStats,
  level: number,
  equipped: EquippedGear,
  classId: ClassId,
  buffActive = false,
  collectedSpirits: JobId[] = [],
  raceOverride?: RaceId,
  fashion?: FashionLoadout,
): DerivedStats {
  const job = CLASSES[classId] ?? CLASSES.cadet;
  const race = raceOverride ?? job.race;
  const eq = getEquipmentStatTotals(equipped);
  const spirit = calculateSpiritBonuses(collectedSpirits, race);

  const str = baseStats.str + eq.bonusStats.str;
  const agi = baseStats.agi + eq.bonusStats.agi;
  const vit = baseStats.vit + eq.bonusStats.vit;
  const int = baseStats.int + eq.bonusStats.int;
  const dex = baseStats.dex + eq.bonusStats.dex;
  const luk = (baseStats.luk ?? 5) + (eq.bonusStats.luk ?? 0);

  const tierBonusHp = job.tier === 'T2' ? 180 : job.tier === 'T1' ? 60 : 0;
  const tierBonusMp = job.tier === 'T2' ? 80 : job.tier === 'T1' ? 25 : 0;
  const tierBonusOffense = job.tier === 'T2' ? 20 : job.tier === 'T1' ? 8 : 0;

  const maxHp = Math.round(110 + level * 26 + vit * 14 + tierBonusHp + spirit.hpMax);
  const maxMp = Math.round(50 + level * 10 + int * 9 + tierBonusMp + spirit.mpMax);

  const rawAtk = 10 + level * 2.5 + str * 2.4 + dex * 0.7 + eq.atk + tierBonusOffense + spirit.atk;
  const rawMatk = 10 + level * 2.5 + int * 2.8 + dex * 0.5 + eq.matk + tierBonusOffense + spirit.matk;
  const rawDef = 4 + level * 1.2 + vit * 1.3 + eq.def + Math.round(spirit.def * 0.25);
  const rawMdef = 4 + level * 1.1 + int * 0.8 + vit * 0.6 + Math.round(spirit.mdef * 0.25);

  const buffMult = buffActive ? 1.25 : 1;
  const atk = Math.round(rawAtk * buffMult);
  const matk = Math.round(rawMatk * buffMult);
  const def = Math.round(rawDef * buffMult);
  const mdef = Math.round(rawMdef * buffMult);

  const hit = Math.round(78 + level * 2 + dex * 2.2 + agi * 0.5 + spirit.hit);
  const flee = Math.round(8 + level * 1.2 + agi * 1.8 + spirit.flee);
  const critChance = Math.min(0.65, 0.05 + dex * 0.006 + agi * 0.004 + Math.max(0, luk - 5) * 0.004 + spirit.critPct / 100);
  const critMultiplier = 1.65 + Math.max(0, luk - 5) * 0.005 + spirit.critDmgPct / 100;
  const attackCooldownMs = Math.max(360, Math.round(920 - agi * 12 - dex * 5));
  const mountBonus = fashion?.mountId ? 44 : 0;
  const moveSpeed = Math.min(365, Math.round(192 + agi * 1.9 + mountBonus));

  return {
    maxHp,
    maxMp,
    atk,
    matk,
    def,
    mdef,
    hit,
    flee,
    critChance,
    critMultiplier,
    attackCooldownMs,
    moveSpeed,
  };
}

export function calculateDamage(params: {
  atkPower: number;
  targetDef: number;
  attackerHit: number;
  targetFlee: number;
  critChance: number;
  critMultiplier?: number;
  skillMultiplier?: number;
  isMagic?: boolean;
  attackerElement?: string;
  targetElement?: string;
  rng?: () => number;
}): { damage: number; isCrit: boolean; isMiss: boolean; elementRelation: 'weak' | 'resist' | 'neutral' } {
  const rng = params.rng ?? Math.random;
  const mult = params.skillMultiplier ?? 1;
  const elem = getElementMultiplier(params.attackerElement, params.targetElement);

  // Magic spells never miss; physical attacks check hit vs flee
  if (!params.isMagic) {
    const hitProb = Math.max(0.55, Math.min(0.98, 0.88 + (params.attackerHit - params.targetFlee) * 0.006));
    if (rng() > hitProb) {
      return { damage: 0, isCrit: false, isMiss: true, elementRelation: elem.relation };
    }
  }

  const isCrit = rng() < params.critChance;
  const variance = 0.92 + rng() * 0.16;
  const effectiveDef = params.isMagic ? params.targetDef * 0.55 : params.targetDef;
  const baseDamage = Math.max(4, params.atkPower * mult - effectiveDef * 0.75);
  const critScale = params.critMultiplier ?? 1.65;
  const finalDamage = Math.max(1, Math.round(baseDamage * elem.multiplier * variance * (isCrit ? critScale : 1)));

  return { damage: finalDamage, isCrit, isMiss: false, elementRelation: elem.relation };
}

export function applyExpAndLevelUp(
  player: Pick<
    PlayerState,
    | 'level'
    | 'exp'
    | 'expToNext'
    | 'statPoints'
    | 'baseStats'
    | 'equipped'
    | 'classId'
    | 'race'
    | 'collectedSpirits'
    | 'fashion'
    | 'hp'
    | 'mp'
    | 'maxHp'
    | 'maxMp'
  >,
  gainedExp: number,
): { leveledUp: boolean; levelsGained: number } {
  player.exp += Math.max(0, Math.floor(gainedExp));
  let levelsGained = 0;

  while (player.exp >= player.expToNext && player.level < 99) {
    player.exp -= player.expToNext;
    player.level += 1;
    player.statPoints += 5;
    player.expToNext = expRequiredForLevel(player.level);
    levelsGained += 1;
  }

  const derived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    player.classId,
    false,
    player.collectedSpirits,
    player.race,
    player.fashion,
  );
  player.maxHp = derived.maxHp;
  player.maxMp = derived.maxMp;

  if (levelsGained > 0) {
    player.hp = player.maxHp;
    player.mp = player.maxMp;
  }

  return { leveledUp: levelsGained > 0, levelsGained };
}

export function getUpgradeSuccessRate(currentPlus: number): number {
  const tier = DEBIUM_UPGRADE_TABLE.find((t) => t.fromPlus === currentPlus);
  return tier ? tier.successRatePct / 100 : 0;
}

export function getDebiumRankName(plusLevel: number): string {
  if (plusLevel <= 0) return 'ธรรมดา';
  const tier = DEBIUM_UPGRADE_TABLE.find((t) => t.toPlus === plusLevel);
  return tier?.rank ?? 'เทพ';
}

export function getDebiumUpgradeCost(currentPlus: number): {
  stones: number;
  gold: number;
  amberInsurance: string;
  rank: string;
} {
  const tier = DEBIUM_UPGRADE_TABLE.find((t) => t.fromPlus === currentPlus);
  return {
    stones: tier?.stonesRequired ?? 1,
    gold: tier?.billaCost ?? 50,
    amberInsurance: tier?.amberInsurance ?? '—',
    rank: tier?.rank ?? 'เทพ',
  };
}

export function getDebiumAmberCount(currentPlus: number): number {
  const tier = DEBIUM_UPGRADE_TABLE.find((t) => t.fromPlus === currentPlus);
  if (!tier) return 0;
  const match = /\d+/.exec(tier.amberInsurance);
  return match ? Number(match[0]) : 0;
}

export function attemptUpgrade(
  currentPlus: number,
  rng: () => number = Math.random,
  useAmber = false,
): { success: boolean; newPlus: number } {
  if (currentPlus >= 16) {
    return { success: false, newPlus: 16 };
  }
  const rate = getUpgradeSuccessRate(currentPlus);
  const success = rng() <= rate;
  return {
    success,
    newPlus: success ? currentPlus + 1 : useAmber ? currentPlus : Math.max(0, currentPlus - 1),
  };
}

export function createStarterPlayer(
  id: string,
  name: string,
  classId: ClassId = 'cadet',
  fashionOverride?: Partial<FashionLoadout>,
): PlayerState {
  const cls = CLASSES[classId] ?? CLASSES.cadet;
  const baseStats: BaseStats = { ...cls.baseStats, luk: cls.baseStats.luk ?? 5 };
  const starterWeapon: InventoryItem = {
    uid: `${id}_wp_start`,
    itemId: cls.starterWeaponId,
    quantity: 1,
    plusLevel: 0,
  };
  const equipped: EquippedGear = {
    weapon: starterWeapon,
    armor: null,
    accessory: null,
  };
  const fashion = createDefaultFashion(fashionOverride);
  const unlockedJobs: JobId[] = [cls.id];
  if (cls.tier === 'T1') {
    unlockedJobs.unshift(cls.race === 'human' ? 'cadet' : 'apprentice');
  } else if (cls.tier === 'T2') {
    unlockedJobs.unshift(cls.race === 'human' ? 'cadet' : 'apprentice', ...cls.requiredJobs);
  }

  const derived = calculateDerivedStats(baseStats, 1, equipped, cls.id, false, [], cls.race, fashion);
  const town = MAPS.town;

  return {
    id,
    name: name.trim() || 'นักผจญภัย',
    race: cls.race,
    classId: cls.id,
    unlockedJobs: [...new Set(unlockedJobs)],
    collectedSpirits: [],
    fashion,
    ownedFashionKeys: [],
    mapId: 'town',
    x: town.spawnX,
    y: town.spawnY,
    dirX: 0,
    dirY: 1,
    level: 1,
    exp: 0,
    expToNext: expRequiredForLevel(1),
    hp: derived.maxHp,
    maxHp: derived.maxHp,
    mp: derived.maxMp,
    maxMp: derived.maxMp,
    gold: 600,
    statPoints: 3,
    baseStats,
    equipped,
    inventory: [
      { uid: `${id}_pot_hp`, itemId: 'pot_hp_small', quantity: 6, plusLevel: 0 },
      { uid: `${id}_pot_mp`, itemId: 'pot_mp_small', quantity: 4, plusLevel: 0 },
      { uid: `${id}_scroll`, itemId: 'scroll_town', quantity: 2, plusLevel: 0 },
      { uid: `${id}_stone`, itemId: 'stone_upgrade', quantity: 3, plusLevel: 0 },
      { uid: `${id}_amber`, itemId: 'amber_insurance', quantity: 3, plusLevel: 0 },
    ],
    quests: [],
    killsTotal: 0,
    skillCooldowns: {},
    buffUntil: 0,
    lastAttackAt: 0,
    isMoving: false,
    activeElement: 'ปกติ',
  };
}

export function resolveMapPosition(mapId: MapId, x: number, y: number, radius = 18): { x: number; y: number } {
  const map = MAPS[mapId];
  let nx = Math.max(radius + 16, Math.min(map.width - radius - 16, x));
  let ny = Math.max(radius + 16, Math.min(map.height - radius - 16, y));

  for (const obs of map.obstacles) {
    const closestX = Math.max(obs.x, Math.min(nx, obs.x + obs.w));
    const closestY = Math.max(obs.y, Math.min(ny, obs.y + obs.h));
    const dx = nx - closestX;
    const dy = ny - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        const push = radius - dist;
        nx += (dx / dist) * push;
        ny += (dy / dist) * push;
      } else {
        const leftPen = nx - obs.x;
        const rightPen = obs.x + obs.w - nx;
        const topPen = ny - obs.y;
        const bottomPen = obs.y + obs.h - ny;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) nx = obs.x - radius;
        else if (minPen === rightPen) nx = obs.x + obs.w + radius;
        else if (minPen === topPen) ny = obs.y - radius;
        else ny = obs.y + obs.h + radius;
      }
    }
  }

  nx = Math.max(radius + 16, Math.min(map.width - radius - 16, nx));
  ny = Math.max(radius + 16, Math.min(map.height - radius - 16, ny));
  return { x: nx, y: ny };
}
