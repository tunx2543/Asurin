import type { MissionDef, PlayerActivityStats, TowerFloorDef } from './types';

export const MARKET_TAX_RATE = 0.05; // 5% market tax on sale proceeds
export const MARKET_MAX_LISTINGS_PER_ACCOUNT = 12;
export const MARKET_MIN_PRICE = 10;
export const MARKET_MAX_PRICE = 999_999_999;
export const MARKET_LISTING_DURATION_MS = 7 * 24 * 60 * 60 * 1000;

export const SIEGE_CASTLE_NAME = 'ปราสาทศิลาเซาท์เทิร์นฟอร์ท (Emperium)';
export const SIEGE_CRYSTAL_MAX_HP = 25000;
export const SIEGE_SHIELD_DURATION_MS = 45000;
export const SIEGE_CASTLE_BONUS = {
  atkPct: 8,
  matkPct: 8,
  expPct: 12,
  dropPct: 12,
};

export function getTodayDateKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultActivityStats(now = Date.now()): PlayerActivityStats {
  return {
    dailyDateKey: getTodayDateKey(now),
    dailyKills: 0,
    dailyBossKills: 0,
    dailyCrafts: 0,
    dailyEnhances: 0,
    dailyMarketTrades: 0,
    dailyTowerClears: 0,
    dailyPvpWins: 0,
    totalBossKills: 0,
    totalCrafts: 0,
    totalEnhances: 0,
    totalMarketSales: 0,
    pvpWins: 0,
    pvpLosses: 0,
    honorPoints: 0,
    highestTowerFloor: 0,
    claimedMissionIds: [],
    dailyDungeonClears: 0,
    totalDungeonClears: 0,
    dungeonClearedIds: [],
    dailyDungeonEntriesById: {},
  };
}

export function ensureFreshDailyActivityStats(
  stats: PlayerActivityStats | undefined,
  now = Date.now(),
): PlayerActivityStats {
  const today = getTodayDateKey(now);
  const base = stats ? { ...createDefaultActivityStats(now), ...stats } : createDefaultActivityStats(now);
  if (!Array.isArray(base.claimedMissionIds)) {
    base.claimedMissionIds = [];
  }
  if (!Array.isArray(base.dungeonClearedIds)) {
    base.dungeonClearedIds = [];
  }
  if (!base.dailyDungeonEntriesById || typeof base.dailyDungeonEntriesById !== 'object') {
    base.dailyDungeonEntriesById = {};
  }
  if (base.dailyDateKey !== today) {
    base.dailyDateKey = today;
    base.dailyKills = 0;
    base.dailyBossKills = 0;
    base.dailyCrafts = 0;
    base.dailyEnhances = 0;
    base.dailyMarketTrades = 0;
    base.dailyTowerClears = 0;
    base.dailyPvpWins = 0;
    base.dailyDungeonClears = 0;
    base.dailyDungeonEntriesById = {};
    // Prune stale daily claims from older dates, keeping lifetime achievements intact
    base.claimedMissionIds = base.claimedMissionIds.filter((id) => !id.startsWith('daily_'));
  }
  return base;
}

export function getMissionClaimStorageKey(mission: MissionDef, now = Date.now()): string {
  return mission.scope === 'daily' ? `${mission.id}:${getTodayDateKey(now)}` : mission.id;
}

const TOWER_NORMAL_POOLS: Array<{ ids: string[]; title: string }> = [
  { ids: ['slime_green', 'goblin_scout'], title: 'ลานฝึกอสุราชั้นต้น' },
  { ids: ['forest_wolf', 'goblin_raider'], title: 'ดงพยัคฆ์และกองโจร' },
  { ids: ['orc_brute', 'skeleton_warrior'], title: 'แนวหน้าทหารโครงกระดูก' },
  { ids: ['dark_mage', 'sand_scorpion'], title: 'หออาคมทรายต้องสาป' },
  { ids: ['ice_yeti', 'lava_golem'], title: 'ทางแยกธาตุน้ำแข็งและอัคคี' },
];

const TOWER_BOSS_IDS = [
  'boss_goblin_king',
  'boss_ancient_lich',
  'boss_frost_wyrm',
  'boss_ifrit',
  'boss_byakko',
  'boss_byakko',
];

const TOWER_BOSS_TITLES = [
  'บัลลังก์ราชาออร์คแห่งหอคอย',
  'ห้องโถงจอมขมังเวทลิช',
  'ยอดหอคอยมังกรเหมันต์',
  'เตาหลอมอสูรอิฟรีท',
  'แท่นสัตว์วิญญาณเบียคโกะ',
  'จุดสูงสุดแห่งอสุรา (เบียคโกะคลั่ง)',
];

const TOWER_MILESTONE_ITEMS: Record<number, { itemId: string; qty: number }> = {
  5: { itemId: 'stone_upgrade', qty: 3 },
  10: { itemId: 'wiki_2362', qty: 2 },
  15: { itemId: 'wiki_10992', qty: 1 },
  20: { itemId: 'wiki_9995', qty: 2 },
  25: { itemId: 'wiki_10943', qty: 2 },
  30: { itemId: 'wiki_10995', qty: 1 },
};

