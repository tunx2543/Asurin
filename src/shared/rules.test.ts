import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_EQUIP_SLOTS,
  applyExpAndLevelUp,
  applyPetExp,
  attemptGearEnhance,
  attemptGearRebirth,
  attemptUpgrade,
  calculateDamage,
  calculateDerivedStats,
  calculateMaxWeight,
  calculateSpiritBonuses,
  canAdvanceJob,
  canAwakenC3,
  canDrawSpirit,
  canEquipItemForJob,
  canUpgradeSkill,
  changeFusionOptions,
  createDefaultHotbar,
  createDefaultHotbarPage2,
  createStarterPlayer,
  ensurePetSkillsForLevel,
  executeCharacterRebirth,
  expRequiredForLevel,
  findJobSkillById,
  getBasicAttackAsuraEffect,
  getBasicAttackVfxStyle,
  getBuffProfileLabel,
  getCharacterRebirthCheck,
  getDebiumAmberCount,
  getDebiumRankName,
  getDebiumUpgradeCost,
  getEffectiveAttackElement,
  getEffectiveCastTimeMs,
  getEffectiveSkillLevel,
  getElementAccentColor,
  getElementMultiplier,
  getEquipmentStatTotals,
  getEquippedAmmoAtkBonus,
  getGatherItemsForNode,
  getItemDef,
  getItemUnitWeight,
  getJobActiveSkills,
  getJobPassiveSkills,
  getPetBonusSummary,
  getPetUnlockedSlotCount,
  getPowderForSnackItemId,
  getRequiredAmmoKind,
  getSkillEffectiveStats,
  getWeaponTwoHandedConflict,
  getWeaponVisualKind,
  getWeightStatus,
  inferSkillElement,
  isoToWorld,
  petExpRequired,
  resolveMapPosition,
  rollFusionOptions,
  rollRandomDistinctPetSkill,
  screenDirToWorldDir,
  TILE_LOGICAL,
  upgradeFusionValues,
  UPGRADEABLE_EQUIP_SLOTS,
  worldDirToScreenDir,
  worldToIso,
} from './rules';
import {
  runAsuraSystemAudit,
  simulateCombatEncounter,
} from './asuraSimulator';
import {
  C3_AWAKEN_COST_GOLD,
  C3_JOB_CONFIGS,
  C3_MIN_LEVEL,
  PASSIVE_SKILLS_BY_JOB,
} from './class3AndSkillsData';
import type { WeaponVisualKind } from './types';
import { ServerDatabase } from '../server/database';
import { getRandomRebirthGearIds, resolveWikiItemDef } from './itemResolver';
import {
  ASURA_EXCHANGE_OFFERS,
  CHARACTER_REBIRTH_BONUS_PER_ROUND,
  CHARACTER_REBIRTH_MAX,
  DEBIUM_COLOR_STONES,
  MODIFY_CHANCE_SCROLLS,
  MODIFY_PROTECT_ITEMS,
  MOUNT_EVOLUTION_TIERS,
  PREMIUM_SHOP_ITEMS,
  REBIRTH_OFFERINGS,
  REBIRTH_RACE_SEALS,
  SOUL_GEM_OPTIONS,
  SOUL_SHOP_CATEGORIES,
  SOUL_SHOP_HOT_IDS,
} from './asuraSystemsData';
import { getAsuraMapSlug, resolveItemSpriteRect } from './asuraAssetsCatalog';
import { ITEMS, JOBS, JOB_ORDER, MAP_ORDER, MAPS, MONSTERS, NPCS } from './gameData';
import {
  buildMapCollisionFromPixels,
  isPointInMainWalkableArea,
  isPointWalkableOnGrid,
  registerMapCollision,
  snapToWalkableGrid,
} from './mapCollision';
import { getMapTitleBanner, TITLEMAP_ASSETS } from './mapTitleBanner';
import { WORLD_PX_PER_CELL, worldSizeForWikiGrid } from './worldBuilder';
import {
  ASURA_PETS,
  ASURA_PET_SKILLS,
  ASURA_RENTAL_PETS,
  PET_SKILL_UNLOCK_LEVELS,
} from './petsData';
import { ASURA_CRAFT_RECIPES, ASURA_PROFESSIONS } from './professionsData';
import { ASURA_WIKI_MONSTERS_DATA } from './asuraBossesData';
import { WIKI_MAP_DETAILS } from './wikiMapDetails';
import {
  getPlayableMapForWikiMap,
  WIKI_MAP_DIRECTORY,
  WORLD_MAP_CELLS,
  WORLD_MAP_ROUTES,
  WORLD_ZONES,
} from './worldMapData';
import {
  FASHION_AURAS,
  FASHION_COSTUMES,
  FASHION_HELMETS,
  FASHION_MASKS,
  FASHION_MOUNTS,
  FASHION_WINGS,
} from './fashionData';
import {
  ACADEMY_TRAINING_RECOMMENDATIONS,
  ALL_NPC_SHOP_ITEM_IDS,
  ASURA_CARAVAN_ROUTES,
  ASURA_SHIP_ROUTES,
  ASURA_TRAIN_ROUTES,
  ASURA_UNDERGROUND_TRAIN_ROUTES,
  BUFFY_AUTOLOOT_BLESSING,
  BUFFY_BLESSINGS,
  BUFFY_FREE_MAX_LEVEL,
  GIFT_WRAP_BOX_ITEM_ID,
  GORDON_LOCKPICK_FEE_GOLD,
  MARVEL_BLESSINGS,
  REBIRTH_SHADOW_QUIZ,
  getJobNpcTip,
  resolveNpcProfile,
  resolveNpcScript,
  resolveStaticNpcGreeting,
} from './npcCatalog';
import {
  DEBIUM_UPGRADE_TABLE,
  WIKI_BUFFS,
  WIKI_ITEMS,
  WIKI_MAPS,
  WIKI_MONSTERS,
} from './wikiCatalog';
import {
  ASURA_DUNGEONS,
  getBossSkillPatterns,
  getDungeonDef,
} from './asuraDungeonsData';
import {
  createDefaultActivityStats,
  ensureFreshDailyActivityStats,
} from './endgameAndMarketData';

test('all 22 jobs exist across human (14) and asura (8) races', () => {
  assert.equal(JOB_ORDER.length, 22);
  const humanCount = JOB_ORDER.filter((id) => JOBS[id].race === 'human').length;
  const asuraCount = JOB_ORDER.filter((id) => JOBS[id].race === 'asura').length;
  assert.equal(humanCount, 14);
  assert.equal(asuraCount, 8);
});

test('starter player spawns safely inside town clear of obstacles', () => {
  const player = createStarterPlayer('p1', 'ขุนศึก', 'cadet');
  assert.equal(player.mapId, 'town');
  assert.equal(player.race, 'human');
  assert.equal(player.level, 1);
  assert.ok(player.hp > 100);
  const resolved = resolveMapPosition('town', player.x, player.y, 18);
  assert.equal(resolved.x, player.x);
  assert.equal(resolved.y, player.y);
});

test('derived stats reflect job attributes, spirit bonuses, mount speed, and +N weapon upgrade', () => {
  const player = createStarterPlayer('p2', 'นักรบ', 'warrior');
  const baseDerived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    'warrior',
    false,
    [],
    player.race,
    player.fashion,
  );

  player.equipped.weapon!.plusLevel = 3;
  const upgradedDerived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    'warrior',
    false,
    [],
    player.race,
    player.fashion,
  );
  assert.equal(upgradedDerived.atk - baseDerived.atk, 15);

  const spiritDerived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    'warrior',
    false,
    ['apprentice', 'warrior'],
    'asura',
    { ...player.fashion, mountId: 62006 },
  );
  assert.ok(spiritDerived.maxHp >= upgradedDerived.maxHp + 2100);
  assert.ok(spiritDerived.moveSpeed > upgradedDerived.moveSpeed);
});

test('job advancement validates race, level gates (Lv.21 T1 / Lv.41 T2), and dual-path prerequisites', () => {
  const human = createStarterPlayer('h1', 'คาเดท', 'cadet');
  // Too low level for T1 (Lv.1, Lv.11, Lv.20 must fail for Fighter/Ranger/Caster)
  assert.equal(canAdvanceJob(human, 'fighter').ok, false);
  assert.equal(canAdvanceJob(human, 'ranger').ok, false);
  assert.equal(canAdvanceJob(human, 'caster').ok, false);
  human.level = 11;
  assert.equal(canAdvanceJob(human, 'fighter').ok, false);
  human.level = 20;
  assert.equal(canAdvanceJob(human, 'fighter').ok, false);
  assert.equal(canAdvanceJob(human, 'ranger').ok, false);
  assert.equal(canAdvanceJob(human, 'caster').ok, false);
  // Cannot switch to asura job
  assert.equal(canAdvanceJob(human, 'warrior').ok, false);

  // T1 unlocks at Lv.21
  human.level = 21;
  assert.equal(canAdvanceJob(human, 'fighter').ok, true);
  assert.equal(canAdvanceJob(human, 'ranger').ok, true);
  assert.equal(canAdvanceJob(human, 'caster').ok, true);
  human.unlockedJobs.push('fighter');
  human.classId = 'fighter';

  // Asura T1 (Warrior / Magician) also requires Lv.21
  const asura = createStarterPlayer('a1', 'อสุรา', 'apprentice');
  asura.level = 20;
  assert.equal(canAdvanceJob(asura, 'warrior').ok, false);
  assert.equal(canAdvanceJob(asura, 'magician').ok, false);
  asura.level = 21;
  assert.equal(canAdvanceJob(asura, 'warrior').ok, true);
  assert.equal(canAdvanceJob(asura, 'magician').ok, true);

  // Berserker (T2) requires Lv.41
  human.level = 40;
  assert.equal(canAdvanceJob(human, 'berserker').ok, false);
  human.level = 41;
  assert.equal(canAdvanceJob(human, 'berserker').ok, true);

  // Centurion (T2) requires BOTH fighter AND ranger
  assert.equal(canAdvanceJob(human, 'centurion').ok, false);
  human.unlockedJobs.push('ranger');
  assert.equal(canAdvanceJob(human, 'centurion').ok, true);
});

test('spirit bonus totals match Human (14) and Asura (8) wiki tables without duplicate stacking', () => {
  const humanJobs = JOB_ORDER.filter((id) => JOBS[id].race === 'human');
  const humanTotal = calculateSpiritBonuses([...humanJobs, 'cadet', 'berserker'], 'human');
  assert.equal(humanTotal.hpMax, 5000);
  assert.equal(humanTotal.mpMax, 3000);
  assert.equal(humanTotal.atk, 200);
  assert.equal(humanTotal.matk, 200);
  assert.equal(humanTotal.critPct, 10);
  assert.equal(humanTotal.critDmgPct, 100);

  const asuraJobs = JOB_ORDER.filter((id) => JOBS[id].race === 'asura');
  const asuraTotal = calculateSpiritBonuses(asuraJobs, 'asura');
  assert.equal(asuraTotal.hpMax, 6000);
  assert.equal(asuraTotal.mpMax, 2000);
  assert.equal(asuraTotal.atk, 240);
  assert.equal(asuraTotal.matk, 240);
  assert.equal(asuraTotal.def, 240);

  const p = createStarterPlayer('s1', 'อสุรา', 'apprentice');
  assert.equal(canDrawSpirit(p, 'apprentice').ok, true);
  assert.equal(canDrawSpirit(p, 'warlord').ok, false);
});

test('calculateDamage computes normal, critical, and miss outcomes deterministically', () => {
  const hitResult = calculateDamage({
    atkPower: 60,
    targetDef: 10,
    attackerHit: 100,
    targetFlee: 5,
    critChance: 0.5,
    critMultiplier: 2.0,
    skillMultiplier: 1.5,
    rng: () => 0.1,
  });
  assert.equal(hitResult.isMiss, false);
  assert.equal(hitResult.isCrit, true);
  assert.ok(hitResult.damage > 100);

  const missResult = calculateDamage({
    atkPower: 60,
    targetDef: 10,
    attackerHit: 60,
    targetFlee: 40,
    critChance: 0.1,
    rng: () => 0.99,
  });
  assert.equal(missResult.isMiss, true);
  assert.equal(missResult.damage, 0);
});

test('applyExpAndLevelUp levels up multiple times and grants stat points + full heal', () => {
  const player = createStarterPlayer('p3', 'จอมเวท', 'caster');
  player.hp = 10;
  player.mp = 5;
  const needLv1 = expRequiredForLevel(1);
  const needLv2 = expRequiredForLevel(2);

  const res = applyExpAndLevelUp(player, needLv1 + needLv2 + 10);
  assert.equal(res.leveledUp, true);
  assert.equal(res.levelsGained, 2);
  assert.equal(player.level, 3);
  assert.equal(player.statPoints, 13);
  assert.equal(player.hp, player.maxHp);
  assert.equal(player.mp, player.maxMp);
});

test('attemptUpgrade handles +0 guaranteed success, failure downgrade, and +16 cap', () => {
  const guaranteed = attemptUpgrade(0, () => 0.99);
  assert.equal(guaranteed.success, true);
  assert.equal(guaranteed.newPlus, 1);

  const failedAtFour = attemptUpgrade(4, () => 0.99);
  assert.equal(failedAtFour.success, false);
  assert.equal(failedAtFour.newPlus, 3);

  const capAtSixteen = attemptUpgrade(16, () => 0.0);
  assert.equal(capAtSixteen.success, false);
  assert.equal(capAtSixteen.newPlus, 16);

  assert.equal(getDebiumRankName(1), 'ทาส');
  assert.equal(getDebiumRankName(16), 'เทพ');
  assert.equal(getDebiumUpgradeCost(15).stones, 9);
  assert.equal(DEBIUM_UPGRADE_TABLE.length, 16);
});

