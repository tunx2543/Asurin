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

export interface SoulGemOption {
  type: 'attack' | 'defense' | 'support';
  name: string;
  gemItemId: string;
  stat: 'atk' | 'matk' | 'critPct' | 'def' | 'mdef' | 'maxHp' | 'hit' | 'flee' | 'maxMp';
  label: string;
  valuesByRank: [number, number, number]; // R1, R2, R3
}

export const SOUL_GEM_OPTIONS: SoulGemOption[] = [
  { type: 'attack', name: 'มณีวิญญาณ โจมตี (ATK)', gemItemId: 'wiki_10992', stat: 'atk', label: 'พลังโจมตีกายภาพ', valuesByRank: [28, 38, 48] },
  { type: 'attack', name: 'มณีวิญญาณ โจมตี (MATK)', gemItemId: 'wiki_10992', stat: 'matk', label: 'พลังโจมตีเวท', valuesByRank: [28, 38, 48] },
  { type: 'attack', name: 'มณีวิญญาณ โจมตี (CRIT)', gemItemId: 'wiki_10992', stat: 'critPct', label: 'อัตราคริติคอล (%)', valuesByRank: [3, 4, 5] },
  { type: 'defense', name: 'มณีวิญญาณ ป้องกัน (DEF)', gemItemId: 'wiki_10993', stat: 'def', label: 'พลังป้องกันกายภาพ', valuesByRank: [18, 26, 36] },
  { type: 'defense', name: 'มณีวิญญาณ ป้องกัน (HP)', gemItemId: 'wiki_10993', stat: 'maxHp', label: 'พลังชีวิตสูงสุด', valuesByRank: [260, 420, 620] },
  { type: 'defense', name: 'มณีวิญญาณ ป้องกัน (MDEF)', gemItemId: 'wiki_10993', stat: 'mdef', label: 'พลังต้านทานเวท', valuesByRank: [18, 26, 36] },
  { type: 'support', name: 'มณีวิญญาณ สนับสนุน (HIT)', gemItemId: 'wiki_10994', stat: 'hit', label: 'ความแม่นยำ', valuesByRank: [16, 24, 34] },
  { type: 'support', name: 'มณีวิญญาณ สนับสนุน (FLEE)', gemItemId: 'wiki_10994', stat: 'flee', label: 'อัตราหลบหลีก', valuesByRank: [14, 21, 30] },
  { type: 'support', name: 'มณีวิญญาณ สนับสนุน (MP)', gemItemId: 'wiki_10994', stat: 'maxMp', label: 'พลังเวทสูงสุด', valuesByRank: [120, 210, 320] },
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

