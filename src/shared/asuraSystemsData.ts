export interface EnhanceTierRule {
  tier: number;
  label: string;
  stepMaterialId: string;
  stepMaterialQty: number;
  stepRatePct: number;
  stepFee: number;
  promoteMaterialId: string;
  promoteMaterialQty: number;
  promoteRatePct: number;
  promoteFee: number;
}

export const ENHANCE_TIER_RULES: EnhanceTierRule[] = [
  {
    tier: 0,
    label: 'ระดับ 0 (ธรรมดา)',
    stepMaterialId: 'wiki_2210',
    stepMaterialQty: 1,
    stepRatePct: 100,
    stepFee: 50,
    promoteMaterialId: 'wiki_2210',
    promoteMaterialQty: 10,
    promoteRatePct: 100,
    promoteFee: 100,
  },
  {
    tier: 1,
    label: 'ระดับ 1 (เหล็กกล้า)',
    stepMaterialId: 'wiki_2210',
    stepMaterialQty: 3,
    stepRatePct: 80,
    stepFee: 50,
    promoteMaterialId: 'amber_insurance',
    promoteMaterialQty: 4,
    promoteRatePct: 80,
    promoteFee: 100,
  },
  {
    tier: 2,
    label: 'ระดับ 2 (อัศวิน)',
    stepMaterialId: 'wiki_2362',
    stepMaterialQty: 2,
    stepRatePct: 55,
    stepFee: 50,
    promoteMaterialId: 'wiki_2362',
    promoteMaterialQty: 6,
    promoteRatePct: 60,
    promoteFee: 100,
  },
  {
    tier: 3,
    label: 'ระดับ 3 (จอมทัพ)',
    stepMaterialId: 'wiki_2362',
    stepMaterialQty: 4,
    stepRatePct: 40,
    stepFee: 50,
    promoteMaterialId: 'wiki_2362',
    promoteMaterialQty: 10,
    promoteRatePct: 45,
    promoteFee: 100,
  },
  {
    tier: 4,
    label: 'ระดับ 4 (ตำนานสูงสุด)',
    stepMaterialId: 'wiki_2362',
    stepMaterialQty: 6,
    stepRatePct: 30,
    stepFee: 50,
    promoteMaterialId: 'wiki_2362',
    promoteMaterialQty: 12,
    promoteRatePct: 0,
    promoteFee: 100,
  },
];

export interface RebirthTabletRule {
  itemId: string;
  name: string;
  ratesPct: [number, number, number, number, number, number]; // 0->1 .. 5->6
}

export const REBIRTH_TABLET_RULES: RebirthTabletRule[] = [
  { itemId: 'wiki_9994', name: 'แผ่นวิญญาณระดับทาส', ratesPct: [15, 8, 0, 0, 0, 0] },
  { itemId: 'wiki_9995', name: 'แผ่นวิญญาณระดับสามัญชน', ratesPct: [25, 14, 6, 0, 0, 0] },
  { itemId: 'wiki_9996', name: 'แผ่นวิญญาณระดับองครักษ์', ratesPct: [40, 22, 12, 6, 0, 0] },
  { itemId: 'wiki_9997', name: 'แผ่นวิญญาณระดับจักรพรรดิ', ratesPct: [65, 36, 20, 12, 6, 0] },
  { itemId: 'wiki_9998', name: 'แผ่นวิญญาณระดับวีรชน', ratesPct: [85, 55, 34, 20, 12, 8] },
  { itemId: 'wiki_9999', name: 'แผ่นวิญญาณระดับเทพ', ratesPct: [100, 75, 50, 35, 25, 18] },
];

import type { DebiumColorId, GearBonusOption, GemSlotType } from './types';

export interface DebiumColorStoneDef {
  colorId: DebiumColorId;
  itemId: string;
  altWikiId?: number;
  name: string;
  hex: string;
  statSummary: string;
}

export const DEBIUM_COLOR_STONES: DebiumColorStoneDef[] = [
  { colorId: 'red', itemId: 'stone_upgrade', altWikiId: 10214, name: 'ดีเบียมสีแดง แห่งการทำลาย', hex: '#ef4444', statSummary: 'ATK +1.5% · MATK +1.2% ต่อขั้น' },
  { colorId: 'purple', itemId: 'wiki_10215', altWikiId: 10215, name: 'ดีเบียมสีม่วง แห่งกาลเวลา', hex: '#a855f7', statSummary: 'ลดร่าย +1.2% · ฟื้น MP +2 · MATK +0.8%' },
  { colorId: 'blue', itemId: 'wiki_10216', altWikiId: 10216, name: 'ดีเบียมสีฟ้า แห่งความว่างเปล่า', hex: '#38bdf8', statSummary: 'FLEE +3 · DEF +2 · MDEF +2 ต่อขั้น' },
  { colorId: 'green', itemId: 'wiki_10217', altWikiId: 10217, name: 'ดีเบียมสีเขียว แห่งความสมบูรณ์', hex: '#22c55e', statSummary: 'MaxHP +1.5% · ฟื้น HP +3 ต่อขั้น' },
  { colorId: 'yellow', itemId: 'wiki_10218', altWikiId: 10218, name: 'ดีเบียมสีเหลือง แห่งความลวง', hex: '#eab308', statSummary: 'HIT +3 · ดรอป +1.5% · หลบเวท +1%' },
  { colorId: 'orange', itemId: 'wiki_10219', altWikiId: 10219, name: 'ดีเบียมสีส้ม แห่งมหาโชค', hex: '#f97316', statSummary: 'Block +1.1% · ต้านคริ +1.5% ต่อขั้น' },
  { colorId: 'rainbow', itemId: 'wiki_10939', altWikiId: 10939, name: 'ดีเบียมสีรุ้ง แห่งแฟชั่น', hex: '#ec4899', statSummary: 'EXP +1.5% ต่อขั้น · All Stat +1/3 ขั้น' },
];

export interface ModifyChanceScrollDef {
  itemId: string;
  name: string;
  bonusPct: number;
}

export const MODIFY_CHANCE_SCROLLS: ModifyChanceScrollDef[] = [
  { itemId: 'wiki_2062', name: 'ใบเพิ่มโอกาส', bonusPct: 5 },
  { itemId: 'wiki_2065', name: 'ใบเพิ่มโอกาสชั้นดี', bonusPct: 12 },
  { itemId: 'wiki_2066', name: 'ใบเพิ่มโอกาสชั้นเยี่ยม', bonusPct: 22 },
  { itemId: 'wiki_2067', name: 'ใบเพิ่มโอกาสของคหบดี', bonusPct: 35 },
];

export interface ModifyProtectItemDef {
  itemId: string;
  name: string;
  usesTierAmberCount: boolean;
  saveRatePct: number;
}

export const MODIFY_PROTECT_ITEMS: ModifyProtectItemDef[] = [
  { itemId: 'amber_insurance', name: 'อำพันลึกลับ (ประกันดีเบียม)', usesTierAmberCount: true, saveRatePct: 100 },
  { itemId: 'wiki_2061', name: 'ใบประกันความเสียหาย', usesTierAmberCount: false, saveRatePct: 75 },
  { itemId: 'wiki_2068', name: 'ใบประกันความเสียหายชั้นดี', usesTierAmberCount: false, saveRatePct: 100 },
  { itemId: 'wiki_2242', name: 'ค้อนประกันไม่ลดยศ 100%', usesTierAmberCount: false, saveRatePct: 100 },
];

export const GEM_MODIFY_COSTS = {
  RANK_MAIN_BY_RANK: [0, 1, 2, 3] as const,
  RANK_SPIRIT_BY_RANK: [0, 1, 2, 3] as const,
  CHAOS_MAIN_BY_RANK: [1, 2, 3] as const,
  CHAOS_SPIRIT_BY_RANK: [1, 1, 2] as const,
  ALTERATION_MAIN_BY_RANK: [1, 2, 3] as const,
  ALTERATION_SPIRIT_BY_RANK: [1, 1, 2] as const,
  REMOVE_MAIN_BY_RANK: [1, 2, 3] as const,
  REMOVE_SPIRIT_BY_RANK: [1, 1, 2] as const,
};

export interface SoulGemOption {
  type: GemSlotType;
  name: string;
  gemItemId: string;
  stat: GearBonusOption['stat'];
  label: string;
  valuesByRank: [number, number, number]; // R1, R2, R3
  minMaxByRank: [[number, number], [number, number], [number, number]];
}