test('Asura Wiki catalogs are populated across jobs, fashion, monsters, maps, items, and buffs', () => {
  const totalEntries = JOB_ORDER.reduce((sum, id) => sum + JOBS[id].wikiSkills.length, 0);
  const uniqueWikiSkills = new Set(JOB_ORDER.flatMap((id) => JOBS[id].wikiSkills.map((s) => s.id))).size;
  assert.ok(totalEntries >= 500);
  assert.ok(uniqueWikiSkills >= 490);
  assert.ok(JOBS.fighter.emblemUrl?.startsWith('https://asura-wiki.online/'));

  const totalFashion =
    FASHION_COSTUMES.length +
    FASHION_HELMETS.length +
    FASHION_MASKS.length +
    FASHION_WINGS.length +
    FASHION_MOUNTS.length;
  assert.ok(totalFashion >= 1500);
  assert.equal(FASHION_AURAS.length, 30);

  assert.equal(WIKI_MONSTERS.length, 387);
  assert.equal(WIKI_MAPS.length, 250);
  assert.equal(WIKI_BUFFS.length, 547);
  assert.ok(WIKI_ITEMS.length >= 4700);
  const categories = new Set(WIKI_ITEMS.map((it) => it.category));
  for (const expectedCat of ['อาวุธ', 'เกราะ', 'เครื่องประดับ', 'แฟชั่น', 'ปีก', 'สัตว์ขี่', 'ของใช้', 'ของทั่วไป']) {
    assert.ok(categories.has(expectedCat), `Missing item category ${expectedCat}`);
  }
  assert.equal(ASURA_PROFESSIONS.length, 20);
  assert.equal(ASURA_CRAFT_RECIPES.length, 676);
  assert.equal(ASURA_PETS.length, 21);
});

test('resolveMapPosition pushes entities out of obstacles, blocks solid walls, and preserves narrow alleys', () => {
  const shop = MAPS.southern_fort_item_shop;
  const obs = shop.obstacles.find((o) => o.y + o.h < shop.height - 60) ?? shop.obstacles[0];
  assert.ok(obs, 'Expected void obstacle on southern_fort_item_shop');
  const inside = resolveMapPosition('southern_fort_item_shop', shop.width / 2, obs.y + obs.h - 4, 18);
  const stillInside =
    inside.x > obs.x - 17 &&
    inside.x < obs.x + obs.w + 17 &&
    inside.y > obs.y - 17 &&
    inside.y < obs.y + obs.h + 17;
  assert.equal(stillInside, false);

  // Synthetic 192x192 pixel map: uniform cobblestone floor with a tall brown building block and a narrow alley beside it
  const W = 192;
  const H = 192;
  const px = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const o = (y * W + x) * 3;
      // Building spans x=40..90, y=50..110 (solid base + north roof overhang), with an open alley at x=91..106 and another building at x=107..150
      const inB1 = x >= 40 && x <= 90 && y >= 50 && y <= 110;
      const inB2 = x >= 107 && x <= 150 && y >= 50 && y <= 110;
      if (inB1 || inB2) {
        px[o] = 115;
        px[o + 1] = 56;
        px[o + 2] = 32;
      } else {
        px[o] = 178;
        px[o + 1] = 178;
        px[o + 2] = 174;
      }
    }
  }
  const synthetic = buildMapCollisionFromPixels(px, W, H, 3, undefined, [
    { nx: 0.1, ny: 0.1 },
    { nx: 0.52, ny: 0.42 },
  ]);
  // Building core must be blocked & flagged as occluder
  assert.equal(synthetic.collision[85 * 192 + 65], 1);
  assert.equal(synthetic.occluder[85 * 192 + 65], 1);
  // North roof overhang must be walk-behind (walkable collision=0, occluder=1, baseRow > row)
  assert.equal(synthetic.collision[51 * 192 + 65], 0);
  assert.equal(synthetic.occluder[51 * 192 + 65], 1);
  assert.ok(synthetic.baseRow[51 * 192 + 65] > 51);
  // Narrow alley between the two buildings must remain walkable
  assert.equal(synthetic.collision[80 * 192 + 98], 0);

  registerMapCollision('__test_wall_map__', synthetic);
  assert.equal(isPointWalkableOnGrid('__test_wall_map__', 65 * 16, 85 * 16, 14, 192 * 16, 192 * 16), false);
  assert.equal(isPointWalkableOnGrid('__test_wall_map__', 98 * 16, 80 * 16, 14, 192 * 16, 192 * 16), true);
});

test('elemental advantage matrix, skill element inference, LUK crit scaling, and Amber Insurance work properly', () => {
  const fireVsEarth = getElementMultiplier('ธาตุไฟ', 'ธาตุดิน');
  assert.equal(fireVsEarth.relation, 'weak');
  assert.equal(fireVsEarth.multiplier, 1.85);

  const earthVsFire = getElementMultiplier('ธาตุดิน', 'ธาตุไฟ');
  assert.equal(earthVsFire.relation, 'resist');
  assert.equal(earthVsFire.multiplier, 0.5);

  const fireVsFire = getElementMultiplier('ธาตุไฟ', 'ธาตุไฟ');
  assert.equal(fireVsFire.relation, 'heal');
  assert.equal(fireVsFire.multiplier, -0.5);

  const lightVsDark = getElementMultiplier('ธาตุแสง', 'ธาตุมืด');
  assert.equal(lightVsDark.relation, 'weak');
  assert.equal(lightVsDark.multiplier, 1.75);

  assert.equal(inferSkillElement('ลูกบอลเพลิงพิโรธ'), 'ธาตุไฟ');
  assert.equal(inferSkillElement('พายุหิมะเหมันต์'), 'ธาตุน้ำ');
  assert.equal(inferSkillElement('โจมตีธรรมดา', 'ธาตุลม'), 'ธาตุลม');
  assert.equal(inferSkillElement('ระเบิดมิติไร้ธาตุ'), 'ไร้ธาตุ');

  const p = createStarterPlayer('luk_1', 'นักล่า', 'assassin');
  const baseStats = calculateDerivedStats(p.baseStats, 10, p.equipped, 'assassin');
  p.baseStats.luk = 35;
  const highLukStats = calculateDerivedStats(p.baseStats, 10, p.equipped, 'assassin');
  assert.ok(highLukStats.critChance > baseStats.critChance);
  assert.ok(highLukStats.critMultiplier > baseStats.critMultiplier);

  const insuredFail = attemptUpgrade(4, () => 0.99, true);
  assert.equal(insuredFail.success, false);
  assert.equal(insuredFail.newPlus, 4);
  assert.ok(getDebiumAmberCount(4) >= 1);
});

test('all 7 core maps follow strict per-map spawning and all mapped Asura Wiki bosses/monsters are spawned on their real maps', () => {
  assert.equal(MAP_ORDER.length, 7);
  for (const mapId of MAP_ORDER) {
    assert.ok(MAPS[mapId], `Missing map ${mapId}`);
  }
  assert.equal(MAPS.town.monsterSpawns.length, 0);

  const wikiKeys = Object.keys(ASURA_WIKI_MONSTERS_DATA);
  assert.equal(wikiKeys.length, 48);

  const spawnedMonsterIds = new Set(
    Object.values(MAPS).flatMap((m) => m.monsterSpawns.map((sp) => sp.monsterId)),
  );
  for (const key of wikiKeys) {
    assert.ok(MONSTERS[key], `Missing merged monster ${key}`);
    const def = ASURA_WIKI_MONSTERS_DATA[key];
    if (def.spawnMapLabel && def.spawnMapLabel.trim().length > 0) {
      assert.ok(spawnedMonsterIds.has(key), `Asura Wiki monster ${key} is not spawned on its map`);
    }
  }
});

test('Asura World Map & 250-map directory are fully populated, playable, and 100% connected from town', () => {
  assert.equal(WORLD_MAP_CELLS.length, 236);
  assert.equal(WORLD_MAP_ROUTES.length, 52);
  assert.equal(WIKI_MAP_DIRECTORY.length, 250);
  assert.ok(WORLD_ZONES.length >= 45);

  const allMapIds = Object.keys(MAPS);
  const instanceMapIds = ['trial_tower', 'guild_siege'];
  const worldMapIds = allMapIds.filter((id) => !instanceMapIds.includes(id));
  assert.equal(allMapIds.length, 259);
  assert.equal(worldMapIds.length, 257);
  for (const instId of instanceMapIds) {
    assert.ok(MAPS[instId], `Missing instance map ${instId}`);
    assert.ok(MAPS[instId].portals.some((p) => p.targetMap === 'town'), `Instance map ${instId} should return to town`);
  }
  for (const dir of WIKI_MAP_DIRECTORY) {
    assert.ok(MAPS[dir.slug], `Missing playable map for ${dir.slug}`);
  }

  // BFS from town must reach every single connected world map (257)
  const visited = new Set<string>(['town']);
  const queue = ['town'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const pt of MAPS[cur].portals) {
      assert.ok(MAPS[pt.targetMap], `Portal ${pt.id} targets missing map ${pt.targetMap}`);
      if (!visited.has(pt.targetMap)) {
        visited.add(pt.targetMap);
        queue.push(pt.targetMap);
      }
    }
  }
  assert.equal(visited.size, worldMapIds.length);

  // Portals on each map are separated and arrival positions are clear of obstacles & portal bounce-backs
  for (const mapId of allMapIds) {
    const map = MAPS[mapId];
    for (let i = 0; i < map.portals.length; i += 1) {
      const a = map.portals[i];
      for (let j = i + 1; j < map.portals.length; j += 1) {
        const b = map.portals[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(dist >= 70, `Portals ${a.id} and ${b.id} overlap on ${mapId} (dist=${dist})`);
      }

      const resolved = resolveMapPosition(a.targetMap, a.targetX, a.targetY, 18);
      assert.equal(
        resolved.x,
        a.targetX,
        `Arrival X on ${a.targetMap} from ${mapId} overlaps obstacle/bounds`,
      );
      assert.equal(
        resolved.y,
        a.targetY,
        `Arrival Y on ${a.targetMap} from ${mapId} overlaps obstacle/bounds`,
      );

      for (const destPt of MAPS[a.targetMap].portals) {
        const bounceDist = Math.hypot(a.targetX - destPt.x, a.targetY - destPt.y);
        assert.ok(
          bounceDist >= 70,
          `Arrival from ${mapId} to ${a.targetMap} too close to portal ${destPt.id} (dist=${bounceDist})`,
        );
      }
    }
  }

  // Every WORLD_MAP_ROUTES line connects bidirectionally with synthesized route portals placed on the polyline exit edge
  const cellById = new Map(WORLD_MAP_CELLS.map((c) => [c.id, c]));
  const cellAtXY = new Map(WORLD_MAP_CELLS.map((c) => [`${c.x},${c.y}`, c]));
  for (const r of WORLD_MAP_ROUTES) {
    const cA = cellById.get(r.from);
    const cB = cellById.get(r.to);
    assert.ok(cA && cB, `Route cells missing for ${r.from} -> ${r.to}`);
    const pAB = MAPS[cA.slug].portals.find((p) => p.targetMap === cB.slug);
    const pBA = MAPS[cB.slug].portals.find((p) => p.targetMap === cA.slug);
    assert.ok(pAB, `Missing route portal ${cA.slug} -> ${cB.slug}`);
    assert.ok(pBA, `Missing return route portal ${cB.slug} -> ${cA.slug}`);
  }

  // Every same-zone adjacent cell pair connects bidirectionally
  for (const c of WORLD_MAP_CELLS) {
    for (const [dx, dy] of [
      [1, 0],
      [0, 1],
    ] as const) {
      const nb = cellAtXY.get(`${c.x + dx},${c.y + dy}`);
      if (!nb || nb.zone !== c.zone) continue;
      assert.ok(
        MAPS[c.slug].portals.some((p) => p.targetMap === nb.slug),
        `Missing grid border portal ${c.slug} -> ${nb.slug}`,
      );
      assert.ok(
        MAPS[nb.slug].portals.some((p) => p.targetMap === c.slug),
        `Missing grid border portal ${nb.slug} -> ${c.slug}`,
      );
    }
  }

  // Starting town directly hosts real Southern Fort World Map exits
  for (const exitSlug of ['southern_fort_market', 'southern_fort_south', 'southern_fort_church', 'southern_fort_town_hall']) {
    assert.ok(
      MAPS.town.portals.some((p) => p.targetMap === exitSlug),
      `Expected town to directly connect to ${exitSlug}`,
    );
  }

  assert.equal(getPlayableMapForWikiMap('southern_fort/town', 7, null, true), 'town');
  assert.equal(getPlayableMapForWikiMap('southern_shire/field01', 2, 1, false), 'meadow');
  assert.equal(getPlayableMapForWikiMap('windle_wood/field01', 6, 15, false), 'forest');
  assert.equal(getPlayableMapForWikiMap('jaturakon_temple/field01', 16, 35, false), 'ruins');
  assert.equal(getPlayableMapForWikiMap('ice_cave/field01', 9, 55, false), 'snowfield');
  assert.equal(getPlayableMapForWikiMap('magma_dungeon/field01', 14, 70, false), 'volcano');
});

test('getItemDef resolves wiki items, professions gathering works, and Asura systems grant real stats', () => {
  const alex = getItemDef('wiki_2210');
  assert.ok(alex);
  assert.ok(alex.name.length > 0);

  const box = getItemDef('wiki_40056');
  assert.ok(box);
  assert.equal(box.isMysteryBox, true);

  const petItem = getItemDef(`wiki_${ASURA_PETS[0].id}`);
  assert.ok(petItem);
  assert.equal(petItem.petId, ASURA_PETS[0].id);

  // All 5 map-node gathering professions return Lv.1 starter items
  for (const profId of [9002, 9003, 9005, 9006, 9007]) {
    const items = getGatherItemsForNode(profId, 1);
    assert.ok(items.length > 0, `No Lv.1 gather items for profession ${profId}`);
  }

  // Enhance Tier progression
  const stepUp = attemptGearEnhance(0, 0, () => 0.01);
  assert.equal(stepUp.success, true);
  assert.equal(stepUp.newTier, 0);
  assert.equal(stepUp.newStep, 1);

  const promoteUp = attemptGearEnhance(0, 9, () => 0.01);
  assert.equal(promoteUp.success, true);
  assert.equal(promoteUp.promoted, true);
  assert.equal(promoteUp.newTier, 1);
  assert.equal(promoteUp.newStep, 0);

  // Fusion rolls 2-3 options
  const fusion = rollFusionOptions(() => 0.1);
  assert.ok(fusion.length >= 2 && fusion.length <= 3);

  // Rebirth tablet progression
  const reb = attemptGearRebirth(0, 'wiki_9994', () => 0.0);
  assert.equal(reb.success, true);
  assert.equal(reb.newRebirth, 1);

  // Companion pet stats + mount evolution scaling
  const p = createStarterPlayer('sys_1', 'อสุรินทร์', 'fighter');
  const baseDerived = calculateDerivedStats(p.baseStats, 10, p.equipped, 'fighter', false, [], 'human', p.fashion, null, 0);
  const pet = {
    petId: ASURA_PETS[0].id,
    name: ASURA_PETS[0].name,
    line: ASURA_PETS[0].line,
    imgUrl: ASURA_PETS[0].imgUrl,
    level: 21,
    exp: 0,
    hunger: 80,
  };
  applyPetExp(pet, 10);
  const petBonus = getPetBonusSummary(pet);
  assert.ok(petBonus.atk > 0 && petBonus.maxHp > 0);
  const withMountRank0 = calculateDerivedStats(
    p.baseStats,
    10,
    p.equipped,
    'fighter',
    false,
    [],
    'human',
    { ...p.fashion, mountId: 62006 },
    pet,
    0,
  );
  const withPetAndMount = calculateDerivedStats(
    p.baseStats,
    10,
    p.equipped,
    'fighter',
    false,
    [],
    'human',
    { ...p.fashion, mountId: 62006 },
    pet,
    2,
  );
  assert.ok(withPetAndMount.atk > baseDerived.atk);
  assert.ok(withPetAndMount.moveSpeed > baseDerived.moveSpeed);
  assert.ok(withPetAndMount.moveSpeed > withMountRank0.moveSpeed);
  assert.equal(MOUNT_EVOLUTION_TIERS.length, 4);
  assert.ok(ASURA_EXCHANGE_OFFERS.length >= 10);
});

