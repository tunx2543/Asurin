import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyExpAndLevelUp,
  attemptUpgrade,
  calculateDamage,
  calculateDerivedStats,
  calculateSpiritBonuses,
  canAdvanceJob,
  canDrawSpirit,
  createStarterPlayer,
  expRequiredForLevel,
  getDebiumAmberCount,
  getDebiumRankName,
  getDebiumUpgradeCost,
  getElementMultiplier,
  inferSkillElement,
  resolveMapPosition,
} from './rules';
import { JOBS, JOB_ORDER, MAP_ORDER, MAPS, MONSTERS } from './gameData';
import { ASURA_WIKI_MONSTERS_DATA } from './asuraBossesData';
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
  DEBIUM_UPGRADE_TABLE,
  WIKI_BUFFS,
  WIKI_ITEMS,
  WIKI_MAPS,
  WIKI_MONSTERS,
} from './wikiCatalog';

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

test('job advancement validates race, level gates (Lv.11 / Lv.41), and dual-path prerequisites', () => {
  const human = createStarterPlayer('h1', 'คาเดท', 'cadet');
  // Too low level for fighter
  assert.equal(canAdvanceJob(human, 'fighter').ok, false);
  // Cannot switch to asura job
  assert.equal(canAdvanceJob(human, 'warrior').ok, false);

  human.level = 11;
  assert.equal(canAdvanceJob(human, 'fighter').ok, true);
  human.unlockedJobs.push('fighter');
  human.classId = 'fighter';

  // Berserker requires Lv.41
  assert.equal(canAdvanceJob(human, 'berserker').ok, false);
  human.level = 41;
  assert.equal(canAdvanceJob(human, 'berserker').ok, true);

  // Centurion requires BOTH fighter AND ranger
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
  assert.equal(WIKI_ITEMS.length, 501);
});

test('resolveMapPosition pushes entities out of obstacles and stays in bounds', () => {
  const town = MAPS.town;
  const obs = town.obstacles[0];
  const inside = resolveMapPosition('town', obs.x + obs.w / 2, obs.y + obs.h / 2, 18);
  const stillInside =
    inside.x > obs.x - 17 &&
    inside.x < obs.x + obs.w + 17 &&
    inside.y > obs.y - 17 &&
    inside.y < obs.y + obs.h + 17;
  assert.equal(stillInside, false);
});

test('elemental advantage matrix, skill element inference, LUK crit scaling, and Amber Insurance work properly', () => {
  const fireVsEarth = getElementMultiplier('ธาตุไฟ', 'ธาตุดิน');
  assert.equal(fireVsEarth.relation, 'weak');
  assert.equal(fireVsEarth.multiplier, 1.35);

  const earthVsFire = getElementMultiplier('ธาตุดิน', 'ธาตุไฟ');
  assert.equal(earthVsFire.relation, 'resist');
  assert.ok(earthVsFire.multiplier < 1);

  const lightVsDark = getElementMultiplier('ธาตุแสง', 'ธาตุมืด');
  assert.equal(lightVsDark.relation, 'weak');
  assert.equal(lightVsDark.multiplier, 1.35);

  assert.equal(inferSkillElement('ลูกบอลเพลิงพิโรธ'), 'ธาตุไฟ');
  assert.equal(inferSkillElement('พายุหิมะเหมันต์'), 'ธาตุน้ำ');
  assert.equal(inferSkillElement('โจมตีธรรมดา', 'ธาตุลม'), 'ธาตุลม');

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

test('all 7 maps and all 48 Asura Wiki bosses/minibosses/monsters are spawned in the world', () => {
  assert.equal(MAP_ORDER.length, 7);
  for (const mapId of MAP_ORDER) {
    assert.ok(MAPS[mapId], `Missing map ${mapId}`);
  }

  const wikiKeys = Object.keys(ASURA_WIKI_MONSTERS_DATA);
  assert.equal(wikiKeys.length, 48);

  const spawnedMonsterIds = new Set(
    MAP_ORDER.flatMap((mId) => MAPS[mId].monsterSpawns.map((sp) => sp.monsterId)),
  );
  for (const key of wikiKeys) {
    assert.ok(MONSTERS[key], `Missing merged monster ${key}`);
    assert.ok(spawnedMonsterIds.has(key), `Asura Wiki monster ${key} is not spawned on any map`);
  }
});

test('Asura World Map & 250-map directory are fully populated and route to playable regions', () => {
  assert.equal(WORLD_MAP_CELLS.length, 236);
  assert.equal(WORLD_MAP_ROUTES.length, 52);
  assert.equal(WIKI_MAP_DIRECTORY.length, 250);
  assert.ok(WORLD_ZONES.length >= 45);

  assert.equal(getPlayableMapForWikiMap('southern_fort/town', 7, null, true), 'town');
  assert.equal(getPlayableMapForWikiMap('southern_shire/field01', 2, 1, false), 'meadow');
  assert.equal(getPlayableMapForWikiMap('windle_wood/field01', 6, 15, false), 'forest');
  assert.equal(getPlayableMapForWikiMap('jaturakon_temple/field01', 16, 35, false), 'ruins');
  assert.equal(getPlayableMapForWikiMap('ice_cave/field01', 9, 55, false), 'snowfield');
  assert.equal(getPlayableMapForWikiMap('magma_dungeon/field01', 14, 70, false), 'volcano');
});
