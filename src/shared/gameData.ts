import { ASURA_WIKI_MONSTERS_DATA } from './asuraBossesData';
import { JOBS, JOB_ORDER } from './jobsData';
import { WIKI_MONSTERS } from './wikiCatalog';
import { WIKI_MAP_DETAILS } from './wikiMapDetails';
import {
  buildAllConnectedMaps,
  CORE_WIKI_ALIAS,
  isClearPos,
  snapClearPos,
  wikiCellToWorld,
} from './worldBuilder';
import type {
  ItemDef,
  JobDef,
  JobId,
  MapDef,
  MapId,
  MonsterDef,
  NpcDef,
  QuestDef,
} from './types';

export { JOBS, JOB_ORDER };
export const CLASSES: Record<JobId, JobDef> = JOBS;

export const ITEMS: Record<string, ItemDef> = {
  pot_hp_small: {
    id: 'pot_hp_small',
    wikiId: 20007,
    name: 'เรดโพชั่น (โพชั่นทั่วไป)',
    category: 'consumable',
    description: 'ฟื้นฟู HP 120 หน่วยทันที (อ้างอิงไอเทม #20007 จาก Asura Wiki)',
    buyPrice: 30,
    sellPrice: 10,
    weight: 1,
    hpRestore: 120,
    color: '#ef4444',
  },
  pot_hp_med: {
    id: 'pot_hp_med',
    wikiId: 1051,
    name: 'น้ำยาโพชั่นเพิ่มพลังกายอย่างดี',
    category: 'consumable',
    description: 'ฟื้นฟู HP 420 หน่วยทันที (#1051)',
    buyPrice: 120,
    sellPrice: 40,
    weight: 1.5,
    hpRestore: 420,
    color: '#dc2626',
  },
  pot_mp_small: {
    id: 'pot_mp_small',
    wikiId: 1094,
    name: 'น้ำยาโพชั่นเพิ่มพลังเวทอย่างดี',
    category: 'consumable',
    description: 'ฟื้นฟู MP 110 หน่วยทันที (#1094)',
    buyPrice: 50,
    sellPrice: 18,
    weight: 1,
    mpRestore: 110,
    color: '#3b82f6',
  },
  scroll_town: {
    id: 'scroll_town',
    wikiId: 1095,
    name: 'ใบวาร์ปกลับเซาท์เทิร์นฟอร์ท',
    category: 'scroll',
    description: 'เคลื่อนย้ายกลับสู่ปราสาทเซาท์เทิร์นฟอร์ททันที (#1095)',
    buyPrice: 100,
    sellPrice: 30,
    weight: 0.5,
    color: '#38bdf8',
  },
  rebirth_set_box: {
    id: 'rebirth_set_box',
    wikiId: 1061,
    name: 'กล่องชุดเซ็ตจุติแห่งเงาปริศนา',
    category: 'consumable',
    isMysteryBox: true,
    description: 'ของขวัญจากพิธีจุติ! กดใช้เพื่อสุ่มรับอาวุธ/ชุดระดับจุติ (จุติ 1–6) และยาฟื้นพลังชั้นเลิศ',
    buyPrice: 25000,
    sellPrice: 5000,
    weight: 2,
    color: '#38bdf8',
  },
  stone_upgrade: {
    id: 'stone_upgrade',
    wikiId: 10214,
    name: 'ดีเบียมสีแดง แห่งการทำลาย',
    category: 'material',
    description: 'แร่ตีบวกตำนานอสุรา ใช้ตีบวกอุปกรณ์ตั้งแต่ +1 (ทาส) ถึง +16 (เทพ)',
    buyPrice: 500,
    sellPrice: 150,
    weight: 1,
    color: '#f59e0b',
  },
  amber_insurance: {
    id: 'amber_insurance',
    wikiId: 2281,
    name: 'อำพันลึกลับ (ประกันดีเบียม)',
    category: 'material',
    description: 'ใช้เป็นประกันดีเบียม ป้องกันไม่ให้อุปกรณ์ลดระดับเมื่อตีบวกล้มเหลว',
    buyPrice: 2500,
    sellPrice: 650,
    weight: 1,
    color: '#fbbf24',
  },
  mat_jelly: {
    id: 'mat_jelly',
    wikiId: 10068,
    name: 'เมือกวุ้นสีเขียว',
    category: 'material',
    description: 'ของดรอปจากวุ้นแห่งทุ่งเซาท์เทิร์นไชร์ ขายร้านค้าได้ราคาดี',
    buyPrice: 30,
    sellPrice: 24,
    weight: 1,
    color: '#4ade80',
  },
  mat_tusk: {
    id: 'mat_tusk',
    wikiId: 5307,
    name: 'ตราเขี้ยวทมิฬ',
    category: 'material',
    description: 'สัญลักษณ์ของกองทัพเขี้ยวทมิฬแห่งป่าวินเดิลวู้ด',
    buyPrice: 75,
    sellPrice: 58,
    weight: 1.5,
    color: '#e5e7eb',
  },
  mat_crystal: {
    id: 'mat_crystal',
    wikiId: 5206,
    name: 'ผลึกวิญญาณจตุรกร',
    category: 'material',
    description: 'ผลึกเวทโบราณจากวิหารจตุรกร',
    buyPrice: 185,
    sellPrice: 125,
    weight: 2,
    color: '#a855f7',
  },
  // Real Weapons from https://asura-wiki.online/items
  wp_iron_sword: {
    id: 'wp_iron_sword',
    wikiId: 42003,
    name: 'ดาบเหล็กปลายแหลม',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'melee',
    allowedClasses: ['cadet', 'fighter', 'berserker', 'paladin', 'blademaster', 'apprentice', 'warrior', 'warlord'],
    weight: 10,
    minLevel: 1,
    description: 'ดาบ Lv.15 (ปลดล็อกเริ่มต้น) · นักรบฝึกหัด/ไฟเตอร์/เบลดมาสเตอร์/นักรบ/ขุนศึก · +18 ATK, +2 STR',
    buyPrice: 280,
    sellPrice: 95,
    atkBonus: 18,
    statBonuses: { str: 2 },
    color: '#cbd5e1',
  },
  wp_asura_blade: {
    id: 'wp_asura_blade',
    wikiId: 42008,
    name: 'ดาบโค้งพิเศษ',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'melee',
    allowedClasses: ['cadet', 'fighter', 'berserker', 'paladin', 'blademaster', 'apprentice', 'warrior', 'warlord'],
    weight: 12,
    minLevel: 21,
    description: 'ดาบ Lv.21+ (#42008) · นักรบฝึกหัด/ไฟเตอร์/เบลดมาสเตอร์/นักรบ/ขุนศึก · +52 ATK, +4 STR, +2 VIT',
    buyPrice: 1850,
    sellPrice: 620,
    atkBonus: 52,
    statBonuses: { str: 4, vit: 2 },
    color: '#f97316',
  },
  wp_asura_knuckle: {
    id: 'wp_asura_knuckle',
    wikiId: 43706,
    name: 'สนับมือลงอาคม',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'melee',
    allowedClasses: ['warrior', 'champion'],
    weight: 7,
    minLevel: 41,
    description: 'สนับมือ Lv.41+ (#43706) · เฉพาะนักรบและจ้าวสังเวียน · +68 ATK, +5 AGI, +3 STR',
    buyPrice: 3600,
    sellPrice: 1200,
    atkBonus: 68,
    statBonuses: { agi: 5, str: 3 },
    color: '#fb7185',
  },
  wp_shadow_dagger: {
    id: 'wp_shadow_dagger',
    wikiId: 50413,
    name: 'มีดสั้นพยัคฆ์คำราม',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'melee',
    allowedClasses: ['ranger', 'assassin', 'sharpshooter', 'treasurehunter'],
    weight: 6,
    minLevel: 41,
    description: 'มีดสั้น Lv.41+ (#50413) · สายเรนเจอร์/แอสแซสซิน/เทรเชอร์ฮันเตอร์ · +64 ATK, +6 AGI, +4 DEX',
    buyPrice: 3400,
    sellPrice: 1150,
    atkBonus: 64,
    statBonuses: { agi: 6, dex: 4 },
    color: '#a855f7',
  },
  wp_oak_staff: {
    id: 'wp_oak_staff',
    wikiId: 50618,
    name: 'ไม้เท้าหัววุ้น',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'magic',
    allowedClasses: ['caster', 'wizard', 'cleric', 'warlock', 'apprentice', 'magician', 'oracle', 'necrolyte', 'shaman'],
    isTwoHanded: true,
    weight: 9,
    minLevel: 1,
    description: 'ไม้เท้า (2 มือ) Lv.10 · สายแคสเตอร์/วิซาร์ด/ผู้ใช้มนตรา · +20 MATK, +2 INT',
    buyPrice: 280,
    sellPrice: 95,
    atkBonus: 5,
    matkBonus: 20,
    statBonuses: { int: 2 },
    color: '#a78bfa',
  },
  wp_flame_staff: {
    id: 'wp_flame_staff',
    wikiId: 50631,
    name: 'ไม้เท้าประกายแห่งเพลิง',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'magic',
    allowedClasses: ['caster', 'wizard', 'cleric', 'warlock', 'magician', 'oracle', 'necrolyte', 'shaman'],
    isTwoHanded: true,
    weight: 11,
    minLevel: 41,
    description: 'ไม้เท้า (2 มือ) Lv.41+ (#50631) · แคสเตอร์/วิซาร์ด/วอร์ล็อก/ผู้สื่อวิญญาณ · +72 MATK, +6 INT, +2 DEX',
    buyPrice: 3800,
    sellPrice: 1250,
    atkBonus: 16,
    matkBonus: 72,
    statBonuses: { int: 6, dex: 2 },
    color: '#fb923c',
  },
  wp_hunter_bow: {
    id: 'wp_hunter_bow',
    wikiId: 50505,
    name: 'ธนูฝึกหัดชั้น 1',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'ranged',
    allowedClasses: ['ranger', 'sharpshooter', 'assassin', 'treasurehunter'],
    isTwoHanded: true,
    requiredAmmoKind: 'arrow',
    weight: 8,
    minLevel: 1,
    description: 'ธนู (2 มือ) Lv.10 · ใช้ลูกธนู · สายเรนเจอร์/ชาร์ปชูตเตอร์ · +18 ATK, +2 AGI, +2 DEX',
    buyPrice: 280,
    sellPrice: 95,
    atkBonus: 18,
    statBonuses: { agi: 2, dex: 2 },
    color: '#34d399',
  },
  wp_gale_bow: {
    id: 'wp_gale_bow',
    wikiId: 50507,
    name: 'คันศรล่องนภา',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'ranged',
    allowedClasses: ['ranger', 'sharpshooter', 'treasurehunter'],
    isTwoHanded: true,
    requiredAmmoKind: 'arrow',
    weight: 10,
    minLevel: 40,
    description: 'ธนู (2 มือ) Lv.40+ (#50507) · ใช้ลูกธนู · เรนเจอร์/ชาร์ปชูตเตอร์ · +64 ATK, +5 AGI, +5 DEX',
    buyPrice: 2600,
    sellPrice: 880,
    atkBonus: 64,
    statBonuses: { agi: 5, dex: 5 },
    color: '#2dd4bf',
  },
  wp_imperial_rifle: {
    id: 'wp_imperial_rifle',
    wikiId: 50901,
    name: 'ปืนไรเฟิลจู่โจม',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'ranged',
    allowedClasses: ['centurion'],
    isTwoHanded: true,
    requiredAmmoKind: 'rifle_bullet',
    weight: 14,
    minLevel: 41,
    description: 'ปืนไรเฟิล (2 มือ) Lv.41+ (#50901) · ใช้กระสุนไรเฟิล · +74 ATK, +5 DEX, +3 VIT',
    buyPrice: 3900,
    sellPrice: 1300,
    atkBonus: 74,
    statBonuses: { dex: 5, vit: 3 },
    color: '#60a5fa',
  },
  wp_lotus_mace: {
    id: 'wp_lotus_mace',
    wikiId: 42100,
    name: 'คฑาสำหรับฝึก',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'hybrid',
    allowedClasses: ['caster', 'wizard', 'cleric', 'warlock', 'apprentice', 'magician', 'oracle', 'necrolyte', 'shaman'],
    weight: 8,
    minLevel: 1,
    description: 'คฑา Lv.5 (ปลดล็อกเริ่มต้น) · แคสเตอร์/เครลิค/วอร์ล็อก/ผู้ใช้มนตรา · +14 ATK, +18 MATK, +2 INT',
    buyPrice: 260,
    sellPrice: 85,
    atkBonus: 14,
    matkBonus: 18,
    statBonuses: { int: 2, vit: 1 },
    color: '#facc15',
  },
  wp_celestial_rod: {
    id: 'wp_celestial_rod',
    wikiId: 50673,
    name: 'ลูกแก้วไสยเวท',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'hybrid',
    allowedClasses: ['warlock', 'cleric', 'oracle', 'necrolyte', 'shaman'],
    weight: 7,
    minLevel: 41,
    description: 'ลูกแก้ว Lv.41+ (#50673) · วอร์ล็อก/เครลิค/นักพยากรณ์/ผู้สื่อวิญญาณ/คนทรง · +28 ATK, +66 MATK, +5 INT, +4 VIT',
    buyPrice: 3600,
    sellPrice: 1200,
    atkBonus: 28,
    matkBonus: 66,
    statBonuses: { int: 5, vit: 4 },
    color: '#fde047',
  },
  // Armor & Accessories
  arm_traveler: {
    id: 'arm_traveler',
    wikiId: 43800,
    name: 'เสื้อชาวบ้าน',
    category: 'armor',
    equipSlot: 'armor',
    weight: 8,
    minLevel: 1,
    description: 'เกราะ Lv.1 (#43800) · ทุกอาชีพ · +11 DEF, +2 VIT',
    buyPrice: 190,
    sellPrice: 65,
    defBonus: 11,
    statBonuses: { vit: 2 },
    color: '#94a3b8',
  },
  arm_asura_plate: {
    id: 'arm_asura_plate',
    wikiId: 43825,
    name: 'เกราะแม่ทัพหลวงอสุรา',
    category: 'armor',
    equipSlot: 'armor',
    weight: 18,
    minLevel: 21,
    description: 'เกราะ Lv.21+ (#43825) · ทุกอาชีพ · +34 DEF, +4 VIT, +2 STR',
    buyPrice: 1850,
    sellPrice: 620,
    defBonus: 34,
    statBonuses: { vit: 4, str: 2 },
    color: '#d97706',
  },
  acc_jade_ring: {
    id: 'acc_jade_ring',
    wikiId: 1166,
    name: 'แหวนออร่าทำลายล้าง',
    category: 'accessory',
    equipSlot: 'accessory',
    weight: 1,
    minLevel: 1,
    description: 'เครื่องประดับ (#1166) · ทุกอาชีพ · +6 DEF, +2 ALL STATS',
    buyPrice: 1200,
    sellPrice: 380,
    defBonus: 6,
    statBonuses: { str: 2, agi: 2, vit: 2, int: 2, dex: 2 },
    color: '#10b981',
  },
  // MVP Boss Drops from Asura Wiki
  wp_kaiser_flame: {
    id: 'wp_kaiser_flame',
    wikiId: 50700,
    name: 'ดาบราชันย์เขี้ยวอัคคี',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'melee',
    allowedClasses: ['cadet', 'fighter', 'berserker', 'paladin', 'blademaster', 'apprentice', 'warrior', 'warlord'],
    weight: 14,
    minLevel: 40,
    description: 'ดาบ Lv.40 (บอส ไกเซอร์ ออกญาเขี้ยวทมิฬ · #50700) · +82 ATK, +8 STR, +4 VIT, +3 LUK',
    buyPrice: 18000,
    sellPrice: 6000,
    atkBonus: 82,
    statBonuses: { str: 8, vit: 4, luk: 3 },
    color: '#ef4444',
  },
  wp_dragon_blade: {
    id: 'wp_dragon_blade',
    wikiId: 50149,
    name: 'กระบี่มังกรคลั่ง',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'melee',
    allowedClasses: ['fighter', 'paladin', 'centurion', 'blademaster', 'warlord'],
    weight: 13,
    minLevel: 70,
    description: 'กระบี่ Lv.70+ (บอส ราชามังกร เกเลี่ยน · #50149) · +145 ATK, +9 STR, +5 AGI, +2 LUK',
    buyPrice: 26000,
    sellPrice: 8800,
    atkBonus: 145,
    statBonuses: { str: 9, agi: 5, luk: 2 },
    color: '#dc2626',
  },
  wp_glacier_spear: {
    id: 'wp_glacier_spear',
    wikiId: 50336,
    name: 'หอกทลายสวรรค์',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'hybrid',
    allowedClasses: ['fighter', 'paladin', 'warlord'],
    isTwoHanded: true,
    weight: 22,
    minLevel: 80,
    description: 'หอก (2 มือ) Lv.80+ (บอส เกลซเซอร์ & คอร์รัปเซอร์ · #50336) · +158 ATK, +45 MATK, +8 STR, +6 VIT',
    buyPrice: 28000,
    sellPrice: 9500,
    atkBonus: 158,
    matkBonus: 45,
    statBonuses: { str: 8, vit: 6, int: 3 },
    color: '#38bdf8',
  },
  wp_dullahan_bow: {
    id: 'wp_dullahan_bow',
    wikiId: 50573,
    name: 'คันศรผู้พิชิต',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'ranged',
    allowedClasses: ['ranger', 'sharpshooter'],
    isTwoHanded: true,
    requiredAmmoKind: 'arrow',
    weight: 12,
    minLevel: 80,
    description: 'ธนู (2 มือ) Lv.80+ (บอส ดูลาฮาน & เคออสติค · #50573) · ใช้ลูกธนู · +154 ATK, +9 AGI, +8 DEX, +4 LUK',
    buyPrice: 27000,
    sellPrice: 9000,
    atkBonus: 154,
    statBonuses: { agi: 9, dex: 8, luk: 4 },
    color: '#a855f7',
  },
  wp_jack_rifle: {
    id: 'wp_jack_rifle',
    wikiId: 50933,
    name: 'ปืนพกทลายมิติ',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'ranged',
    allowedClasses: ['treasurehunter', 'centurion'],
    requiredAmmoKind: 'pistol_bullet',
    weight: 10,
    minLevel: 80,
    description: 'ปืนพก Lv.80+ (บอส แจ็ค ดิ สปอย์เรอร์ · #50933) · ใช้กระสุนปืนพก · +156 ATK, +9 DEX, +5 VIT, +5 LUK',
    buyPrice: 27500,
    sellPrice: 9200,
    atkBonus: 156,
    statBonuses: { dex: 9, vit: 5, luk: 5 },
    color: '#10b981',
  },
  wp_icy_staff: {
    id: 'wp_icy_staff',
    wikiId: 50737,
    name: 'คฑาสุดขั้วจอมเวทมนตร์',
    category: 'weapon',
    equipSlot: 'weapon',
    weaponArchetype: 'magic',
    allowedClasses: ['caster', 'wizard', 'warlock', 'magician', 'oracle', 'necrolyte'],
    weight: 11,
    minLevel: 80,
    description: 'คฑา Lv.80+ (บอส ไอซ์ซี่ นางพญาน้ำแข็ง · #50737) · +42 ATK, +168 MATK, +10 INT, +5 DEX, +4 LUK',
    buyPrice: 29000,
    sellPrice: 9800,
    atkBonus: 42,
    matkBonus: 168,
    statBonuses: { int: 10, dex: 5, luk: 4 },
    color: '#60a5fa',
  },
  arm_diamond_plate: {
    id: 'arm_diamond_plate',
    wikiId: 60544,
    name: 'เกราะสุริยันพิสุทธิ์',
    category: 'armor',
    equipSlot: 'armor',
    weight: 26,
    minLevel: 65,
    description: 'เกราะ Lv.65+ (บอสโลก · #60544) · ทุกอาชีพ · +88 DEF, +8 VIT, +4 STR, +2 AGI',
    buyPrice: 24000,
    sellPrice: 8000,
    defBonus: 88,
    statBonuses: { vit: 8, str: 4, agi: 2 },
    color: '#f59e0b',
  },
  arm_shadow_garb: {
    id: 'arm_shadow_garb',
    wikiId: 43826,
    name: 'เกราะจอมยุทธพเนจร',
    category: 'armor',
    equipSlot: 'armor',
    weight: 20,
    minLevel: 65,
    description: 'เกราะ Lv.65+ (บอส อินเฟอร์นอส · #43826) · ทุกอาชีพ · +74 DEF, +8 AGI, +6 DEX, +6 LUK',
    buyPrice: 23000,
    sellPrice: 7600,
    defBonus: 74,
    statBonuses: { agi: 8, dex: 6, luk: 6 },
    color: '#6366f1',
  },
  acc_dragon_crown: {
    id: 'acc_dragon_crown',
    wikiId: 1963,
    name: 'มงกุฎน้ำแข็ง',
    category: 'accessory',
    equipSlot: 'accessory',
    weight: 2,
    minLevel: 40,
    description: 'เครื่องประดับบอสโลก Lv.40+ (#1963) · ทุกอาชีพ · +18 DEF, +4 ALL STATS, +6 LUK',
    buyPrice: 16000,
    sellPrice: 5400,
    defBonus: 18,
    statBonuses: { str: 4, agi: 4, vit: 4, int: 4, dex: 4, luk: 6 },
    color: '#22d3ee',
  },
};