export const SOUL_GEM_OPTIONS: SoulGemOption[] = [
  {
    type: 'attack',
    name: 'มณีวิญญาณ โจมตี (ATK)',
    gemItemId: 'wiki_10992',
    stat: 'atk',
    label: 'พลังโจมตีกายภาพ',
    valuesByRank: [28, 38, 48],
    minMaxByRank: [
      [22, 32],
      [33, 43],
      [44, 56],
    ],
  },
  {
    type: 'attack',
    name: 'มณีวิญญาณ โจมตี (MATK)',
    gemItemId: 'wiki_10992',
    stat: 'matk',
    label: 'พลังโจมตีเวท',
    valuesByRank: [28, 38, 48],
    minMaxByRank: [
      [22, 32],
      [33, 43],
      [44, 56],
    ],
  },
  {
    type: 'attack',
    name: 'มณีวิญญาณ โจมตี (CRIT)',
    gemItemId: 'wiki_10992',
    stat: 'critPct',
    label: 'อัตราคริติคอล (%)',
    valuesByRank: [3, 4, 5],
    minMaxByRank: [
      [2, 4],
      [3, 5],
      [4, 7],
    ],
  },
  {
    type: 'defense',
    name: 'มณีวิญญาณ ป้องกัน (DEF)',
    gemItemId: 'wiki_10993',
    stat: 'def',
    label: 'พลังป้องกันกายภาพ',
    valuesByRank: [18, 26, 36],
    minMaxByRank: [
      [14, 22],
      [22, 30],
      [31, 42],
    ],
  },
  {
    type: 'defense',
    name: 'มณีวิญญาณ ป้องกัน (HP)',
    gemItemId: 'wiki_10993',
    stat: 'maxHp',
    label: 'พลังชีวิตสูงสุด',
    valuesByRank: [260, 420, 620],
    minMaxByRank: [
      [210, 310],
      [360, 480],
      [540, 720],
    ],
  },
  {
    type: 'defense',
    name: 'มณีวิญญาณ ป้องกัน (MDEF)',
    gemItemId: 'wiki_10993',
    stat: 'mdef',
    label: 'พลังต้านทานเวท',
    valuesByRank: [18, 26, 36],
    minMaxByRank: [
      [14, 22],
      [22, 30],
      [31, 42],
    ],
  },
  {
    type: 'defense',
    name: 'มณีวิญญาณ ป้องกัน (ฟื้นฟู HP)',
    gemItemId: 'wiki_10993',
    stat: 'hpRegen',
    label: 'ฟื้นฟู HP ต่อวินาที',
    valuesByRank: [60, 80, 100],
    minMaxByRank: [
      [50, 66],
      [67, 83],
      [84, 100],
    ],
  },
  {
    type: 'defense',
    name: 'มณีวิญญาณ ป้องกัน (ฟื้นฟู MP)',
    gemItemId: 'wiki_10993',
    stat: 'mpRegen',
    label: 'ฟื้นฟู MP ต่อวินาที',
    valuesByRank: [60, 80, 100],
    minMaxByRank: [
      [50, 66],
      [67, 83],
      [84, 100],
    ],
  },
  {
    type: 'support',
    name: 'มณีวิญญาณ สนับสนุน (HIT)',
    gemItemId: 'wiki_10994',
    stat: 'hit',
    label: 'ความแม่นยำ',
    valuesByRank: [16, 24, 34],
    minMaxByRank: [
      [12, 20],
      [20, 28],
      [29, 40],
    ],
  },
  {
    type: 'support',
    name: 'มณีวิญญาณ สนับสนุน (FLEE)',
    gemItemId: 'wiki_10994',
    stat: 'flee',
    label: 'อัตราหลบหลีก',
    valuesByRank: [14, 21, 30],
    minMaxByRank: [
      [10, 18],
      [17, 25],
      [25, 35],
    ],
  },
  {
    type: 'support',
    name: 'มณีวิญญาณ สนับสนุน (MP)',
    gemItemId: 'wiki_10994',
    stat: 'maxMp',
    label: 'พลังเวทสูงสุด',
    valuesByRank: [120, 210, 320],
    minMaxByRank: [
      [95, 145],
      [175, 245],
      [270, 380],
    ],
  },
  {
    type: 'support',
    name: 'มณีวิญญาณ สนับสนุน (DROP)',
    gemItemId: 'wiki_10994',
    stat: 'dropRate',
    label: 'อัตราดรอปไอเทม (%)',
    valuesByRank: [30, 38, 46],
    minMaxByRank: [
      [25, 32],
      [33, 41],
      [42, 50],
    ],
  },
  {
    type: 'support',
    name: 'มณีวิญญาณ สนับสนุน (EXP)',
    gemItemId: 'wiki_10994',
    stat: 'expRate',
    label: 'โบนัสค่าประสบการณ์ (%)',
    valuesByRank: [30, 38, 46],
    minMaxByRank: [
      [25, 32],
      [33, 41],
      [42, 50],
    ],
  },
];

export interface MountEvolutionTier {
  fromRank: number;
  toRank: number;
  label: string;
  powderB: number;
  powderA: number;
  powderS: number;
  speedBonus: number;
  statBonusPct: number;
}

export const MOUNT_EVOLUTION_TIERS: MountEvolutionTier[] = [
  { fromRank: 0, toRank: 1, label: 'ร่าง 1 (ปลุกพลัง)', powderB: 10, powderA: 0, powderS: 0, speedBonus: 14, statBonusPct: 3 },
  { fromRank: 1, toRank: 2, label: 'ร่าง 2 (สง่างาม)', powderB: 10, powderA: 6, powderS: 0, speedBonus: 26, statBonusPct: 6 },
  { fromRank: 2, toRank: 3, label: 'ร่าง 3 (จักรพรรดิ)', powderB: 8, powderA: 8, powderS: 4, speedBonus: 40, statBonusPct: 10 },
  { fromRank: 3, toRank: 4, label: 'ร่าง 4 (ตำนานเทวะ)', powderB: 5, powderA: 8, powderS: 10, speedBonus: 58, statBonusPct: 15 },
];

export interface ExchangeOfferDef {
  id: string;
  title: string;
  category: 'upgrade' | 'gear' | 'pet' | 'mount';
  costItemId: string;
  costQty: number;
  rewardItemId: string;
  rewardQty: number;
  desc: string;
}