test('Character Rebirth enforces Lv.99, quest/billa paths, +33 permanent stats, EXP penalty, and rebirth gear gating', () => {
  const hero = createStarterPlayer('rb_1', 'ราชันย์', 'berserker');
  hero.level = 98;
  hero.gold = 100_000_000;
  hero.collectedSpirits = ['cadet', 'fighter', 'berserker'];
  hero.professions![9002].level = 5;
  hero.mountRank = 3;

  // Fails below Lv.99
  assert.equal(getCharacterRebirthCheck(hero, 'billa').ok, false);
  assert.equal(getCharacterRebirthCheck(hero, 'quest').ok, false);

  // At Lv.99, quest fails without offerings, billa succeeds
  hero.level = 99;
  assert.equal(getCharacterRebirthCheck(hero, 'quest').ok, false);
  assert.equal(getCharacterRebirthCheck(hero, 'billa').ok, true);

  // Give all 6 offerings + human seal and execute round 1 via quest path
  for (const off of REBIRTH_OFFERINGS) {
    hero.inventory.push({ uid: `off_${off.itemId}`, itemId: off.itemId, quantity: 1, plusLevel: 0 });
  }
  const sealId = REBIRTH_RACE_SEALS.human.itemId;
  hero.inventory.push({ uid: 'off_seal', itemId: sealId, quantity: 1, plusLevel: 0 });
  assert.equal(getCharacterRebirthCheck(hero, 'quest').ok, true);

  const r1 = executeCharacterRebirth(hero, 'quest');
  assert.equal(r1.ok, true);
  assert.equal(r1.newRebirth, 1);
  assert.equal(hero.rebirthCount, 1);
  assert.equal(hero.level, 1);
  assert.equal(hero.classId, 'cadet');
  assert.equal(hero.statPoints, 3 + CHARACTER_REBIRTH_BONUS_PER_ROUND);
  // Preserves unlocked jobs, spirits, professions, mountRank
  assert.ok(hero.unlockedJobs.includes('berserker'));
  assert.deepEqual(hero.collectedSpirits, ['cadet', 'fighter', 'berserker']);
  assert.equal(hero.professions![9002].level, 5);
  assert.equal(hero.mountRank, 3);
  // Consumed offerings
  for (const off of REBIRTH_OFFERINGS) {
    assert.equal(hero.inventory.some((i) => i.itemId === off.itemId), false);
  }
  assert.equal(hero.inventory.some((i) => i.itemId === sealId), false);

  // Advance through rebirth 2..6 via billa fast-track and verify cap at 6
  for (let round = 2; round <= CHARACTER_REBIRTH_MAX; round += 1) {
    hero.level = 99;
    const res = executeCharacterRebirth(hero, 'billa');
    assert.equal(res.ok, true);
    assert.equal(res.newRebirth, round);
    assert.equal(hero.statPoints, 3 + round * CHARACTER_REBIRTH_BONUS_PER_ROUND);
  }
  hero.level = 99;
  assert.equal(getCharacterRebirthCheck(hero, 'billa').ok, false);

  // EXP penalty (-5% per rebirth => 0.70x at Rebirth 6)
  const fresh = createStarterPlayer('exp_0', 'ใหม่', 'cadet');
  const reborn6 = createStarterPlayer('exp_6', 'เทพ', 'cadet');
  reborn6.rebirthCount = 6;
  applyExpAndLevelUp(fresh, 100);
  applyExpAndLevelUp(reborn6, 100);
  assert.equal(fresh.exp, 100);
  assert.equal(reborn6.exp, 70);

  // Rebirth equipment gate checks requiredRebirth
  const r6GearIds = getRandomRebirthGearIds(6, 3);
  assert.ok(r6GearIds.length > 0);
  const r6Def = getItemDef(r6GearIds[0]);
  assert.ok(r6Def);
  assert.ok((r6Def.requiredRebirth ?? 0) >= 1);
  const reqN = r6Def.requiredRebirth!;
  const targetJob =
    r6Def.allowedClasses?.[0] ??
    (r6Def.weaponArchetype === 'magic' ? 'caster' : r6Def.weaponArchetype === 'ranged' ? 'ranger' : 'berserker');
  assert.equal(canEquipItemForJob(r6Def, targetJob, Math.max(0, reqN - 1)), false);
  assert.equal(canEquipItemForJob(r6Def, targetJob, reqN), true);
});

test('Asura Modify system resolves fallback items, chance/protect upgrades, 5-mode fusion, snack powder grades, and gem regen/drop/exp bonuses', () => {
  for (const id of ['wiki_2062', 'wiki_2067', 'wiki_2242', 'wiki_2281', 'wiki_10991', 'wiki_10995']) {
    const def = getItemDef(id);
    assert.ok(def, `Expected fallback ItemDef for ${id}`);
  }
  assert.equal(DEBIUM_COLOR_STONES.length, 7);
  assert.equal(MODIFY_CHANCE_SCROLLS.length, 4);
  assert.equal(MODIFY_PROTECT_ITEMS.length, 4);

  // Chance scroll bonus + Protect save rate
  const boosted = attemptUpgrade(5, () => 0.55, false, 35, 0);
  assert.equal(boosted.success, true);
  assert.equal(boosted.newPlus, 6);

  const protectedFail = attemptUpgrade(5, () => 0.99, false, 0, 100);
  assert.equal(protectedFail.success, false);
  assert.equal(protectedFail.savedByProtect, true);
  assert.equal(protectedFail.newPlus, 5);

  // Fusion change respects lockedIndices & value respects amber protection
  const initialOpts = [
    { stat: 'atk' as const, label: 'พลังโจมตีกายภาพ', value: 20 },
    { stat: 'def' as const, label: 'พลังป้องกัน', value: 15 },
    { stat: 'maxHp' as const, label: 'พลังชีวิตสูงสุด', value: 300 },
  ];
  const rerolled = changeFusionOptions(initialOpts, [0, 2], () => 0.1);
  assert.deepEqual(rerolled[0], initialOpts[0]);
  assert.deepEqual(rerolled[2], initialOpts[2]);
  assert.notEqual(rerolled[1].stat, initialOpts[1].stat);

  const valBoosted = upgradeFusionValues(initialOpts, false, () => 0.1);
  assert.equal(valBoosted.success, true);
  assert.ok(valBoosted.options[0].value > initialOpts[0].value);

  const valProtectedFail = upgradeFusionValues(initialOpts, true, () => 0.99);
  assert.equal(valProtectedFail.success, false);
  assert.equal(valProtectedFail.cleared, false);
  assert.equal(valProtectedFail.options.length, 3);

  // Snack -> Tako powder grades from wiki
  assert.deepEqual(getPowderForSnackItemId('wiki_2249'), { powderItemId: 'wiki_10941', grade: 'B', qty: 2 });
  assert.deepEqual(getPowderForSnackItemId('wiki_2250'), { powderItemId: 'wiki_10942', grade: 'A', qty: 2 });
  assert.deepEqual(getPowderForSnackItemId('wiki_2285'), { powderItemId: 'wiki_10943', grade: 'S', qty: 1 });
  assert.deepEqual(getPowderForSnackItemId('wiki_20122'), { powderItemId: 'wiki_10943', grade: 'S', qty: 1 });

  // Soul Gem regen / exp / drop derived stats
  const gemPlayer = createStarterPlayer('gem_1', 'มณีเทพ', 'caster');
  const expOpt = SOUL_GEM_OPTIONS.find((o) => o.stat === 'expRate');
  const hpRegenOpt = SOUL_GEM_OPTIONS.find((o) => o.stat === 'hpRegen');
  assert.ok(expOpt && hpRegenOpt);
  gemPlayer.equipped.weapon!.gemSlotType = 'support';
  gemPlayer.equipped.weapon!.gemSlotLevel = 3;
  gemPlayer.equipped.weapon!.socketedGem = {
    type: 'support',
    rank: 3,
    stat: 'expRate',
    label: expOpt.label,
    value: expOpt.valuesByRank[2],
  };
  gemPlayer.equipped.accessory = {
    uid: 'acc_gem',
    itemId: 'acc_jade_ring',
    quantity: 1,
    plusLevel: 0,
    gemSlotType: 'defense',
    gemSlotLevel: 2,
    socketedGem: {
      type: 'defense',
      rank: 2,
      stat: 'hpRegen',
      label: hpRegenOpt.label,
      value: hpRegenOpt.valuesByRank[1],
    },
  };
  const dStats = calculateDerivedStats(gemPlayer.baseStats, 10, gemPlayer.equipped, 'caster');
  assert.equal(dStats.expRatePct, expOpt.valuesByRank[2]);
  assert.equal(dStats.hpRegenBonus, hpRegenOpt.valuesByRank[1]);

  // All Exchange offers resolve valid cost & reward definitions
  for (const offer of ASURA_EXCHANGE_OFFERS) {
    assert.ok(getItemDef(offer.costItemId), `Missing cost item ${offer.costItemId} in offer ${offer.id}`);
    assert.ok(getItemDef(offer.rewardItemId), `Missing reward item ${offer.rewardItemId} in offer ${offer.id}`);
  }
});

test('all 250 Wiki maps use authentic square boundaries, void obstacles, and map-specific Wiki monster spawns', () => {
  const slugs = Object.keys(WIKI_MAP_DETAILS);
  assert.equal(slugs.length, 250);

  // Authentic Wiki maps use square dimensions matching their tile grid size and void collision boundaries
  const shop = MAPS.southern_fort_item_shop;
  assert.ok(shop);
  assert.equal(shop.width, shop.height);
  assert.ok(shop.obstacles.some((obs) => obs.kind === 'void'));

  // saveZone maps that actually spawn monsters in Wiki (e.g., southern_shire_field01) still spawn monsters
  const shire = MAPS.southern_shire_field01;
  assert.ok(shire);
  assert.equal(shire.width, shire.height);
  assert.ok(shire.monsterSpawns.length > 0, 'Expected southern_shire_field01 to spawn Wiki monsters');

  // All 387 Wiki monsters are registered in MONSTERS
  assert.ok(Object.keys(MONSTERS).length >= 387);
});

test('pet system populates 21 pets, 5 rental pets, 21 pet skills, Lv.21/41/61 random 3-skill unlocking, and owner-level capping', () => {
  assert.equal(ASURA_PETS.length, 21);
  for (const p of ASURA_PETS) {
    assert.ok(p.foods.length > 0, `Expected pet ${p.id} to have structured food items`);
  }

  assert.equal(ASURA_RENTAL_PETS.length, 5);
  for (const rp of ASURA_RENTAL_PETS) {
    assert.deepEqual(
      rp.tiers.map((t) => t.level),
      [15, 40, 65, 90],
    );
  }

  assert.equal(ASURA_PET_SKILLS.length, 21);
  assert.deepEqual(PET_SKILL_UNLOCK_LEVELS, [21, 41, 61]);
  assert.equal(getPetUnlockedSlotCount(20), 0);
  assert.equal(getPetUnlockedSlotCount(21), 1);
  assert.equal(getPetUnlockedSlotCount(41), 2);
  assert.equal(getPetUnlockedSlotCount(61), 3);

  const pet = {
    petId: ASURA_PETS[0].id,
    name: ASURA_PETS[0].name,
    line: ASURA_PETS[0].line,
    imgUrl: ASURA_PETS[0].imgUrl,
    level: 20,
    exp: 0,
    hunger: 90,
    skills: [] as number[],
  };

  // Below Lv.21 unlocks 0 skills
  applyPetExp(pet, 10);
  assert.equal(pet.skills.length, 0);

  // Reach Lv.21 -> unlocks slot 1
  const lv21ExpNeeded = petExpRequired(pet.level);
  const r21 = applyPetExp(pet, lv21ExpNeeded);
  assert.equal(r21.leveledUp, true);
  assert.equal(pet.level, 21);
  assert.equal(pet.skills.length, 1);
  assert.equal(r21.newlyLearnedSkills.length, 1);

  // Jump to Lv.41 -> unlocks slot 2 (distinct from slot 1)
  pet.level = 40;
  pet.exp = 0;
  const r41 = applyPetExp(pet, petExpRequired(40));
  assert.equal(pet.level, 41);
  assert.equal(pet.skills.length, 2);
  assert.notEqual(pet.skills[0], pet.skills[1]);
  assert.equal(r41.newlyLearnedSkills.length, 1);

  // Jump to Lv.61 -> unlocks slot 3 (3 distinct skills)
  pet.level = 60;
  pet.exp = 0;
  const r61 = applyPetExp(pet, petExpRequired(60));
  assert.equal(pet.level, 61);
  assert.equal(pet.skills.length, 3);
  assert.equal(new Set(pet.skills).size, 3);
  assert.equal(r61.newlyLearnedSkills.length, 1);

  // Ensure passive skill scaling & stat bonus cap to Math.min(pet.level, ownerLevel)
  pet.skills = [9401, 9500, 9502]; // สนับสนุนพลังโจมตี, รักษาตัว, ล่าสมบัติ
  ensurePetSkillsForLevel(pet);
  const fullBonus = getPetBonusSummary(pet, 99);
  const cappedBonus = getPetBonusSummary(pet, 10);
  assert.ok(fullBonus.atk > cappedBonus.atk);
  assert.ok(fullBonus.hpRegen > cappedBonus.hpRegen);
  assert.ok(fullBonus.dropRatePct > cappedBonus.dropRatePct);

  const rolled = rollRandomDistinctPetSkill(pet.skills, () => 0.25);
  assert.ok(rolled > 0 && !pet.skills.includes(rolled));
});