const BASE_MONSTERS: Record<string, MonsterDef> = {
  slime_green: {
    id: 'slime_green',
    wikiId: '1',
    wikiImgUrl: 'https://asura-wiki.online/assets/img/monsters/m_1.gif?v=5',
    element: 'ธาตุน้ำ',
    rank: 'ทั่วไป',
    name: 'วุ้น',
    level: 1,
    maxHp: 90,
    atk: 11,
    def: 2,
    flee: 4,
    expReward: 42,
    goldMin: 15,
    goldMax: 28,
    moveSpeed: 58,
    aggroRange: 170,
    attackRange: 44,
    attackCooldownMs: 1500,
    behavior: 'patrol',
    radius: 20,
    color: '#4ade80',
    accentColor: '#15803d',
    respawnMs: 5000,
    drops: [
      { itemId: 'mat_jelly', chance: 0.65 },
      { itemId: 'pot_hp_small', chance: 0.25 },
      { itemId: 'stone_upgrade', chance: 0.12 },
    ],
  },
  slime_fire: {
    id: 'slime_fire',
    wikiId: '149',
    wikiImgUrl: 'https://asura-wiki.online/assets/img/monsters/m_1.gif?v=5',
    element: 'ธาตุไฟ',
    rank: 'ทั่วไป',
    name: 'วุ้นอสุรา',
    level: 3,
    maxHp: 170,
    atk: 18,
    def: 4,
    flee: 8,
    expReward: 82,
    goldMin: 26,
    goldMax: 48,
    moveSpeed: 72,
    aggroRange: 210,
    attackRange: 48,
    attackCooldownMs: 1350,
    behavior: 'patrol',
    radius: 22,
    color: '#fb923c',
    accentColor: '#c2410c',
    respawnMs: 6000,
    drops: [
      { itemId: 'pot_hp_small', chance: 0.35 },
      { itemId: 'pot_mp_small', chance: 0.25 },
      { itemId: 'stone_upgrade', chance: 0.15 },
    ],
  },
  rabbit: {
    id: 'rabbit',
    wikiId: '5',
    wikiImgUrl: 'https://asura-wiki.online/assets/img/monsters/m_5.gif?v=5',
    element: 'ธาตุน้ำ',
    rank: 'ทั่วไป',
    name: 'ดุ๊กกี้',
    level: 5,
    maxHp: 225,
    atk: 23,
    def: 5,
    flee: 14,
    expReward: 118,
    goldMin: 35,
    goldMax: 62,
    moveSpeed: 118,
    aggroRange: 230,
    attackRange: 50,
    attackCooldownMs: 1100,
    behavior: 'flanker',
    radius: 21,
    color: '#e2e8f0',
    accentColor: '#38bdf8',
    respawnMs: 6000,
    drops: [
      { itemId: 'pot_hp_small', chance: 0.3 },
      { itemId: 'arm_traveler', chance: 0.12 },
      { itemId: 'stone_upgrade', chance: 0.18 },
    ],
  },
  boar: {
    id: 'boar',
    wikiId: '12',
    wikiImgUrl: 'https://asura-wiki.online/assets/img/monsters/m_12.gif?v=5',
    element: 'ธาตุดิน',
    rank: 'ทั่วไป',
    name: 'ทหารแตกทัพเขี้ยวทมิฬ',
    level: 17,
    maxHp: 440,
    atk: 35,
    def: 9,
    flee: 12,
    expReward: 220,
    goldMin: 58,
    goldMax: 98,
    moveSpeed: 96,
    aggroRange: 270,
    attackRange: 170,
    attackCooldownMs: 1900,
    behavior: 'charger',
    radius: 28,
    color: '#78350f',
    accentColor: '#f59e0b',
    respawnMs: 7500,
    drops: [
      { itemId: 'mat_tusk', chance: 0.6 },
      { itemId: 'pot_hp_med', chance: 0.28 },
      { itemId: 'stone_upgrade', chance: 0.25 },
    ],
  },
  dark_imp: {
    id: 'dark_imp',
    wikiId: '11',
    wikiImgUrl: 'https://asura-wiki.online/assets/img/monsters/m_15.gif?v=5',
    element: 'ธาตุดิน',
    rank: 'ทั่วไป',
    name: 'พิกม่า',
    level: 16,
    maxHp: 530,
    atk: 42,
    def: 11,
    flee: 18,
    expReward: 320,
    goldMin: 80,
    goldMax: 138,
    moveSpeed: 88,
    aggroRange: 300,
    attackRange: 240,
    attackCooldownMs: 1800,
    behavior: 'kiter',
    radius: 25,
    color: '#6d28d9',
    accentColor: '#c084fc',
    respawnMs: 8000,
    drops: [
      { itemId: 'mat_crystal', chance: 0.55 },
      { itemId: 'pot_mp_small', chance: 0.35 },
      { itemId: 'stone_upgrade', chance: 0.28 },
    ],
  },
  boss_asura: {
    id: 'boss_asura',
    wikiId: '1525',
    wikiImgUrl: 'https://asura-wiki.online/assets/img/monsters/m_66.gif?v=5',
    element: 'ธาตุดิน',
    rank: 'มินิบอส',
    name: 'วุ้นเกเร (มินิบอส)',
    level: 15,
    maxHp: 1980,
    atk: 65,
    def: 16,
    flee: 16,
    expReward: 1150,
    goldMin: 290,
    goldMax: 480,
    moveSpeed: 84,
    aggroRange: 340,
    attackRange: 155,
    attackCooldownMs: 2200,
    behavior: 'boss',
    radius: 44,
    color: '#991b1b',
    accentColor: '#fbbf24',
    isBoss: true,
    respawnMs: 20000,
    drops: [
      { itemId: 'stone_upgrade', chance: 1.0 },
      { itemId: 'acc_jade_ring', chance: 0.45 },
      { itemId: 'wp_asura_blade', chance: 0.25 },
      { itemId: 'wp_flame_staff', chance: 0.25 },
      { itemId: 'pot_hp_med', chance: 0.9 },
    ],
  },
  asura_guard: {
    id: 'asura_guard',
    wikiId: '1504',
    wikiImgUrl: 'https://asura-wiki.online/assets/img/monsters/m_57.gif?v=5',
    element: 'ธาตุน้ำ',
    rank: 'มินิบอส',
    name: 'แมดดอก นายกองเขี้ยวทมิฬ',
    level: 29,
    maxHp: 1180,
    atk: 78,
    def: 20,
    flee: 20,
    expReward: 820,
    goldMin: 150,
    goldMax: 240,
    moveSpeed: 98,
    aggroRange: 290,
    attackRange: 160,
    attackCooldownMs: 1750,
    behavior: 'charger',
    radius: 30,
    color: '#475569',
    accentColor: '#38bdf8',
    respawnMs: 8500,
    drops: [
      { itemId: 'mat_crystal', chance: 0.65 },
      { itemId: 'pot_hp_med', chance: 0.4 },
      { itemId: 'stone_upgrade', chance: 0.38 },
    ],
  },
  void_sorcerer: {
    id: 'void_sorcerer',
    wikiId: '1509',
    wikiImgUrl: 'https://asura-wiki.online/assets/img/monsters/m_49.gif?v=5',
    element: 'ธาตุไฟ',
    rank: 'มินิบอส',
    name: 'ผู้เฝ้ามองแห่งอิคนัส',
    level: 37,
    maxHp: 1520,
    atk: 94,
    def: 24,
    flee: 26,
    expReward: 1500,
    goldMin: 220,
    goldMax: 360,
    moveSpeed: 92,
    aggroRange: 320,
    attackRange: 255,
    attackCooldownMs: 1650,
    behavior: 'kiter',
    radius: 27,
    color: '#312e81',
    accentColor: '#22d3ee',
    respawnMs: 9000,
    drops: [
      { itemId: 'mat_crystal', chance: 0.8 },
      { itemId: 'stone_upgrade', chance: 0.5 },
      { itemId: 'arm_asura_plate', chance: 0.16 },
    ],
  },
  ancient_demon: {
    id: 'ancient_demon',
    wikiId: '1526',
    wikiImgUrl: 'https://asura-wiki.online/assets/img/monsters/m_66.gif?v=5',
    element: 'ธาตุแสง',
    rank: 'บอส',
    name: 'วุ้นเทพ จุติแห่งวิหารจตุรกร (BOSS)',
    level: 40,
    maxHp: 4600,
    atk: 128,
    def: 32,
    flee: 28,
    expReward: 4300,
    goldMin: 700,
    goldMax: 1150,
    moveSpeed: 90,
    aggroRange: 360,
    attackRange: 170,
    attackCooldownMs: 2000,
    behavior: 'boss',
    radius: 48,
    color: '#4c0519',
    accentColor: '#f43f5e',
    isBoss: true,
    respawnMs: 24000,
    drops: [
      { itemId: 'stone_upgrade', chance: 1.0 },
      { itemId: 'wp_imperial_rifle', chance: 0.25 },
      { itemId: 'wp_celestial_rod', chance: 0.25 },
      { itemId: 'wp_asura_knuckle', chance: 0.25 },
      { itemId: 'acc_jade_ring', chance: 0.6 },
    ],
  },
};

