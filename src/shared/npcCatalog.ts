import type { JobId, MapId, NpcDef, RaceId } from './types';
export {
  resolveNpcScript,
  resolveStaticNpcGreeting,
  REBIRTH_SHADOW_QUIZ,
  getJobNpcTip,
  type NpcDialogueBranch,
  type ResolvedNpcDialogue,
} from './npcScriptsData';

export type NpcFunctionKind =
  | 'buffy'
  | 'healer_clinic'
  | 'shop_alchemist'
  | 'shop_general'
  | 'shop_weapon'
  | 'shop_wand'
  | 'shop_armor'
  | 'shop_accessory'
  | 'shop_pet'
  | 'shop_junk'
  | 'shop_goblin'
  | 'shop_sea'
  | 'shop_fruit'
  | 'storage_tollus'
  | 'storage_vault'
  | 'blacksmith_upgrade'
  | 'teleporter_train'
  | 'teleporter_ship'
  | 'teleporter_caravan'
  | 'teleporter_portal'
  | 'quest_hunter'
  | 'quest_academy'
  | 'quest_commander'
  | 'quest_fortune'
  | 'quest_monk'
  | 'quest_clergy'
  | 'quest_gordon'
  | 'quest_local'
  | 'exchange_parvel'
  | 'exchange_marvel'
  | 'exchange_special'
  | 'gacha_machine'
  | 'jobmaster_specialized'
  | 'stylist_fashion'
  | 'crafter_specialized'
  | 'mayor_arena'
  | 'mayor_town'
  | 'rebirth_ritual';

export const GIFT_WRAP_FEE_GOLD = 500;
export const GIFT_WRAP_BOX_ITEM_ID = 'wiki_31073';
export const BUFFY_FREE_MAX_LEVEL = 50;
export const BUFFY_HIGH_LEVEL_FEE_GOLD = 200;
export const GORDON_LOCKPICK_FEE_GOLD = 350;

export interface NpcWarpRoute {
  mapId: MapId;
  label: string;
  subtitle: string;
  feeGold?: number;
}

export interface NpcSpecialization {
  kind: NpcFunctionKind;
  badgeLabel: string;
  serviceSummary: string;
  loreNote: string;
  shopItemIds?: string[];
  junkSellBonusPct?: number;
  allowBulkMaterialSell?: boolean;
  warpRoutes?: NpcWarpRoute[];
  recommendedRace?: RaceId;
  focusJobs?: JobId[];
  focusProfId?: number;
  exchangeGroup?: 'parvel' | 'marvel' | 'pet' | 'gem' | 'debium' | 'rebirth' | 'gear' | 'all';
  canBindRespawn?: boolean;
  allowGiftWrap?: boolean;
  allowHouseBlessing?: boolean;
}

export const SHOP_ALCHEMIST_ITEMS: string[] = [
  'pot_hp_small',
  'pot_hp_med',
  'wiki_20008',
  'wiki_20009',
  'pot_mp_small',
  'wiki_10020',
  'wiki_5718',
  'wiki_5721',
  'scroll_town',
  'wiki_1095',
];

export const SHOP_GENERAL_ITEMS: string[] = [
  'pot_hp_small',
  'pot_hp_med',
  'pot_mp_small',
  'scroll_town',
  'wiki_1095',
  'wiki_1008',
  'wiki_1007',
  'wiki_1096',
  'wiki_2064',
  'wiki_40000',
  'arm_traveler',
  'wp_iron_sword',
  'wp_oak_staff',
  'wp_hunter_bow',
];

export const SHOP_WEAPON_STARTER_ITEMS: string[] = [
  'wp_iron_sword',
  'wiki_42001',
  'wp_oak_staff',
  'wp_lotus_mace',
  'wp_hunter_bow',
  'wiki_50401',
  'wiki_50201',
  'wiki_50301',
  'wiki_43616',
  'wiki_43718',
  'wiki_50590',
  'wiki_50594',
  'wiki_50992',
  'wiki_50990',
  'wiki_29005',
  'stone_upgrade',
];

export const SHOP_WEAPON_ITEMS: string[] = [
  'wp_iron_sword',
  'wiki_42005',
  'wp_asura_blade',
  'wiki_50120',
  'wiki_50702',
  'wiki_50201',
  'wiki_50301',
  'wp_asura_knuckle',
  'wiki_43616',
  'wp_shadow_dagger',
  'wp_hunter_bow',
  'wiki_50501',
  'wp_gale_bow',
  'wp_imperial_rifle',
  'wiki_50950',
  'wp_oak_staff',
  'wp_lotus_mace',
  'wp_flame_staff',
  'wp_celestial_rod',
  'wiki_50590',
  'wiki_50591',
  'wiki_29026',
  'wiki_29027',
  'wiki_29028',
  'wiki_29029',
  'wiki_50594',
  'wiki_50980',
  'wiki_50992',
  'wiki_50990',
  'wiki_40508',
  'wiki_40509',
  'wiki_29005',
  'stone_upgrade',
];

export const SHOP_WEAPON_FORT_ITEMS: string[] = [
  'wiki_42005',
  'wp_asura_blade',
  'wiki_50120',
  'wiki_50702',
  'wp_asura_knuckle',
  'wp_shadow_dagger',
  'wp_gale_bow',
  'wp_imperial_rifle',
  'wiki_50950',
  'wp_flame_staff',
  'wp_celestial_rod',
  'arm_asura_plate',
  'wiki_43806',
  'wiki_50591',
  'wiki_29026',
  'wiki_29027',
  'wiki_29028',
  'wiki_29029',
  'wiki_50980',
  'wiki_50990',
  'wiki_50992',
  'wiki_40508',
  'wiki_40509',
  'pot_hp_med',
  'stone_upgrade',
];

export const SHOP_WAND_ITEMS: string[] = [
  'wp_oak_staff',
  'wp_lotus_mace',
  'wiki_42102',
  'wiki_50619',
  'wiki_50601',
  'wp_flame_staff',
  'wp_celestial_rod',
  'wiki_50670',
  'pot_mp_small',
  'wiki_20008',
  'stone_upgrade',
];

export const SHOP_ARMOR_ITEMS: string[] = [
  'arm_traveler',
  'wiki_43800',
  'wiki_43830',
  'wiki_43802',
  'wiki_43806',
  'arm_asura_plate',
  'wiki_52000',
  'wiki_52001',
  'wiki_1009',
  'wiki_1014',
  'wiki_43200',
  'wiki_43201',
  'wiki_43204',
  'wiki_43100',
  'wiki_43101',
  'wiki_43103',
  'wiki_43107',
];

export const SHOP_ACCESSORY_ITEMS: string[] = [
  'wiki_57000',
  'wiki_57001',
  'wiki_57004',
  'wiki_57010',
  'wiki_57014',
  'wiki_57015',
  'wiki_57016',
  'wiki_57008',
  'acc_jade_ring',
  'wiki_9994',
  'wiki_9995',
  'wiki_10987',
];

export const SHOP_PET_ITEMS: string[] = [
  'wiki_10001',
  'wiki_20000',
  'wiki_28100',
  'wiki_28101',
  'wiki_28102',
  'wiki_28103',
  'wiki_28104',
  'wiki_28105',
  'wiki_28106',
  'wiki_28107',
  'wiki_28108',
  'wiki_28109',
  'wiki_28110',
  'wiki_2249',
  'wiki_2250',
  'wiki_2251',
  'wiki_2252',
  'pot_hp_small',
];

export const SHOP_JUNK_ITEMS: string[] = [
  'pot_hp_small',
  'pot_mp_small',
  'scroll_town',
  'wiki_10020',
  'stone_upgrade',
];

export const SHOP_GOBLIN_ITEMS: string[] = [
  'pot_hp_small',
  'pot_hp_med',
  'pot_mp_small',
  'scroll_town',
  'wiki_1008',
  'wiki_1007',
  'wiki_1095',
  'wiki_1096',
  'wiki_2046',
  'wiki_2047',
  'wiki_2063',
  'wiki_2064',
  'wiki_40000',
  'wiki_40001',
  'wiki_40034',
  'wiki_40056',
];