test('weapon visual mapping, buff profiles, and all 22 job skills match specs', () => {
  assert.equal(getWeaponVisualKind('wp_hunter_bow', 'ranger'), 'bow');
  assert.equal(getWeaponVisualKind(undefined, 'ranger'), 'dagger');
  assert.equal(getWeaponVisualKind('wp_gale_bow', 'sharpshooter'), 'bow');
  assert.equal(getWeaponVisualKind('wp_shadow_dagger', 'assassin'), 'dagger');
  assert.equal(getWeaponVisualKind('wp_asura_knuckle', 'champion'), 'knuckle');
  assert.equal(getWeaponVisualKind('wp_flame_staff', 'warlock'), 'staff');
  assert.equal(getWeaponVisualKind(undefined, 'wizard'), 'staff');

  const p = createStarterPlayer('p_buff_test', 'TestBuff', 'berserker');
  const base = calculateDerivedStats(p.baseStats, 30, p.equipped, 'berserker', false);
  const berserk = calculateDerivedStats(p.baseStats, 30, p.equipped, 'berserker', 'berserk');
  const guard = calculateDerivedStats(p.baseStats, 30, p.equipped, 'berserker', 'guard');
  const speed = calculateDerivedStats(p.baseStats, 30, p.equipped, 'berserker', 'speed');
  const aspd = calculateDerivedStats(p.baseStats, 30, p.equipped, 'berserker', 'aspd');
  const stealth = calculateDerivedStats(p.baseStats, 30, p.equipped, 'assassin', 'stealth');

  assert.ok(berserk.atk > base.atk && berserk.critChance > base.critChance);
  assert.ok(guard.def > base.def && guard.mdef > base.mdef);
  assert.ok(speed.moveSpeed > base.moveSpeed);
  assert.ok(aspd.attackCooldownMs < base.attackCooldownMs);
  assert.ok(stealth.flee > base.flee && stealth.critChance > base.critChance);
  assert.ok(getBuffProfileLabel('berserk').length > 0);

  for (const jobId of JOB_ORDER) {
    const job = JOBS[jobId];
    assert.ok(job.skills.length >= 4, `${jobId} should have skills`);
    assert.ok(job.starterWeaponId && ITEMS[job.starterWeaponId], `${jobId} missing valid starterWeaponId`);
    const starterItem = ITEMS[job.starterWeaponId!];
    assert.ok(
      resolveItemSpriteRect(starterItem.id, starterItem.wikiId),
      `${jobId} starter weapon ${starterItem.id} missing sprite rect`,
    );
    for (const sk of job.skills) {
      assert.ok(sk.vfxStyle, `${jobId}/${sk.id} missing vfxStyle`);
      assert.ok(!sk.description.includes('›'), `${jobId}/${sk.id} has breadcrumb in description`);
      if (sk.kind === 'buff') {
        assert.ok(sk.buffProfile, `${jobId}/${sk.id} buff missing buffProfile`);
      }
    }
  }

  for (const item of Object.values(ITEMS)) {
    if (item.category !== 'weapon') continue;
    assert.ok(
      resolveItemSpriteRect(item.id, item.wikiId),
      `Weapon ${item.id} (wikiId=${item.wikiId}) missing sprite rect`,
    );
  }

  // Dagger cooldown faster than sword cooldown, which is faster than heavy greatsword/spear cooldown
  const daggerP = createStarterPlayer('wp_cd_1', 'Dagger', 'assassin');
  const swordP = createStarterPlayer('wp_cd_2', 'Sword', 'cadet');
  const spearP = createStarterPlayer('wp_cd_3', 'Spear', 'paladin');
  spearP.equipped.weapon = { uid: 'sp1', itemId: 'wp_glacier_spear', quantity: 1, plusLevel: 0 };
  daggerP.baseStats = { ...swordP.baseStats };
  spearP.baseStats = { ...swordP.baseStats };
  const daggerCd = calculateDerivedStats(daggerP.baseStats, 10, daggerP.equipped, 'assassin').attackCooldownMs;
  const swordCd = calculateDerivedStats(swordP.baseStats, 10, swordP.equipped, 'cadet').attackCooldownMs;
  const spearCd = calculateDerivedStats(spearP.baseStats, 10, spearP.equipped, 'paladin').attackCooldownMs;
  assert.ok(daggerCd < swordCd && swordCd < spearCd, `Expected dagger(${daggerCd}) < sword(${swordCd}) < spear(${spearCd})`);
});

test('uniform 16px/cell maps, 2:1 isometric math, skill scaling, and ServerDatabase persistence work', () => {
  // All 7 core maps match their authentic Asura grid size * WORLD_PX_PER_CELL (16)
  for (const mapId of MAP_ORDER) {
    const m = MAPS[mapId];
    const slug = getAsuraMapSlug(mapId);
    const detail = WIKI_MAP_DETAILS[slug];
    const expectedSize = detail ? worldSizeForWikiGrid(detail.g) : 2048;
    assert.equal(m.width, expectedSize, `Map ${mapId} width ${m.width} !== ${expectedSize}`);
    assert.equal(m.height, expectedSize, `Map ${mapId} height ${m.height} !== ${expectedSize}`);
  }
  assert.equal(WORLD_PX_PER_CELL, 16);
  assert.equal(MAPS.town.width, 224 * WORLD_PX_PER_CELL);
  assert.equal(MAPS.meadow.width, 256 * WORLD_PX_PER_CELL);
  for (const npcId of ['npc_storage', 'npc_gacha', 'npc_mayor']) {
    assert.ok(NPCS.some((n) => n.id === npcId), `Expected town NPC ${npcId}`);
  }

  // 2:1 Isometric projection round-trip
  const iso = worldToIso(1248, 864);
  const back = isoToWorld(iso.isoX, iso.isoY);
  assert.ok(Math.abs(back.x - 1248) < 1e-6);
  assert.ok(Math.abs(back.y - 864) < 1e-6);

  // Screen Up (0, -1) converts to world direction whose screen projection points Up (0, -1)
  const wUp = screenDirToWorldDir(0, -1);
  const sUp = worldDirToScreenDir(wUp.x, wUp.y);
  assert.ok(Math.abs(sUp.x) < 1e-6 && sUp.y < -0.99);

  // Skill scaling & skillPoints per level up
  const caster = createStarterPlayer('sk_1', 'จอมเวท', 'caster');
  const hotbar = createDefaultHotbar('caster');
  assert.equal(hotbar.length, 8);
  assert.equal(hotbar[5]?.refId, 'pot_hp_small');
  const baseSkill = JOBS.caster.skills[0];
  const lv1 = getSkillEffectiveStats(baseSkill, 1);
  const lv5 = getSkillEffectiveStats(baseSkill, 5);
  assert.ok(lv5.multiplier > lv1.multiplier);
  assert.ok(lv5.cooldownMs <= lv1.cooldownMs);

  const beforeSp = caster.skillPoints ?? 0;
  applyExpAndLevelUp(caster, expRequiredForLevel(1) + 5);
  assert.equal(caster.skillPoints, beforeSp + 1);

  // ServerDatabase persistence round-trip
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asurin_db_test_'));
  const dbPath = path.join(tmpDir, 'test_db.json');
  try {
    const db1 = new ServerDatabase(dbPath);
    caster.accountKey = 'acc_test_1';
    caster.characterId = 'char_test_1';
    caster.gold = 99999;
    caster.cashGems = 250;
    db1.saveCharacter(caster, true);
    db1.setStorage('acc_test_1', {
      items: [{ uid: 'vault_1', itemId: 'stone_upgrade', quantity: 12, plusLevel: 0 }],
      gold: 50000,
    });
    db1.saveGuild({
      id: 'g_1',
      name: 'ภาคีอสุรินทร์',
      tag: 'ASR',
      leaderId: 'char_test_1',
      leaderName: caster.name,
      level: 1,
      treasuryGold: 10000,
      notice: 'ทดสอบกิลด์',
      members: [{ id: 'char_test_1', name: caster.name, classId: 'caster', level: 2, role: 'leader', online: true }],
    });

    const db2 = new ServerDatabase(dbPath);
    const loaded = db2.getCharacter('char_test_1');
    assert.ok(loaded);
    assert.equal(loaded.gold, 99999);
    assert.equal(loaded.cashGems, 250);
    assert.equal(db2.listCharactersByAccount('acc_test_1').length, 1);
    assert.equal(db2.getStorage('acc_test_1').gold, 50000);
    assert.equal(db2.getStorage('acc_test_1').items[0].quantity, 12);
    assert.equal(db2.getAllGuilds().g_1.name, 'ภาคีอสุรินทร์');
    assert.equal(db2.deleteCharacter('char_test_1', 'acc_test_1'), true);
    assert.equal(db2.getCharacter('char_test_1'), null);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('map title banner resolver maps all 257 maps accurately and every referenced PNG exists cleanly on disk', () => {
  // Verify every unique asset in TITLEMAP_ASSETS exists under public/ and has valid PNG signature + IEND
  for (const [key, asset] of Object.entries(TITLEMAP_ASSETS)) {
    const diskPath = path.join(process.cwd(), 'public', asset.imageUrl.replace(/^\/+/, ''));
    assert.ok(fs.existsSync(diskPath), `Missing PNG file for ${key}: ${diskPath}`);
    const buf = fs.readFileSync(diskPath);
    assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `Invalid PNG header for ${key}`);
    assert.ok(buf.includes(Buffer.from('IEND')), `Truncated PNG missing IEND for ${key}`);
  }

  // Every map in MAPS resolves a valid MapTitleBannerInfo
  let withImageCount = 0;
  for (const mapId of Object.keys(MAPS)) {
    const info = getMapTitleBanner(mapId);
    assert.equal(info.mapId, mapId);
    assert.ok(info.mapName.length > 0, `Empty mapName for ${mapId}`);
    assert.ok(info.bannerTitle.length > 0, `Empty bannerTitle for ${mapId}`);
    if (info.imageUrl) {
      withImageCount += 1;
      const diskPath = path.join(process.cwd(), 'public', info.imageUrl.replace(/^\/+/, ''));
      assert.ok(fs.existsSync(diskPath), `Resolved image missing for ${mapId}: ${diskPath}`);
    }
  }
  assert.ok(withImageCount >= 210, `Expected >=210 maps with uploaded title banners, got ${withImageCount}`);

  // Key spot-checks against system map names
  assert.equal(getMapTitleBanner('town').imageUrl, TITLEMAP_ASSETS.southernFortCity.imageUrl);
  assert.equal(getMapTitleBanner('southern_fort_market').imageUrl, TITLEMAP_ASSETS.southernFortCity.imageUrl);
  assert.equal(getMapTitleBanner('southern_fort_market').subLabel, 'ตลาด');
  assert.equal(getMapTitleBanner('meadow').imageUrl, TITLEMAP_ASSETS.southernShireMeadow.imageUrl);
  assert.equal(getMapTitleBanner('southern_shire_field01').subLabel, 'ส่วนที่ 1');
  assert.equal(getMapTitleBanner('southern_shire_field12').imageUrl, TITLEMAP_ASSETS.southernShireLake.imageUrl);
  assert.equal(getMapTitleBanner('southern_shire_town').imageUrl, TITLEMAP_ASSETS.southernShireVillage.imageUrl);
  assert.equal(getMapTitleBanner('windle_wood_field02').imageUrl, TITLEMAP_ASSETS.windleWoodEdge.imageUrl);
  assert.equal(getMapTitleBanner('windle_wood_field05').imageUrl, TITLEMAP_ASSETS.windleWoodForest.imageUrl);
  assert.equal(getMapTitleBanner('windle_wood_field08').imageUrl, TITLEMAP_ASSETS.darkFangHideout.imageUrl);
  assert.equal(getMapTitleBanner('windle_wood_town').imageUrl, TITLEMAP_ASSETS.windleWoodVillage.imageUrl);
  assert.equal(getMapTitleBanner('windle_wood_bamboo_dun01').imageUrl, TITLEMAP_ASSETS.bambooMaze.imageUrl);
  assert.equal(getMapTitleBanner('elven_ruin_field01').imageUrl, TITLEMAP_ASSETS.elvenRuin.imageUrl);
  assert.equal(getMapTitleBanner('elven_ruin_field04').imageUrl, TITLEMAP_ASSETS.saurianCamp.imageUrl);
  assert.equal(getMapTitleBanner('grand_forest_elf_town').imageUrl, TITLEMAP_ASSETS.elfVillage.imageUrl);
  assert.equal(getMapTitleBanner('asura_desert_town').imageUrl, TITLEMAP_ASSETS.afrahaCity.imageUrl);
  assert.equal(getMapTitleBanner('china_field_jinzhou').imageUrl, TITLEMAP_ASSETS.jinzhouCity.imageUrl);
  assert.equal(getMapTitleBanner('vampire_castle_entrance').imageUrl, TITLEMAP_ASSETS.nightmareCastle.imageUrl);
  assert.equal(getMapTitleBanner('ice_cave_field01').imageUrl, null);
  assert.equal(getMapTitleBanner('ice_cave_field01').bannerTitle, 'ถ้ำน้ำแข็ง ชั้นที่1');
});

test('map collision opens secondary dirt roads, water-spanning bridges, snow roads, and gatehouse archways while keeping walls/water solid', () => {
  const W = 192;
  const H = 192;

  // 1. Secondary tan dirt road across green forest grass (seeds ONLY on grass)
  {
    const px = new Uint8Array(W * H * 3);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const o = (y * W + x) * 3;
        const onDirtRoad = Math.abs(y - 96) <= 10;
        const inTreePatch = x >= 25 && x <= 60 && y >= 25 && y <= 60;
        if (onDirtRoad) {
          px[o] = 194;
          px[o + 1] = 174;
          px[o + 2] = 136;
        } else if (inTreePatch) {
          const stripe = (x + y) % 2 === 0 ? 18 : -16;
          px[o] = 32;
          px[o + 1] = 68 + stripe;
          px[o + 2] = 22;
        } else {
          px[o] = 138;
          px[o + 1] = 178;
          px[o + 2] = 92;
        }
      }
    }
    const col = buildMapCollisionFromPixels(px, W, H, 3, undefined, [
      { nx: 0.75, ny: 0.2 },
      { nx: 0.75, ny: 0.8 },
    ]);
    assert.equal(col.collision[96 * W + 96], 0, 'Secondary flat dirt road must be walkable');
    assert.equal(col.collision[45 * W + 45], 1, 'Dense forest tree block must stay solid');
  }

  // 2. Wooden bridge over saturated turquoise river + cool blue-grey snow road
  {
    const px = new Uint8Array(W * H * 3);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const o = (y * W + x) * 3;
        const inRiver = x >= 88 && x <= 104;
        const onBridge = inRiver && y >= 86 && y <= 104;
        const onSnowRoad = !inRiver && y >= 88 && y <= 102;
        if (onBridge) {
          px[o] = 166;
          px[o + 1] = 132;
          px[o + 2] = 88;
        } else if (inRiver) {
          px[o] = 84;
          px[o + 1] = 186;
          px[o + 2] = 176;
        } else if (onSnowRoad) {
          px[o] = 152;
          px[o + 1] = 176;
          px[o + 2] = 186;
        } else {
          px[o] = 204;
          px[o + 1] = 218;
          px[o + 2] = 224;
        }
      }
    }
    const col = buildMapCollisionFromPixels(px, W, H, 3, undefined, [
      { nx: 0.2, ny: 0.2 },
      { nx: 0.8, ny: 0.8 },
    ]);
    assert.equal(col.collision[30 * W + 96], 2, 'Turquoise river must stay blocked as water');
    assert.equal(col.collision[95 * W + 96], 0, 'Wooden bridge spanning river must be walkable');
    assert.equal(col.collision[95 * W + 40], 0, 'Cool blue-grey snow road must stay walkable');
    assert.equal(col.mainComponent?.[95 * W + 40], 1);
    assert.equal(col.mainComponent?.[95 * W + 150], 1, 'Bridge must unify both riverbanks');
  }

  // 3. Gatehouse archway connects two plazas separated by a wall while keeping thick house solid + main-component snapping
  {
    const px = new Uint8Array(W * H * 3);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const o = (y * W + x) * 3;
        const inWall = y >= 92 && y <= 97;
        const inThickHouse = x >= 20 && x <= 75 && y >= 78 && y <= 118;
        if (inThickHouse) {
          const ridge = y % 2 === 0 ? 18 : -18;
          px[o] = 136 + ridge;
          px[o + 1] = 68;
          px[o + 2] = 44;
        } else if (inWall) {
          px[o] = 104;
          px[o + 1] = 98;
          px[o + 2] = 90;
        } else {
          px[o] = 176;
          px[o + 1] = 174;
          px[o + 2] = 170;
        }
      }
    }
    const col = buildMapCollisionFromPixels(px, W, H, 3, undefined, [
      { nx: 0.7, ny: 0.25 },
      { nx: 0.7, ny: 0.75 },
    ]);
    assert.equal(col.collision[100 * W + 45], 1, 'Thick terracotta house must stay solid');
    assert.equal(col.mainComponent?.[45 * W + 135], 1, 'North plaza must be in mainComponent');
    assert.equal(col.mainComponent?.[145 * W + 135], 1, 'South plaza must connect through wall archway');

    registerMapCollision('__test_archway_map__', col);
    assert.equal(
      isPointInMainWalkableArea('__test_archway_map__', 45 * 16, 100 * 16, 14, W * 16, H * 16),
      false,
    );
    const snapped = snapToWalkableGrid('__test_archway_map__', 45 * 16, 100 * 16, W * 16, H * 16, 14, true);
    assert.equal(
      isPointInMainWalkableArea('__test_archway_map__', snapped.x, snapped.y, 14, W * 16, H * 16),
      true,
      'snapToWalkableGrid must snap onto mainComponent walkable area',
    );
  }

  // 4. Base-anchored isometric wall & freestanding tree: upper wall & overhanging side canopy are walk-behind occluders, ONLY ground base/trunk blocks!
  {
    const px = new Uint8Array(W * H * 3);
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const o = (y * W + x) * 3;
        // Tall 8-cell stone wall segment at x=40..90, y=50..57 (ground base at y=56..57, upper wall at y=50..55)
        const inStoneWall = x >= 40 && x <= 90 && y >= 50 && y <= 57;
        // Lollipop tree at x=126..134: wide green canopy y=110..115, narrow trunk x=129..131 down to y=119
        const inTreeCanopy = x >= 126 && x <= 134 && y >= 110 && y <= 115;
        const inTreeTrunk = x >= 129 && x <= 131 && y >= 116 && y <= 119;
        if (inStoneWall) {
          const brick = (x + y) % 2 === 0 ? 18 : -18;
          px[o] = 112 + brick;
          px[o + 1] = 104 + brick;
          px[o + 2] = 94 + brick;
        } else if (inTreeCanopy) {
          px[o] = 44;
          px[o + 1] = 128;
          px[o + 2] = 36;
        } else if (inTreeTrunk) {
          px[o] = 92;
          px[o + 1] = 62;
          px[o + 2] = 34;
        } else {
          // Open cobblestone plaza
          px[o] = 178;
          px[o + 1] = 176;
          px[o + 2] = 172;
        }
      }
    }
    const col = buildMapCollisionFromPixels(px, W, H, 3, undefined, [
      { nx: 0.2, ny: 0.2 },
      { nx: 0.8, ny: 0.8 },
    ]);
    // Wall ground base (bottom 2 rows y=56..57) stays solid; upper wall (y=50..55) is walk-behind occluder!
    assert.equal(col.collision[57 * W + 65], 1, 'Wall bottom base must stay solid');
    assert.equal(col.collision[56 * W + 65], 1, 'Wall 2-cell ground base must stay solid');
    assert.equal(col.collision[52 * W + 65], 0, 'Upper wall face above base must be walkable behind');
    assert.equal(col.occluder[52 * W + 65], 1, 'Upper wall face must remain occluder for transparency');
    assert.equal(col.baseRow[52 * W + 65], 57, 'Upper wall baseRow must point to wall ground base');

    // Tree trunk base (y=118..119) stays solid; floating side canopy wing (x=127, y=113) is walkable underneath!
    assert.equal(col.collision[119 * W + 130], 1, 'Tree trunk base must stay solid');
    assert.equal(col.collision[113 * W + 127], 0, 'Overhanging side tree canopy must be walkable underneath');
    assert.equal(col.occluder[113 * W + 127], 1, 'Overhanging side tree canopy must occlude overhead');
    assert.equal(col.baseRow[113 * W + 127], 119, 'Side canopy baseRow must align with tree trunk base');
  }
});