const BASE_AND_CURATED_MONSTERS: Record<string, MonsterDef> = {
  ...BASE_MONSTERS,
  ...ASURA_WIKI_MONSTERS_DATA,
};

export const WIKI_MONSTER_ID_TO_KEY: Record<number, string> = {};
for (const [key, m] of Object.entries(BASE_AND_CURATED_MONSTERS)) {
  const numId = Number(m.wikiId);
  if (Number.isFinite(numId) && numId > 0 && !WIKI_MONSTER_ID_TO_KEY[numId]) {
    WIKI_MONSTER_ID_TO_KEY[numId] = key;
  }
}

const WIKI_HP_BY_MON_ID: Record<number, number> = {};
for (const detail of Object.values(WIKI_MAP_DETAILS)) {
  for (const [wmId, hp] of detail.m) {
    if (hp > 10 && (!WIKI_HP_BY_MON_ID[wmId] || hp > WIKI_HP_BY_MON_ID[wmId])) {
      WIKI_HP_BY_MON_ID[wmId] = hp;
    }
  }
}

function elementColorPair(element: string): { color: string; accentColor: string } {
  if (element.includes('ไฟ')) return { color: '#dc2626', accentColor: '#fbbf24' };
  if (element.includes('น้ำ')) return { color: '#0284c7', accentColor: '#67e8f9' };
  if (element.includes('ดิน')) return { color: '#78350f', accentColor: '#d97706' };
  if (element.includes('ลม')) return { color: '#15803d', accentColor: '#86efac' };
  if (element.includes('มืด')) return { color: '#4c1d95', accentColor: '#c084fc' };
  if (element.includes('แสง')) return { color: '#ca8a04', accentColor: '#fef08a' };
  return { color: '#475569', accentColor: '#cbd5e1' };
}

