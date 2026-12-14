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
  resolveMapPosition,
} from './rules';
import { JOBS, JOB_ORDER, MAPS } from './gameData';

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

test('attemptUpgrade handles +0 guaranteed success and failure downgrade safely', () => {
  const guaranteed = attemptUpgrade(0, () => 0.99);
  assert.equal(guaranteed.success, true);
  assert.equal(guaranteed.newPlus, 1);

  const failedAtFour = attemptUpgrade(4, () => 0.99);
  assert.equal(failedAtFour.success, false);
  assert.equal(failedAtFour.newPlus, 3);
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