test('all NPCs match Asura Online roles, core map aliases, and maintain clean non-overlapping placements', () => {
  const byMap = new Map<string, typeof NPCS>();
  for (const npc of NPCS) {
    const arr = byMap.get(npc.mapId) ?? [];
    arr.push(npc);
    byMap.set(npc.mapId, arr);
  }

  for (const [mapId, list] of byMap) {
    const m = MAPS[mapId];
    assert.ok(m, `NPC mapId ${mapId} must exist in MAPS`);
    for (let i = 0; i < list.length; i += 1) {
      const a = list[i];
      assert.ok(
        a.x >= 24 && a.x <= m.width - 24 && a.y >= 24 && a.y <= m.height - 24,
        `NPC ${a.id} (${a.name}) on ${mapId} out of bounds: (${a.x}, ${a.y})`,
      );
      for (let j = i + 1; j < list.length; j += 1) {
        const b = list[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(dist >= 42, `NPC overlap on ${mapId}: ${a.name} & ${b.name} (${dist.toFixed(1)}px)`);
      }
      for (const p of m.portals) {
        const pDist = Math.hypot(a.x - p.x, a.y - p.y);
        assert.ok(
          pDist >= 50,
          `NPC ${a.name} overlaps portal ${p.targetMap} on ${mapId} (${pDist.toFixed(1)}px)`,
        );
      }
    }
  }

  // Core map aliases include authentic Asura Wiki NPCs
  const townNpcs = byMap.get('town') ?? [];
  assert.ok(townNpcs.some((n) => n.name === 'โตลัส' && n.role === 'storage'));
  assert.ok(townNpcs.some((n) => n.name === 'บัฟฟี่ (เผ่ามนุษย์)' && n.role === 'healer'));
  assert.ok(townNpcs.some((n) => n.name === 'เจ้าหน้าที่ประจำแบทเทิลอารีน่า' && n.role === 'mayor'));
  assert.ok(townNpcs.some((n) => n.name === 'เจ้าหน้าที่การรถไฟ' && n.role === 'teleporter'));
  assert.ok((byMap.get('volcano') ?? []).some((n) => n.name === 'ช่างทำอุปกรณ์' && n.role === 'blacksmith'));
  assert.ok((byMap.get('meadow') ?? []).some((n) => n.name === 'สมาชิกสมาคมนักล่า'));
  assert.ok((byMap.get('boss_sanctum') ?? []).some((n) => n.name === 'โจนส์ นักล่าสมบัติปลดเกษียณ'));

  // Sub-maps & town systems match authentic Asura Online NPC roles
  assert.equal(NPCS.find((n) => n.mapId === 'southern_fort_weapon_shop' && n.name === 'สตอรี่')?.role, 'blacksmith');
  assert.equal(NPCS.find((n) => n.mapId === 'southern_fort_costume_shop' && n.name === 'คาริน่า')?.role, 'stylist');
  assert.equal(NPCS.find((n) => n.mapId === 'southern_shire_town' && n.name === 'ไชรี่')?.role, 'blacksmith');
  assert.ok(NPCS.some((n) => n.name.startsWith('ตู้หยอดเหรียญ') && n.role === 'gacha'));
  assert.ok(NPCS.some((n) => n.name.startsWith('ตู้แลก') && n.role === 'exchange'));

  // jaturakon_temple_field05 rebirth altar uses real แท่นพิธีกรรม spot without duplicate podium
  const jatuNpcs = byMap.get('jaturakon_temple_field05') ?? [];
  const shadow = jatuNpcs.find((n) => n.id === 'npc_shadow_rebirth');
  assert.ok(shadow && shadow.role === 'rebirth');
  assert.equal(jatuNpcs.filter((n) => n.name === 'แท่นพิธีกรรม').length, 0);
});

test('basic attack weapon VFX, element tinting, and 22-job Asura skill VFX styles stay aligned', () => {
  assert.equal(getBasicAttackVfxStyle('sword'), 'slash');
  assert.equal(getBasicAttackVfxStyle('greatsword'), 'axe_cleave');
  assert.equal(getBasicAttackVfxStyle('axe'), 'axe_cleave');
  assert.equal(getBasicAttackVfxStyle('dagger'), 'dagger_flurry');
  assert.equal(getBasicAttackVfxStyle('knuckle'), 'punch_combo');
  assert.equal(getBasicAttackVfxStyle('spear'), 'spear_thrust');
  assert.equal(getBasicAttackVfxStyle('mace'), 'mace_smite');
  assert.equal(getBasicAttackVfxStyle('whip'), 'whip_lash');
  assert.equal(getBasicAttackVfxStyle('bow'), 'arrow_shot');
  assert.equal(getBasicAttackVfxStyle('gun'), 'bullet_shot');
  assert.equal(getBasicAttackVfxStyle('staff'), 'magic_bolt');
  assert.equal(getBasicAttackVfxStyle('orb'), 'magic_bolt');
  assert.equal(getBasicAttackVfxStyle('sword', 'wizard'), 'magic_bolt');

  assert.equal(getElementAccentColor('ธาตุไฟ', '#ffffff'), '#f97316');
  assert.equal(getElementAccentColor('ธาตุน้ำ', '#ffffff'), '#38bdf8');
  assert.equal(getElementAccentColor('ธาตุลม', '#ffffff'), '#4ade80');
  assert.equal(getElementAccentColor('ธาตุดิน', '#ffffff'), '#d97706');
  assert.equal(getElementAccentColor('ธาตุแสง', '#ffffff'), '#fde047');
  assert.equal(getElementAccentColor('ธาตุมืด', '#ffffff'), '#a855f7');
  assert.equal(getElementAccentColor('ปกติ', '#ffffff'), '#ffffff');

  const validVfxStyles = new Set([
    'slash',
    'axe_cleave',
    'dagger_flurry',
    'cross_slash',
    'whirlwind',
    'whip_lash',
    'mace_smite',
    'spear_thrust',
    'punch_combo',
    'dash_strike',
    'arrow_shot',
    'bullet_shot',
    'arrow_rain',
    'shuriken_storm',
    'rock_throw',
    'magic_bolt',
    'magic_arrow',
    'fire_pillar',
    'meteor',
    'ice_frost',
    'lightning',
    'earth_quake',
    'holy_beam',
    'holy_cross',
    'sun_flare',
    'dark_void',
    'dark_rain',
    'poison_smoke',
    'coin_toss',
    'spirit_nova',
    'buff_speed',
    'buff_aspd',
    'buff_berserk',
    'buff_guard',
    'buff_magic_shield',
    'buff_stealth',
    'buff_precision',
    'buff_rally',
    'buff_holy',
    'buff_fountain',
    'heal_light',
  ]);
  const verifiedAuraEffects = new Set(
    FASHION_AURAS.map((a) => String(a.id).replace(/^aura_\d+_/, '')),
  );
  const localEffectsDir = path.resolve(process.cwd(), 'src', 'server', 'effects_dat');
  if (fs.existsSync(localEffectsDir)) {
    for (const file of fs.readdirSync(localEffectsDir)) {
      if (file.endsWith('.dat')) {
        verifiedAuraEffects.add(file.slice(0, -4));
      }
    }
  }

  let skillsWithAsuraOverlay = 0;
  for (const jobId of JOB_ORDER) {
    const job = JOBS[jobId];
    for (const sk of job.skills) {
      assert.ok(
        sk.vfxStyle && validVfxStyles.has(sk.vfxStyle),
        `Invalid vfxStyle on ${jobId}/${sk.id}: ${String(sk.vfxStyle)}`,
      );
      if (sk.asuraEffectName) {
        skillsWithAsuraOverlay += 1;
        assert.ok(
          verifiedAuraEffects.has(sk.asuraEffectName),
          `Unverified asuraEffectName on ${jobId}/${sk.id}: ${sk.asuraEffectName}`,
        );
      }
    }
  }
  assert.ok(skillsWithAsuraOverlay >= 108, `Expected >=108 skills with Asura effect overlay, got ${skillsWithAsuraOverlay}`);

  const weaponKinds: WeaponVisualKind[] = [
    'sword',
    'greatsword',
    'axe',
    'spear',
    'dagger',
    'knuckle',
    'mace',
    'whip',
    'bow',
    'gun',
    'staff',
    'orb',
  ];
  for (const kind of weaponKinds) {
    const baseEffect = getBasicAttackAsuraEffect(kind);
    assert.ok(
      fs.existsSync(path.join(localEffectsDir, `${baseEffect}.dat`)),
      `Missing .dat effect for basic weapon kind ${kind}: ${baseEffect}`,
    );
    for (const jobId of JOB_ORDER) {
      const jobEffect = getBasicAttackAsuraEffect(kind, jobId);
      assert.ok(
        fs.existsSync(path.join(localEffectsDir, `${jobEffect}.dat`)),
        `Missing .dat effect for ${jobId}/${kind}: ${jobEffect}`,
      );
    }
  }
  assert.equal(getBasicAttackAsuraEffect('gun', 'centurion'), 'centurion_continuous_shot');
});

test('per-NPC specialization resolves authentic Asura Online functions, valid shop items, and valid warp routes', () => {
  const byMap = new Map<string, typeof NPCS>();
  for (const n of NPCS) {
    const arr = byMap.get(n.mapId) ?? [];
    arr.push(n);
    byMap.set(n.mapId, arr);
  }

  // Every NPC produces a valid specialization with valid shop items & warp routes
  const kindsSeen = new Set<string>();
  for (const npc of NPCS) {
    const spec = resolveNpcProfile(npc);
    assert.ok(spec.kind, `Missing kind for ${npc.id}`);
    assert.ok(spec.badgeLabel.length > 0, `Missing badgeLabel for ${npc.id}`);
    assert.ok(spec.serviceSummary.length > 0, `Missing serviceSummary for ${npc.id}`);
    kindsSeen.add(spec.kind);

    if (spec.shopItemIds) {
      assert.ok(spec.shopItemIds.length > 0, `Empty shopItemIds for ${npc.id}`);
      for (const itemId of spec.shopItemIds) {
        const def = getItemDef(itemId);
        assert.ok(def, `Unknown shop item ${itemId} on NPC ${npc.id} (${npc.name})`);
        assert.ok(resolveItemSpriteRect(itemId, def.wikiId), `Missing sprite for shop item ${itemId}`);
        assert.ok(def.buyPrice > def.sellPrice && def.sellPrice > 0, `Invalid buy/sell price for ${itemId}`);
      }
    }
    if (spec.warpRoutes) {
      assert.ok(spec.warpRoutes.length > 0, `Empty warpRoutes for ${npc.id}`);
      for (const route of spec.warpRoutes) {
        assert.ok(MAPS[route.mapId], `Unknown warp map ${route.mapId} on NPC ${npc.id} (${npc.name})`);
      }
    }
  }

  // Ensure World Boss drops & Soul Shop exclusives are not sold in Billa NPC shops
  for (const forbidden of [
    'wp_kaiser_flame',
    'wp_glacier_spear',
    'wp_dullahan_bow',
    'wp_jack_rifle',
    'wp_icy_staff',
    'arm_diamond_plate',
    'arm_shadow_garb',
    'acc_dragon_crown',
    'wiki_1000',
    'wiki_1001',
    'wiki_1002',
    'wiki_1003',
    'wiki_1004',
  ]) {
    assert.equal(ALL_NPC_SHOP_ITEM_IDS.has(forbidden), false, `Forbidden item ${forbidden} leaked into NPC shop`);
  }

  // Verify diverse specializations are actively triggered across the world
  assert.ok(kindsSeen.size >= 25, `Expected >= 25 distinct NPC specializations, got ${kindsSeen.size}`);

  // Specific iconic Asura Online NPC checks
  const townNpcs = byMap.get('town') ?? [];
  const tollus = townNpcs.find((n) => n.name === 'โตลัส');
  assert.ok(tollus);
  assert.equal(resolveNpcProfile(tollus).kind, 'storage_tollus');
  assert.ok((resolveNpcProfile(tollus).shopItemIds?.length ?? 0) > 0);

  const buffy = townNpcs.find((n) => n.name === 'บัฟฟี่ (เผ่ามนุษย์)');
  assert.ok(buffy);
  assert.equal(resolveNpcProfile(buffy).kind, 'buffy');
  assert.equal(BUFFY_BLESSINGS.length, 4);

  const trainNpc = townNpcs.find((n) => n.name === 'เจ้าหน้าที่การรถไฟ');
  assert.ok(trainNpc);
  assert.equal(resolveNpcProfile(trainNpc).kind, 'teleporter_train');

  const arenaNpc = townNpcs.find((n) => n.name === 'เจ้าหน้าที่ประจำแบทเทิลอารีน่า');
  assert.ok(arenaNpc);
  assert.equal(resolveNpcProfile(arenaNpc).kind, 'mayor_arena');

  const clinicNpc = NPCS.find((n) => n.role === 'healer' && (n.name.includes('หมอ') || n.name.includes('แพทย์')));
  if (clinicNpc) {
    const clinicSpec = resolveNpcProfile(clinicNpc);
    assert.equal(clinicSpec.kind, 'healer_clinic');
    assert.equal(clinicSpec.canBindRespawn, true);
  }

  const junkNpc = NPCS.find((n) => n.role === 'shop' && n.name.includes('พ่อค้าของเก่า'));
  if (junkNpc) {
    const junkSpec = resolveNpcProfile(junkNpc);
    assert.equal(junkSpec.kind, 'shop_junk');
    assert.equal(junkSpec.junkSellBonusPct, 15);
    assert.equal(junkSpec.allowBulkMaterialSell, true);
  }

  const gordonNpc = NPCS.find((n) => n.name.includes('กอร์ดอน'));
  if (gordonNpc) {
    assert.equal(resolveNpcProfile(gordonNpc).kind, 'quest_gordon');
  }

  const luluNpc = NPCS.find((n) => n.name.includes('ลูลู่'));
  if (luluNpc) {
    assert.equal(resolveNpcProfile(luluNpc).kind, 'quest_fortune');
  }

  const academyDear = NPCS.find((n) => n.name.includes('อะคาเดมี') && n.name.includes('เดียร์'));
  assert.ok(academyDear, 'Expected เจ้าหน้าที่ อะคาเดมี เดียร์ in NPCS');
  const dearSpec = resolveNpcProfile(academyDear);
  assert.equal(dearSpec.kind, 'quest_academy');
  assert.equal(dearSpec.canBindRespawn, true);
  assert.equal(dearSpec.allowGiftWrap, true);

  for (const n of NPCS.filter((x) => x.name.includes('อะคาเดมี') || x.name.includes('เหมยกุ้ยซาน') || x.name.includes('อควาเมทีส'))) {
    const sp = resolveNpcProfile(n);
    assert.equal(sp.kind, 'quest_academy', `Expected quest_academy for ${n.mapId}/${n.name}`);
    assert.equal(sp.canBindRespawn, true, `Expected canBindRespawn for ${n.mapId}/${n.name}`);
    assert.equal(sp.allowGiftWrap, true, `Expected allowGiftWrap for ${n.mapId}/${n.name}`);
  }
  const giftBoxDef = getItemDef(GIFT_WRAP_BOX_ITEM_ID);
  assert.ok(giftBoxDef && giftBoxDef.wikiId === 31073, 'Gift wrap box item should resolve to wiki_31073');

  for (const n of NPCS.filter((x) => x.name.includes('น้องตั๊ก'))) {
    assert.equal(n.role, 'shop', `Expected shop role for ${n.mapId}/${n.name}`);
    assert.equal(resolveNpcProfile(n).kind, 'shop_pet');
  }

  for (const n of NPCS.filter((x) => x.name.includes('ช้างขนส่ง') || x.name.includes('อูฐเดินทาง'))) {
    assert.equal(n.role, 'teleporter', `Expected teleporter role for ${n.mapId}/${n.name}`);
    assert.equal(resolveNpcProfile(n).kind, 'teleporter_caravan');
  }

  for (const n of NPCS.filter(
    (x) =>
      x.name.includes('หัวหน้าสมาคม') ||
      x.name.includes('ตัวแทนสมาคม') ||
      x.name.includes('คนทรง') ||
      x.name === 'สัสดี',
  )) {
    assert.equal(n.role, 'jobmaster', `Expected jobmaster role for ${n.mapId}/${n.name}`);
    assert.equal(resolveNpcProfile(n).kind, 'jobmaster_specialized');
  }

  const parvelNpc = NPCS.find((n) => n.name.includes('พาเวลล์'));
  if (parvelNpc) {
    assert.equal(resolveNpcProfile(parvelNpc).kind, 'exchange_parvel');
    assert.equal(resolveNpcProfile(parvelNpc).exchangeGroup, 'debium');
  }

  const marvelNpc = NPCS.find((n) => n.name.includes('มาเวลล์'));
  if (marvelNpc) {
    assert.equal(resolveNpcProfile(marvelNpc).kind, 'exchange_marvel');
    assert.equal(resolveNpcProfile(marvelNpc).exchangeGroup, 'gem');
  }

  // All static train, ship, caravan, and academy recommendation maps exist
  for (const r of [...ASURA_TRAIN_ROUTES, ...ASURA_UNDERGROUND_TRAIN_ROUTES, ...ASURA_SHIP_ROUTES, ...ASURA_CARAVAN_ROUTES]) {
    assert.ok(MAPS[r.mapId], `Invalid static route mapId: ${r.mapId}`);
  }
  for (const rec of ACADEMY_TRAINING_RECOMMENDATIONS) {
    assert.ok(MAPS[rec.mapId], `Invalid academy recommendation mapId: ${rec.mapId}`);
  }

  // Regression checks for previously misclassified Wiki NPCs
  const johnMerchant = NPCS.find((n) => n.mapId === 'death_valley_field04' && n.name === 'พ่อค้าเร่ร่อน จอห์น');
  assert.ok(johnMerchant);
  assert.equal(johnMerchant.role, 'shop');
  assert.equal(resolveNpcProfile(johnMerchant).kind, 'shop_general');

  const desertMerchant = NPCS.find((n) => n.mapId === 'asura_desert_town' && n.name === 'พ่อค้า');
  assert.ok(desertMerchant);
  assert.equal(desertMerchant.role, 'shop');
  assert.equal(resolveNpcProfile(desertMerchant).kind, 'shop_general');

  const nanaTailor = NPCS.find((n) => n.mapId === 'southern_fort_market' && n.name === 'นานา');
  assert.ok(nanaTailor);
  assert.equal(nanaTailor.role, 'crafter');
  assert.equal(resolveNpcProfile(nanaTailor).focusProfId, 9040);

  const chefHousekeeper = NPCS.find((n) => n.mapId === 'southern_fort_town_hall' && n.name === 'แม่บ้าน');
  assert.ok(chefHousekeeper);
  assert.equal(chefHousekeeper.role, 'crafter');
  assert.equal(resolveNpcProfile(chefHousekeeper).focusProfId, 9020);

  const duckRanger = NPCS.find((n) => n.mapId === 'red_cliff_town' && n.name === 'ลูกเป็ด');
  assert.ok(duckRanger);
  assert.equal(duckRanger.role, 'jobmaster');

  const sallyCaster = NPCS.find((n) => n.mapId === 'red_cliff_town' && n.name === 'แซลลี่');
  assert.ok(sallyCaster);
  assert.equal(sallyCaster.role, 'jobmaster');

  const frostMaster = NPCS.find((n) => n.mapId === 'southern_fort_field03' && n.name.startsWith('ฟรอสต์'));
  assert.ok(frostMaster);
  assert.equal(frostMaster.role, 'jobmaster');

  const crabSeller = NPCS.find((n) => n.mapId === 'red_cliff_town' && n.name === 'คนขายปู');
  assert.ok(crabSeller);
  assert.equal(crabSeller.role, 'shop');
  assert.equal(resolveNpcProfile(crabSeller).kind, 'shop_sea');

  const lalaFruit = NPCS.find((n) => n.mapId === 'southern_fort_market' && n.name.includes('ลาล่า'));
  assert.ok(lalaFruit);
  assert.equal(resolveNpcProfile(lalaFruit).kind, 'shop_fruit');

  const orbMountBooth = NPCS.find((n) => n.mapId === 'thaitania_wat' && n.name === 'ตู้แลกสัตว์ขี่ด้วยลูกแก้ว');
  assert.ok(orbMountBooth);
  assert.notEqual(resolveNpcProfile(orbMountBooth).exchangeGroup, 'rebirth');

  const nangNoppamas = NPCS.find((n) => n.mapId === 'southern_shire_town' && n.name === 'นางนพมาศ');
  assert.ok(nangNoppamas);
  assert.notEqual(resolveNpcProfile(nangNoppamas).kind, 'quest_academy');

  const dungeonGearSmith = NPCS.find((n) => n.mapId === 'ice_cave_field02' && n.name === 'ช่างทำอุปกรณ์');
  assert.ok(dungeonGearSmith);
  assert.equal(dungeonGearSmith.role, 'blacksmith');
  assert.equal(resolveNpcProfile(dungeonGearSmith).kind, 'blacksmith_upgrade');
});

test('Asura Soul Shop catalog resolves every offer item, sprite, and category', () => {
  assert.equal(SOUL_SHOP_CATEGORIES.length, 7);
  assert.ok(PREMIUM_SHOP_ITEMS.length >= 35);
  for (const cat of SOUL_SHOP_CATEGORIES) {
    const items = PREMIUM_SHOP_ITEMS.filter((o) =>
      cat.id === 'hot' ? o.category === 'hot' || SOUL_SHOP_HOT_IDS.has(o.id) : o.category === cat.id,
    );
    assert.ok(items.length > 0, `Category ${cat.id} should not be empty`);
  }
  for (const offer of PREMIUM_SHOP_ITEMS) {
    assert.ok(offer.price > 0, `Invalid price on ${offer.id}`);
    assert.ok(offer.qty > 0, `Invalid qty on ${offer.id}`);
    if (offer.itemId !== '__gems_100__') {
      const def = getItemDef(offer.itemId);
      assert.ok(def, `Missing itemDef for Soul Shop offer ${offer.id}: ${offer.itemId}`);
      const sprite = resolveItemSpriteRect(offer.itemId, def.wikiId);
      assert.ok(sprite, `Missing sprite rect for Soul Shop offer ${offer.id}: ${offer.itemId}`);
    }
  }
  assert.equal(resolveWikiItemDef('wiki_1108')?.category, 'scroll');
  assert.equal(resolveWikiItemDef('wiki_1204')?.category, 'scroll');
  assert.equal(resolveWikiItemDef('wiki_1093')?.category, 'consumable');
});

test('ServerDatabase ban, unban, and character lookup behave safely', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'asurin-ban-test-'));
  const dbPath = path.join(tmpDir, 'db.json');
  try {
    const db = new ServerDatabase(dbPath);
    const p1 = createStarterPlayer('plr_1', 'BadPlayer', 'warrior');
    p1.accountKey = 'acc_bad_123';
    db.saveCharacter(p1, true);

    const foundByName = db.findCharacterByName('badplayer');
    assert.equal(foundByName?.accountKey, 'acc_bad_123');

    db.banAccount('acc_bad_123', 'BadPlayer', 'ใช้คำไม่สุภาพ', 'GM_Tester', true);
    assert.ok(db.isBanned('acc_bad_123', 'AnyName'));
    assert.ok(db.isBanned('other_acc', 'BadPlayer'));
    assert.equal(db.isBanned('acc_clean_999', 'GoodPlayer'), null);

    // Fallback 'default' account key must isolate by player name
    db.banAccount('default', 'TrollUser', 'ก่อกวน', 'GM_Tester', true);
    assert.ok(db.isBanned('default', 'TrollUser'));
    assert.equal(db.isBanned('default', 'InnocentUser'), null);

    const reloaded = new ServerDatabase(dbPath);
    assert.equal(reloaded.listBans().length, 2);
    const unbanned = reloaded.unbanAccount('BadPlayer', true);
    assert.equal(unbanned?.playerName, 'BadPlayer');
    assert.equal(reloaded.isBanned('acc_bad_123', 'BadPlayer'), null);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Asura Online equipment enforces authentic minLevel, allowedClasses, and subtype stat/price scaling', () => {
  // Starter weapons remain equippable at Lv.1 by their starter classes
  assert.equal(canEquipItemForJob(ITEMS.wp_iron_sword, 'cadet', 0, 1), true);
  assert.equal(canEquipItemForJob(ITEMS.wp_oak_staff, 'caster', 0, 1), true);
  assert.equal(canEquipItemForJob(ITEMS.wp_hunter_bow, 'ranger', 0, 1), true);
  assert.equal(canEquipItemForJob(ITEMS.arm_traveler, 'cadet', 0, 1), true);

  // T2 & Boss gear enforce both minLevel and authentic job restrictions
  assert.equal(canEquipItemForJob(ITEMS.wp_asura_knuckle, 'champion', 0, 40), false);
  assert.equal(canEquipItemForJob(ITEMS.wp_asura_knuckle, 'champion', 0, 41), true);
  assert.equal(canEquipItemForJob(ITEMS.wp_asura_knuckle, 'assassin', 0, 99), false);

  assert.equal(canEquipItemForJob(ITEMS.wp_imperial_rifle, 'centurion', 0, 41), true);
  assert.equal(canEquipItemForJob(ITEMS.wp_imperial_rifle, 'sharpshooter', 0, 99), false);

  assert.equal(canEquipItemForJob(ITEMS.wp_icy_staff, 'wizard', 0, 79), false);
  assert.equal(canEquipItemForJob(ITEMS.wp_icy_staff, 'wizard', 0, 80), true);
  assert.equal(canEquipItemForJob(ITEMS.wp_icy_staff, 'berserker', 0, 99), false);

  // Subtype stat differentiation: greatsword > dagger per-hit ATK at same Lv, body armor > cape DEF at same Lv
  const greatsword = resolveWikiItemDef('wiki_50702')!; // ไฮแลนเดอร์ Lv.40
  const rifle = resolveWikiItemDef('wiki_50904')!; // ปืนไรเฟิลฝึกหัด Lv.40
  const bodyArmor = resolveWikiItemDef('wiki_43806')!; // เกราะลงอาคม Lv.30
  const cape = resolveWikiItemDef('wiki_43204')!; // ผ้าคลุมพรานท่องป่า Lv.10
  assert.ok(greatsword && rifle && bodyArmor && cape);
  assert.ok((greatsword.atkBonus ?? 0) > (rifle.atkBonus ?? 0));
  assert.ok((bodyArmor.defBonus ?? 0) > (cape.defBonus ?? 0));
  assert.equal(canEquipItemForJob(rifle, 'centurion', 0, 40), true);
  assert.equal(canEquipItemForJob(rifle, 'ranger', 0, 40), false);

  // Every wiki weapon/armor/accessory resolves cleanly with non-empty allowedClasses (or all jobs) and valid stats
  for (const w of WIKI_ITEMS) {
    if (w.category !== 'อาวุธ' && w.category !== 'เกราะ' && w.category !== 'เครื่องประดับ') continue;
    const def = resolveWikiItemDef(`wiki_${w.id}`);
    assert.ok(def, `Failed to resolve wiki_${w.id}`);
    assert.ok((def.minLevel ?? 0) >= 1 && (def.minLevel ?? 0) <= 99, `Invalid minLevel on wiki_${w.id}`);
    assert.ok(def.buyPrice > def.sellPrice && def.sellPrice > 0, `Invalid price on wiki_${w.id}`);
    if (def.allowedClasses) {
      assert.ok(def.allowedClasses.length > 0, `Empty allowedClasses on wiki_${w.id}`);
    }
  }
});