const SYNTHESIZED_WIKI_MONSTERS: Record<string, MonsterDef> = {};
for (const wm of WIKI_MONSTERS) {
  const numId = Number(wm.id);
  if (!Number.isFinite(numId) || numId <= 0) continue;
  if (WIKI_MONSTER_ID_TO_KEY[numId]) continue;

  const isBossRank = wm.rank === 'บอส';
  const isMiniBoss = wm.rank === 'มินิบอส';
  const isBoss = isBossRank || isMiniBoss;
  const effLv = wm.level > 150 ? (isBossRank ? 95 : 85) : Math.max(1, wm.level || 1);
  const formulaHp = isBossRank
    ? Math.round(3500 + effLv * 180)
    : isMiniBoss
      ? Math.round(1400 + effLv * 85)
      : Math.round(65 + effLv * 38 + Math.pow(effLv, 1.35) * 4);
  const wikiHp = WIKI_HP_BY_MON_ID[numId] ?? 0;
  const maxHp = wikiHp > 10 ? Math.min(240000, Math.max(formulaHp, wikiHp)) : formulaHp;
  const atk = Math.round((isBossRank ? 70 : isMiniBoss ? 42 : 10) + effLv * (isBossRank ? 3.2 : isMiniBoss ? 2.4 : 1.9));
  const def = Math.round((isBossRank ? 22 : isMiniBoss ? 14 : 2) + effLv * (isBoss ? 0.9 : 0.55));
  const flee = Math.round(6 + effLv * 0.75);
  const expReward = Math.round((isBossRank ? 1200 : isMiniBoss ? 450 : 35) + effLv * (isBossRank ? 120 : isMiniBoss ? 55 : 22));
  const goldMin = Math.round(12 + effLv * (isBoss ? 14 : 3.2));
  const goldMax = Math.round(goldMin * 1.6);
  const { color, accentColor } = elementColorPair(wm.element);

  const drops: MonsterDef['drops'] = [
    { itemId: effLv >= 20 ? 'pot_hp_med' : 'pot_hp_small', chance: 0.28 },
    { itemId: 'stone_upgrade', chance: isBoss ? 0.85 : 0.16 },
  ];
  if (effLv < 15) drops.push({ itemId: 'mat_jelly', chance: 0.4 });
  else if (effLv < 35) drops.push({ itemId: 'mat_tusk', chance: 0.38 });
  else drops.push({ itemId: 'mat_crystal', chance: 0.35 });
  if (isBoss) drops.push({ itemId: 'amber_insurance', chance: isBossRank ? 0.35 : 0.14 });

  const key = `wiki_mon_${wm.id}`;
  WIKI_MONSTER_ID_TO_KEY[numId] = key;
  SYNTHESIZED_WIKI_MONSTERS[key] = {
    id: key,
    wikiId: wm.id,
    wikiImgUrl: wm.imgUrl,
    element: wm.element || 'ปกติ',
    rank: wm.rank || 'ทั่วไป',
    race: wm.race,
    spawnMapLabel: wm.spawnMaps,
    mvpDrops: wm.mvpDrops,
    name: wm.name,
    level: effLv,
    maxHp,
    atk,
    def,
    flee,
    expReward,
    goldMin,
    goldMax,
    moveSpeed: isBoss ? 92 : 76 + Math.min(35, Math.floor(effLv / 3)),
    aggroRange: isBoss ? 340 : 220,
    attackRange: isBoss ? 150 : 54,
    attackCooldownMs: isBoss ? 1850 : 1450,
    behavior: isBoss ? 'boss' : numId % 4 === 0 ? 'kiter' : numId % 3 === 0 ? 'flanker' : 'patrol',
    radius: isBossRank ? 42 : isMiniBoss ? 32 : 22,
    color,
    accentColor,
    isBoss: isBossRank,
    respawnMs: isBossRank ? 22000 : isMiniBoss ? 12000 : 6500,
    drops,
  };
}

export const MONSTERS: Record<string, MonsterDef> = {
  ...BASE_AND_CURATED_MONSTERS,
  ...SYNTHESIZED_WIKI_MONSTERS,
};

export const QUESTS: QuestDef[] = [
  {
    id: 'q_slime_hunt',
    title: 'ปราบวุ้นแห่งทุ่งเซาท์เทิร์นไชร์',
    giverNpcId: 'npc_elder',
    description: 'ออกไปทางทิศตะวันออกสู่ทุ่งหญ้าเซาท์เทิร์นไชร์ แล้วกำจัด วุ้น 5 ตัว เพื่อปกป้องเสบียงของป้อมปราการ',
    targetMonsterId: 'slime_green',
    targetMonsterName: 'วุ้น',
    requiredCount: 5,
    rewardExp: 240,
    rewardGold: 220,
    rewardItemId: 'pot_hp_med',
    minLevel: 1,
  },
  {
    id: 'q_boar_hunt',
    title: 'กวาดล้างทหารแตกทัพเขี้ยวทมิฬ',
    giverNpcId: 'npc_elder',
    description: 'เดินทางสู่ป่าวินเดิลวู้ด ส่วนที่ 1 กำจัด ทหารแตกทัพเขี้ยวทมิฬ 4 ตัว',
    targetMonsterId: 'boar',
    targetMonsterName: 'ทหารแตกทัพเขี้ยวทมิฬ',
    requiredCount: 4,
    rewardExp: 780,
    rewardGold: 420,
    rewardItemId: 'stone_upgrade',
    minLevel: 4,
  },
  {
    id: 'q_asura_boss',
    title: 'สยบวุ้นเกเร (เส้นทาง T1)',
    giverNpcId: 'npc_elder',
    description: 'โค่นล้มมินิบอส วุ้นเกเร ณ ทุ่งหญ้าเซาท์เทิร์นไชร์ ส่วนที่ 1 เพื่อเตรียมพร้อมสู่การเปลี่ยนอาชีพขั้น T1 (Lv.21)',
    targetMonsterId: 'boss_asura',
    targetMonsterName: 'วุ้นเกเร (มินิบอส)',
    requiredCount: 1,
    rewardExp: 1850,
    rewardGold: 950,
    rewardItemId: 'acc_jade_ring',
    minLevel: 7,
  },
  {
    id: 'q_ruins_guard',
    title: 'ปราบกองทัพแมดดอก ณ ป่าวินเดิลวู้ด ส่วนที่ 2',
    giverNpcId: 'npc_elder',
    description: 'มุ่งหน้าสู่ป่าวินเดิลวู้ด ส่วนที่ 2 กำจัด แมดดอก นายกองเขี้ยวทมิฬ 5 ตัว',
    targetMonsterId: 'asura_guard',
    targetMonsterName: 'แมดดอก นายกองเขี้ยวทมิฬ',
    requiredCount: 5,
    rewardExp: 4500,
    rewardGold: 1400,
    rewardItemId: 'arm_asura_plate',
    minLevel: 12,
  },
  {
    id: 'q_ancient_demon',
    title: 'พิชิตท้าวจตุรกร (เส้นทาง T2)',
    giverNpcId: 'npc_elder',
    description: 'ปราบ ท้าวจตุรกร (มินิบอส) ณ วิหารท้าวจตุรกร เพื่อก้าวสู่สุดยอดอาชีพขั้น T2 (Lv.41)',
    targetMonsterId: 'mini_jaturakon',
    targetMonsterName: 'ท้าวจตุรกร (มินิบอส)',
    requiredCount: 1,
    rewardExp: 12000,
    rewardGold: 2800,
    rewardItemId: 'amber_insurance',
    minLevel: 20,
  },
  {
    id: 'q_kaiser_boss',
    title: 'ศึกโค่นบอสโลก: ไกเซอร์ ออกญาเขี้ยวทมิฬ',
    giverNpcId: 'npc_elder',
    description: 'ปราบมหาบอสโลก ไกเซอร์ ออกญาเขี้ยวทมิฬ ณ ป่าวินเดิลวู้ด เพื่อรับอำพันประกันและชื่อเสียงแห่งนักล่าบอส',
    targetMonsterId: 'boss_kaiser',
    targetMonsterName: 'ไกเซอร์ ออกญาเขี้ยวทมิฬ',
    requiredCount: 1,
    rewardExp: 18500,
    rewardGold: 4500,
    rewardItemId: 'amber_insurance',
    minLevel: 30,
  },
  {
    id: 'q_windonia_ice',
    title: 'สยบนางพญาน้ำแข็ง ไอซ์ซี่ แห่งวินโดเนีย',
    giverNpcId: 'npc_elder',
    description: 'มุ่งหน้าสู่ทุ่งหิมะวินโดเนีย และพิชิตมหาบอส ไอซ์ซี่ นางพญาน้ำแข็ง',
    targetMonsterId: 'boss_icy',
    targetMonsterName: 'ไอซ์ซี่ นางพญาน้ำแข็ง',
    requiredCount: 1,
    rewardExp: 24000,
    rewardGold: 6200,
    rewardItemId: 'acc_dragon_crown',
    minLevel: 40,
  },
  {
    id: 'q_ignis_fire',
    title: 'ดับเพลิงพิโรธ อินเฟอร์นอส บุตรแห่งอิคนัส',
    giverNpcId: 'npc_elder',
    description: 'บุกหุบเขาภูเขาไฟอิกนิส และปราบ อินเฟอร์นอส บุตรแห่งอิคนัส',
    targetMonsterId: 'boss_infernos',
    targetMonsterName: 'อินเฟอร์นอส บุตรแห่งอิคนัส',
    requiredCount: 1,
    rewardExp: 32000,
    rewardGold: 8500,
    rewardItemId: 'arm_diamond_plate',
    minLevel: 50,
  },
  {
    id: 'q_boss_sanctum',
    title: 'บทพิสูจน์มหาบอสโลก เบียคโกะ',
    giverNpcId: 'npc_elder',
    description: 'ท้าประลองและปราบ เบียคโกะ ณ ลานประลองมหาบอสโลก',
    targetMonsterId: 'boss_byakko',
    targetMonsterName: 'เบียคโกะ',
    requiredCount: 1,
    rewardExp: 45000,
    rewardGold: 12000,
    rewardItemId: 'wp_dragon_blade',
    minLevel: 60,
  },
];