export const ASURA_TOWER_FLOORS: TowerFloorDef[] = Array.from({ length: 30 }, (_, idx) => {
  const floor = idx + 1;
  const isBossFloor = floor % 5 === 0;
  const tierIdx = Math.min(4, Math.floor((floor - 1) / 6));
  const pool = TOWER_NORMAL_POOLS[tierIdx];
  const milestone = TOWER_MILESTONE_ITEMS[floor];

  if (isBossFloor) {
    const bossIdx = Math.floor(floor / 5) - 1;
    const bossId = TOWER_BOSS_IDS[bossIdx] ?? 'boss_byakko';
    const guardId = pool.ids[0] ?? 'goblin_scout';
    return {
      floor,
      title: `ชั้นที่ ${floor} · ${TOWER_BOSS_TITLES[bossIdx] ?? 'ผู้พิทักษ์หอคอย'}`,
      recommendedLevel: Math.min(99, 10 + floor * 3),
      isBossFloor: true,
      timeLimitSec: 120,
      monsterIds: [bossId, guardId, guardId],
      hpScale: Number((0.45 + floor * 0.055).toFixed(2)),
      atkScale: Number((0.75 + floor * 0.025).toFixed(2)),
      rewardGold: 900 + floor * 260,
      rewardExp: 450 + floor * 180,
      rewardCashGems: 25 + floor * 2,
      milestoneItemId: milestone?.itemId,
      milestoneItemQty: milestone?.qty,
    };
  }

  const mobCount = floor <= 5 ? 3 : floor <= 15 ? 4 : 5;
  const monsterIds = Array.from({ length: mobCount }, (__, mIdx) => pool.ids[mIdx % pool.ids.length]);
  return {
    floor,
    title: `ชั้นที่ ${floor} · ${pool.title}`,
    recommendedLevel: Math.min(99, 5 + floor * 3),
    isBossFloor: false,
    timeLimitSec: 90,
    monsterIds,
    hpScale: Number((0.8 + floor * 0.14).toFixed(2)),
    atkScale: Number((0.82 + floor * 0.045).toFixed(2)),
    rewardGold: 320 + floor * 115,
    rewardExp: 180 + floor * 85,
    rewardCashGems: 8 + Math.floor(floor / 3),
  };
});

export function getTowerFloorDef(floor: number): TowerFloorDef | undefined {
  return ASURA_TOWER_FLOORS.find((f) => f.floor === floor);
}