test('Class 3 awakening, 15 T2 dye configs, passive skill trees, cast time scaling, 2-page hotbar, and .dat effects work end-to-end', () => {
  const t2Jobs = JOB_ORDER.filter((id) => JOBS[id].tier === 'T2');
  assert.equal(t2Jobs.length, 15);
  const effectsDir = path.join(process.cwd(), 'src', 'server', 'effects_dat');

  // Every T2 job has a Class 3 config with >= 3 dye options and >= 3 C3 active skills
  for (const jobId of t2Jobs) {
    const cfg = C3_JOB_CONFIGS[jobId];
    assert.ok(cfg, `Missing C3 config for T2 job ${jobId}`);
    assert.equal(cfg.minLevel, C3_MIN_LEVEL);
    assert.equal(cfg.costGold, C3_AWAKEN_COST_GOLD);
    assert.ok(cfg.dyeOptions.length >= 3, `Expected >= 3 dye options for ${jobId}`);
    const c3Skills = getJobActiveSkills(jobId).filter((s) => s.isC3);
    assert.equal(c3Skills.length, 3, `Expected 3 C3 active skills for ${jobId}`);
  }

  // Every one of the 22 jobs has passives and valid .dat effect files for every active skill
  for (const jobId of JOB_ORDER) {
    const passives = PASSIVE_SKILLS_BY_JOB[jobId] ?? [];
    assert.ok(passives.length >= 3, `Expected >= 3 passives for ${jobId}`);
    const activeSkills = getJobActiveSkills(jobId);
    assert.ok(activeSkills.length >= 5, `Expected >= 5 active skills for ${jobId}`);
    for (const sk of activeSkills) {
      assert.ok(sk.asuraEffectName, `Missing asuraEffectName on ${jobId}/${sk.id}`);
      const datFile = path.join(effectsDir, `${sk.asuraEffectName}.dat`);
      assert.ok(fs.existsSync(datFile), `Missing .dat effect file for ${jobId}/${sk.id}: ${datFile}`);
    }
  }

  // C3 awakening gate checks level, gold, T2 job, and stat scaling
  const wiz = createStarterPlayer('c3_wiz', 'มหาเวท', 'wizard');
  wiz.level = 69;
  wiz.gold = 50000;
  assert.equal(canAwakenC3(wiz, 'wizard').ok, false);
  wiz.level = 70;
  wiz.gold = 1000;
  assert.equal(canAwakenC3(wiz, 'wizard').ok, false);
  wiz.gold = C3_AWAKEN_COST_GOLD;
  assert.equal(canAwakenC3(wiz, 'wizard').ok, true);

  const preC3Derived = calculateDerivedStats(
    wiz.baseStats,
    wiz.level,
    wiz.equipped,
    'wizard',
    false,
    [],
    wiz.race,
    wiz.fashion,
    null,
    0,
    wiz.skillLevels,
    wiz.c3UnlockedJobs,
  );
  wiz.c3UnlockedJobs = ['wizard'];
  const postC3Derived = calculateDerivedStats(
    wiz.baseStats,
    wiz.level,
    wiz.equipped,
    'wizard',
    false,
    [],
    wiz.race,
    wiz.fashion,
    null,
    0,
    wiz.skillLevels,
    wiz.c3UnlockedJobs,
  );
  assert.ok(postC3Derived.maxHp > preC3Derived.maxHp);
  assert.ok(postC3Derived.matk > preC3Derived.matk);

  // Passive skill prerequisites & cast time reduction
  const wizPassives = getJobPassiveSkills('wizard');
  const wizC3Passive = wizPassives.find((p) => p.isC3);
  assert.ok(wizC3Passive);
  wiz.skillPoints = 10;
  wiz.c3UnlockedJobs = [];
  assert.equal(canUpgradeSkill(wiz, wizC3Passive.id).ok, false);
  wiz.c3UnlockedJobs = ['wizard'];
  if (wizC3Passive.prereqSkillId) {
    assert.equal(canUpgradeSkill(wiz, wizC3Passive.id).ok, false);
    wiz.skillLevels = wiz.skillLevels ?? {};
    wiz.skillLevels[wizC3Passive.prereqSkillId] = wizC3Passive.prereqLevel ?? 2;
  }
  assert.equal(canUpgradeSkill(wiz, wizC3Passive.id).ok, true);

  // Cast time speeds up with DEX + castSpeedPct
  const slowCast = getEffectiveCastTimeMs(1400, 5, 0);
  const fastCast = getEffectiveCastTimeMs(1400, 80, 25);
  assert.equal(slowCast, 1400);
  assert.ok(fastCast < slowCast && fastCast >= 250);

  // 2-page hotbar and findJobSkillById
  const p2 = createDefaultHotbarPage2('wizard');
  assert.equal(p2.length, 8);
  assert.ok(p2[0]?.kind === 'skill');
  assert.ok(findJobSkillById('wizard', p2[0]!.refId));
  assert.equal(getEffectiveSkillLevel('wizard', 'wiz_c3_meteor_gravity', wiz.skillLevels), 0);
  assert.ok(getBuffProfileLabel('time_stop').length > 0);
  assert.ok(getBuffProfileLabel('c3_overdrive').length > 0);
});