const CORE_NPCS: NpcDef[] = [
  {
    id: 'npc_elder',
    name: 'ผู้บังคับการเซาท์เทิร์นฟอร์ท',
    title: 'หัวหน้าปราสาทเซาท์เทิร์นฟอร์ท',
    mapId: 'town',
    x: 1320,
    y: 740,
    role: 'quest',
    greeting: 'ยินดีต้อนรับสู่ปราสาทเซาท์เทิร์นฟอร์ท! พร้อมรับภารกิจปราบวุ้น กองทัพเขี้ยวทมิฬ และล่ามหาบอสโลกหรือยัง?',
    color: '#fbbf24',
    wikiImgUrl: '/api/asura-dress/npc/death_valley_soldier03_4.png',
  },
  {
    id: 'npc_merchant',
    name: 'แม่ค้าตลาดเซาท์เทิร์น',
    title: 'ร้านค้าสรรพสิ่ง & อาวุธ',
    mapId: 'town',
    x: 700,
    y: 880,
    role: 'shop',
    greeting: 'แวะซื้อเรดโพชั่น ดีเบียม อำพันลึกลับ หรืออาวุธประจำอาชีพก่อนออกล่ามอนสเตอร์ได้จ้า!',
    color: '#34d399',
    wikiImgUrl: '/api/asura-dress/npc/southern_shire_goblin_thinky.png',
  },
  {
    id: 'npc_blacksmith',
    name: 'ปรมาจารย์ดีเบียม',
    title: 'โรงตีบวกดีเบียม (+1 ทาส ถึง +16 เทพ)',
    mapId: 'town',
    x: 1940,
    y: 880,
    role: 'blacksmith',
    greeting: 'นำดีเบียมสีแดงมาให้ข้าสิ! หากมีอำพันลึกลับใช้เป็นประกันได้ อุปกรณ์จะไม่ลดระดับเมื่อตีพลาด!',
    color: '#f97316',
    wikiImgUrl: '/api/asura-dress/npc/southern_shire_dwarf_upgrade_ani.png',
  },
  {
    id: 'npc_healer',
    name: 'นักบวชแห่งวิหารลูซิส',
    title: 'จุดฟื้นฟู HP/MP ประจำเมือง',
    mapId: 'town',
    x: 1320,
    y: 1490,
    role: 'healer',
    greeting: 'บาดเจ็บมาหรือ? พักรับพรฟื้นฟู HP และ MP ให้เต็มเปี่ยมก่อนออกเดินทางเถิด',
    color: '#60a5fa',
    wikiImgUrl: '/api/asura-dress/npc/southern_fort_alchemist_female.png',
  },
  {
    id: 'npc_jobmaster',
    name: 'ปราชญ์แห่งดวงจิตอาชีพ',
    title: 'วิหารเปลี่ยนอาชีพ & ดวงจิต (22 อาชีพ)',
    mapId: 'town',
    x: 1020,
    y: 1460,
    role: 'jobmaster',
    greeting: 'สายเลือดมนุษย์และอสุรามี 22 อาชีพพร้อมโบนัสดวงจิตถาวร เจ้าต้องการเปลี่ยนสายอาชีพหรือดึงดวงจิตหรือไม่?',
    color: '#a855f7',
    wikiImgUrl: '/api/asura-dress/npc/event_elder_monk.png',
  },
  {
    id: 'npc_stylist',
    name: 'ช่างแต่งกายห้องลองชุด',
    title: 'ห้องลองชุด & แฟชั่นอสุรา (1,529+ ชิ้น)',
    mapId: 'town',
    x: 1620,
    y: 1460,
    role: 'stylist',
    greeting: 'เชิญเลือกชมชุดแฟชั่น หมวก หน้ากาก ปีก สัตว์ขี่ และออร่าครบชุดจาก Asura Wiki ได้เลย!',
    color: '#ec4899',
    wikiImgUrl: '/api/asura-dress/npc/southern_shire_maid_ani.png',
  },
  {
    id: 'npc_teleporter',
    name: 'ผู้ส่งสารวาร์ปโลกอสุรา',
    title: 'วาร์ปข้าม 257 แผนที่ & ล่ามหาบอสโลก',
    mapId: 'town',
    x: 2240,
    y: 1320,
    role: 'teleporter',
    greeting: 'ข้าสามารถส่งเจ้าไปยังทุกแผนที่ล่าบอส ตั้งแต่วินโดเนียจนถึงลานประลองมหาบอสโลกได้ในพริบตา!',
    color: '#38bdf8',
    wikiImgUrl: '/api/asura-dress/npc/general_goblin_warp.png',
  },
  {
    id: 'npc_crafter',
    name: 'ปรมาจารย์การงาน & คราฟต์',
    title: 'การงาน 20 สาย · แปรรูป · คราฟต์ 676 สูตร [P]',
    mapId: 'town',
    x: 1840,
    y: 1760,
    role: 'crafter',
    greeting: 'ออกเก็บแร่ สมุนไพร ตัดไม้ ล่าสัตว์ตามแผนที่ แล้วมาแปรรูปและคราฟต์อาวุธชุดเกราะตำนาน 676 สูตรได้ที่นี่!',
    color: '#84cc16',
    wikiImgUrl: '/api/asura-dress/npc/southern_shire_dwarf_bovy.png',
  },
  {
    id: 'npc_storage',
    name: 'ผู้ดูแลคลังสมบัติเซาท์เทิร์น',
    title: 'คลังเก็บของ & ตู้นิรภัยเงินบิลล่า',
    mapId: 'town',
    x: 680,
    y: 1760,
    role: 'storage',
    greeting: 'ต้องการฝากไอเทมหรือเก็บเงินบิลล่าไว้ในคลังนิรภัยหรือไม่? ข้าเก็บรักษาให้ปลอดภัยตลอดกาล!',
    color: '#eab308',
    wikiImgUrl: '/api/asura-dress/npc/southern_shire_dwarf_guard.png',
  },
  {
    id: 'npc_gacha',
    name: 'เทพธิดาตู้กาชาปอง',
    title: 'สุ่มไอเทมแรร์ & ร้านค้าพรีเมียม',
    mapId: 'town',
    x: 1940,
    y: 540,
    role: 'gacha',
    greeting: 'ลองเสี่ยงโชคกับตู้กาชาปองแห่งโชคหรือตู้เพชรอสุรินทร์ เพื่อลุ้นอาวุธตำนานและคู่หูหายากได้เลย!',
    color: '#f472b6',
    wikiImgUrl: '/api/asura-dress/npc/southern_shire_angel.png',
  },
  {
    id: 'npc_mayor',
    name: 'นายกเทศมนตรีผู้พิทักษ์กิลด์',
    title: 'ลงทะเบียนกิลด์ ปาร์ตี้ & ทะเบียนเมือง',
    mapId: 'town',
    x: 700,
    y: 540,
    role: 'mayor',
    greeting: 'รวมพลสหายร่วมรบ ก่อตั้งกิลด์อันเกรียงไกร และรับบัฟพลังกิลด์ได้ที่หอเกียรติยศแห่งนี้!',
    color: '#22d3ee',
    wikiImgUrl: '/api/asura-dress/npc/death_valley_soldier01_1.png',
  },
  {
    id: 'npc_rebirth_guide',
    name: 'ผู้พิทักษ์แห่งการจุติ',
    title: 'ระบบจุติตัวละคร (Lv.99 · สูงสุด 6 รอบ)',
    mapId: 'town',
    x: 1540,
    y: 740,
    role: 'rebirth',
    greeting: 'เมื่อเจ้าฝึกฝนจนถึง Lv.99 แล้ว จงรวบรวมเครื่องบูชา 6 ชิ้นและเข้าพบเงาปริศนา ณ วิหารท้าวจตุรกร เพื่อจุติรับโบนัส +33 แต้มต่อรอบและออร่าสายฟ้า!',
    color: '#38bdf8',
    wikiImgUrl: '/api/asura-dress/npc/hunter_guild_hunter_ufria.png',
  },
  {
    id: 'npc_shadow_rebirth',
    name: 'เงาปริศนา (Mysterious Shadow)',
    title: 'แท่นพิธีจุติตัวละคร · วิหารท้าวจตุรกร ชั้น 5',
    mapId: 'jaturakon_temple_field05',
    x: 1440,
    y: 1440,
    role: 'rebirth',
    greeting: 'ผู้กล้าที่พิชิตขีดจำกัด Lv.99... จงผ่านบททดสอบห้องปริศนาและถวายเครื่องบูชาแห่งเทพ เพื่อถือกำเนิดใหม่พร้อมพลังสายฟ้าจุติ!',
    color: '#c084fc',
    wikiImgUrl: '/api/asura-dress/npc/general_podium.png',
  },
];

const TOWN_CORE_CELL_BY_ID: Record<string, [number, number]> = {
  npc_elder: [112, 86],
  npc_rebirth_guide: [130, 82],
  npc_blacksmith: [89, 81],
  npc_jobmaster: [80, 114],
  npc_healer: [124, 124],
  npc_stylist: [96, 130],
  npc_merchant: [150, 120],
  npc_crafter: [158, 126],
  npc_storage: [66, 124],
  npc_gacha: [112, 72],
  npc_mayor: [194, 58],
  npc_teleporter: [177, 116],
};