export const ASURA_EXCHANGE_OFFERS: ExchangeOfferDef[] = [
  {
    id: 'ex_amber_to_ether',
    title: 'แลกอีเทอร์ลึกลับ ×3',
    category: 'upgrade',
    costItemId: 'amber_insurance',
    costQty: 1,
    rewardItemId: 'wiki_2456',
    rewardQty: 3,
    desc: 'ใช้อำพันลึกลับ ×1 แลกอีเทอร์ลึกลับ ×3 สำหรับฟิวชันและปรับพลังอุปกรณ์',
  },
  {
    id: 'ex_amber_to_gem',
    title: 'แลกมณีวิญญาณ ×3',
    category: 'upgrade',
    costItemId: 'amber_insurance',
    costQty: 2,
    rewardItemId: 'wiki_10987',
    rewardQty: 3,
    desc: 'ใช้อำพันลึกลับ ×2 แลกมณีวิญญาณ ×3 สำหรับเจาะช่อง/ใส่มณีอุปกรณ์',
  },
  {
    id: 'ex_volcano_gem_atk',
    title: 'เหรียญภูเขาไฟ → มณีวิญญาณ โจมตี',
    category: 'upgrade',
    costItemId: 'wiki_10262',
    costQty: 2,
    rewardItemId: 'wiki_10992',
    rewardQty: 1,
    desc: 'ใช้เหรียญรูปภูเขาไฟ ×2 แลกมณีวิญญาณ โจมตี',
  },
  {
    id: 'ex_wave_gem_def',
    title: 'เหรียญคลื่น → มณีวิญญาณ ป้องกัน',
    category: 'upgrade',
    costItemId: 'wiki_10263',
    costQty: 2,
    rewardItemId: 'wiki_10993',
    rewardQty: 1,
    desc: 'ใช้เหรียญรูปคลื่น ×2 แลกมณีวิญญาณ ป้องกัน',
  },
  {
    id: 'ex_forest_gem_sup',
    title: 'เหรียญป่าดงดิบ → มณีวิญญาณ สนับสนุน',
    category: 'upgrade',
    costItemId: 'wiki_10265',
    costQty: 2,
    rewardItemId: 'wiki_10994',
    rewardQty: 1,
    desc: 'ใช้เหรียญรูปป่าดงดิบ ×2 แลกมณีวิญญาณ สนับสนุน',
  },
  {
    id: 'ex_coin_rebirth_guard',
    title: 'เหรียญกระดูกสัตว์ → แผ่นวิญญาณระดับองครักษ์',
    category: 'upgrade',
    costItemId: 'wiki_10264',
    costQty: 2,
    rewardItemId: 'wiki_9996',
    rewardQty: 1,
    desc: 'ใช้เหรียญรูปกระดูกสัตว์ ×2 แลกแผ่นวิญญาณระดับองครักษ์สำหรับจุติอุปกรณ์',
  },
  {
    id: 'ex_abyss_rebirth_emp',
    title: 'เหรียญถ้ำใต้บาดาล → แผ่นวิญญาณระดับจักรพรรดิ',
    category: 'upgrade',
    costItemId: 'wiki_10266',
    costQty: 3,
    rewardItemId: 'wiki_9997',
    rewardQty: 1,
    desc: 'ใช้เหรียญรูปถ้ำใต้บาดาล ×3 แลกแผ่นวิญญาณระดับจักรพรรดิ',
  },
  {
    id: 'ex_stone_to_alex',
    title: 'ดีเบียม → อเล็กซานไดรท์ ×2',
    category: 'upgrade',
    costItemId: 'stone_upgrade',
    costQty: 2,
    rewardItemId: 'wiki_2362',
    rewardQty: 2,
    desc: 'แลกดีเบียมสีแดง ×2 เป็นอเล็กซานไดรท์ ×2 สำหรับยกระดับอุปกรณ์',
  },
  {
    id: 'ex_amber_to_platinum_debium',
    title: 'อำพันลึกลับ → ดีเบียมทองคำขาว ×2',
    category: 'upgrade',
    costItemId: 'amber_insurance',
    costQty: 1,
    rewardItemId: 'wiki_10940',
    rewardQty: 2,
    desc: 'ใช้อำพันลึกลับ ×1 แลกดีเบียมทองคำขาว ×2 สำหรับเสริมค่าพลังฟิวชัน',
  },
  {
    id: 'ex_stone_to_purple_debium',
    title: 'ดีเบียมสีแดง → ดีเบียมสีม่วง',
    category: 'upgrade',
    costItemId: 'stone_upgrade',
    costQty: 2,
    rewardItemId: 'wiki_10215',
    rewardQty: 2,
    desc: 'หลอมดีเบียมสีแดง ×2 เป็นดีเบียมสีม่วง แห่งกาลเวลา ×2 (ออร่าสีม่วง)',
  },
  {
    id: 'ex_stone_to_blue_debium',
    title: 'ดีเบียมสีแดง → ดีเบียมสีฟ้า',
    category: 'upgrade',
    costItemId: 'stone_upgrade',
    costQty: 2,
    rewardItemId: 'wiki_10216',
    rewardQty: 2,
    desc: 'หลอมดีเบียมสีแดง ×2 เป็นดีเบียมสีฟ้า แห่งความว่างเปล่า ×2 (ออร่าสีฟ้า)',
  },
  {
    id: 'ex_stone_to_green_debium',
    title: 'ดีเบียมสีแดง → ดีเบียมสีเขียว',
    category: 'upgrade',
    costItemId: 'stone_upgrade',
    costQty: 2,
    rewardItemId: 'wiki_10217',
    rewardQty: 2,
    desc: 'หลอมดีเบียมสีแดง ×2 เป็นดีเบียมสีเขียว แห่งความสมบูรณ์ ×2 (ออร่าสีเขียว)',
  },
  {
    id: 'ex_stone_to_yellow_debium',
    title: 'ดีเบียมสีแดง → ดีเบียมสีเหลือง',
    category: 'upgrade',
    costItemId: 'stone_upgrade',
    costQty: 2,
    rewardItemId: 'wiki_10218',
    rewardQty: 2,
    desc: 'หลอมดีเบียมสีแดง ×2 เป็นดีเบียมสีเหลือง แห่งความลวง ×2 (ออร่าสีเหลือง)',
  },
  {
    id: 'ex_stone_to_orange_debium',
    title: 'ดีเบียมสีแดง → ดีเบียมสีส้ม',
    category: 'upgrade',
    costItemId: 'stone_upgrade',
    costQty: 2,
    rewardItemId: 'wiki_10219',
    rewardQty: 2,
    desc: 'หลอมดีเบียมสีแดง ×2 เป็นดีเบียมสีส้ม แห่งมหาโชค ×2 (ออร่าสีส้ม)',
  },
  {
    id: 'ex_amber_to_rainbow_debium',
    title: 'อำพันลึกลับ → ดีเบียมสีรุ้ง',
    category: 'upgrade',
    costItemId: 'amber_insurance',
    costQty: 1,
    rewardItemId: 'wiki_10939',
    rewardQty: 2,
    desc: 'ใช้อำพันลึกลับ ×1 แลกดีเบียมสีรุ้ง แห่งแฟชั่น ×2 (ออร่าสีรุ้ง)',
  },
  {
    id: 'ex_crystal_to_chance_good',
    title: 'ผลึกจตุรกร → ใบเพิ่มโอกาสชั้นดี',
    category: 'upgrade',
    costItemId: 'mat_crystal',
    costQty: 2,
    rewardItemId: 'wiki_2065',
    rewardQty: 1,
    desc: 'ใช้ผลึกวิญญาณจตุรกร ×2 แลกใบเพิ่มโอกาสชั้นดี (+12% ตีบวก)',
  },
  {
    id: 'ex_amber_to_chance_rich',
    title: 'อำพันลึกลับ → ใบเพิ่มโอกาสของคหบดี',
    category: 'upgrade',
    costItemId: 'amber_insurance',
    costQty: 2,
    rewardItemId: 'wiki_2067',
    rewardQty: 1,
    desc: 'ใช้อำพันลึกลับ ×2 แลกใบเพิ่มโอกาสของคหบดี (+35% ตีบวก)',
  },
  {
    id: 'ex_amber_to_hammer_100',
    title: 'อำพันลึกลับ → ค้อนประกันไม่ลดยศ 100%',
    category: 'upgrade',
    costItemId: 'amber_insurance',
    costQty: 2,
    rewardItemId: 'wiki_2242',
    rewardQty: 1,
    desc: 'ใช้อำพันลึกลับ ×2 แลกค้อนประกันไม่ลดยศ 100% (ใช้ได้ทุกระดับตีบวก)',
  },
  {
    id: 'ex_volcano_spirit_rank',
    title: 'เหรียญภูเขาไฟ → วิญญาณแห่งความเป็นไปได้',
    category: 'upgrade',
    costItemId: 'wiki_10262',
    costQty: 2,
    rewardItemId: 'wiki_10988',
    rewardQty: 2,
    desc: 'ใช้เหรียญรูปภูเขาไฟ ×2 แลกวิญญาณแห่งความเป็นไปได้ ×2 (เลื่อนขั้นมณี R1→R3)',
  },
  {
    id: 'ex_wave_spirit_chaos',
    title: 'เหรียญคลื่น → วิญญาณแห่งความยุ่งเหยิง',
    category: 'upgrade',
    costItemId: 'wiki_10263',
    costQty: 2,
    rewardItemId: 'wiki_10989',
    rewardQty: 2,
    desc: 'ใช้เหรียญรูปคลื่น ×2 แลกวิญญาณแห่งความยุ่งเหยิง ×2 (สุ่มเปลี่ยนชนิดมณี)',
  },
  {
    id: 'ex_forest_spirit_alt',
    title: 'เหรียญป่าดงดิบ → วิญญาณแห่งการเปลี่ยนแปลง',
    category: 'upgrade',
    costItemId: 'wiki_10265',
    costQty: 2,
    rewardItemId: 'wiki_10990',
    rewardQty: 2,
    desc: 'ใช้เหรียญรูปป่าดงดิบ ×2 แลกวิญญาณแห่งการเปลี่ยนแปลง ×2 (สุ่มค่าพลังมณีใหม่)',
  },
  {
    id: 'ex_bone_spirit_keep',
    title: 'เหรียญกระดูกสัตว์ → วิญญาณแห่งการคงรูป',
    category: 'upgrade',
    costItemId: 'wiki_10264',
    costQty: 2,
    rewardItemId: 'wiki_10991',
    rewardQty: 2,
    desc: 'ใช้เหรียญรูปกระดูกสัตว์ ×2 แลกวิญญาณแห่งการคงรูป ×2 (ล็อกฟิวชัน / ถอดมณี)',
  },
  {
    id: 'ex_abyss_spirit_fusion',
    title: 'เหรียญถ้ำใต้บาดาล → วิญญาณแห่งฟิวชัน',
    category: 'upgrade',
    costItemId: 'wiki_10266',
    costQty: 2,
    rewardItemId: 'wiki_10996',
    rewardQty: 2,
    desc: 'ใช้เหรียญรูปถ้ำใต้บาดาล ×2 แลกวิญญาณแห่งฟิวชัน ×2 (ถอดสกัดออปชันฟิวชัน)',
  },
  {
    id: 'ex_crystal_to_powder_b',
    title: 'ผลึกจตุรกร → ผงตะโก้เกรด B ×5',
    category: 'mount',
    costItemId: 'mat_crystal',
    costQty: 3,
    rewardItemId: 'wiki_10941',
    rewardQty: 5,
    desc: 'ใช้ผลึกวิญญาณจตุรกร ×3 แลกผงตะโก้เกรด B ×5 พัฒนาร่างสัตว์ขี่',
  },
  {
    id: 'ex_amber_to_powder_a',
    title: 'อำพันลึกลับ → ผงตะโก้เกรด A ×4',
    category: 'mount',
    costItemId: 'amber_insurance',
    costQty: 2,
    rewardItemId: 'wiki_10942',
    rewardQty: 4,
    desc: 'ใช้อำพันลึกลับ ×2 แลกผงตะโก้เกรด A ×4',
  },
  {
    id: 'ex_coin_to_powder_s',
    title: 'เหรียญภูเขาไฟ → ผงตะโก้เกรด S ×4',
    category: 'mount',
    costItemId: 'wiki_10262',
    costQty: 2,
    rewardItemId: 'wiki_10943',
    rewardQty: 4,
    desc: 'ใช้เหรียญรูปภูเขาไฟ ×2 แลกผงตะโก้เกรด S ×4',
  },
  {
    id: 'ex_jelly_to_pet_slime',
    title: 'เมือกวุ้น → ผอบวุ้นองครักษ์ (คู่หู)',
    category: 'pet',
    costItemId: 'mat_jelly',
    costQty: 6,
    rewardItemId: 'wiki_40023',
    rewardQty: 1,
    desc: 'ใช้เมือกวุ้นสีเขียว ×6 แลกคู่หู ผอบวุ้นองครักษ์ (สายสมดุล)',
  },
  {
    id: 'ex_tusk_to_pet_squirrel',
    title: 'ตราเขี้ยวทมิฬ → ผอบกระรอกเพื่อนรัก (คู่หู)',
    category: 'pet',
    costItemId: 'mat_tusk',
    costQty: 6,
    rewardItemId: 'wiki_40025',
    rewardQty: 1,
    desc: 'ใช้ตราเขี้ยวทมิฬ ×6 แลกคู่หู ผอบกระรอกเพื่อนรัก (สายกำลัง)',
  },
  {
    id: 'ex_crystal_to_pet_ghost',
    title: 'ผลึกจตุรกร → ผอบผีน้อยยอดองครักษ์ (คู่หู)',
    category: 'pet',
    costItemId: 'mat_crystal',
    costQty: 6,
    rewardItemId: 'wiki_40024',
    rewardQty: 1,
    desc: 'ใช้ผลึกวิญญาณจตุรกร ×6 แลกคู่หู ผอบผีน้อยยอดองครักษ์ (สายปัญญา)',
  },
  {
    id: 'ex_coin_to_pet_pocky',
    title: 'เหรียญป่าดงดิบ → ผอบป๊อกกี้ยอดองครักษ์ (คู่หู)',
    category: 'pet',
    costItemId: 'wiki_10265',
    costQty: 3,
    rewardItemId: 'wiki_40026',
    rewardQty: 1,
    desc: 'ใช้เหรียญรูปป่าดงดิบ ×3 แลกคู่หู ผอบป๊อกกี้ยอดองครักษ์ (สายว่องไว)',
  },
  {
    id: 'ex_coin_to_box_60',
    title: 'เหรียญคลื่น → กล่องใส่อุปกรณ์ระดับ 60-69',
    category: 'gear',
    costItemId: 'wiki_10263',
    costQty: 2,
    rewardItemId: 'wiki_40057',
    rewardQty: 1,
    desc: 'เปิดกล่องรับอาวุธหรือเกราะสุ่มระดับ Lv.60-69 จากสารานุกรม',
  },
  {
    id: 'ex_coin_to_box_80',
    title: 'เหรียญถ้ำใต้บาดาล → กล่องใส่อุปกรณ์ระดับ 80-89',
    category: 'gear',
    costItemId: 'wiki_10266',
    costQty: 3,
    rewardItemId: 'wiki_40059',
    rewardQty: 1,
    desc: 'เปิดกล่องรับอาวุธหรือเกราะระดับสูง Lv.80-89 จากสารานุกรม',
  },
  {
    id: 'ex_rebirth_flame',
    title: 'เหรียญภูเขาไฟ → เปลวไฟไร้วันดับ',
    category: 'upgrade',
    costItemId: 'wiki_10262',
    costQty: 2,
    rewardItemId: 'wiki_10373',
    rewardQty: 1,
    desc: 'เครื่องบูชาแห่งเทพชิ้นที่ 1 สำหรับพิธีจุติตัวละคร',
  },
  {
    id: 'ex_rebirth_ice',
    title: 'เหรียญคลื่น → แร่ผลึกน้ำแข็งบริสุทธิ์',
    category: 'upgrade',
    costItemId: 'wiki_10263',
    costQty: 2,
    rewardItemId: 'wiki_5994',
    rewardQty: 1,
    desc: 'เครื่องบูชาแห่งเทพชิ้นที่ 2 สำหรับพิธีจุติตัวละคร',
  },
  {
    id: 'ex_rebirth_feather',
    title: 'เหรียญป่าดงดิบ → ม้วนขนนก',
    category: 'upgrade',
    costItemId: 'wiki_10265',
    costQty: 2,
    rewardItemId: 'wiki_5515',
    rewardQty: 1,
    desc: 'เครื่องบูชาแห่งเทพชิ้นที่ 3 สำหรับพิธีจุติตัวละคร',
  },
  {
    id: 'ex_rebirth_brick',
    title: 'เหรียญกระดูกสัตว์ → อิฐร้อน',
    category: 'upgrade',
    costItemId: 'wiki_10264',
    costQty: 2,
    rewardItemId: 'wiki_10187',
    rewardQty: 1,
    desc: 'เครื่องบูชาแห่งเทพชิ้นที่ 4 สำหรับพิธีจุติตัวละคร',
  },
  {
    id: 'ex_rebirth_scepter',
    title: 'เหรียญป่าดงดิบ → คฑาแสงจันทร์',
    category: 'upgrade',
    costItemId: 'wiki_10265',
    costQty: 2,
    rewardItemId: 'wiki_50609',
    rewardQty: 1,
    desc: 'เครื่องบูชาแห่งเทพชิ้นที่ 5 สำหรับพิธีจุติตัวละคร',
  },
  {
    id: 'ex_rebirth_stone',
    title: 'เหรียญถ้ำใต้บาดาล → เศษหินโบราณ',
    category: 'upgrade',
    costItemId: 'wiki_10266',
    costQty: 2,
    rewardItemId: 'wiki_10931',
    rewardQty: 1,
    desc: 'เครื่องบูชาแห่งเทพชิ้นที่ 6 สำหรับพิธีจุติตัวละคร',
  },
  {
    id: 'ex_rebirth_seal_asura',
    title: 'ผลึกจตุรกร → ตราอาร์ซูร่า',
    category: 'upgrade',
    costItemId: 'mat_crystal',
    costQty: 5,
    rewardItemId: 'wiki_10259',
    rewardQty: 1,
    desc: 'ตราศักดิ์สิทธิ์เผ่าอสุรา สำหรับประกอบพิธีจุติสายอสุรา',
  },
  {
    id: 'ex_rebirth_seal_human',
    title: 'อำพันลึกลับ → สัญลักษณ์แห่งเผ่ามนุษย์',
    category: 'upgrade',
    costItemId: 'amber_insurance',
    costQty: 3,
    rewardItemId: 'wiki_10261',
    rewardQty: 1,
    desc: 'ตราศักดิ์สิทธิ์เผ่ามนุษย์ สำหรับประกอบพิธีจุติสายมนุษย์',
  },
];