test('10 equipment slots, bag weight thresholds, ammo system, 2H shield conflict, and 3-slot backward compatibility', () => {
  assert.equal(ALL_EQUIP_SLOTS.length, 10);
  assert.equal(UPGRADEABLE_EQUIP_SLOTS.length, 9);
  assert.equal(UPGRADEABLE_EQUIP_SLOTS.includes('ammo'), false);

  // Wiki 10-slot subtype resolution
  assert.equal(getItemDef('wiki_52000')?.equipSlot, 'shield');
  assert.ok((getItemDef('wiki_52000')?.blockChancePct ?? 0) > 0);
  assert.equal(getItemDef('wiki_1009')?.equipSlot, 'helmet');
  assert.equal(getItemDef('wiki_43200')?.equipSlot, 'cloak');
  assert.equal(getItemDef('wiki_43100')?.equipSlot, 'shoes');
  assert.ok((getItemDef('wiki_43100')?.moveSpeedBonus ?? 0) > 0);
  assert.equal(getItemDef('wiki_1014')?.equipSlot, 'mask');

  // Ammo items separated from 'โล่' into 'ammo'
  const arrow = getItemDef('wiki_50590');
  const fireArrow = getItemDef('wiki_29029');
  const bolt = getItemDef('wiki_50594');
  const rifleBullet = getItemDef('wiki_50990');
  const pistolBullet = getItemDef('wiki_50992');
  const shuriken = getItemDef('wiki_29005');
  const ammoPack = getItemDef('wiki_40508');
  assert.equal(arrow?.category, 'ammo');
  assert.equal(arrow?.equipSlot, 'ammo');
  assert.equal(arrow?.ammoKind, 'arrow');
  assert.equal(getItemUnitWeight('wiki_50590'), 0.1);
  assert.equal(fireArrow?.element, 'ธาตุไฟ');
  assert.equal(bolt?.ammoKind, 'bolt');
  assert.equal(rifleBullet?.ammoKind, 'rifle_bullet');
  assert.equal(pistolBullet?.ammoKind, 'pistol_bullet');
  assert.equal(shuriken?.ammoKind, 'shuriken');
  assert.equal(ammoPack?.isAmmoPack, true);

  // Starter ranged job receives matching ammo equipped
  const ranger = createStarterPlayer('rng_1', 'พรานธนู', 'ranger');
  assert.ok(ranger.equipped.weapon);
  assert.equal(getRequiredAmmoKind(ranger.equipped.weapon?.itemId), 'arrow');
  assert.ok(ranger.equipped.ammo && ranger.equipped.ammo.quantity >= 200);
  assert.ok(getEquippedAmmoAtkBonus(ranger) > 0);

  // Elemental ammo overrides normal weapon element
  ranger.activeElement = 'ปกติ';
  ranger.equipped.ammo = { uid: 'a_fire', itemId: 'wiki_29029', quantity: 50, plusLevel: 0 };
  assert.equal(getEffectiveAttackElement(ranger), 'ธาตุไฟ');
  ranger.activeElement = 'ธาตุน้ำ';
  assert.equal(getEffectiveAttackElement(ranger), 'ธาตุน้ำ');

  // 2-Handed weapon vs shield conflict detection
  const twoHandBow = getItemDef('wp_hunter_bow')!;
  const shieldDef = getItemDef('wiki_52000')!;
  assert.equal(twoHandBow.isTwoHanded, true);
  assert.equal(
    getWeaponTwoHandedConflict({ weapon: null, shield: { uid: 'sh1', itemId: 'wiki_52000', quantity: 1, plusLevel: 0 }, armor: null, accessory: null }, twoHandBow),
    'shield',
  );
  assert.equal(
    getWeaponTwoHandedConflict({ weapon: { uid: 'w1', itemId: 'wp_hunter_bow', quantity: 1, plusLevel: 0 }, armor: null, accessory: null }, shieldDef),
    'weapon',
  );

  // Bag weight & pet carry weight wiring + 50% / 90% / 100% thresholds
  const mule = createStarterPlayer('w_test', 'แบกของ', 'fighter');
  mule.inventory = [];
  mule.equipped = { weapon: null, armor: null, accessory: null }; // Legacy 3-slot shape compatibility
  const eqLegacy = getEquipmentStatTotals(mule.equipped);
  assert.equal(eqLegacy.atk, 0);
  const derivedLegacy = calculateDerivedStats(mule.baseStats, mule.level, mule.equipped, mule.classId);
  assert.ok(derivedLegacy.maxHp > 0);

  const baseMaxW = calculateMaxWeight(mule.baseStats, mule.level, null, 0);
  const petMaxW = calculateMaxWeight(
    mule.baseStats,
    mule.level,
    { petId: 9001, name: 'ผอบแบกของ', line: 'ผอบ', imgUrl: '', level: 21, exp: 0, hunger: 100, controlMode: 'assist', skills: [9403] },
    1,
  );
  assert.equal(petMaxW, baseMaxW + 250 + 60);

  // Test weight thresholds using heavy ammo packs (weight 25 each)
  const w0 = getWeightStatus(mule);
  assert.equal(w0.stopRegen50, false);
  assert.equal(w0.heavyPenalty90, false);
  assert.equal(w0.overMax100, false);
  assert.equal(w0.speedMult, 1);

  const neededFor60 = Math.ceil((w0.maxWeight * 0.6) / 25);
  mule.inventory = [{ uid: 'pack1', itemId: 'wiki_40508', quantity: neededFor60, plusLevel: 0 }];
  const w50 = getWeightStatus(mule);
  assert.equal(w50.stopRegen50, true);
  assert.equal(w50.heavyPenalty90, false);

  const neededFor95 = Math.ceil((w0.maxWeight * 0.95) / 25);
  mule.inventory = [{ uid: 'pack2', itemId: 'wiki_40508', quantity: neededFor95, plusLevel: 0 }];
  const w90 = getWeightStatus(mule);
  assert.equal(w90.stopRegen50, true);
  assert.equal(w90.heavyPenalty90, true);
  assert.equal(w90.speedMult, 0.5);

  const neededFor105 = Math.ceil((w0.maxWeight * 1.05) / 25);
  mule.inventory = [{ uid: 'pack3', itemId: 'wiki_40508', quantity: neededFor105, plusLevel: 0 }];
  const w100 = getWeightStatus(mule);
  assert.equal(w100.overMax100, true);
  assert.equal(w100.speedMult, 0.35);
});