function inferWikiNpcRole(rawRole: string, name: string, imgFile = ''): NpcDef['role'] {
  const r = rawRole.trim();
  const img = imgFile.trim().toLowerCase();

  // Stylist / Costume room (e.g. คาริน่า in southern_fort_costume_shop)
  if (img === 'southern_fort_tailor.png' || name.includes('คาริน่า') || name.includes('แต่งกาย') || name.includes('ตัดผม')) {
    return 'stylist';
  }
  // Rebirth altar
  if (name === 'แท่นพิธีกรรม' && img === 'general_podium.png') return 'rebirth';
  // Storage / Bank NPCs (only actual โตลัส / bank vault, never พ่อค้าเร่ร่อน จอห์น who shares the sprite)
  if (r.includes('คลัง') || name.includes('ฝากของ') || name === 'โตลัส' || name.includes('โตลัส')) {
    return 'storage';
  }
  // Exchange NPCs & exchange coin machines (do not hijack normal ร้านค้า merchants using asura_asura_merchant.png)
  if (
    r.includes('แลก') ||
    name.includes('แลก') ||
    img === 'general_parvel.png' ||
    img === 'general_marvel.png' ||
    (img === 'asura_asura_merchant.png' && !r.includes('ร้านค้า')) ||
    img === 'windonesis_valley_npc_jek.png' ||
    name.includes('เฮอร์ราเคิล')
  ) {
    return 'exchange';
  }
  // Gacha machines & prize card games
  if (r.includes('ตู้หยอดเหรียญ') || img.startsWith('gachapon_') || name.includes('ไพ่จับคู่')) {
    return 'gacha';
  }
  // Teleporters / Warps / Ships / Trains / Magic Gates / Dungeon Guides / Caravan Animals
  if (
    r.includes('วาร์ป') ||
    r.includes('เมือง') ||
    r.includes('ดันเจี้ยน') ||
    name.includes('กัปตัน') ||
    name.includes('รถไฟ') ||
    name.includes('ประตูเวทมนต์') ||
    name.includes('ผู้นำทาง') ||
    name.includes('ช้างขนส่ง') ||
    name.includes('อูฐเดินทาง') ||
    img === 'general_goblin_warp.png' ||
    img === 'general_train_inspector.png' ||
    img === 'asura_elephent.png' ||
    img === 'asura_camel.png' ||
    img.startsWith('gate_gate_')
  ) {
    return 'teleporter';
  }
  // Debium Upgrade / Blacksmith NPCs (upgrade dwarves *รี่, ตีบวก NPCs, and dungeon ช่างทำอุปกรณ์ fieldsmiths)
  if (
    r.includes('ตีบวก') ||
    img.startsWith('southern_shire_dwarf_upgrade_ani') ||
    img === 'training_ground_npc_room7_51.png' ||
    (name === 'ช่างทำอุปกรณ์' && !r.includes('ร้านค้า')) ||
    (!r.includes('ร้านค้า') && (name.includes('ช่างตีเหล็ก') || name.includes('ช่างเหล็ก')))
  ) {
    return 'blacksmith';
  }
  // Jobmasters (guild leaders, association reps, trainers, shamans & elemental caster masters)
  if (
    r.includes('อาชีพ') ||
    name.includes('เปลี่ยนอาชีพ') ||
    name.includes('หัวหน้าสมาคม') ||
    name.includes('ตัวแทนสมาคม') ||
    name.includes('คนทรง') ||
    name === 'สัสดี' ||
    name === 'แคสก้า' ||
    name === 'บริทนี่' ||
    name === 'อลัน' ||
    name === 'เฮียโจ' ||
    name === 'ลูกเป็ด' ||
    name === 'นัยน์ตาเหยี่ยว' ||
    name === 'มีดสั้นปลิดวิญญาณ' ||
    name === 'แซลลี่' ||
    name === 'แฮร์รี่' ||
    name.startsWith('ฟรอสต์') ||
    name.startsWith('เบิร์น') ||
    name.startsWith('ราซอร์') ||
    img === 'training_ground_npc_room4_11.png'
  ) {
    return 'jobmaster';
  }
  // Crafters & Profession Masters
  if (
    r.includes('สร้าง') ||
    r.includes('คราฟต์') ||
    name.includes('ช่างตัดเย็บ') ||
    img.includes('professional_npc_pro_tailor') ||
    img.includes('professional_npc_pro_chef')
  ) {
    return 'crafter';
  }
  // Shops (merchants, pet shops, seafood sellers, field equipment dealers)
  if (
    r.includes('ร้านค้า') ||
    r.includes('พ่อค้า') ||
    name.includes('ขายของ') ||
    name.includes('คนจ่ายยา') ||
    name.includes('แม่ค้า') ||
    name.includes('น้องตั๊ก') ||
    name.includes('ขายปู') ||
    img === 'general_pet_npc.png' ||
    img.includes('crap_seller')
  ) {
    return 'shop';
  }
  // Guild / Battle Arena / Town Administration
  if (img === 'guild_war_guard.png' || img === 'guild_war_guild_flag.png' || img === 'training_ground_npc_room5_11.png') {
    return 'mayor';
  }
  // Healers & Buff NPCs (Buffy human/asura & village doctors/priests, excluding fortune/witch NPCs)
  if (
    name.includes('บัฟฟี่') ||
    img.includes('buffy') ||
    ((name.includes('หมอ') || name.includes('นักบวช')) && !name.includes('หมอดู') && !name.includes('แม่หมอ'))
  ) {
    return 'healer';
  }
  return 'quest';
}

function npcColorForRole(role: NpcDef['role']): string {
  if (role === 'shop') return '#34d399';
  if (role === 'exchange' || role === 'gacha') return '#f472b6';
  if (role === 'jobmaster') return '#a855f7';
  if (role === 'crafter') return '#84cc16';
  if (role === 'teleporter') return '#38bdf8';
  if (role === 'blacksmith') return '#f97316';
  if (role === 'healer') return '#60a5fa';
  if (role === 'storage') return '#eab308';
  if (role === 'mayor') return '#22d3ee';
  if (role === 'stylist') return '#ec4899';
  if (role === 'rebirth') return '#c084fc';
  return '#fbbf24';
}

function npcTitleForRole(role: NpcDef['role'], rawRole: string): string {
  if (rawRole) return rawRole;
  if (role === 'blacksmith') return 'ตีบวกดีเบียม & ปรับแต่งอุปกรณ์';
  if (role === 'stylist') return 'ห้องลองชุด & แต่งกาย';
  if (role === 'storage') return 'คลังฝากไอเทม & เงินบิลล่า';
  if (role === 'gacha') return 'ตู้กาชาปอง & ลุ้นรางวัล';
  if (role === 'mayor') return 'กิลด์, ปาร์ตี้ & แบทเทิลอารีน่า';
  if (role === 'healer') return 'ฟื้นฟู HP/MP & บัฟเสริมพลัง';
  if (role === 'teleporter') return 'วาร์ปเดินทางข้ามแผนที่';
  if (role === 'exchange') return 'แลกเปลี่ยนไอเทม & รางวัล';
  if (role === 'rebirth') return 'แท่นพิธีจุติตัวละคร';
  return 'NPC ประจำแผนที่';
}

function npcGreetingForRole(role: NpcDef['role'], name: string): string {
  if (role === 'shop') return `ยินดีต้อนรับสู่ร้านของ ${name}! เลือกซื้อเสบียงหรืออุปกรณ์ได้ที่นี่เลย`;
  if (role === 'exchange') return `สวัสดีนักผจญภัย! ข้า ${name} รับแลกเปลี่ยนไอเทม ผอบ และของรางวัลพิเศษ`;
  if (role === 'storage') return `สวัสดีนักผจญภัย! ข้า ${name} ดูแลคลังเก็บของและเงินบิลล่าให้ปลอดภัย`;
  if (role === 'teleporter') return `ข้า ${name} พร้อมส่งเจ้าเดินทางข้ามเขตแดนอสุราได้ทันที!`;
  if (role === 'jobmaster') return `ข้า ${name} ผู้ฝึกสอนสายอาชีพและดวงจิตแห่งอสุรา`;
  if (role === 'crafter') return `ข้า ${name} ยินดีช่วยคราฟต์และแปรรูปวัตถุดิบให้เจ้า`;
  if (role === 'blacksmith') return `นำดีเบียมและอุปกรณ์มาให้ข้า ${name} ช่วยตีบวกเพิ่มพลังได้เลย!`;
  if (role === 'stylist') return `เชิญเลือกชมและเปลี่ยนชุดแฟชั่นกับ ${name} ได้เลย!`;
  if (role === 'gacha') return `ลองเสี่ยงโชคลุ้นของแรร์กับ ${name} ได้เลย!`;
  if (role === 'healer') return `เหนื่อยล้าจากการต่อสู้หรือ? ให้ ${name} ช่วยฟื้นฟู HP/MP ให้เต็มเปี่ยม!`;
  if (role === 'mayor') return `จัดการกิลด์ ปาร์ตี้ หรือเตรียมตัวลงสมรภูมิได้ที่ ${name}!`;
  if (role === 'rebirth') return `แท่นพิธีจุติอันศักดิ์สิทธิ์ — เฉพาะผู้กล้า Lv.99 ที่พร้อมถือกำเนิดใหม่`;
  return `สวัสดีนักผจญภัย ข้าคือ ${name} มีสิ่งใดให้ช่วยหรือรับภารกิจหรือไม่?`;
}

function normalizeWikiNpcNameKey(name: string): string {
  return name.replace(/ฟรอนเทียร์|ฟอนเทียร์/g, '').replace(/\s+/g, '').trim();
}

function placeNpcClear(
  prefX: number,
  prefY: number,
  mapDef: MapDef,
  existingNpcPts: Array<{ x: number; y: number }>,
): { x: number; y: number } {
  const margin = 44;
  const cx = Math.round(Math.max(margin, Math.min(mapDef.width - margin, prefX)));
  const cy = Math.round(Math.max(margin, Math.min(mapDef.height - margin, prefY)));

  const isNpcClear = (tx: number, ty: number): boolean => {
    if (!isClearPos(tx, ty, mapDef.obstacles, mapDef.width, mapDef.height, margin, 22)) {
      return false;
    }
    for (const p of mapDef.portals) {
      const minPortalDist = Math.max(58, (p.radius ?? 44) + 14);
      if (Math.hypot(tx - p.x, ty - p.y) < minPortalDist) return false;
    }
    for (const n of existingNpcPts) {
      if (Math.hypot(tx - n.x, ty - n.y) < 46) return false;
    }
    return true;
  };

  if (isNpcClear(cx, cy)) return { x: cx, y: cy };

  for (let r = 48; r <= Math.max(mapDef.width, mapDef.height); r += 22) {
    const steps = 16;
    for (let s = 0; s < steps; s += 1) {
      const ang = (Math.PI * 2 * s) / steps;
      const tx = Math.round(cx + Math.cos(ang) * r);
      const ty = Math.round(cy + Math.sin(ang) * r);
      if (isNpcClear(tx, ty)) return { x: tx, y: ty };
    }
  }

  return snapClearPos(
    cx,
    cy,
    mapDef.obstacles,
    mapDef.width,
    mapDef.height,
    22,
    [...mapDef.portals.map((p) => ({ x: p.x, y: p.y })), ...existingNpcPts],
    46,
  );
}

const WIKI_MAP_NPCS: NpcDef[] = [];