export const CHARACTER_REBIRTH_MAX = 6;
export const CHARACTER_REBIRTH_BONUS_PER_ROUND = 33;
export const CHARACTER_REBIRTH_EXP_PENALTY_PCT = 5;

export interface CharacterRebirthTierRule {
  round: number;
  title: string;
  reqLevel: number;
  billaFee: number;
  questFee: number;
  auraColor: 'blue' | 'red';
  auraLabel: string;
  totalBonusPoints: number;
  expPenaltyPct: number;
}

export const CHARACTER_REBIRTH_TIERS: CharacterRebirthTierRule[] = [
  {
    round: 1,
    title: 'จุติรอบที่ 1 · ปฐมบทสายฟ้า',
    reqLevel: 99,
    billaFee: 1_000_000,
    questFee: 100_000,
    auraColor: 'blue',
    auraLabel: 'ออร่าประจุไฟฟ้าสีฟ้า (ขั้น 1)',
    totalBonusPoints: 33,
    expPenaltyPct: 5,
  },
  {
    round: 2,
    title: 'จุติรอบที่ 2 · อัสนีคืนชีพ',
    reqLevel: 99,
    billaFee: 2_000_000,
    questFee: 200_000,
    auraColor: 'blue',
    auraLabel: 'ออร่าประจุไฟฟ้าสีฟ้า (ขั้น 2)',
    totalBonusPoints: 66,
    expPenaltyPct: 10,
  },
  {
    round: 3,
    title: 'จุติรอบที่ 3 · จิตวิญญาณนิรันดร์',
    reqLevel: 99,
    billaFee: 3_000_000,
    questFee: 350_000,
    auraColor: 'blue',
    auraLabel: 'ออร่าประจุไฟฟ้าสีฟ้า (ขั้น 3)',
    totalBonusPoints: 99,
    expPenaltyPct: 15,
  },
  {
    round: 4,
    title: 'จุติรอบที่ 4 · จอมทัพจุติ',
    reqLevel: 99,
    billaFee: 5_000_000,
    questFee: 500_000,
    auraColor: 'blue',
    auraLabel: 'ออร่าประจุไฟฟ้าสีฟ้า (ขั้น 4)',
    totalBonusPoints: 132,
    expPenaltyPct: 20,
  },
  {
    round: 5,
    title: 'จุติรอบที่ 5 · ราชันย์สายฟ้า',
    reqLevel: 99,
    billaFee: 25_000_000,
    questFee: 1_000_000,
    auraColor: 'blue',
    auraLabel: 'ออร่าประจุไฟฟ้าสีฟ้า (ขั้น 5)',
    totalBonusPoints: 165,
    expPenaltyPct: 25,
  },
  {
    round: 6,
    title: 'จุติรอบที่ 6 · เทพอัคนีสายฟ้าแดง',
    reqLevel: 99,
    billaFee: 50_000_000,
    questFee: 2_000_000,
    auraColor: 'red',
    auraLabel: 'ออร่าประจุไฟฟ้าสีแดงเพลิง (สูงสุด!)',
    totalBonusPoints: 198,
    expPenaltyPct: 30,
  },
];

export interface RebirthOfferingDef {
  itemId: string;
  label: string;
  sourceHint: string;
}

export const REBIRTH_OFFERINGS: RebirthOfferingDef[] = [
  { itemId: 'wiki_10373', label: 'เปลวไฟไร้วันดับ', sourceHint: 'ดรอปจาก บอส/มินิบอสไฟ หรือแลกด้วยเหรียญภูเขาไฟ' },
  { itemId: 'wiki_5994', label: 'แร่ผลึกน้ำแข็งบริสุทธิ์', sourceHint: 'ดรอปจาก อัศวินน้ำแข็ง/บอสไอซ์ซี่ หรือแลกด้วยเหรียญคลื่น' },
  { itemId: 'wiki_5515', label: 'ม้วนขนนก', sourceHint: 'ดรอปจาก คิง จุ๊/บอสสายลม หรือแลกด้วยเหรียญป่าดงดิบ' },
  { itemId: 'wiki_10187', label: 'อิฐร้อน', sourceHint: 'ดรอปจาก วุ้นเทพ/บอสวิหาร หรือแลกด้วยเหรียญกระดูกสัตว์' },
  { itemId: 'wiki_50609', label: 'คฑาแสงจันทร์', sourceHint: 'ดรอปจาก บอสราชินี หรือแลกด้วยเหรียญป่าดงดิบ' },
  { itemId: 'wiki_10931', label: 'เศษหินโบราณ', sourceHint: 'ดรอปจาก ท้าวจตุรกร หรือแลกด้วยเหรียญถ้ำใต้บาดาล' },
];