test('Asura authentic 8-element heal, 7-color Debium mechanics, stat caps (ASPD 216 / Cast 50%), and Simulator Audit pass', () => {
  // 1. Same-element natural attack heals target instead of dealing damage
  const healDmg = calculateDamage({
    atkPower: 250,
    targetDef: 20,
    attackerHit: 140,
    targetFlee: 20,
    critChance: 0.5,
    attackerElement: 'ธาตุน้ำ',
    targetElement: 'ธาตุน้ำ',
    rng: () => 0.1,
  });
  assert.equal(healDmg.elementRelation, 'heal');
  assert.equal(healDmg.damage, 0);
  assert.ok(healDmg.healTargetAmount > 0);

  // 2. All 7 Debium colors modify distinct derived stats
  const simPlayer = createStarterPlayer('deb_1', 'ดีเบียม', 'wizard');
  simPlayer.equipped.weapon!.plusLevel = 10;
  simPlayer.equipped.weapon!.debiumColor = 'purple';
  const purpleDerived = calculateDerivedStats(
    simPlayer.baseStats,
    50,
    simPlayer.equipped,
    'wizard',
  );
  assert.ok((purpleDerived.castSpeedPct ?? 0) >= 12);
  assert.ok((purpleDerived.mpRegenBonus ?? 0) >= 20);

  simPlayer.equipped.weapon!.debiumColor = 'orange';
  const orangeDerived = calculateDerivedStats(
    simPlayer.baseStats,
    50,
    simPlayer.equipped,
    'wizard',
  );
  assert.ok((orangeDerived.blockChancePct ?? 0) >= 11);
  assert.ok((orangeDerived.critResistPct ?? 0) >= 15);

  // 3. ASPD <= 216 and Cast Speed Reduction <= 50% caps
  const cappedDerived = calculateDerivedStats(
    { str: 50, agi: 180, vit: 50, int: 140, dex: 180, luk: 140 },
    99,
    simPlayer.equipped,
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
  assert.ok((cappedDerived.aspdScore ?? 0) <= 216);
  assert.ok((cappedDerived.castSpeedPct ?? 0) <= 50);
  assert.equal(getEffectiveCastTimeMs(2000, 180, 99), 1000);

  // 4. Simulator deterministic run + same-element heal detection + System Audit pass
  const simWin = simulateCombatEncounter({
    jobId: 'berserker',
    level: 50,
    baseStats: { str: 65, agi: 35, vit: 35, int: 10, dex: 30, luk: 20 },
    weaponPlus: 8,
    weaponDebiumColor: 'red',
    weaponElement: 'ปกติ',
    armorElement: 'ปกติ',
    monsterId: 'slime_green',
    seed: 777,
  });
  assert.equal(simWin.outcome, 'victory');
  assert.ok(simWin.playerDps > 0);
  assert.ok(simWin.logs.length > 0);

  const healSim = simulateCombatEncounter({
    jobId: 'wizard',
    level: 45,
    baseStats: { str: 10, agi: 20, vit: 20, int: 70, dex: 40, luk: 15 },
    weaponPlus: 6,
    weaponDebiumColor: 'purple',
    weaponElement: 'ธาตุน้ำ',
    armorElement: 'ปกติ',
    monsterId: 'slime_green',
    maxDurationSec: 15,
    seed: 777,
  });
  assert.equal(healSim.monsterElement, 'ธาตุน้ำ');
  assert.equal(healSim.sameElementHealWarning, true);
  assert.equal(healSim.totalDamageDealt, 0);

  const audit = runAsuraSystemAudit();
  assert.equal(audit.failedChecks, 0, `Audit failed: ${audit.checks.filter((c) => !c.passed).map((c) => c.title).join(', ')}`);
});

test('authentic Asura NPC scripts, contextual greetings, Shadow Rebirth 10-question quiz, and NPC ability specs work cleanly', () => {
  assert.equal(BUFFY_FREE_MAX_LEVEL, 50);
  assert.equal(GORDON_LOCKPICK_FEE_GOLD, 350);
  assert.equal(BUFFY_AUTOLOOT_BLESSING.id, 'buffy_autoloot');
  assert.equal(MARVEL_BLESSINGS.length, 3);

  // 1. 10-question Mysterious Shadow Rebirth Room Quiz
  assert.equal(REBIRTH_SHADOW_QUIZ.length, 10);
  assert.ok(REBIRTH_SHADOW_QUIZ[0].options[REBIRTH_SHADOW_QUIZ[0].correctIndex].includes('ProjectONE'));
  assert.ok(REBIRTH_SHADOW_QUIZ[1].options[REBIRTH_SHADOW_QUIZ[1].correctIndex].includes('debuz'));
  assert.ok(REBIRTH_SHADOW_QUIZ[2].options[REBIRTH_SHADOW_QUIZ[2].correctIndex].includes('ดีบัสซ์'));
  assert.ok(REBIRTH_SHADOW_QUIZ[6].options[REBIRTH_SHADOW_QUIZ[6].correctIndex].includes('จัดการวุ้น'));
  for (const q of REBIRTH_SHADOW_QUIZ) {
    assert.ok(q.prompt.length > 0);
    assert.ok(q.options.length >= 2);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
  }

  // 2. Contextual greetings & branching dialogue for key Asura Online NPCs
  const humanLv15 = createStarterPlayer('npc_p1', 'ศิษย์ใหม่', 'cadet');
  humanLv15.level = 15;
  const highLvAsura = createStarterPlayer('npc_p2', 'นักรบอสุรา', 'warlord');
  highLvAsura.level = 68;

  const keyNpcNames = [
    'บัฟฟี่',
    'กอร์ดอนนักงัด',
    'ลูลู่นักทำนาย',
    'พาเวลล์',
    'มาเวลล์',
    'เงาปริศนา',
    'เฮียโจ',
    'สการ์เล็ต',
    'ฟรอสต์',
    'สามสหายขบวนการรถไฟใต้ดินเถื่อน',
    'กัปตัน ไปป์ อาโนว์',
    'ผู้จัดการโครงการบ้านต่างมิติ',
  ];

  for (const name of keyNpcNames) {
    const sample = NPCS.find((n) => n.name.includes(name)) ?? {
      id: `mock_${name}`,
      name,
      title: name,
      role: 'quest' as const,
      mapId: 'town' as const,
      x: 100,
      y: 100,
      greeting: '',
      color: '#fbbf24',
    };
    const dLow = resolveNpcScript(sample, humanLv15);
    const dAsura = resolveNpcScript(sample, highLvAsura);
    assert.ok(dLow.greeting.length > 10, `Missing greeting for ${name}`);
    assert.ok(dLow.roleplayBio.length > 15, `Missing roleplayBio for ${name}`);
    assert.ok(dLow.signatureQuote.length > 5, `Missing signatureQuote for ${name}`);
    assert.ok(dLow.branches.length >= 1, `Missing dialogue branches for ${name}`);
    assert.ok(dAsura.greeting.length > 10, `Missing Asura/high-level greeting for ${name}`);
  }

  // Check Buffy switches greeting for high level vs beginner, and Asura race gets Asura greeting
  const buffyNpc = NPCS.find((n) => n.name.includes('บัฟฟี่'))!;
  assert.ok(buffyNpc);
  const buffyLow = resolveNpcScript(buffyNpc, humanLv15);
  const buffyHigh = resolveNpcScript(buffyNpc, highLvAsura);
  assert.notEqual(buffyLow.greeting, buffyHigh.greeting);

  // Check Dimensional House Manager enables allowHouseBlessing & canBindRespawn
  const houseNpc = NPCS.find((n) => n.name.includes('บ้านต่างมิติ'));
  if (houseNpc) {
    const houseSpec = resolveNpcProfile(houseNpc);
    assert.equal(houseSpec.allowHouseBlessing, true);
    assert.equal(houseSpec.canBindRespawn, true);
  }

  // 3. Every NPC spawned in NPCS across all maps resolves clean script + profile + job tip
  for (const npc of NPCS) {
    const spec = resolveNpcProfile(npc);
    assert.ok(spec.badgeLabel.length > 0, `Empty badgeLabel on ${npc.id}`);
    const staticGreeting = resolveStaticNpcGreeting(npc);
    assert.ok(staticGreeting.length > 0, `Empty static greeting on ${npc.id}`);
    const script = resolveNpcScript(npc, humanLv15);
    assert.ok(script.branches.length >= 1, `No branches on ${npc.id}`);
  }
  for (const jobId of JOB_ORDER) {
    assert.ok(getJobNpcTip(jobId).length > 10, `Missing job tip for ${jobId}`);
  }
});

test('Asura Dungeons & Boss Telegraph Patterns validate maps, monsters, items, and daily activity reset', () => {
  assert.equal(ASURA_DUNGEONS.length, 8);
  const seenIds = new Set<string>();

  for (const dungeon of ASURA_DUNGEONS) {
    assert.ok(!seenIds.has(dungeon.id), `Duplicate dungeon id ${dungeon.id}`);
    seenIds.add(dungeon.id);
    assert.equal(getDungeonDef(dungeon.id)?.id, dungeon.id);

    assert.ok(MAPS[dungeon.mapId], `Missing map ${dungeon.mapId} for dungeon ${dungeon.id}`);
    assert.ok(MONSTERS[dungeon.bossMonsterId], `Missing boss ${dungeon.bossMonsterId} for dungeon ${dungeon.id}`);
    assert.equal(MONSTERS[dungeon.bossMonsterId].isBoss, true, `Expected isBoss=true on ${dungeon.bossMonsterId}`);
    assert.ok(dungeon.stages.length >= 2, `Dungeon ${dungeon.id} must have >= 2 stages`);
    assert.equal(dungeon.stages[dungeon.stages.length - 1].isBossStage, true);

    for (const st of dungeon.stages) {
      assert.ok(st.monsterIds.length >= 1);
      for (const mId of st.monsterIds) {
        assert.ok(MONSTERS[mId], `Missing monster ${mId} in ${dungeon.id} stage ${st.stage}`);
      }
    }

    for (const ri of dungeon.rewardItems) {
      assert.ok(getItemDef(ri.itemId), `Invalid reward item ${ri.itemId} in ${dungeon.id}`);
    }
    if (dungeon.firstClearItem) {
      assert.ok(getItemDef(dungeon.firstClearItem.itemId), `Invalid firstClearItem ${dungeon.firstClearItem.itemId}`);
    }

    assert.ok(dungeon.bossSignatureSkills.length >= 2);
    const resolvedPatterns = getBossSkillPatterns(dungeon.bossMonsterId, MONSTERS[dungeon.bossMonsterId].element);
    assert.ok(resolvedPatterns.length >= 2);
    for (const pt of resolvedPatterns) {
      assert.ok(['aoe', 'charge', 'cross', 'nova'].includes(pt.shape));
      assert.ok(pt.windupMs >= 750);
      assert.ok(pt.radius >= 140);
    }
  }

  // Fallback patterns for world bosses without custom overrides
  const fallbackPatterns = getBossSkillPatterns('unknown_boss_id', 'ธาตุไฟ');
  assert.ok(fallbackPatterns.length >= 2);

  // Activity stats daily reset clears daily dungeon entries while keeping lifetime clears
  const act = createDefaultActivityStats(new Date('2026-12-16T10:00:00Z').getTime());
  act.dailyDungeonClears = 2;
  act.totalDungeonClears = 5;
  act.dungeonClearedIds = ['slime_cavern'];
  act.dailyDungeonEntriesById = { slime_cavern: 3 };

  const refreshed = ensureFreshDailyActivityStats(act, new Date('2026-12-17T10:00:00Z').getTime());
  assert.equal(refreshed.dailyDungeonClears, 0);
  assert.equal(refreshed.totalDungeonClears, 5);
  assert.deepEqual(refreshed.dungeonClearedIds, ['slime_cavern']);
  assert.deepEqual(refreshed.dailyDungeonEntriesById, {});
});