export const ASURA_MISSIONS: MissionDef[] = [
  // Daily Missions
  {
    id: 'daily_hunt_20',
    scope: 'daily',
    title: 'ลาดตระเวนรายวัน',
    description: 'กำจัดมอนสเตอร์ครบ 20 ตัวภายในวันนี้',
    metric: 'dailyKills',
    target: 20,
    rewardGold: 1500,
    rewardExp: 650,
    rewardCashGems: 15,
    rewardItemId: 'pot_hp_med',
    rewardItemQty: 5,
  },
  {
    id: 'daily_boss_1',
    scope: 'daily',
    title: 'นักล่าบอสประจำวัน',
    description: 'ร่วมปราบมินิบอสหรือมหาบอสโลกอย่างน้อย 1 ตัววันนี้',
    metric: 'dailyBossKills',
    target: 1,
    rewardGold: 2800,
    rewardExp: 1400,
    rewardCashGems: 30,
    rewardItemId: 'stone_upgrade',
    rewardItemQty: 2,
  },
  {
    id: 'daily_craft_3',
    scope: 'daily',
    title: 'ช่างฝีมือขยันขันแข็ง',
    description: 'ผลิตไอเทมการงาน 20 สายครบ 3 ครั้งวันนี้',
    metric: 'dailyCrafts',
    target: 3,
    rewardGold: 1200,
    rewardExp: 500,
    rewardCashGems: 12,
  },
  {
    id: 'daily_enhance_2',
    scope: 'daily',
    title: 'ปลุกพลังยุทธภัณฑ์',
    description: 'ตีบวกหรือเสริมแกร่งอุปกรณ์ 2 ครั้งวันนี้',
    metric: 'dailyEnhances',
    target: 2,
    rewardGold: 1600,
    rewardExp: 600,
    rewardCashGems: 15,
  },
  {
    id: 'daily_tower_1',
    scope: 'daily',
    title: 'ผู้ท้าทายหอคอยอสุรา',
    description: 'พิชิตหอคอยอสุราสำเร็จ 1 ชั้นวันนี้',
    metric: 'dailyTowerClears',
    target: 1,
    rewardGold: 2200,
    rewardExp: 1200,
    rewardCashGems: 25,
    rewardHonor: 20,
  },
  {
    id: 'daily_pvp_1',
    scope: 'daily',
    title: 'เกียรติยศลานประลอง',
    description: 'ชนะการประลอง PvP 1v1 จำนวน 1 ครั้งวันนี้',
    metric: 'dailyPvpWins',
    target: 1,
    rewardGold: 2000,
    rewardExp: 900,
    rewardCashGems: 20,
    rewardHonor: 30,
  },

  // Lifetime Achievements
  {
    id: 'ach_kills_100',
    scope: 'achievement',
    title: 'นักรบแห่งเซาท์เทิร์นฟอร์ท',
    description: 'กำจัดมอนสเตอร์สะสมครบ 100 ตัว',
    metric: 'killsTotal',
    target: 100,
    rewardGold: 5000,
    rewardExp: 2500,
    rewardCashGems: 40,
    rewardItemId: 'wiki_2362',
    rewardItemQty: 2,
  },
  {
    id: 'ach_boss_5',
    scope: 'achievement',
    title: 'ผู้พิชิตมหาบอส (MVP)',
    description: 'ปราบบอสหรือมินิบอสสะสมครบ 5 ตัว',
    metric: 'totalBossKills',
    target: 5,
    rewardGold: 12000,
    rewardExp: 6000,
    rewardCashGems: 90,
    rewardHonor: 60,
    rewardItemId: 'wiki_10992',
    rewardItemQty: 1,
  },
  {
    id: 'ach_tower_5',
    scope: 'achievement',
    title: 'ผู้พิชิตยอดหอคอยชั้น 5',
    description: 'ผ่านหอคอยอสุราถึงชั้นที่ 5',
    metric: 'highestTowerFloor',
    target: 5,
    rewardGold: 8000,
    rewardExp: 4000,
    rewardCashGems: 60,
    rewardHonor: 50,
  },
  {
    id: 'ach_tower_15',
    scope: 'achievement',
    title: 'จอมยุทธ์หอคอยชั้น 15',
    description: 'ผ่านหอคอยอสุราถึงชั้นที่ 15',
    metric: 'highestTowerFloor',
    target: 15,
    rewardGold: 20000,
    rewardExp: 12000,
    rewardCashGems: 150,
    rewardHonor: 120,
    rewardItemId: 'wiki_9995',
    rewardItemQty: 3,
  },
  {
    id: 'ach_market_3',
    scope: 'achievement',
    title: 'พ่อค้าวาณิชแห่งอสุรา',
    description: 'ขายไอเทมผ่านตลาดกลางสำเร็จ 3 ชิ้น',
    metric: 'totalMarketSales',
    target: 3,
    rewardGold: 6000,
    rewardExp: 1800,
    rewardCashGems: 45,
  },
  {
    id: 'ach_pvp_5',
    scope: 'achievement',
    title: 'ขุนศึกไร้พ่ายลานประลอง',
    description: 'ชนะการประลอง PvP สะสม 5 ครั้ง',
    metric: 'pvpWins',
    target: 5,
    rewardGold: 10000,
    rewardExp: 4500,
    rewardCashGems: 80,
    rewardHonor: 100,
  },
  {
    id: 'ach_rebirth_1',
    scope: 'achievement',
    title: 'จุติเทพยุทธ์',
    description: 'ผ่านการจุติตัวละคร (Rebirth) อย่างน้อย 1 ครั้ง',
    metric: 'rebirthCount',
    target: 1,
    rewardGold: 25000,
    rewardExp: 0,
    rewardCashGems: 200,
    rewardHonor: 150,
  },
];

export function getMissionProgressValue(
  mission: MissionDef,
  stats: PlayerActivityStats,
  playerSummary: { killsTotal: number; level: number; rebirthCount?: number },
): number {
  switch (mission.metric) {
    case 'dailyKills':
      return stats.dailyKills;
    case 'dailyBossKills':
      return stats.dailyBossKills;
    case 'dailyCrafts':
      return stats.dailyCrafts;
    case 'dailyEnhances':
      return stats.dailyEnhances;
    case 'dailyTowerClears':
      return stats.dailyTowerClears;
    case 'dailyPvpWins':
      return stats.dailyPvpWins;
    case 'killsTotal':
      return playerSummary.killsTotal;
    case 'totalBossKills':
      return stats.totalBossKills;
    case 'totalCrafts':
      return stats.totalCrafts;
    case 'totalEnhances':
      return stats.totalEnhances;
    case 'totalMarketSales':
      return stats.totalMarketSales;
    case 'pvpWins':
      return stats.pvpWins;
    case 'highestTowerFloor':
      return stats.highestTowerFloor;
    case 'level':
      return playerSummary.level;
    case 'rebirthCount':
      return playerSummary.rebirthCount ?? 0;
  }
}

export function calculateCharacterCombatScore(params: {
  level: number;
  rebirthCount?: number;
  highestTowerFloor?: number;
  pvpWins?: number;
  killsTotal?: number;
}): number {
  return (
    params.level * 120 +
    (params.rebirthCount ?? 0) * 3500 +
    (params.highestTowerFloor ?? 0) * 180 +
    (params.pvpWins ?? 0) * 90 +
    Math.min(5000, Math.floor((params.killsTotal ?? 0) * 2))
  );
}