const CORE_MAPS: Record<string, MapDef> = {
  town: {
    id: 'town',
    name: 'ปราสาทเซาท์เทิร์นฟอร์ท',
    subtitle: 'Southern Fort Center · เมืองหลวง 110x110 Tiles & ศูนย์รวม 22 อาชีพ',
    width: 2640,
    height: 2640,
    isSafeZone: true,
    recommendedLevel: 'Safe Zone',
    groundColor: '#2d2a24',
    groundAccent: '#3d372e',
    spawnX: 1320,
    spawnY: 1365,
    roads: [
      { x: 1220, y: 580, w: 200, h: 1900, kind: 'stone' },
      { x: 160, y: 1220, w: 2320, h: 200, kind: 'stone' },
      { x: 600, y: 800, w: 1440, h: 120, kind: 'stone' },
      { x: 600, y: 1680, w: 1440, h: 120, kind: 'stone' },
      { x: 1120, y: 1120, w: 400, h: 400, kind: 'carpet' },
      { x: 60, y: 2120, w: 2520, h: 130, kind: 'river' },
      { x: 1180, y: 2100, w: 280, h: 170, kind: 'bridge' },
      { x: 850, y: 2100, w: 200, h: 170, kind: 'bridge' },
    ],
    obstacles: [],
    portals: [
      {
        id: 'p_town_to_meadow',
        x: 2480,
        y: 1320,
        radius: 56,
        targetMap: 'meadow',
        targetX: 280,
        targetY: 1560,
        label: 'ไปทุ่งหญ้าเซาท์เทิร์นไชร์ (Lv.1-25)',
      },
      {
        id: 'p_town_to_sanctum',
        x: 1320,
        y: 2460,
        radius: 54,
        targetMap: 'boss_sanctum',
        targetX: 300,
        targetY: 2400,
        label: 'วาร์ปสู่ลานประลองมหาบอสโลก',
      },
    ],
    monsterSpawns: [],
  },
  meadow: {
    id: 'meadow',
    name: 'ทุ่งหญ้าเซาท์เทิร์นไชร์',
    subtitle: 'Southern Shire Field (130x130 Tiles) · ถิ่นวุ้น ดุ๊กกี้ & วุ้นราชันย์',
    width: 3120,
    height: 3120,
    isSafeZone: false,
    recommendedLevel: 'Lv. 1 - 25',
    groundColor: '#1f3b28',
    groundAccent: '#284d33',
    spawnX: 280,
    spawnY: 1560,
    roads: [
      { x: 120, y: 1490, w: 2880, h: 140, kind: 'dirt' },
      { x: 1490, y: 400, w: 140, h: 2320, kind: 'dirt' },
      { x: 1460, y: 1080, w: 200, h: 220, kind: 'bridge' },
    ],
    obstacles: [],
    portals: [
      {
        id: 'p_meadow_to_town',
        x: 140,
        y: 1560,
        radius: 56,
        targetMap: 'town',
        targetX: 2300,
        targetY: 1320,
        label: 'กลับปราสาทเซาท์เทิร์นฟอร์ท',
      },
      {
        id: 'p_meadow_to_forest',
        x: 2960,
        y: 1560,
        radius: 56,
        targetMap: 'forest',
        targetX: 280,
        targetY: 1800,
        label: 'ไปป่าวินเดิลวู้ด (Lv.12-45+)',
      },
    ],
    monsterSpawns: [
      { monsterId: 'slime_green', x: 1000, y: 1120, count: 6, spread: 360 },
      { monsterId: 'wiki_mon_2', x: 2120, y: 1220, count: 5, spread: 360 },
      { monsterId: 'boss_asura', x: 2240, y: 2140, count: 1, spread: 60 },
    ],
  },
  forest: {
    id: 'forest',
    name: 'ป่าวินเดิลวู้ด',
    subtitle: 'Windle Wood (150x150 Tiles) · กองทัพเขี้ยวทมิฬ & บอสไกเซอร์',
    width: 3600,
    height: 3600,
    isSafeZone: false,
    recommendedLevel: 'Lv. 12 - 50+',
    groundColor: '#1b1d2e',
    groundAccent: '#26273d',
    spawnX: 280,
    spawnY: 1800,
    roads: [
      { x: 120, y: 1730, w: 3360, h: 140, kind: 'dirt' },
      { x: 1730, y: 320, w: 140, h: 2960, kind: 'dirt' },
    ],
    obstacles: [],
    portals: [
      {
        id: 'p_forest_to_meadow',
        x: 140,
        y: 1800,
        radius: 56,
        targetMap: 'meadow',
        targetX: 2800,
        targetY: 1560,
        label: 'กลับทุ่งหญ้าเซาท์เทิร์นไชร์',
      },
      {
        id: 'p_forest_to_ruins',
        x: 3440,
        y: 1800,
        radius: 58,
        targetMap: 'ruins',
        targetX: 280,
        targetY: 1800,
        label: 'เข้าสู่วิหารจตุรกร (Lv.30-70+)',
      },
    ],
    monsterSpawns: [
      { monsterId: 'wiki_mon_9', x: 1150, y: 1260, count: 5, spread: 380 },
      { monsterId: 'dark_imp', x: 2440, y: 1260, count: 5, spread: 380 },
      { monsterId: 'wiki_mon_14', x: 1820, y: 2420, count: 5, spread: 380 },
    ],
  },
  ruins: {
    id: 'ruins',
    name: 'วิหารจตุรกร',
    subtitle: 'Jaturakon Temple (150x150 Tiles) · ดินแดนผีตาโขน จตุรกร & มหาบอส',
    width: 3600,
    height: 3600,
    isSafeZone: false,
    recommendedLevel: 'Lv. 30 - 75+',
    groundColor: '#221521',
    groundAccent: '#331d2f',
    spawnX: 280,
    spawnY: 1800,
    roads: [
      { x: 120, y: 1730, w: 3360, h: 140, kind: 'stone' },
      { x: 1730, y: 300, w: 140, h: 3000, kind: 'stone' },
      { x: 1620, y: 1620, w: 360, h: 360, kind: 'carpet' },
    ],
    obstacles: [],
    portals: [
      {
        id: 'p_ruins_to_forest',
        x: 140,
        y: 1800,
        radius: 56,
        targetMap: 'forest',
        targetX: 3260,
        targetY: 1800,
        label: 'กลับป่าวินเดิลวู้ด',
      },
      {
        id: 'p_ruins_to_snowfield',
        x: 3440,
        y: 1800,
        radius: 58,
        targetMap: 'snowfield',
        targetX: 280,
        targetY: 1800,
        label: 'ไปทุ่งหิมะวินโดเนีย (Lv.50-85+)',
      },
    ],
    monsterSpawns: [
      { monsterId: 'wiki_mon_138', x: 1150, y: 1260, count: 5, spread: 380 },
      { monsterId: 'wiki_mon_136', x: 2440, y: 1260, count: 5, spread: 380 },
      { monsterId: 'wiki_mon_137', x: 1800, y: 2450, count: 5, spread: 380 },
    ],
  },
  snowfield: {
    id: 'snowfield',
    name: 'หุบเขาวินโดเนีย1',
    subtitle: 'Windonia Valley 1 · ถิ่นกวิ้นน้อย ฮัสกี้น้อย & พลปืนซอเรี่ยน',
    width: 3600,
    height: 3600,
    isSafeZone: false,
    recommendedLevel: 'Lv. 50 - 85+',
    groundColor: '#162436',
    groundAccent: '#20364f',
    spawnX: 280,
    spawnY: 1800,
    roads: [
      { x: 120, y: 1730, w: 3360, h: 140, kind: 'stone' },
      { x: 1730, y: 300, w: 140, h: 3000, kind: 'stone' },
    ],
    obstacles: [],
    portals: [
      {
        id: 'p_snow_to_ruins',
        x: 140,
        y: 1800,
        radius: 56,
        targetMap: 'ruins',
        targetX: 3260,
        targetY: 1800,
        label: 'กลับวิหารจตุรกร',
      },
      {
        id: 'p_snow_to_volcano',
        x: 3440,
        y: 1800,
        radius: 58,
        targetMap: 'volcano',
        targetX: 280,
        targetY: 1800,
        label: 'ไปหุบเขาภูเขาไฟอิกนิส (Lv.65-99)',
      },
    ],
    monsterSpawns: [
      { monsterId: 'wiki_mon_201', x: 1150, y: 1260, count: 5, spread: 380 },
      { monsterId: 'wiki_mon_186', x: 2440, y: 1260, count: 5, spread: 380 },
      { monsterId: 'wiki_mon_202', x: 1800, y: 2450, count: 5, spread: 380 },
    ],
  },
  volcano: {
    id: 'volcano',
    name: 'หุบเขาภูเขาไฟอิกนิส',
    subtitle: 'Ignis Magma Valley (150x150 Tiles) · อินเฟอร์นอส ไพโร & ราชันย์มังกร',
    width: 3600,
    height: 3600,
    isSafeZone: false,
    recommendedLevel: 'Lv. 65 - 99',
    groundColor: '#281414',
    groundAccent: '#3b1c1c',
    spawnX: 280,
    spawnY: 1800,
    roads: [
      { x: 120, y: 1730, w: 3360, h: 140, kind: 'stone' },
      { x: 1730, y: 300, w: 140, h: 3000, kind: 'stone' },
    ],
    obstacles: [],
    portals: [
      {
        id: 'p_volcano_to_snow',
        x: 140,
        y: 1800,
        radius: 56,
        targetMap: 'snowfield',
        targetX: 3260,
        targetY: 1800,
        label: 'กลับทุ่งหิมะวินโดเนีย',
      },
      {
        id: 'p_volcano_to_sanctum',
        x: 3440,
        y: 1800,
        radius: 58,
        targetMap: 'boss_sanctum',
        targetX: 300,
        targetY: 2400,
        label: 'สู่ลานประลองมหาบอสโลก',
      },
    ],
    monsterSpawns: [
      { monsterId: 'mob_lava_slime', x: 1150, y: 1260, count: 5, spread: 380 },
      { monsterId: 'mob_fire_fiend', x: 2440, y: 1260, count: 5, spread: 380 },
      { monsterId: 'wiki_mon_143', x: 1150, y: 2440, count: 5, spread: 380 },
      { monsterId: 'wiki_mon_145', x: 2440, y: 2440, count: 4, spread: 380 },
      { monsterId: 'wiki_mon_165', x: 1800, y: 1800, count: 4, spread: 360 },
    ],
  },
  boss_sanctum: {
    id: 'boss_sanctum',
    name: 'วิหารสัตว์วิญญาณ',
    subtitle: 'Spirit Sanctuary · เบียคโกะ & เหล่าจ่าฝูงสัตว์วิญญาณ',
    width: 4800,
    height: 4800,
    isSafeZone: false,
    recommendedLevel: 'Lv. 80 - 99+',
    groundColor: '#171124',
    groundAccent: '#251a3a',
    spawnX: 300,
    spawnY: 2400,
    roads: [
      { x: 140, y: 2300, w: 4520, h: 200, kind: 'carpet' },
      { x: 2300, y: 200, w: 200, h: 4400, kind: 'carpet' },
    ],
    obstacles: [],
    portals: [
      {
        id: 'p_sanctum_to_town',
        x: 150,
        y: 2400,
        radius: 58,
        targetMap: 'town',
        targetX: 1320,
        targetY: 2320,
        label: 'กลับปราสาทเซาท์เทิร์นฟอร์ท',
      },
      {
        id: 'p_sanctum_to_volcano',
        x: 4640,
        y: 2400,
        radius: 58,
        targetMap: 'volcano',
        targetX: 3260,
        targetY: 1800,
        label: 'กลับหุบเขาภูเขาไฟอิกนิส',
      },
    ],
    monsterSpawns: [
      { monsterId: 'boss_byakko', x: 2400, y: 2400, count: 1, spread: 60 },
      { monsterId: 'wiki_mon_2421', x: 1500, y: 1400, count: 3, spread: 280 },
      { monsterId: 'wiki_mon_2419', x: 3300, y: 1400, count: 3, spread: 280 },
      { monsterId: 'wiki_mon_2423', x: 1500, y: 3400, count: 3, spread: 280 },
      { monsterId: 'wiki_mon_2422', x: 3300, y: 3400, count: 3, spread: 280 },
      { monsterId: 'wiki_mon_2420', x: 2400, y: 1100, count: 3, spread: 280 },
      { monsterId: 'wiki_mon_2416', x: 2400, y: 3700, count: 3, spread: 280 },
      { monsterId: 'wiki_mon_2413', x: 1100, y: 2400, count: 3, spread: 280 },
      { monsterId: 'wiki_mon_2418', x: 3700, y: 2400, count: 3, spread: 280 },
      { monsterId: 'wiki_mon_2321', x: 2900, y: 2400, count: 2, spread: 220 },
    ],
  },
};