export const REBIRTH_RACE_SEALS: Record<'human' | 'asura', { itemId: string; label: string; hint: string }> = {
  human: {
    itemId: 'wiki_10261',
    label: 'สัญลักษณ์แห่งเผ่ามนุษย์',
    hint: 'ดรอปจากบอสโลก หรือแลกด้วยอำพันลึกลับ ×3',
  },
  asura: {
    itemId: 'wiki_10259',
    label: 'ตราอาร์ซูร่า',
    hint: 'ดรอปจากบอสโลก หรือแลกด้วยผลึกจตุรกร ×5',
  },
};

export interface RebirthQuizQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
}

export const REBIRTH_QUIZ_QUESTIONS: RebirthQuizQuestion[] = [
  {
    id: 'q1',
    question: 'ตัวละครต้องมีเลเวลเท่าใดจึงจะสามารถทำพิธีจุติได้?',
    options: ['เลเวล 45', 'เลเวล 80', 'เลเวล 99', 'เลเวล 120'],
    answerIndex: 2,
  },
  {
    id: 'q2',
    question: 'ตัวละครสามารถจุติได้สูงสุดกี่รอบ?',
    options: ['3 รอบ', '5 รอบ', '6 รอบ', '9 รอบ'],
    answerIndex: 2,
  },
  {
    id: 'q3',
    question: 'การจุติแต่ละรอบจะได้รับ Bonus Point ถาวรเพิ่มขึ้นกี่แต้ม?',
    options: ['+15 แต้ม', '+33 แต้ม', '+50 แต้ม', '+99 แต้ม'],
    answerIndex: 1,
  },
  {
    id: 'q4',
    question: 'เมื่อจุติครบ 6 รอบ ออร่าประจุไฟฟ้าประจำตัวจะเป็นสีใด?',
    options: ['สีแดง', 'สีเขียว', 'สีม่วง', 'สีขาว'],
    answerIndex: 0,
  },
  {
    id: 'q5',
    question: 'NPC ใดเป็นผู้ดำเนินพิธีจุติ ณ วิหารท้าวจตุรกร?',
    options: ['ปรมาจารย์ดีเบียม', 'เงาปริศนา', 'ผู้เฒ่าเห็ดหอม', 'แม่ค้าตลาดเซาท์เทิร์น'],
    answerIndex: 1,
  },
  {
    id: 'q6',
    question: 'หลังจากจุติแล้ว ทักษะการงานทั้ง 20 สายจะเป็นอย่างไร?',
    options: ['ถูกรีเซ็ตกลับเป็น Lv.1', 'หายไปครึ่งหนึ่ง', 'ยังคงอยู่ครบไม่ถูกรีเซ็ต', 'ต้องซื้อใบอนุญาตใหม่'],
    answerIndex: 2,
  },
  {
    id: 'q7',
    question: 'หลังทำพิธีจุติ ตัวละครจะเริ่มต้นใหม่ที่อาชีพใด?',
    options: ['คงอาชีพเดิมไว้', 'คาเดท / อสุราฝึกหัด เลเวล 1', 'คลาส 1 เลเวล 21', 'คลาส 2 เลเวล 41'],
    answerIndex: 1,
  },
  {
    id: 'q8',
    question: 'ธาตุใดโจมตีใส่ธาตุดินได้แรงขึ้น (ชนะทางธาตุ)?',
    options: ['ธาตุน้ำ', 'ธาตุไฟ', 'ธาตุลม', 'ธาตุดิน'],
    answerIndex: 1,
  },
];

export interface GachaPoolEntry {
  itemId: string;
  rarity: 'common' | 'rare' | 'epic' | 'legend';
  weight: number;
  qty: number;
}

export interface GachaBannerDef {
  id: 'normal' | 'premium';
  title: string;
  subtitle: string;
  currency: 'gold' | 'gems';
  costOne: number;
  costFive: number;
  pool: GachaPoolEntry[];
}

export const GACHA_BANNERS: Record<'normal' | 'premium', GachaBannerDef> = {
  normal: {
    id: 'normal',
    title: 'ตู้กาชาปองแห่งโชค (Billa)',
    subtitle: 'ลุ้นรับหินตีบวก อำพันประกัน ยาฟื้นฟู และอุปกรณ์ระดับกลาง-สูงด้วยเงินบิลล่า',
    currency: 'gold',
    costOne: 1200,
    costFive: 5400,
    pool: [
      { itemId: 'pot_hp_med', rarity: 'common', weight: 32, qty: 3 },
      { itemId: 'pot_mp_small', rarity: 'common', weight: 24, qty: 4 },
      { itemId: 'stone_upgrade', rarity: 'common', weight: 20, qty: 2 },
      { itemId: 'amber_insurance', rarity: 'rare', weight: 12, qty: 1 },
      { itemId: 'wiki_2210', rarity: 'rare', weight: 10, qty: 2 },
      { itemId: 'wiki_40056', rarity: 'epic', weight: 5, qty: 1 },
      { itemId: 'wiki_10941', rarity: 'epic', weight: 4, qty: 2 },
      { itemId: 'wp_asura_blade', rarity: 'legend', weight: 2, qty: 1 },
      { itemId: 'arm_asura_plate', rarity: 'legend', weight: 2, qty: 1 },
    ],
  },
  premium: {
    id: 'premium',
    title: 'ตู้กาชาปองตำนาน (เพชรอสุรินทร์)',
    subtitle: 'ลุ้นไอเทมแรร์ระดับเทพ กล่องสุ่ม Lv.80-89 ผลึกจิต คู่หู และศาสตราวุธมังกร',
    currency: 'gems',
    costOne: 100,
    costFive: 450,
    pool: [
      { itemId: 'wiki_2456', rarity: 'common', weight: 28, qty: 2 },
      { itemId: 'amber_insurance', rarity: 'common', weight: 24, qty: 2 },
      { itemId: 'wiki_10942', rarity: 'rare', weight: 18, qty: 2 },
      { itemId: 'wiki_40057', rarity: 'rare', weight: 14, qty: 1 },
      { itemId: 'wiki_10943', rarity: 'epic', weight: 10, qty: 1 },
      { itemId: 'wiki_40059', rarity: 'epic', weight: 8, qty: 1 },
      { itemId: 'wiki_40023', rarity: 'legend', weight: 3, qty: 1 },
      { itemId: 'wp_dragon_blade', rarity: 'legend', weight: 2, qty: 1 },
      { itemId: 'arm_diamond_plate', rarity: 'legend', weight: 2, qty: 1 },
      { itemId: 'acc_dragon_crown', rarity: 'legend', weight: 2, qty: 1 },
    ],
  },
};

export type SoulShopCategory =
  | 'hot'
  | 'vip'
  | 'upgrade'
  | 'utility'
  | 'pet'
  | 'fashion'
  | 'box';

export interface PremiumShopOffer {
  id: string;
  title: string;
  desc: string;
  longDesc?: string;
  currency: 'gold' | 'gems';
  price: number;
  itemId: string;
  qty: number;
  category?: SoulShopCategory;
  badgeText?: string;
  previewFashion?: { category: 'costume' | 'helmet' | 'mask' | 'wing' | 'mount'; id: number };
}

export const SOUL_SHOP_CATEGORIES: Array<{ id: SoulShopCategory; label: string }> = [
  { id: 'hot', label: 'สินค้าแนะนำ' },
  { id: 'vip', label: 'VIP & เก็บเลเวล' },
  { id: 'upgrade', label: 'ตีบวก & อัปเกรด' },
  { id: 'utility', label: 'อำนวยความสะดวก' },
  { id: 'pet', label: 'คู่หู & สัตว์ขี่' },
  { id: 'fashion', label: 'แฟชั่น & ปีก' },
  { id: 'box', label: 'กล่องสุ่มอุปกรณ์' },
];