export const SHOP_SEA_ITEMS: string[] = [
  'wiki_5875',
  'wiki_5878',
  'wiki_5885',
  'wiki_5887',
  'wiki_5899',
  'pot_hp_small',
  'pot_mp_small',
];

export const SHOP_FRUIT_BAKERY_ITEMS: string[] = [
  'wiki_20010',
  'wiki_20011',
  'wiki_20012',
  'wiki_20013',
  'wiki_5779',
  'wiki_5783',
  'wiki_5785',
  'wiki_5879',
  'wiki_5880',
  'wiki_5884',
  'pot_hp_small',
];

export const SHOP_TOLLUS_ITEMS: string[] = [
  'wiki_3900',
  'wiki_3901',
  'wiki_6090',
  'wiki_6193',
  'wiki_3823',
  'wiki_10020',
  'wiki_5718',
  'wiki_5721',
  'wiki_5854',
  'wiki_5857',
  'wiki_6058',
  'wiki_6059',
];

export const TRAIN_SCROLL_ITEMS: string[] = [
  'scroll_town',
  'wiki_1008',
  'wiki_1007',
  'wiki_1096',
  'wiki_2064',
  'wiki_1092',
  'wiki_2046',
  'wiki_2063',
];

export const ALL_NPC_SHOP_ITEM_IDS: Set<string> = new Set([
  ...SHOP_ALCHEMIST_ITEMS,
  ...SHOP_GENERAL_ITEMS,
  ...SHOP_WEAPON_STARTER_ITEMS,
  ...SHOP_WEAPON_ITEMS,
  ...SHOP_WEAPON_FORT_ITEMS,
  ...SHOP_WAND_ITEMS,
  ...SHOP_ARMOR_ITEMS,
  ...SHOP_ACCESSORY_ITEMS,
  ...SHOP_PET_ITEMS,
  ...SHOP_JUNK_ITEMS,
  ...SHOP_GOBLIN_ITEMS,
  ...SHOP_SEA_ITEMS,
  ...SHOP_FRUIT_BAKERY_ITEMS,
  ...SHOP_TOLLUS_ITEMS,
  ...TRAIN_SCROLL_ITEMS,
]);

export const ASURA_TRAIN_ROUTES: NpcWarpRoute[] = [
  { mapId: 'town', label: 'ปราสาทเซาท์เทิร์นฟอร์ท', subtitle: 'สถานีกลางเผ่ามนุษย์ · ศูนย์รวม 22 อาชีพ' },
  { mapId: 'southern_shire_town', label: 'หมู่บ้านเซาท์เทิร์นไชร์', subtitle: 'สถานีเริ่มต้น · ทุ่งหญ้า Lv.1–12' },
  { mapId: 'windle_wood_town', label: 'หมู่บ้านวินเดิลวู้ด', subtitle: 'สถานีด่านป่า · ป่าทมิฬ Lv.10–25' },
  { mapId: 'red_cliff_town', label: 'เมืองท่าเร้ดคลิฟ', subtitle: 'สถานีตะวันตก · สมาคมเรนเจอร์ Lv.18–35' },
  { mapId: 'frontier_village_town', label: 'หมู่บ้านฟรอนเทียร์', subtitle: 'สถานีแนวหน้า · ทางสู่เดธวอลเลย์' },
  { mapId: 'death_valley_fort', label: 'ป้อมปราการเดธวอลเลย์', subtitle: 'สถานีหุบเขามรณะ · Lv.30–50' },
  { mapId: 'windonia_town', label: 'เมืองหิมะวินโดเนีย', subtitle: 'สถานีแดนเหนือ · ถิ่นบอสไอซ์ซี่' },
  { mapId: 'bangkratom_village_town', label: 'หมู่บ้านบางกระท่อม', subtitle: 'สถานีหลักเผ่าอสุรา · ศูนย์รวมอสุรา' },
  { mapId: 'asura_caster_forest_town', label: 'หมู่บ้านป่ามนตรา (Asura Caster)', subtitle: 'สถานีสายเวทอสุรา · ออราเคิล/เนโครไลท์/ชาแมน' },
  { mapId: 'asura_fighter_mountain_town', label: 'หมู่บ้านหุบเขานักรบ (Asura Fighter)', subtitle: 'สถานีสายนักรบอสุรา · วอร์ลอร์ด/แชมเปี้ยน' },
  { mapId: 'china_field_jinzhou', label: 'เมืองจินโจว', subtitle: 'สถานีแผ่นดินใหญ่ตะวันออก' },
  { mapId: 'heaven_town', label: 'สวรรค์น้อย (Heaven Town)', subtitle: 'สถานีแห่งเทศกาล & ตู้กาชา' },
];

export const ASURA_UNDERGROUND_TRAIN_ROUTES: NpcWarpRoute[] = [
  { mapId: 'town', label: 'อุโมงค์ลับเซาท์เทิร์นฟอร์ท', subtitle: 'เชื่อมเมืองหลวงเผ่ามนุษย์' },
  { mapId: 'bangkratom_village_town', label: 'อุโมงค์ใต้ดินบางกระท่อม', subtitle: 'ทะลุสู่เขตแดนเผ่าอสุราทันที' },
  { mapId: 'red_cliff_town', label: 'ทางรถไฟเถื่อนเร้ดคลิฟ', subtitle: 'เชื่อมท่าเรือตะวันตก' },
  { mapId: 'ruins', label: 'รอยเลื่อนวิหารท้าวจตุรกร', subtitle: 'ทางลัดสู่โซนมินิบอส Lv.25+' },
  { mapId: 'jaturakon_temple_field05', label: 'วิหารท้าวจตุรกร ชั้น 5 (แท่นจุติ)', subtitle: 'เส้นทางลับสู่ห้องพิธีจุติ Lv.99' },
  { mapId: 'boss_sanctum', label: 'ลานประลองมหาบอสโลก', subtitle: 'จุดรวมมหาบอสระดับตำนาน' },
];

export const ASURA_SHIP_ROUTES: NpcWarpRoute[] = [
  { mapId: 'red_cliff_port', label: 'ท่าเรือเร้ดคลิฟ', subtitle: 'ท่าเทียบเรือหลักทางตะวันตก' },
  { mapId: 'red_cliff_town', label: 'เมืองเร้ดคลิฟ', subtitle: 'ตัวเมืองท่า & สมาคมเรนเจอร์' },
  { mapId: 'raya_buri_town_town', label: 'หมู่เกาะรายาบุรี', subtitle: 'เกาะเขตร้อนแห่งท้องทะเลอสุรา' },
  { mapId: 'grand_forest_elf_town', label: 'หมู่บ้านแกรนด์ฟอเรสต์เอลฟ์', subtitle: 'ดินแดนเอลฟ์โบราณฝั่งทะเลตะวันออก' },
  { mapId: 'heaven_port', label: 'ท่าเรือสวรรค์ (Heaven Port)', subtitle: 'ท่าเรือเชื่อมเกาะลอยฟ้า' },
  { mapId: 'metaligana_metaligana_church', label: 'โบสถ์เมทาลิกาน่า', subtitle: 'วิหารจักรกลริมผา' },
];

export const ASURA_CARAVAN_ROUTES: NpcWarpRoute[] = [
  { mapId: 'bangkratom_village_town', label: 'หมู่บ้านบางกระท่อม', subtitle: 'สถานีช้างขนส่งฝั่งทวีปอสุรา' },
  { mapId: 'raya_buri_town_town', label: 'หมู่บ้านรายาบุรี', subtitle: 'จุดเชื่อมต่อเส้นทางช้างขนส่งรายาบุรี' },
  { mapId: 'asura_desert_town', label: 'อัฟราฮานครแห่งทราย', subtitle: 'เส้นทางอูฐเดินทางกลางทะเลทราย' },
  { mapId: 'sand_field_camp', label: 'ค่ายพักแรมทะเลทรายกู๋เฟน', subtitle: 'แคมป์เดินทางเชื่อมเมืองจินโจว' },
  { mapId: 'china_field_jinzhou', label: 'เมืองจินโจว', subtitle: 'เมืองตะวันออก · ช้างขนส่งจินโจว' },
];