const BUILT_WORLD = buildAllConnectedMaps(CORE_MAPS, MONSTERS, WIKI_MONSTER_ID_TO_KEY);
export const MAPS: Record<MapId, MapDef> = BUILT_WORLD.maps;
export const WORLD_BRIDGE_LINKS = BUILT_WORLD.bridgeLinks;

MAPS.trial_tower = {
  id: 'trial_tower',
  name: 'หอคอยอสุรา (Trial Tower)',
  subtitle: 'หอคอยท้าทาย 30 ชั้น · พิชิตเวฟและบอสภายในเวลาที่กำหนด',
  width: 1400,
  height: 1000,
  isSafeZone: false,
  recommendedLevel: 'Lv. 10 - 99+',
  groundColor: '#151226',
  groundAccent: '#231c3f',
  spawnX: 700,
  spawnY: 760,
  roads: [
    { x: 240, y: 220, w: 920, h: 560, kind: 'carpet' },
    { x: 640, y: 120, w: 120, h: 760, kind: 'stone' },
  ],
  obstacles: [
    { x: 280, y: 240, w: 70, h: 70, kind: 'pillar', label: 'เสาอสุรา' },
    { x: 1050, y: 240, w: 70, h: 70, kind: 'pillar', label: 'เสาอสุรา' },
    { x: 280, y: 690, w: 70, h: 70, kind: 'pillar', label: 'เสาอสุรา' },
    { x: 1050, y: 690, w: 70, h: 70, kind: 'pillar', label: 'เสาอสุรา' },
  ],
  portals: [
    {
      id: 'p_tower_to_town',
      x: 700,
      y: 900,
      radius: 54,
      targetMap: 'town',
      targetX: 1320,
      targetY: 2320,
      label: 'ออกจากหอคอยกลับเมือง',
    },
  ],
  monsterSpawns: [],
};

MAPS.guild_siege = {
  id: 'guild_siege',
  name: 'สมรภูมิชิงปราสาทกิลด์ (Guild Siege)',
  subtitle: 'ทำลายผลึกศิลาปราสาทเพื่อยึดครองและรับบัฟกิลด์ทั้งเซิร์ฟเวอร์',
  width: 1500,
  height: 1100,
  isSafeZone: false,
  recommendedLevel: 'กิลด์วอร์ PvP',
  groundColor: '#1e1318',
  groundAccent: '#2f1a22',
  spawnX: 750,
  spawnY: 900,
  roads: [
    { x: 680, y: 160, w: 140, h: 800, kind: 'carpet' },
    { x: 260, y: 480, w: 980, h: 140, kind: 'stone' },
  ],
  obstacles: [
    { x: 340, y: 240, w: 90, h: 90, kind: 'wall', label: 'ป้อมตะวันตก' },
    { x: 1070, y: 240, w: 90, h: 90, kind: 'wall', label: 'ป้อมตะวันออก' },
    { x: 340, y: 740, w: 90, h: 90, kind: 'pillar', label: 'แนวรับซ้าย' },
    { x: 1070, y: 740, w: 90, h: 90, kind: 'pillar', label: 'แนวรับขวา' },
  ],
  portals: [
    {
      id: 'p_siege_to_town',
      x: 750,
      y: 1000,
      radius: 56,
      targetMap: 'town',
      targetX: 1320,
      targetY: 2320,
      label: 'ออกจากสมรภูมิกลับเมือง',
    },
  ],
  monsterSpawns: [],
};

// Place CORE_NPCS onto authentic Southern Fort Center landmarks & jaturakon_temple_field05 ritual podium
const placedByMap = new Map<string, Array<{ x: number; y: number }>>();
const getPlacedList = (mapId: string) => {
  let list = placedByMap.get(mapId);
  if (!list) {
    list = [];
    placedByMap.set(mapId, list);
  }
  return list;
};

const townMap = MAPS.town;
for (const npc of CORE_NPCS) {
  if (npc.mapId === 'town' && townMap) {
    const cell = TOWN_CORE_CELL_BY_ID[npc.id];
    const rawPt = cell
      ? wikiCellToWorld(cell[0], cell[1], 224, townMap.width)
      : { x: npc.x, y: npc.y };
    const safePt = placeNpcClear(rawPt.x, rawPt.y, townMap, getPlacedList('town'));
    npc.x = safePt.x;
    npc.y = safePt.y;
    getPlacedList('town').push({ x: npc.x, y: npc.y });
    continue;
  }
  const rawCore = CORE_MAPS[npc.mapId];
  const scaledMap = MAPS[npc.mapId];
  if (rawCore && scaledMap && rawCore.width > 0) {
    const sc = scaledMap.width / rawCore.width;
    const safePt = placeNpcClear(Math.round(npc.x * sc), Math.round(npc.y * sc), scaledMap, getPlacedList(npc.mapId));
    npc.x = safePt.x;
    npc.y = safePt.y;
    getPlacedList(npc.mapId).push({ x: npc.x, y: npc.y });
  }
}

// Place npc_shadow_rebirth at the authentic Asura Online แท่นพิธีกรรม [28, 52] on jaturakon_temple_field05
const jatuMap = MAPS.jaturakon_temple_field05;
if (jatuMap) {
  const shadowNpc = CORE_NPCS.find((n) => n.id === 'npc_shadow_rebirth');
  if (shadowNpc) {
    const jatuDetail = WIKI_MAP_DETAILS.jaturakon_temple_field05;
    const podiumEntry = jatuDetail?.n.find(([, , name]) => name === 'แท่นพิธีกรรม');
    const rawPt =
      jatuDetail && podiumEntry
        ? wikiCellToWorld(podiumEntry[0], podiumEntry[1], jatuDetail.g, jatuMap.width)
        : { x: jatuMap.spawnX + 120, y: jatuMap.spawnY };
    const safePt = placeNpcClear(rawPt.x, rawPt.y, jatuMap, getPlacedList('jaturakon_temple_field05'));
    shadowNpc.x = safePt.x;
    shadowNpc.y = safePt.y;
    getPlacedList('jaturakon_temple_field05').push({ x: shadowNpc.x, y: shadowNpc.y });
  }
}

// Populate authentic Asura Wiki NPCs across all 250 Wiki maps AND their Core map aliases (town/meadow/forest/volcano/boss_sanctum)
const populateWikiNpcsForTargetMap = (targetMapId: string, wikiSlug: string) => {
  const detail = WIKI_MAP_DETAILS[wikiSlug];
  const mapDef = MAPS[targetMapId];
  if (!detail || !detail.n || detail.n.length === 0 || !mapDef) return;

  const placed = getPlacedList(targetMapId);
  const seenNames = new Set<string>();
  const seenCoordSprite = new Set<string>();
  let idx = 0;

  for (const [cx, cy, name, rawRole, rawImgFile] of detail.n) {
    if (!name) continue;
    const isWarpWithoutSprite = rawRole.includes('วาร์ป') && (!rawImgFile || rawImgFile === 'none.png');
    const imgFile = isWarpWithoutSprite ? 'gate_gate_01.png' : rawImgFile;
    if (!imgFile || imgFile === 'none.png') continue;
    if (
      !rawRole &&
      (name.startsWith('ป้าย') ||
        name.startsWith('แผนที่') ||
        name.startsWith('บ้าน') ||
        name.startsWith('แท่นหิน') ||
        name.startsWith('เปิดจดหมาย') ||
        name.startsWith('บ่อน้ำ') ||
        name.startsWith('กล่องเสบียง'))
    ) {
      continue;
    }
    // jaturakon_temple_field05 already hosts npc_shadow_rebirth at the exact แท่นพิธีกรรม podium
    if (wikiSlug === 'jaturakon_temple_field05' && name === 'แท่นพิธีกรรม') continue;

    const coordSpriteKey = `${cx},${cy}:${imgFile}`;
    if (seenCoordSprite.has(coordSpriteKey)) continue;
    seenCoordSprite.add(coordSpriteKey);

    const normName = normalizeWikiNpcNameKey(name);
    if (seenNames.has(normName)) continue;
    seenNames.add(normName);

    const role = inferWikiNpcRole(rawRole, name, imgFile);
    const rawPos = wikiCellToWorld(cx, cy, detail.g, mapDef.width);
    const pos = placeNpcClear(rawPos.x, rawPos.y, mapDef, placed);
    placed.push({ x: pos.x, y: pos.y });
    idx += 1;
    WIKI_MAP_NPCS.push({
      id: `npc_wiki_${targetMapId}_${idx}`,
      name,
      title: npcTitleForRole(role, rawRole),
      mapId: targetMapId,
      x: pos.x,
      y: pos.y,
      role,
      greeting: npcGreetingForRole(role, name),
      color: npcColorForRole(role),
      wikiImgUrl: `/api/asura-dress/npc/${imgFile}`,
    });
  }
};

for (const slug of Object.keys(WIKI_MAP_DETAILS)) {
  populateWikiNpcsForTargetMap(slug, slug);
}
for (const [coreMapId, wikiSlug] of Object.entries(CORE_WIKI_ALIAS)) {
  populateWikiNpcsForTargetMap(coreMapId, wikiSlug);
}

export const NPCS: NpcDef[] = [...CORE_NPCS, ...WIKI_MAP_NPCS];

export const SHOP_ITEM_IDS: string[] = [
  'pot_hp_small',
  'pot_hp_med',
  'wiki_20008',
  'wiki_20009',
  'pot_mp_small',
  'wiki_10020',
  'scroll_town',
  'wiki_1095',
  'wiki_40000',
  'stone_upgrade',
  'wiki_9994',
  'wiki_9995',
  'wiki_10987',
  'wp_iron_sword',
  'wp_oak_staff',
  'wp_hunter_bow',
  'wp_lotus_mace',
  'arm_traveler',
  'wp_asura_blade',
  'wp_asura_knuckle',
  'wp_shadow_dagger',
  'wp_flame_staff',
  'wp_gale_bow',
  'wp_imperial_rifle',
  'wp_celestial_rod',
  'arm_asura_plate',
  'wiki_52000',
  'wiki_52001',
  'wiki_1009',
  'wiki_1014',
  'wiki_43100',
  'wiki_43200',
  'wiki_50590',
  'wiki_50591',
  'wiki_50594',
  'wiki_50990',
  'wiki_50992',
  'wiki_40508',
  'acc_jade_ring',
];

export const MAP_ORDER: MapId[] = [
  'town',
  'meadow',
  'forest',
  'ruins',
  'snowfield',
  'volcano',
  'boss_sanctum',
];