export const PREMIUM_SHOP_ITEMS: PremiumShopOffer[] = [
  // === สินค้าแนะนำ (HOT / ยอดนิยมในร้านโซลอสุรา) ===
  {
    id: 'prem_gems_exchange',
    title: 'ถุงแลกโซลอสุรา (+100 โซล)',
    desc: 'ใช้เงินบิลล่า 15,000 G แลกโซลอสุรา 100 โซล',
    longDesc: 'แลกเปลี่ยนเงินบิลล่าในเกมเป็นแต้มโซลสำหรับเลือกซื้อไอเทม VIP แฟชั่น คู่หู และหินตีบวกในร้านค้าโซล',
    currency: 'gold',
    price: 15000,
    itemId: '__gems_100__',
    qty: 100,
    category: 'hot',
    badgeText: 'แลกโซล',
  },
  {
    id: 'soul_vip_30d',
    title: 'กล่อง VIP 30 วัน',
    desc: 'สิทธิพิเศษ VIP เต็มรูปแบบ พร้อมบัฟพลัง + โบนัสทรัพยากร',
    longDesc: 'เมื่อกดใช้งานจะได้รับสถานะบัฟ VIP ยาวนาน 30 นาทีเต็ม พร้อมของขวัญต้อนรับ: ดีเบียมลึกลับ x5, อำพันประกัน x3 และยาฟื้นฟูชั้นสูง x10',
    currency: 'gems',
    price: 390,
    itemId: 'wiki_2058',
    qty: 1,
    category: 'vip',
    badgeText: 'ขายดี',
  },
  {
    id: 'prem_amber_pack',
    title: 'ชุดอำพันประกัน x5',
    desc: 'กันระดับอาวุธ/เกราะแตกเมื่อตีบวกพลาด',
    longDesc: 'ไอเทมยอดนิยมของนักตีบวก ใช้ร่วมกับโต๊ะหลอมเพื่อป้องกันไอเทมเสียหายหรือลดระดับเมื่อตีบวกไม่สำเร็จ',
    currency: 'gems',
    price: 90,
    itemId: 'amber_insurance',
    qty: 5,
    category: 'upgrade',
    badgeText: 'แนะนำ',
  },
  {
    id: 'soul_pack_amber_60',
    title: 'กล่องใส่อำพันลึกลับ 60 ก้อน',
    desc: 'แพคใหญ่สุดคุ้ม เปิดรับอำพันประกันทันที x60 ก้อน',
    longDesc: 'เปิดกล่องเพื่อรับอำพันประกันความเสียหาย 60 ก้อนรวด สำหรับนักตีบวกสาย +9 ถึง +16',
    currency: 'gems',
    price: 490,
    itemId: 'wiki_2115',
    qty: 1,
    category: 'upgrade',
    badgeText: 'สุดคุ้ม',
  },
  {
    id: 'soul_fashion_vvip',
    title: 'กล่องแฟชัน VVIP',
    desc: 'เปิดสุ่มชุดแฟชั่นหรือหมวกระดับ VVIP เข้าห้องลองชุด',
    longDesc: 'สุ่มปลดล็อกชุดแฟชั่นหรูหราเข้าห้องลองชุดและสวมใส่ทันที พร้อมรับบัฟออร่า VVIP',
    currency: 'gems',
    price: 290,
    itemId: 'wiki_1264',
    qty: 1,
    category: 'fashion',
    badgeText: 'HOT',
    previewFashion: { category: 'costume', id: 1343 },
  },
  {
    id: 'prem_pet_box',
    title: 'ผอบวุ้นองครักษ์ (คู่หู)',
    desc: 'อัญเชิญคู่หูผู้ช่วยต่อสู้สายสมดุล',
    longDesc: 'กดใช้เพื่ออัญเชิญผอบวุ้นองครักษ์ร่วมต่อสู้ เก็บเลเวล ปลดล็อกสกิลช่วยตีมอนสเตอร์ และเพิ่มค่าพลังให้ตัวละคร',
    currency: 'gems',
    price: 250,
    itemId: 'wiki_40023',
    qty: 1,
    category: 'pet',
    badgeText: 'ยอดนิยม',
  },

  // === VIP & เก็บเลเวล ===
  {
    id: 'soul_vip_7d',
    title: 'กล่อง VIP 7 วัน',
    desc: 'สิทธิพิเศษ VIP ระดับกลาง + อำพันและดีเบียม',
    longDesc: 'เปิดรับบัฟ VIP ทันที พร้อมดีเบียม x2, อำพันประกัน x1 และยาฟื้นฟู x5',
    currency: 'gems',
    price: 150,
    itemId: 'wiki_2009',
    qty: 1,
    category: 'vip',
  },
  {
    id: 'soul_vip_1d',
    title: 'กล่อง VIP 1 วัน',
    desc: 'ทดลองสิทธิพิเศษ VIP ราคาประหยัด',
    longDesc: 'เปิดรับบัฟ VIP พร้อมดีเบียม x1 และยาฟื้นฟูฉุกเฉิน x3',
    currency: 'gems',
    price: 45,
    itemId: 'wiki_2008',
    qty: 1,
    category: 'vip',
  },
  {
    id: 'soul_exp_set_30d',
    title: 'ชุดเรียนรู้เร็วมากสุดคุ้ม (เช่า 30 วัน)',
    desc: 'เร่งพลังการเก็บเลเวลและค่าประสบการณ์ต่อเนื่อง',
    longDesc: 'กดใช้เพื่อรับบัฟเร่งพลังเก็บเลเวล + โบนัส EXP ทันทีเพื่อฟาร์มมอนสเตอร์ไวขึ้น',
    currency: 'gems',
    price: 240,
    itemId: 'wiki_1128',
    qty: 1,
    category: 'vip',
    badgeText: 'เก็บเวล',
  },
  {
    id: 'soul_exp_potion',
    title: 'ยาเรียนรู้เร็วมาก (เช่า) x3',
    desc: 'กดใช้รับโบนัส EXP + บัฟล่ามอนสเตอร์',
    longDesc: 'ช่วยเพิ่มประสบการณ์และเปิดบัฟเร่งพลังต่อสู้ 3 นาทีเต็ม',
    currency: 'gems',
    price: 75,
    itemId: 'wiki_1114',
    qty: 3,
    category: 'vip',
  },
  {
    id: 'soul_exp_200',
    title: 'ยาเพิ่ม EXP 200 (LV42 up) x3',
    desc: 'ดื่มแล้วได้ EXP ก้อนโต + บัฟเสริมพลัง',
    longDesc: 'เหมาะสำหรับปั้นตัวละครหลังเปลี่ยนอาชีพหรือเก็บเลเวลช่วง Lv.42 ขึ้นไป',
    currency: 'gems',
    price: 110,
    itemId: 'wiki_1220',
    qty: 3,
    category: 'vip',
  },
  {
    id: 'soul_buffy_1d',
    title: 'หนูขอบัฟเส้น 1 วัน x2',
    desc: 'เรียกพลังบัฟคุ้มครองเต็มพิกัดทุกที่ทุกเวลา',
    longDesc: 'ไม่ต้องกลับเมืองไปหาบัฟฟี่ กดใช้เพื่อรับบัฟเพิ่มพลังโจมตีและป้องกันยาวนาน',
    currency: 'gems',
    price: 85,
    itemId: 'wiki_1332',
    qty: 2,
    category: 'vip',
  },
  {
    id: 'soul_super_hึด',
    title: 'ซุปเปอร์ฮึดสู้ x5',
    desc: 'ฟื้น HP/MP พร้อมเปิดบัฟเพิ่มพลังต่อสู้ทันที',
    longDesc: 'ยาบัฟสารพัดประโยชน์ในร้านโซล กดใช้เพื่อฮีลและปลุกพลังโจมตีสูงสุด',
    currency: 'gems',
    price: 60,
    itemId: 'wiki_1060',
    qty: 5,
    category: 'vip',
  },

  // === ตีบวก & อัปเกรด ===
  {
    id: 'prem_ether_pack',
    title: 'อีเทอร์ลึกลับ x4',
    desc: 'วัตถุดิบสำคัญสำหรับหลอมเพิ่มพลังและปรับแต่งอุปกรณ์ขั้นสูง',
    longDesc: 'ใช้ในระบบหลอมอสุรา เพิ่มค่าพลังพื้นฐานและรีเซ็ต/อัปเกรดระดับอุปกรณ์',
    currency: 'gems',
    price: 120,
    itemId: 'wiki_2456',
    qty: 4,
    category: 'upgrade',
  },
  {
    id: 'soul_amber_small_pack',
    title: 'แพคอำพันสุดคุ้มระดับเล็ก',
    desc: 'เปิดรับอำพันประกัน x15 ก้อน + หินดีเบียม x3',
    longDesc: 'แพคเริ่มต้นสำหรับนักตีบวกสายประหยัด กดเปิดจากกระเป๋าเพื่อรับของทันที',
    currency: 'gems',
    price: 180,
    itemId: 'wiki_2378',
    qty: 1,
    category: 'upgrade',
    badgeText: 'คุ้มค่า',
  },
  {
    id: 'soul_debium_box_30',
    title: 'กล่องใส่ดีเบียม 30 ก้อน',
    desc: 'เปิดกล่องรับหินดีเบียมตีบวก x30 ก้อนทันที',
    longDesc: 'ชุดหินดีเบียมมาตรฐาน 30 ก้อนสำหรับลุยตีบวกอาวุธและชุดเกราะแบบไม่ต้องรอดรอป',
    currency: 'gems',
    price: 210,
    itemId: 'wiki_2363',
    qty: 1,
    category: 'upgrade',
  },
  {
    id: 'soul_ether_box_300',
    title: 'กล่องใส่อีเทอร์ลึกลับ 300 ก้อน',
    desc: 'เปิดรับอีเทอร์ลึกลับ x300 ก้อนรวด สำหรับสายหลอมตัวจริง',
    longDesc: 'กล่องใหญ่ระดับตำนาน เปิดรับอีเทอร์ลึกลับ 300 ก้อนเข้ากระเป๋าทันที',
    currency: 'gems',
    price: 690,
    itemId: 'wiki_2116',
    qty: 1,
    category: 'upgrade',
    badgeText: 'VIP Pack',
  },
  {
    id: 'soul_chance_good',
    title: 'ใบเพิ่มโอกาสชั้นดี x5',
    desc: 'เพิ่มโอกาสตีบวกสำเร็จ +12% ต่อครั้ง',
    longDesc: 'เลือกใช้งานในหน้าต่างตีบวกเพื่อเพิ่มเรตความสำเร็จ',
    currency: 'gems',
    price: 95,
    itemId: 'wiki_2065',
    qty: 5,
    category: 'upgrade',
  },
  {
    id: 'soul_chance_great',
    title: 'ใบเพิ่มโอกาสชั้นเยี่ยม x5',
    desc: 'เพิ่มโอกาสตีบวกสำเร็จ +22% ต่อครั้ง',
    longDesc: 'ตัวช่วยตีบวกขั้นสูง ลดความเสี่ยงพลาดในช่วง +7 ถึง +16',
    currency: 'gems',
    price: 165,
    itemId: 'wiki_2066',
    qty: 5,
    category: 'upgrade',
    badgeText: '+22%',
  },
  {
    id: 'soul_protect_good',
    title: 'ใบประกันความเสียหายชั้นดี x3',
    desc: 'กันระดับตีบวกลดและกันไอเทมแตก 100%',
    longDesc: 'ป้องกันความเสียหายทุกกรณีเมื่อตีบวกอาวุธ/เกราะระดับสูง',
    currency: 'gems',
    price: 195,
    itemId: 'wiki_2068',
    qty: 3,
    category: 'upgrade',
    badgeText: 'กันแตก 100%',
  },
  {
    id: 'soul_rainbow_debium',
    title: 'ดีเบียมสีรุ้ง แห่งแฟชั่น x2',
    desc: 'เปลี่ยนออร่าสีอาวุธตีบวกเป็นสีรุ้งสุดอลังการ',
    longDesc: 'ใช้ตีบวกสีอาวุธให้เกิดประกายสีรุ้งระดับแรร์ในเกมอสุรา',
    currency: 'gems',
    price: 160,
    itemId: 'wiki_10939',
    qty: 2,
    category: 'upgrade',
  },
  {
    id: 'soul_soul_gem',
    title: 'มณีวิญญาณ x5',
    desc: 'อัญมณีหลักสำหรับเจาะรู ฝัง และอัปเกรดรูนวิญญาณ',
    longDesc: 'ใช้ร่วมกับช่างเจาะรูรูนในระบบไอเทมเพื่อเพิ่มสเตตัสแฝงให้อาวุธและชุดเกราะ',
    currency: 'gems',
    price: 140,
    itemId: 'wiki_10987',
    qty: 5,
    category: 'upgrade',
  },

  // === อำนวยความสะดวก ===
  {
    id: 'soul_life_insurance',
    title: 'ประกันชีวิตชั้นดี x5',
    desc: 'ฟื้นฟู HP/MP เต็ม 100% พร้อมบัฟคุ้มครองทันที',
    longDesc: 'พกติดตัวไว้ยามเข้าดันเจี้ยนหรือล่าบอสใหญ่ กดใช้เพื่อฟื้นพลังเต็มทันที',
    currency: 'gems',
    price: 70,
    itemId: 'wiki_1004',
    qty: 5,
    category: 'utility',
  },
  {
    id: 'soul_revive_scroll',
    title: 'ใบชุบชีวิต x5',
    desc: 'ชุบพลังฟื้นฟูฉุกเฉินในสนามรบ',
    longDesc: 'กดใช้เพื่อฟื้น HP/MP และปลุกพลังต่อเนื่องขณะลงเรดบอส',
    currency: 'gems',
    price: 65,
    itemId: 'wiki_1109',
    qty: 5,
    category: 'utility',
  },
  {
    id: 'soul_skill_reset',
    title: 'น้ำยาลืมทักษะ',
    desc: 'รีเซ็ตแต้มสกิลทั้งหมดกลับเป็นแต้มอิสระทันที',
    longDesc: 'ต้องการเปลี่ยนสายการเล่นหรือจัดแต้มสกิลใหม่? ดื่มขวดนี้เพื่อรีเซ็ตแต้มสกิลทั้งหมด 100%',
    currency: 'gems',
    price: 130,
    itemId: 'wiki_1093',
    qty: 1,
    category: 'utility',
    badgeText: 'รีสกิล',
  },
  {
    id: 'soul_friend_warp',
    title: 'คาถาพาไปหาเพื่อน x5',
    desc: 'วาร์ปไปหาหัวหน้าหรือเพื่อนในปาร์ตี้ทันที',
    longDesc: 'กดใช้งานเพื่อเคลื่อนย้ายไปแผนที่และพิกัดของเพื่อนร่วมปาร์ตี้ที่ออนไลน์อยู่',
    currency: 'gems',
    price: 55,
    itemId: 'wiki_1108',
    qty: 5,
    category: 'utility',
  },
  {
    id: 'soul_move_scroll',
    title: 'คาถาเคลื่อนย้าย x10',
    desc: 'เคลื่อนย้ายฉับไวหรือกลับเมืองหลวงเซาท์เทิร์นฟอร์ท',
    longDesc: 'คัมภีร์เคลื่อนย้ายอเนกประสงค์ ใช้หลบภัยหรือกลับจุดเซฟอย่างรวดเร็ว',
    currency: 'gems',
    price: 45,
    itemId: 'wiki_1204',
    qty: 10,
    category: 'utility',
  },
  {
    id: 'soul_bag_expand',
    title: 'ยาเพิ่มขนาดพื้นที่เก็บของ (30 วัน)',
    desc: 'ดื่มแล้วได้โบนัสช่องเก็บของ/พลังกายพร้อมบัฟสนับสนุน',
    longDesc: 'เพิ่มความคล่องตัวระหว่างฟาร์มของยาว ๆ พร้อมบัฟเสริมสมรรถภาพ',
    currency: 'gems',
    price: 90,
    itemId: 'wiki_2463',
    qty: 1,
    category: 'utility',
  },
  {
    id: 'soul_leg_muscle',
    title: 'ยาเพิ่มกล้ามเนื้อขา (เช่า) x3',
    desc: 'เพิ่มความเร็วในการวิ่งและคล่องตัวชั่วคราว',
    longDesc: 'กดใช้เพื่อรับบัฟเพิ่มความเร็วและลดภาระในการเดินทางไกล',
    currency: 'gems',
    price: 50,
    itemId: 'wiki_2054',
    qty: 3,
    category: 'utility',
  },
  {
    id: 'soul_loot_potion',
    title: 'ยาเก็บของ (เช่า) x3',
    desc: 'เร่งความไวในการฟาร์มและเสริมพลังระหว่างลุยดันเจี้ยน',
    longDesc: 'ไอเทมคู่กายสายฟาร์มมอนสเตอร์ ช่วยฟื้นพลังและเพิ่มบัฟต่อเนื่อง',
    currency: 'gems',
    price: 50,
    itemId: 'wiki_2055',
    qty: 3,
    category: 'utility',
  },

  // === คู่หู & สัตว์ขี่ ===
  {
    id: 'soul_pet_ghost',
    title: 'ผอบผีน้อยยอดองครักษ์',
    desc: 'คู่หูสายเวทและสนับสนุน ช่วยยิงสกิลและเพิ่ม MATK/INT',
    longDesc: 'กดใช้จากกระเป๋าเพื่ออัญเชิญผอบผีน้อยยอดองครักษ์ร่วมเดินทาง',
    currency: 'gems',
    price: 260,
    itemId: 'wiki_40024',
    qty: 1,
    category: 'pet',
  },
  {
    id: 'soul_pet_squirrel',
    title: 'ผอบกระรอกเพื่อนรัก',
    desc: 'คู่หูสายว่องไว เพิ่ม AGI/LUK และโอกาสดรอปไอเทม',
    longDesc: 'กดใช้จากกระเป๋าเพื่ออัญเชิญผอบกระรอกเพื่อนรัก',
    currency: 'gems',
    price: 260,
    itemId: 'wiki_40025',
    qty: 1,
    category: 'pet',
  },
  {
    id: 'soul_pet_pocky',
    title: 'ผอบป๊อกกี้ยอดองครักษ์',
    desc: 'คู่หูสายโจมตีกายภาพ เพิ่ม ATK/STR อย่างโดดเด่น',
    longDesc: 'กดใช้จากกระเป๋าเพื่ออัญเชิญผอบป๊อกกี้ยอดองครักษ์',
    currency: 'gems',
    price: 280,
    itemId: 'wiki_40026',
    qty: 1,
    category: 'pet',
  },
  {
    id: 'soul_pet_asura',
    title: 'ผอบอสูรน้อย (แรร์)',
    desc: 'คู่หูระดับพรีเมียม โจมตีหนักพร้อมสกิลพิเศษรอบตัว',
    longDesc: 'ผอบคู่หูยอดนิยมจากโลกอสุรา แข็งแกร่งรอบด้านทั้ง PvE และล่าบอส',
    currency: 'gems',
    price: 380,
    itemId: 'wiki_40046',
    qty: 1,
    category: 'pet',
    badgeText: 'แรร์',
  },
  {
    id: 'soul_pet_iceknight',
    title: 'ผอบอัศวินน้ำแข็ง (แรร์)',
    desc: 'คู่หูสายแทงก์และดาเมจน้ำแข็ง เพิ่ม DEF/ATK สูง',
    longDesc: 'อัศวินน้ำแข็งคู่ใจพร้อมช่วยสกัดศัตรูและเสริมเกราะให้ผู้สวมใส่',
    currency: 'gems',
    price: 390,
    itemId: 'wiki_40047',
    qty: 1,
    category: 'pet',
    badgeText: 'แรร์',
  },
  {
    id: 'soul_mount_box_s',
    title: 'กล่องสุ่มพาหนะ ระดับ S',
    desc: 'เปิดสุ่มพาหนะขี่ระดับตำนานเข้าห้องลองชุดและขี่ได้ทันที',
    longDesc: 'สุ่มรับพาหนะระดับ S หลายแบบ เช่น มอเตอร์ไซค์ มังกร ยานอวกาศ หรือสัตว์อสุรา',
    currency: 'gems',
    price: 350,
    itemId: 'wiki_2455',
    qty: 1,
    category: 'pet',
    badgeText: 'สุ่ม S',
    previewFashion: { category: 'mount', id: 62006 },
  },
  {
    id: 'prem_powder_s',
    title: 'ผงตะโก้เกรด S x2',
    desc: 'วัตถุดิบพัฒนาร่างสัตว์ขี่ระดับสูงสุด',
    longDesc: 'ใช้พัฒนาขั้นสัตว์ขี่ในเมนูคู่หู/สัตว์ขี่เพื่อเพิ่มความเร็ววิ่งและค่าพลัง',
    currency: 'gems',
    price: 180,
    itemId: 'wiki_10943',
    qty: 2,
    category: 'pet',
  },
  {
    id: 'soul_tako_boss_box',
    title: 'กล่องสุ่มตะโก้บอส',
    desc: 'เปิดสุ่มขนมตะโก้จำแลงคู่หูระดับบอส (เกรด S)',
    longDesc: 'เปิดสุ่มรับขนมตะโก้จำแลงคู่หูระดับบอส (เช่น บอสราชินีแห่งป่าไม้, บอสไอซ์ซี่, บอสอินเฟอร์นอส, บอสอาราเนีย) สำหรับจำแลงร่างคู่หูหรือนำไปย่อยเป็นผงตะโก้เกรด S',
    currency: 'gems',
    price: 190,
    itemId: 'wiki_2908',
    qty: 1,
    category: 'pet',
  },

  // === แฟชั่น & ปีก ===
  {
    id: 'soul_wing_box',
    title: 'กล่องสุ่มปีกมหัศจรรย์',
    desc: 'เปิดสุ่มปีกแฟชั่นระดับสูงพร้อมสเตตัสเสริม',
    longDesc: 'สุ่มปลดล็อกปีกสวยสะดุดตาเข้าสู่ห้องลองชุดและสวมใส่ทันที',
    currency: 'gems',
    price: 260,
    itemId: 'wiki_2511',
    qty: 1,
    category: 'fashion',
    badgeText: 'สุ่มปีก',
    previewFashion: { category: 'wing', id: 1489 },
  },
  {
    id: 'soul_hat_box',
    title: 'กล่องสุ่มหมวกมหัศจรรย์',
    desc: 'เปิดสุ่มหมวกแฟชั่นหายากเข้าห้องลองชุดทันที',
    longDesc: 'รวมหมวกแฟชั่นเอกลักษณ์ของชาวอสุราหลายสิบแบบ',
    currency: 'gems',
    price: 190,
    itemId: 'wiki_2278',
    qty: 1,
    category: 'fashion',
    previewFashion: { category: 'helmet', id: 1327 },
  },
  {
    id: 'soul_costume_santa',
    title: 'ชุดซานต้า',
    desc: 'ชุดแฟชั่นเทศกาลสุดน่ารัก ใส่ได้ทุกเผ่าและทุกอาชีพ',
    longDesc: 'ปลดล็อกชุดซานต้าถาวร สามารถลองดูบนตัวละคร 360 องศาและกดซื้อใส่ได้ทันที',
    currency: 'gems',
    price: 220,
    itemId: 'wiki_1263',
    qty: 1,
    category: 'fashion',
    previewFashion: { category: 'costume', id: 1263 },
  },
  {
    id: 'soul_costume_iyara',
    title: 'ชุดอสุราไอยรา',
    desc: 'ชุดเกราะนักรบอสุราลายไทยสุดสง่างาม',
    longDesc: 'แฟชั่นระดับตำนานเอกลักษณ์เกมอสุรา สวมใส่เสริมบารมีและค่าพลัง',
    currency: 'gems',
    price: 320,
    itemId: 'wiki_1343',
    qty: 1,
    category: 'fashion',
    badgeText: 'ตำนาน',
    previewFashion: { category: 'costume', id: 1343 },
  },
  {
    id: 'soul_wing_michael',
    title: 'ปีกมิคาเอล',
    desc: 'ปีกเทพสวรรค์สีขาวทอง แผ่รัศมีศักดิ์สิทธิ์',
    longDesc: 'ปีกแฟชั่นยอดฮิตตลอดกาล ลองสวมใส่ในพรีวิวก่อนตัดสินใจซื้อได้',
    currency: 'gems',
    price: 360,
    itemId: 'wiki_1489',
    qty: 1,
    category: 'fashion',
    badgeText: 'ยอดนิยม',
    previewFashion: { category: 'wing', id: 1489 },
  },
  {
    id: 'soul_wing_reddragon',
    title: 'ปีกมังกรแดง',
    desc: 'ปีกมังกรเพลิงดุดันสำหรับสายลุย',
    longDesc: 'ปลดล็อกปีกมังกรแดงเข้าห้องลองชุดและเพิ่มโบนัสสเตตัสแฟชั่น',
    currency: 'gems',
    price: 340,
    itemId: 'wiki_1487',
    qty: 1,
    category: 'fashion',
    previewFashion: { category: 'wing', id: 1487 },
  },
  {
    id: 'soul_wing_darknight',
    title: 'ปีกรัตติกาลทมิฬ',
    desc: 'ปีกความมืดสีม่วงดำ ลึกลับและทรงพลัง',
    longDesc: 'ปลดล็อกปีกรัตติกาลทมิฬเข้าห้องลองชุดและสวมใส่ทันที',
    currency: 'gems',
    price: 340,
    itemId: 'wiki_1477',
    qty: 1,
    category: 'fashion',
    previewFashion: { category: 'wing', id: 1477 },
  },
  {
    id: 'soul_mount_onef',
    title: 'ยานยนต์แห่งอนาคต OneF',
    desc: 'พาหนะไฮเทค เพิ่มความเร็วเคลื่อนที่และเท่เหนือใคร',
    longDesc: 'พาหนะขับขี่ระดับพรีเมียม สามารถกดขี่โชว์ในเมืองเซาท์เทิร์นฟอร์ทได้ทันที',
    currency: 'gems',
    price: 450,
    itemId: 'wiki_62006',
    qty: 1,
    category: 'fashion',
    badgeText: 'VIP Mount',
    previewFashion: { category: 'mount', id: 62006 },
  },

  // === กล่องสุ่มอุปกรณ์ ===
  {
    id: 'soul_box_job40',
    title: 'กล่องอาวุธประจำอาชีพเลเวล 40',
    desc: 'เปิดสุ่มอาวุธสายอาชีพของตัวละคร Lv.35-48',
    longDesc: 'เหมาะสำหรับช่วงเปลี่ยนอาชีพคลาส 2 เปิดรับอาวุธตรงสายทันที',
    currency: 'gems',
    price: 110,
    itemId: 'wiki_2100',
    qty: 1,
    category: 'box',
  },
  {
    id: 'soul_box_60_69',
    title: 'กล่องใส่อุปกรณ์ระดับ 60-69',
    desc: 'เปิดสุ่มอาวุธ/เกราะ/ประดับช่วง Lv.60-69',
    longDesc: 'สุ่มยุทธภัณฑ์ระดับกลาง-สูงจากคลังสารานุกรมอสุรา',
    currency: 'gems',
    price: 165,
    itemId: 'wiki_40057',
    qty: 1,
    category: 'box',
  },
  {
    id: 'prem_box_80',
    title: 'กล่องใส่อุปกรณ์ระดับ 80-89',
    desc: 'เปิดสุ่มยุทธภัณฑ์ระดับสูงจากสารานุกรม',
    longDesc: 'สุ่มอาวุธและชุดเกราะระดับ End-Game Lv.80-89 พร้อมสเตตัสสูง',
    currency: 'gems',
    price: 220,
    itemId: 'wiki_40059',
    qty: 1,
    category: 'box',
    badgeText: 'Lv.80+',
  },
  {
    id: 'soul_box_gold_rare',
    title: 'กล่องสุ่มอาวุธแรร์ชื่อทอง',
    desc: 'เปิดสุ่มอาวุธหายาก Lv.60-99 พร้อมโบนัสตีบวกเริ่มต้น',
    longDesc: 'ลุ้นอาวุธชื่อทองระดับแรร์พร้อมโอกาสติดระดับ +3 ถึง +5 ตั้งแต่ออกจากกล่อง!',
    currency: 'gems',
    price: 320,
    itemId: 'wiki_2510',
    qty: 1,
    category: 'box',
    badgeText: 'ชื่อทอง',
  },
];

export const SOUL_SHOP_HOT_IDS = new Set([
  'prem_gems_exchange',
  'soul_vip_30d',
  'prem_amber_pack',
  'soul_pack_amber_60',
  'soul_fashion_vvip',
  'prem_pet_box',
  'soul_wing_michael',
  'soul_box_gold_rare',
]);

export const PLAYER_TITLE_LIST: string[] = [
  'นักผจญภัยฝึกหัด',
  'ผู้พิทักษ์เซาท์เทิร์นฟอร์ท',
  'นักล่ามอนสเตอร์',
  'ผู้พิชิตมหาบอสโลก',
  'ยอดฝีมือแห่งอสุรินทร์',
  'ราชาแห่งสายฟ้าจุติ',
  'มหาเศรษฐีแห่งตลาด',
];