export const ACADEMY_TRAINING_RECOMMENDATIONS: Array<{
  minLv: number;
  maxLv: number;
  mapId: MapId;
  label: string;
  tip: string;
}> = [
  {
    minLv: 1,
    maxLv: 12,
    mapId: 'meadow',
    label: 'ทุ่งหญ้าเซาท์เทิร์นไชร์ (Lv.1–12)',
    tip: 'เหมาะเก็บ Lv.1–12 ล่าวุ้นเขียว วุ้นดำ และมินิบอสวุ้นเกเร',
  },
  {
    minLv: 10,
    maxLv: 25,
    mapId: 'forest',
    label: 'ป่าวินเดิลวู้ด (Lv.10–25)',
    tip: 'เก็บ Lv.10–25 เพื่อเตรียมปลดล็อกเปลี่ยนอาชีพ T1 ที่ Lv.21',
  },
  {
    minLv: 21,
    maxLv: 38,
    mapId: 'ruins',
    label: 'วิหารท้าวจตุรกร (Lv.22–38)',
    tip: 'ล่าลูกสมุนและมินิบอสท้าวจตุรกร เก็บผลึกจตุรกร',
  },
  {
    minLv: 35,
    maxLv: 55,
    mapId: 'snowfield',
    label: 'ทุ่งหิมะวินโดเนีย (Lv.35–55)',
    tip: 'เก็บ Lv.41 ปลดล็อกอาชีพขั้น T2 และล่านางพญาน้ำแข็งไอซ์ซี่',
  },
  {
    minLv: 50,
    maxLv: 75,
    mapId: 'volcano',
    label: 'ภูเขาไฟอิกนิส (Lv.50–75)',
    tip: 'พื้นที่ฟาร์มแร่และเหรียญภูเขาไฟปราบอินเฟอร์นอส',
  },
  {
    minLv: 70,
    maxLv: 99,
    mapId: 'boss_sanctum',
    label: 'ลานประลองมหาบอสโลก (Lv.70–99)',
    tip: 'เก็บเลเวลสู่ Lv.99 เตรียมตัวจุติและล่ามหาบอสโลก',
  },
];

export const BUFFY_BLESSINGS: Array<{
  id: 'attack' | 'speed' | 'guard' | 'aspd';
  name: string;
  effectLabel: string;
  buffProfile: 'berserk' | 'speed' | 'guard' | 'aspd';
}> = [
  {
    id: 'attack',
    name: 'ซุปเปอร์ฮึดสู้ (พลังโจมตี)',
    effectLabel: 'ATK/MATK +30% · CRIT +10% (5 นาที)',
    buffProfile: 'berserk',
  },
  {
    id: 'speed',
    name: 'ยาเพิ่มกล้ามเนื้อขา (ความเร็ว)',
    effectLabel: 'ความเร็วเคลื่อนที่ +35% · FLEE (5 นาที)',
    buffProfile: 'speed',
  },
  {
    id: 'guard',
    name: 'เกราะคุ้มภัยบัฟฟี่ (ป้องกัน)',
    effectLabel: 'DEF/MDEF +35% · MaxHP +15% (5 นาที)',
    buffProfile: 'guard',
  },
  {
    id: 'aspd',
    name: 'พรว่องไวโจมตี (ASPD)',
    effectLabel: 'ความเร็วโจมตีและร่ายสกิล +30% (5 นาที)',
    buffProfile: 'aspd',
  },
];

export const BUFFY_AUTOLOOT_BLESSING = {
  id: 'buffy_autoloot',
  name: 'หนูขี้เกียจเก็บของ (Auto-Loot)',
  effectLabel: 'เก็บทองและไอเทมดรอปเข้าตัวอัตโนมัติทันที (นาน 5 นาที)',
  durationMs: 300_000,
};

export const MARVEL_BLESSINGS: Array<{
  id: 'exp_100' | 'drop_20' | 'hp_regen';
  name: string;
  effectLabel: string;
  prestigeCost: number;
  goldFallback: number;
  durationMs: number;
}> = [
  {
    id: 'exp_100',
    name: 'บัฟคูณ EXP +100% (มาเวลล์)',
    effectLabel: 'เพิ่มค่าประสบการณ์จากการล่ามอนสเตอร์ +100% (10 นาที)',
    prestigeCost: 15,
    goldFallback: 600,
    durationMs: 600_000,
  },
  {
    id: 'drop_20',
    name: 'บัฟเพิ่มอัตราดรอป +20% (มาเวลล์)',
    effectLabel: 'เพิ่มโอกาสดรอปไอเทมและหินดีเบียม +20% (10 นาที)',
    prestigeCost: 10,
    goldFallback: 450,
    durationMs: 600_000,
  },
  {
    id: 'hp_regen',
    name: 'บัฟรีเจน HP/MP ต่อเนื่อง (มาเวลล์)',
    effectLabel: 'ฟื้นฟู HP +35 และ MP +15 ทุกวินาที (10 นาที)',
    prestigeCost: 8,
    goldFallback: 350,
    durationMs: 600_000,
  },
];

export function resolveNpcProfile(npc: NpcDef): NpcSpecialization {
  const name = npc.name.trim();
  const title = npc.title.trim();
  const img = (npc.wikiImgUrl || '').split('/').pop()?.toLowerCase() ?? '';

  // 1. Healers: Buffy vs Village Doctor / Priest
  if (npc.role === 'healer') {
    if (name.includes('บัฟฟี่') || img.includes('buffy')) {
      return {
        kind: 'buffy',
        badgeLabel: 'บัฟฟี่ผู้ช่วยเหลือนักผจญภัย',
        serviceSummary: 'ฟื้นฟู HP/MP ฟรี 100% พร้อมเลือกรับบัฟช่วยเหลือจากบัฟฟี่ได้ 4 สาย (ซุปเปอร์ฮึดสู้, กล้ามเนื้อขา, เกราะคุ้มภัย, ว่องไว)',
        loreNote: 'NPC ประจำเมืองสำหรับผู้เล่นทุกสาย: กดรับบัฟก่อนออกฟาร์มเพื่อเพิ่มพลังโจมตีหรือความเร็ววิ่งทันที',
      };
    }
    return {
      kind: 'healer_clinic',
      badgeLabel: 'จุดรักษา & บันทึกจุดเกิด',
      serviceSummary: 'รักษาบาดแผลฟื้น HP/MP เต็ม 100% และตั้งค่าแผนที่นี้เป็นจุดฟื้นคืนชีพประจำตัว',
      loreNote: 'หมอและนักบวชประจำถิ่น ช่วยฟื้นฟูพลังและเซฟจุดเกิดเมื่อพ่ายแพ้ในดันเจี้ยน',
      canBindRespawn: true,
    };
  }

  // 2. Storage: โตลัส (คลัง + ร้านคู่มือ/อุปกรณ์การงาน) vs คลังกลาง
  if (npc.role === 'storage') {
    if (name.includes('โตลัส')) {
      return {
        kind: 'storage_tollus',
        badgeLabel: 'โตลัส · คลัง & เสบียงการงาน',
        serviceSummary: 'ฝาก-ถอนไอเทม/เงินบิลล่า และเลือกซื้ออุปกรณ์ช่าง + อัญมณี/วิญญาณสำหรับระบบการงาน (Professions)',
        loreNote: 'ในระบบอสุราออนไลน์ โตลัสคือผู้จำหน่ายอุปกรณ์และวัตถุดิบสายการงานควบคู่กับคลังเก็บของ',
        shopItemIds: SHOP_TOLLUS_ITEMS,
      };
    }
    return {
      kind: 'storage_vault',
      badgeLabel: 'คลังสมบัติกลาง (Vault)',
      serviceSummary: 'ฝาก-ถอนไอเทมและเงินบิลล่าเชื่อมร่วมกันทั้งบัญชี',
      loreNote: 'ตู้นิรภัยเก็บของปลอดภัยไม่สูญหายเมื่อเปลี่ยนแผนที่หรือเปลี่ยนตัวละคร',
    };
  }

  // 3. Shops: Split by authentic Asura Online merchant identity
  if (npc.role === 'shop') {
    if (
      name.includes('น้องตั๊ก') ||
      name.includes('ตุ๊กตา') ||
      name.includes('เพตตี้') ||
      name.includes('รักษาสัตว์') ||
      img === 'general_pet_npc.png' ||
      img === 'southern_fort_doll_seller.png'
    ) {
      return {
        kind: 'shop_pet',
        badgeLabel: 'ร้านคู่หู & อาหารสัตว์เลี้ยง',
        serviceSummary: 'จำหน่ายอาหารคู่หูครบทุกสาย ขนมตะโก้จำแลงคู่หู และของดูแลสัตว์เลี้ยง พร้อมทางลัดหน้าต่างคู่หู/สัตว์ขี่',
        loreNote: 'ผู้เชี่ยวชาญด้านสัตว์เลี้ยงและผอบคู่หูประจำเมือง',
        shopItemIds: SHOP_PET_ITEMS,
      };
    }

    if (
      name.includes('ของเก่า') ||
      name.includes('ถุงเงิน') ||
      img === 'southern_fort_goblin02.png' ||
      img === 'southern_fort_goblin_trader.png'
    ) {
      return {
        kind: 'shop_junk',
        badgeLabel: 'สมาคมถุงเงิน · รับซื้อของเก่า (+15%)',
        serviceSummary: 'รับซื้อขยะและวัตถุดิบจากมอนสเตอร์ในราคาพิเศษ +15% พร้อมปุ่มขายวัตถุดิบทั้งหมดในคลิกเดียว',
        loreNote: 'พ่อค้าของเก่าแห่งสมาคมถุงเงิน จ่ายเงินบิลล่าสูงสุดสำหรับไอเทมดรอป',
        shopItemIds: SHOP_JUNK_ITEMS,
        junkSellBonusPct: 15,
        allowBulkMaterialSell: true,
      };
    }

    if (name.includes('จ่ายยา') || img === 'southern_fort_alchemist_female.png') {
      return {
        kind: 'shop_alchemist',
        badgeLabel: 'ร้านปรุงยา & โพชั่นประจำเมือง',
        serviceSummary: 'จำหน่ายโพชั่นฟื้น HP/MP ทุกระดับ ขวดยาเปล่า ใบผสมโพชั่น และใบวาร์ปกลับเมือง',
        loreNote: 'นักปรุงยาประจำเมือง จัดเตรียมเสบียงก่อนลุยดันเจี้ยน',
        shopItemIds: SHOP_ALCHEMIST_ITEMS,
      };
    }

    if (name.includes('ไม้กายสิทธิ์') || img === 'mage_camp_wandmaker.png') {
      return {
        kind: 'shop_wand',
        badgeLabel: 'ร้านคทา & ลูกแก้วเวท',
        serviceSummary: 'จำหน่ายคทา ไม้เท้า และลูกแก้วสายเวท พร้อมโพชั่นฟื้นมานา',
        loreNote: 'ช่างประดิษฐ์ศาสตราเวทประจำค่ายจอมเวท',
        shopItemIds: SHOP_WAND_ITEMS,
      };
    }

    if (name.includes('โบวี่') || img === 'southern_shire_dwarf_bovy.png') {
      return {
        kind: 'shop_weapon',
        badgeLabel: 'ช่างเหล็ก โบวี่ · อาวุธผู้เริ่มต้น',
        serviceSummary: 'จำหน่ายอาวุธมาตรฐานระดับฝึกหัดครบทุกสาย (Lv.5–20) และหินดีเบียมสีแดง',
        loreNote: 'ช่างเหล็กคนแคระแห่งหมู่บ้านเซาท์เทิร์นไชร์ ผู้ตีอาวุธแรกให้นักผจญภัยหน้าใหม่',
        shopItemIds: SHOP_WEAPON_STARTER_ITEMS,
      };
    }

    if (
      name.includes('จูเวลเล') ||
      name.includes('โอโม่') ||
      img === 'death_valley_soldier01_1.png' ||
      img === 'death_valley_soldier03_2.png'
    ) {
      return {
        kind: 'shop_weapon',
        badgeLabel: 'คลังแสงกองทัพเดธวอลเลย์',
        serviceSummary: 'จำหน่ายอาวุธศึกและเกราะแนวหน้าประจำป้อมปราการเดธวอลเลย์ พร้อมเสบียงและหินดีเบียมสีแดง',
        loreNote: 'คลังแสงทหารประจำป้อมเดธวอลเลย์ เตรียมอาวุธก่อนบุกหุบเขามรณะ',
        shopItemIds: SHOP_WEAPON_FORT_ITEMS,
      };
    }

    if (
      name.includes('ช่างเหล็ก') ||
      name.includes('ช่างตีเหล็ก') ||
      name.includes('ขายอุปกรณ์') ||
      name === 'ช่างทำอุปกรณ์' ||
      name === 'มอร์แกน' ||
      img === 'southern_fort_godo.png' ||
      img === 'red_cliff_morgan_weapon_seller.png' ||
      img === 'asura_asura_weapon_dealer.png' ||
      img === 'windonesis_valley_npc_shop_bas.png'
    ) {
      return {
        kind: 'shop_weapon',
        badgeLabel: name === 'ช่างทำอุปกรณ์' ? 'ช่างซ่อม & อุปกรณ์ภาคสนาม' : 'ร้านอาวุธ 22 อาชีพ',
        serviceSummary: 'จำหน่ายอาวุธมาตรฐานครบทุกสายอาชีพ (ดาบ, สนับ, มีด, คทา, ธนู, ปืน, กระบอง, หอก) และหินดีเบียมสีแดง',
        loreNote:
          name === 'ช่างทำอุปกรณ์'
            ? 'ช่างอุปกรณ์ประจำทางเข้าดันเจี้ยน จำหน่ายอาวุธสำรองและหินดีเบียม'
            : 'ช่างเหล็กท้องถิ่นผู้หลอมศาสตราสำหรับผู้เล่นทุกคลาส',
        shopItemIds: SHOP_WEAPON_ITEMS,
      };
    }

    if (name.includes('ลอร่า') || img === 'southern_fort_npc_taerhunter_girl.png') {
      return {
        kind: 'shop_accessory',
        badgeLabel: 'นักล่าสมบัติ · เครื่องประดับ & มณี',
        serviceSummary: 'จำหน่ายแหวน กำไล เครื่องประดับนักผจญภัย มณีวิญญาณ และแผ่นวิญญาณปรับแต่งอุปกรณ์',
        loreNote: 'นักล่าสมบัติลอร่าประจำเมืองวินโดเนีย จำหน่ายเครื่องประดับและวัตถุโบราณแดนเหนือ',
        shopItemIds: SHOP_ACCESSORY_ITEMS,
      };
    }

    if (name.includes('แม่หมอ') || img === 'southern_fort_lulu.png') {
      return {
        kind: 'shop_accessory',
        badgeLabel: 'แม่หมอราวน์ · มณีวิญญาณ & เครื่องราง',
        serviceSummary: 'จำหน่ายมณีวิญญาณ แผ่นวิญญาณ และเครื่องรางเสริมพลังประจำวินโดเนีย',
        loreNote: 'แม่หมอประจำเมืองหิมะวินโดเนีย ผู้เชี่ยวชาญมณีวิญญาณและเครื่องราง',
        shopItemIds: SHOP_ACCESSORY_ITEMS,
      };
    }

    if (name.includes('เครื่องประดับ') || img === 'southern_fort_aldo.png') {
      return {
        kind: 'shop_accessory',
        badgeLabel: 'ร้านเครื่องประดับ & มณีวิญญาณ',
        serviceSummary: 'จำหน่ายแหวน ต่างหู กำไล มณีวิญญาณ และแผ่นวิญญาณปรับแต่งอุปกรณ์',
        loreNote: 'พ่อค้าเครื่องประดับและวัตถุโบราณเพิ่มค่าสเตตัส',
        shopItemIds: SHOP_ACCESSORY_ITEMS,
      };
    }

    if (name.includes('ช่างทอผ้า')) {
      return {
        kind: 'shop_armor',
        badgeLabel: 'ร้านชุดเกราะ & อาภรณ์',
        serviceSummary: 'จำหน่ายชุดเกราะเบา เกราะหนัก ผ้าคลุม และรองเท้าประจำสายอาชีพ',
        loreNote: 'ช่างทอผ้าและผู้ตัดเย็บเกราะป้องกัน',
        shopItemIds: SHOP_ARMOR_ITEMS,
      };
    }

    if (name.includes('ผลไม้') || name.includes('โทนี่') || img.includes('fruit_seller') || img.includes('tony_pang')) {
      return {
        kind: 'shop_fruit',
        badgeLabel: 'ร้านผลไม้ & เบเกอรี่',
        serviceSummary: 'จำหน่ายผลไม้สด น้ำผลไม้ ขนมปัง และเค้กฟื้นพลัง HP/MP',
        loreNote: 'พ่อค้าผลไม้และขนมอบประจำตลาดและโบสถ์เมทาลิกาน่า',
        shopItemIds: SHOP_FRUIT_BAKERY_ITEMS,
      };
    }

    if (
      name.includes('ปลา') ||
      name.includes('หอย') ||
      name.includes('ปู') ||
      title.includes('พ่อค้าทะเล') ||
      img.includes('fish_seller') ||
      img.includes('shell_seller') ||
      img.includes('crap_seller')
    ) {
      return {
        kind: 'shop_sea',
        badgeLabel: 'เสบียงอาหารทะเล & ปรุงสุก',
        serviceSummary: 'จำหน่ายอาหารทะเลปรุงสุกฟื้น HP/MP พร้อมรับซื้อวัตถุดิบ',
        loreNote: 'พ่อค้าอาหารท้องถิ่นริมท่าเรือเร้ดคลิฟ',
        shopItemIds: SHOP_SEA_ITEMS,
      };
    }

    if (
      img === 'southern_shire_goblin_thinky.png' ||
      name.includes('กี้') ||
      name.includes('แม่ค้าตลาดเซาท์เทิร์น') ||
      name.includes('อัลเชร์ม') ||
      name.includes('ฮิวอี้') ||
      name.includes('เทคเซอร์')
    ) {
      return {
        kind: 'shop_goblin',
        badgeLabel: 'ร้านก๊อบลินเสบียง & คาถาวาร์ป',
        serviceSummary: 'จำหน่ายโพชั่นพกพา คาถาพาไปเมืองต่างๆ คาถาพากลับ และกล่องสุ่มอุปกรณ์ตามช่วงเลเวล',
        loreNote: 'เครือข่ายพ่อค้าก๊อบลินประจำแทบทุกหมู่บ้านในโลกอสุรา',
        shopItemIds: SHOP_GOBLIN_ITEMS,
      };
    }

    return {
      kind: 'shop_general',
      badgeLabel: 'ร้านค้าสรรพสิ่งทั่วไป',
      serviceSummary: 'ซื้อ-ขายโพชั่น เสบียง คาถาวาร์ป และอาวุธชุดเกราะพื้นฐานประจำเมือง',
      loreNote: 'พ่อค้าแม่ค้าสรรพสิ่งประจำพื้นที่',
      shopItemIds: SHOP_GENERAL_ITEMS,
    };
  }

  // 4. Blacksmiths
  if (npc.role === 'blacksmith') {
    if (name.includes('หมอดู')) {
      return {
        kind: 'blacksmith_upgrade',
        badgeLabel: 'หมอดูแห่งโชคชะตา · เสริมพลัง & C3',
        serviceSummary: 'ตีบวกอุปกรณ์ด้วยดีเบียม พร้อมเข้าถึงระบบเสริมพลัง โยกสเตตัส และสีชุดสกิล C3',
        loreNote: 'หมอดูแห่งสวรรค์น้อย ผู้ดูแลดวงชะตาการเสริมพลังและสีชุดคลาส 3 (Lv.70+)',
      };
    }
    if (name === 'ช่างทำอุปกรณ์') {
      return {
        kind: 'blacksmith_upgrade',
        badgeLabel: 'ช่างทำอุปกรณ์ภาคสนาม · ตีบวกดีเบียม',
        serviceSummary: 'ตีบวกอุปกรณ์ด้วยหินดีเบียม ประกันอำพันไม่ลดระดับ และเชื่อมต่อไปยังห้องยกระดับ/ฟิวชัน/มณีวิญญาณ',
        loreNote: 'ช่างอุปกรณ์ประจำหน้าทางเข้าดันเจี้ยน คอยดูแลซ่อมแซมและตีบวกอุปกรณ์ให้นักผจญภัยก่อนลงดันเจี้ยน',
      };
    }
    return {
      kind: 'blacksmith_upgrade',
      badgeLabel: 'โรงตีบวกดีเบียม (+1 ถึง +16)',
      serviceSummary: 'ตีบวกอุปกรณ์ด้วยหินดีเบียม ประกันอำพันไม่ลดระดับ และเชื่อมต่อไปยังห้องยกระดับ/ฟิวชัน/มณีวิญญาณ',
      loreNote: 'ปรมาจารย์โรงหลอมดีเบียม — สามารถตีบวกได้ถึงระดับ +16 เทพพร้อมออร่าอาวุธ',
    };
  }

  // 5. Teleporters (Train / Ship / Underground / Magic Gates)
  if (npc.role === 'teleporter') {
    if (name.includes('รถไฟใต้ดิน') || img === 'general_goblin_warp.png') {
      return {
        kind: 'teleporter_train',
        badgeLabel: 'ขบวนการรถไฟใต้ดินเถื่อน & วาร์ปลับ',
        serviceSummary: 'วาร์ปข้ามเขตแดนมนุษย์-อสุราและดันเจี้ยนลับ พร้อมซื้อคาถาเคลื่อนย้ายทันที',
        loreNote: 'เครือข่ายทางลัดเชื่อมเมืองหลวงกับดินแดนเผ่าอสุราและวิหารท้าวจตุรกร',
        warpRoutes: ASURA_UNDERGROUND_TRAIN_ROUTES,
        shopItemIds: TRAIN_SCROLL_ITEMS,
      };
    }
    if (name.includes('รถไฟ') || img === 'general_train_inspector.png') {
      return {
        kind: 'teleporter_train',
        badgeLabel: 'สถานีรถไฟอสุรา · เชื่อม 12 เมือง',
        serviceSummary: 'โดยสารรถไฟข้ามเมืองหลักทั่วทวีป และจำหน่ายคาถาเคลื่อนย้ายพกพา',
        loreNote: 'บริการเดินรถไฟสายหลักของอสุราออนไลน์',
        warpRoutes: ASURA_TRAIN_ROUTES,
        shopItemIds: TRAIN_SCROLL_ITEMS,
      };
    }
    if (name.includes('ช้างขนส่ง') || name.includes('อูฐเดินทาง') || img === 'asura_elephent.png' || img === 'asura_camel.png') {
      return {
        kind: 'teleporter_caravan',
        badgeLabel: 'ช้างขนส่ง & อูฐเดินทาง',
        serviceSummary: 'เดินทางข้ามเขตบางกระท่อม, รายาบุรี, ทะเลทรายอัฟราฮา และเมืองจินโจวได้ทันที',
        loreNote: 'พาหนะขนส่งประจำทวีปอสุราและแดนทะเลทราย',
        warpRoutes: ASURA_CARAVAN_ROUTES,
      };
    }
    if (name.includes('กัปตัน') || name.includes('วาลูโย่') || img === 'metalikanar_captain.png' || img.includes('fisherman')) {
      return {
        kind: 'teleporter_ship',
        badgeLabel: 'กัปตันเรือเดินสมุทร',
        serviceSummary: 'เดินเรือข้ามหมู่เกาะและเมืองท่าทั่วอสุรา (เร้ดคลิฟ, รายาบุรี, เอลฟ์, เมทาลิกาน่า)',
        loreNote: 'เส้นทางเดินเรือสมุทรประจำท่าเรืออสุรา',
        warpRoutes: ASURA_SHIP_ROUTES,
      };
    }
    return {
      kind: 'teleporter_portal',
      badgeLabel: 'ผู้ส่งสาร & ประตูมิติ',
      serviceSummary: 'เปิดประตูวาร์ปสู่แผนที่เชื่อมต่อในเขตนี้และ 7 ดินแดนล่าบอสหลัก',
      loreNote: 'ผู้ดูแลประตูเวทมนต์และทางเข้าดันเจี้ยนประจำพื้นที่',
    };
  }

  // 6. Exchange NPCs (Parvel / Marvel / Event Exchanges)
  if (npc.role === 'exchange') {
    if (name.includes('พาเวลล์') || img === 'general_parvel.png') {
      return {
        kind: 'exchange_parvel',
        badgeLabel: 'ระบบพาเวลล์ · แลกชื่อเสียงช่วยคาเดท',
        serviceSummary: 'แลกเปลี่ยนกล่องอุปกรณ์ ใบเพิ่มโอกาส และหินดีเบียมสำหรับผู้ช่วยเหลือมือใหม่',
        loreNote: 'NPC ระบบพาเวลล์: พาผู้เล่นใหม่เก็บเลเวลเพื่อสะสมรางวัลพิเศษ',
        exchangeGroup: 'debium',
      };
    }
    if (name.includes('มาเวลล์') || img === 'general_marvel.png') {
      return {
        kind: 'exchange_marvel',
        badgeLabel: 'ระบบมาเวลล์ · แลกบารมี & มณี',
        serviceSummary: 'แลกเปลี่ยนมณีวิญญาณ อีเทอร์ลึกลับ และวิญญาณปรับแต่งอุปกรณ์',
        loreNote: 'NPC ระบบมาเวลล์: ผู้มอบรางวัลบารมีและการสนับสนุนการเก็บเลเวล',
        exchangeGroup: 'gem',
      };
    }
    if (name.includes('ตะโก้')) {
      return {
        kind: 'exchange_special',
        badgeLabel: 'ตู้แลกผงตะโก้ & ผอบคู่หู',
        serviceSummary: 'แลกเปลี่ยนผงตะโก้เกรด B/A/S และผอบคู่หูประจำอสุรา',
        loreNote: 'ตู้แลกของรางวัลสายคู่หูและตะโก้',
        exchangeGroup: 'pet',
      };
    }
    if (name.includes('สัตว์ขี่') || name.includes('หมวก')) {
      return {
        kind: 'exchange_special',
        badgeLabel: name.includes('สัตว์ขี่')
          ? 'ตู้แลกสัตว์ขี่ด้วยลูกแก้วกิจกรรม'
          : 'ตู้แลกหมวกแฟชั่นด้วยลูกแก้วกิจกรรม',
        serviceSummary: 'นำลูกแก้วและเหรียญกิจกรรมมาแลกหมวกแฟชั่น สัตว์ขี่ และของรางวัลประจำเทศกาล',
        loreNote: 'ตู้แลกของรางวัลกิจกรรมด้วยลูกแก้วในวัดไทยทาเนียและสวรรค์น้อย',
        exchangeGroup: 'all',
      };
    }
    if (name.includes('ability') || img === 'professional_npc_june.png') {
      return {
        kind: 'exchange_special',
        badgeLabel: 'ศูนย์แลกเปลี่ยน Ability & ปรับสมดุล',
        serviceSummary: 'แลกเปลี่ยนไอเทมความสามารถ ปรับแต่งอุปกรณ์ และเตรียมความพร้อมหลังปรับสมดุล',
        loreNote: 'เจ้าหน้าที่ประจำเมืองสวรรค์น้อย ดูแลการแลกเปลี่ยนความสามารถ',
        exchangeGroup: 'all',
      };
    }
    if (name.includes('เฮอร์ราเคิล')) {
      return {
        kind: 'exchange_special',
        badgeLabel: 'เฮอร์ราเคิล จอมพลัง · ทดสอบ & แลกของ',
        serviceSummary: 'แลกเปลี่ยนกล่องอุปกรณ์และรางวัลท้าทายแห่งค่ายจอมเวท',
        loreNote: 'หนึ่งในปรมาจารย์ประจำค่ายจอมเวท เซาท์เทิร์นฟอร์ท field03',
        exchangeGroup: 'gear',
      };
    }
    return {
      kind: 'exchange_special',
      badgeLabel: name.includes('กอบบลิน')
        ? 'ก๊อบลินดอกไม้ไฟ · แลกของเทศกาล'
        : name.includes('บ๊อบ')
          ? 'บ๊อบ ชาวเล · แลกไอเทมริมท่าเรือ'
          : 'จุดแลกเปลี่ยนไอเทม & เหรียญบอส',
      serviceSummary: 'นำเหรียญภูเขาไฟ เหรียญคลื่น เหรียญป่าดงดิบ และดีเบียมมาแลกของรางวัลระดับสูง',
      loreNote: 'NPC แลกเปลี่ยนไอเทมเฉพาะทางของอสุราออนไลน์',
      exchangeGroup: 'all',
    };
  }

  // 7. Jobmasters (Specialized per trainer!)
  if (npc.role === 'jobmaster') {
    if (
      name.includes('สการ์เล็ต') ||
      name.includes('ลูกเป็ด') ||
      name.includes('นัยน์ตาเหยี่ยว') ||
      name.includes('มีดสั้นปลิดวิญญาณ')
    ) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'สมาคมเรนเจอร์ · สายธนู/มีด/ปืน',
        serviceSummary: 'แนะแนวการเปลี่ยนอาชีพสายเรนเจอร์, แอสแซสซิน, ชาร์ปชูตเตอร์ และเทรเชอร์ฮันเตอร์',
        loreNote: 'หัวหน้าและครูฝึกสมาคมเรนเจอร์แห่งเมืองท่าเร้ดคลิฟ',
        recommendedRace: 'human',
        focusJobs: ['ranger', 'assassin', 'sharpshooter', 'treasurehunter'],
      };
    }
    if (name.startsWith('ฟรอสต์') || name.startsWith('เบิร์น') || name.startsWith('ราซอร์')) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'จตุรธาตุแห่งค่ายจอมเวท · แคสเตอร์/วิซาร์ด',
        serviceSummary: 'ทดสอบธาตุเวทมนตร์และแนะแนวสายเวทมนุษย์: แคสเตอร์, วิซาร์ด, เคลริค และวอร์ล็อก',
        loreNote: 'ปรมาจารย์ธาตุประจำค่ายจอมเวท เซาท์เทิร์นฟอร์ท field03 ผู้รับรองการเปลี่ยนอาชีพสายเวท',
        recommendedRace: 'human',
        focusJobs: ['caster', 'wizard', 'cleric', 'warlock'],
      };
    }
    if (name.includes('เซรีน') || name.includes('แซลลี่') || name.includes('แฮร์รี่')) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'สมาคมผู้ใช้เวท · แคสเตอร์/วิซาร์ด/เคลริค',
        serviceSummary: 'แนะแนวสายเวทมนุษย์: แคสเตอร์, วิซาร์ด, เคลริค และวอร์ล็อก',
        loreNote: 'หัวหน้าและตัวแทนสมาคมผู้ใช้เวทแห่งค่ายจอมเวท',
        recommendedRace: 'human',
        focusJobs: ['caster', 'wizard', 'cleric', 'warlock'],
      };
    }
    if (name.includes('เฮียโจ') || name.includes('อลัน') || name.includes('แคสก้า') || name.includes('บริทนี่')) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'สมาคมไฟเตอร์ · สายดาบ/ขวาน/หอก',
        serviceSummary: 'แนะแนวสายนักรบมนุษย์: ไฟเตอร์, เบอร์เซิร์กเกอร์, พาลาดิน, เบลดมาสเตอร์',
        loreNote: 'ครูฝึกและตัวแทนสมาคมนักรบแห่งเซาท์เทิร์นฟอร์ท',
        recommendedRace: 'human',
        focusJobs: ['fighter', 'berserker', 'paladin', 'blademaster'],
      };
    }
    if (name.includes('สัสดี')) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'สัสดีรับสมัครทหาร · สายอาชีพเริ่มต้น',
        serviceSummary: 'แนะแนวการเกณฑ์ทหารและเปลี่ยนอาชีพขั้นต้นสำหรับผู้เริ่มต้นทั้งเผ่ามนุษย์และอสุรา',
        loreNote: 'เจ้าหน้าที่สัสดีประจำเมือง ผู้ดูแลการเข้ารับราชการทหารและเปลี่ยนสายอาชีพเริ่มต้น',
        focusJobs: ['fighter', 'ranger', 'caster', 'warrior', 'magician'],
      };
    }
    if (name.includes('คำสิงห์') || name.includes('ขุนศึก')) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'สำนักนักรบอสุรา · วอร์ลอร์ด/แชมเปี้ยน',
        serviceSummary: 'แนะแนวสายกายภาพเผ่าอสุรา: วอร์ริเออร์, วอร์ลอร์ด และแชมเปี้ยน',
        loreNote: 'ปรมาจารย์สายนักรบประจำหุบเขานักรบอสุรา',
        recommendedRace: 'asura',
        focusJobs: ['warrior', 'warlord', 'champion'],
      };
    }
    if (name.includes('อาคม') || name.includes('ลักษณ์') || name.includes('เอริกะ')) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'สมาคมมนตราอสุรา · ออราเคิล/เนโคร/ชาแมน',
        serviceSummary: 'แนะแนวสายเวทเผ่าอสุรา: เมจิคเชียน, ออราเคิล, เนโครไลท์ และชาแมน',
        loreNote: 'ผู้เชี่ยวชาญมนตราและคนทรงแห่งป่าอสุราและหมู่บ้านบางกระท่อม',
        recommendedRace: 'asura',
        focusJobs: ['magician', 'oracle', 'necrolyte', 'shaman'],
      };
    }
    return {
      kind: 'jobmaster_specialized',
      badgeLabel: 'วิหารเปลี่ยนอาชีพ & ดวงจิต 22 อาชีพ',
      serviceSummary: 'ตรวจสอบเงื่อนไขเปลี่ยนอาชีพขั้น T1 (Lv.21) / T2 (Lv.41) และดึงดวงจิตแห่งอาชีพถาวร',
      loreNote: 'รองรับทั้งเผ่ามนุษย์ (14 อาชีพ) และเผ่าอสุรา (8 อาชีพ)',
    };
  }

  // 8. Crafters (Specialized per profession!)
  if (npc.role === 'crafter') {
    if (name.includes('ตัดเย็บ') || name === 'นานา' || img.includes('pro_tailor')) {
      return {
        kind: 'crafter_specialized',
        badgeLabel: 'อาจารย์สายช่างตัดเย็บ & ฟอกหนัง',
        serviceSummary: 'เปิดตำราการงานเน้นสายช่างตัดเย็บเสื้อผ้า ผ้าคลุม และหมวก',
        loreNote: 'ครูฝึกการผลิตอาภรณ์และเครื่องนุ่งห่ม',
        focusProfId: 9040,
      };
    }
    if (name.includes('แม่บ้าน') || img.includes('pro_chef')) {
      return {
        kind: 'crafter_specialized',
        badgeLabel: 'แม่ครัว · การงานสายทำอาหาร & แปรรูป',
        serviceSummary: 'เปิดตำราการงานเน้นสายคนครัว ปรุงอาหารฟื้นพลังและบัฟ',
        loreNote: 'ผู้เชี่ยวชาญสายการงานคนครัวประจำศาลาว่าการเซาท์เทิร์นฟอร์ท',
        focusProfId: 9020,
      };
    }
    if (name.includes('บ๊อบ')) {
      return {
        kind: 'crafter_specialized',
        badgeLabel: 'บ๊อบ ชาวเล · แปรรูปอาหาร & บรรจุภัณฑ์',
        serviceSummary: 'เปิดตำราการงานสายแปรรูปอาหารและนักบรรจุภัณฑ์ประจำเกาะรายาบุรี',
        loreNote: 'ผู้เชี่ยวชาญอาหารทะเลและบรรจุภัณฑ์แห่งหมู่เกาะรายาบุรี',
        focusProfId: 9044,
      };
    }
    if (name.includes('วิญญาณแห่งเงา')) {
      return {
        kind: 'crafter_specialized',
        badgeLabel: 'วิญญาณแห่งเงา · เล่นแร่แปรธาตุ',
        serviceSummary: 'เปิดตำราการงานเน้นสายแปรธาตุ ปรุงยา และวัตถุดิบเวทมนตร์',
        loreNote: 'วิญญาณโบราณแห่งโบสถ์เซาท์เทิร์นฟอร์ท',
        focusProfId: 9046,
      };
    }
    if (name.includes('โบราณ') || name.includes('สปรินท์')) {
      return {
        kind: 'crafter_specialized',
        badgeLabel: 'ช่างทำอาวุธ & อุปกรณ์โบราณ',
        serviceSummary: 'เปิดตำราการงานเน้นสายตีอาวุธ ตีเกราะ และวิศวกร',
        loreNote: 'ผู้เชี่ยวชาญการหลอมศาสตราตำนานจากวัตถุดิบบอส',
        focusProfId: 9042,
      };
    }
    return {
      kind: 'crafter_specialized',
      badgeLabel: 'ศูนย์การงาน 20 สาย & 676 สูตรคราฟต์',
      serviceSummary: 'ฝึกหัดและผลิตไอเทมครบทั้ง 20 สายการงานของอสุราออนไลน์',
      loreNote: 'รวบรวมสูตรคราฟต์จริงครบ 676 สูตร',
    };
  }

  // 9. Stylist / Gacha / Mayor / Rebirth
  if (npc.role === 'stylist') {
    return {
      kind: 'stylist_fashion',
      badgeLabel: 'ห้องลองชุด & แฟชั่นอสุรา (1,529+ ชิ้น)',
      serviceSummary: 'ลองสวมและซื้อชุดแฟชั่น หมวก หน้ากาก ปีก สัตว์ขี่ และออร่าครบชุด',
      loreNote: 'ช่างแต่งกายประจำห้องลองชุด',
    };
  }

  if (npc.role === 'gacha') {
    return {
      kind: 'gacha_machine',
      badgeLabel: name.includes('ไพ่') ? 'มินิเกมไพ่จับคู่รับรางวัล' : name.includes('ไข่') ? 'ตู้หยอดไข่ลุ้นแรร์' : 'ตู้กาชาปองแห่งโชค',
      serviceSummary: 'สุ่มรับไอเทมหายาก หินดีเบียม อำพัน และกล่องอุปกรณ์ระดับสูง',
      loreNote: 'ตู้เสี่ยงโชคประจำเมืองและโซนกิจกรรม',
    };
  }

  if (npc.role === 'mayor') {
    if (name.includes('แบทเทิลอารีน่า') || name.includes('ธงสมาคม')) {
      return {
        kind: 'mayor_arena',
        badgeLabel: 'สมรภูมิแบทเทิลอารีน่า & กิลด์วอร์',
        serviceSummary: 'จัดการกิลด์ ปาร์ตี้ ดูอันดับสมาชิก และวาร์ปเข้าสู่ลานประลองมหาบอสโลก',
        loreNote: 'เจ้าหน้าที่ลงทะเบียนสมรภูมิอารีน่าและสงครามกิลด์',
      };
    }
    if (name.includes('บ้านต่างมิติ')) {
      return {
        kind: 'mayor_town',
        badgeLabel: 'โครงการบ้านต่างมิติ · คลัง & พรพักผ่อน',
        serviceSummary: 'บริการพื้นที่ส่วนตัวอย่างคลังฝากของ กิลด์ ปาร์ตี้ และรับพรบ้านต่างมิติ (+10% EXP & ฟื้นพลัง)',
        loreNote: 'ผู้จัดการโครงการบ้านต่างมิติประจำหมู่บ้านเซาท์เทิร์นไชร์และบางกระท่อม',
        allowHouseBlessing: true,
        canBindRespawn: true,
      };
    }
    return {
      kind: 'mayor_town',
      badgeLabel: 'ศาลาว่าการเมือง · กิลด์ & ปาร์ตี้',
      serviceSummary: 'ก่อตั้งกิลด์ จัดปาร์ตี้รับโบนัส EXP เปิดคลังกลาง และบริหารกองกำลังเมือง',
      loreNote: 'ศูนย์บัญชาการบริหารเมืองหลัก',
    };
  }

  if (npc.role === 'rebirth') {
    return {
      kind: 'rebirth_ritual',
      badgeLabel: npc.mapId === 'jaturakon_temple_field05' ? 'แท่นพิธีจุติตัวละคร (Lv.99)' : 'ผู้แนะนำเส้นทางจุติ',
      serviceSummary: 'ตรวจสอบเครื่องบูชา 6 ชิ้นและทำพิธีจุติตัวละคร Lv.99 (สูงสุด 6 รอบ · +33 แต้มถาวร/รอบ)',
      loreNote: 'ในอสุราออนไลน์ ต้องนำเครื่องบูชามาประกอบพิธีที่เงาปริศนา ณ วิหารท้าวจตุรกร ชั้น 5',
    };
  }

  // 10. Quests: Differentiate Hunter Guild, Academy, Commander, Fortune, Monk, Gordon, Local NPCs
  if (name.includes('สมาคมนักล่า') || name.includes('ลุงดำ') || name.includes('อาจารย์ฤทธิ์')) {
    return {
      kind: 'quest_hunter',
      badgeLabel: 'สมาคมนักล่า · เควสล่ามอนสเตอร์',
      serviceSummary: 'รับภารกิจปราบมอนสเตอร์และบอสของสมาคมนักล่า พร้อมทางลัดดูสถานะบอสโลก',
      loreNote: 'รับภารกิจล่ามอนสเตอร์ตามระดับเลเวลเพื่อรับ EXP, เงินบิลล่า และอุปกรณ์นักล่า',
    };
  }

  if (
    name.includes('อะคาเดมี') ||
    name.includes('อะคาเดมี่') ||
    name.includes('อควาเมทีส') ||
    name.includes('เหมยกุ้ยซาน') ||
    (!name.includes('นพมาศ') && (img.includes('academy') || img.includes('aquamatis')))
  ) {
    return {
      kind: 'quest_academy',
      badgeLabel: 'สถาบันอะคาเดมี · บันทึกเมืองเกิด & ห่อของขวัญ',
      serviceSummary:
        'บันทึกเมืองเกิด (Save Point), บริการห่อของขวัญเป็นกล่องของขวัญ, แนะแนวเก็บเลเวล และเควสฝึกหัดอะคาเดมี',
      loreNote:
        'เจ้าหน้าที่อะคาเดมีประจำเมือง (เช่น อะคาเดมี่เดียร์) — บันทึกจุดเกิด ห่อของขวัญ แนะนำแมพฟาร์ม และให้เควสผู้เล่นใหม่',
      canBindRespawn: true,
      allowGiftWrap: true,
    };
  }

  if (name.includes('ลูลู่') || name.includes('ทำนาย') || name.includes('นักพยากรณ์')) {
    return {
      kind: 'quest_fortune',
      badgeLabel: name.includes('ลูลู่') ? 'ลูลู่นักทำนาย · พยากรณ์ธาตุประจำตัว' : 'นักพยากรณ์ · พยากรณ์ธาตุอาวุธ',
      serviceSummary: 'ทำนายธาตุนำโชคและเคลือบธาตุอาวุธฟรี (ไฟ/น้ำ/ลม/ดิน/แสง/มืด) พร้อมเควสย่อยประจำเมือง',
      loreNote: 'หมอดูผู้รอบรู้เรื่องธาตุและเควสปลดล็อกพิเศษ',
    };
  }

  if (
    name.includes('สาธุคุณ') ||
    name.includes('ซิสเตอร์') ||
    name.includes('ภราดา') ||
    img === 'southern_fort_priest.png' ||
    img === 'southern_fort_cardinal.png' ||
    img === 'southern_fort_nun.png' ||
    img === 'general_wedding_priest.png'
  ) {
    return {
      kind: 'quest_clergy',
      badgeLabel: 'นักบวชแห่งโบสถ์ · ให้พร & บันทึกจุดเกิด',
      serviceSummary: 'รับพรศักดิ์สิทธิ์ฟื้น HP/MP เต็ม 100%, บันทึกจุดเกิด และรับภารกิจจากโบสถ์',
      loreNote: 'คณะนักบวชและซิสเตอร์ประจำโบสถ์ลูซิสและโบสถ์ประจำเมือง',
      canBindRespawn: true,
    };
  }

  if (name.includes('หลวงตา')) {
    return {
      kind: 'quest_monk',
      badgeLabel: 'หลวงตา · ให้พร & บันทึกจุดเกิด',
      serviceSummary: 'รับพรคุ้มครอง (ฟื้น HP/MP และบันทึกจุดเกิดที่แผนที่นี้) พร้อมเควสช่วยเหลือผู้คน',
      loreNote: 'พระเถระผู้เปี่ยมเมตตาประจำวัดและหมู่บ้านในอสุราออนไลน์',
      canBindRespawn: true,
    };
  }

  if (name.includes('กอร์ดอน')) {
    return {
      kind: 'quest_gordon',
      badgeLabel: 'กอร์ดอนนักงัด · บริการตลาด & ปลดล็อก',
      serviceSummary: 'แนะนำแหล่งตีบวก/ปรับแต่งฟิวชันอุปกรณ์ และมอบภารกิจสืบค้นในเขตตลาด',
      loreNote: 'กอร์ดอนนักงัดแห่งตลาดเซาท์เทิร์นฟอร์ท ผู้เชี่ยวชาญหีบสมบัติ',
    };
  }

  if (
    npc.id === 'npc_elder' ||
    name.includes('ผู้บังคับการ') ||
    name.includes('พันตรี') ||
    name.includes('ผู้พัน') ||
    name.includes('ผู้ใหญ่บ้าน') ||
    name.includes('หัวหน้าหมู่บ้าน')
  ) {
    return {
      kind: 'quest_commander',
      badgeLabel: 'ผู้บังคับบัญชา · ภารกิจหลัก & ล่าบอส',
      serviceSummary: 'รับภารกิจเนื้อเรื่องหลักและคำสั่งปราบมหาบอสโลก + บันทึกจุดเกิดประจำเมืองนี้',
      loreNote: 'ผู้บัญชาการกองกำลังรักษาเมืองและแนวหน้า',
      canBindRespawn: true,
    };
  }

  if (name.includes('ตัวตลก')) {
    return {
      kind: 'quest_local',
      badgeLabel: 'ตัวตลกประจำตลาด · ข่าวสาร & เควสสนุกสนาน',
      serviceSummary: 'บอกเล่าเรื่องราวประจำตลาดเซาท์เทิร์นฟอร์ท ข้อมูลพื้นที่ และภารกิจย่อย',
      loreNote: 'ตัวตลกสร้างสีสันประจำตลาดเซาท์เทิร์นฟอร์ท',
    };
  }

  if (name.includes('ซุ้ม') || name.includes('นางนพมาศ') || name.includes('เบลลี่') || name.includes('สุดสาคร')) {
    return {
      kind: 'quest_local',
      badgeLabel: 'NPC กิจกรรม & เทศกาลอสุรา',
      serviceSummary: 'ร่วมกิจกรรมเทศกาลประจำเมือง ตรวจสอบข้อมูลมอนสเตอร์ในเขต และรับภารกิจย่อย',
      loreNote: 'ตัวละครกิจกรรมพิเศษและเทศกาลประจำโลกอสุราออนไลน์',
    };
  }

  return {
    kind: 'quest_local',
    badgeLabel: 'NPC ประจำแผนที่ & ข้อมูลพื้นที่',
    serviceSummary: 'ให้ข้อมูลมอนสเตอร์ จุดเชื่อมต่อของแผนที่นี้ และภารกิจย่อยที่เหมาะกับเขตนี้',
    loreNote: 'ผู้พำนักและผู้พิทักษ์ประจำแผนที่',
  };
}
