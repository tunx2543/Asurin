import type { JobId, MapId, NpcDef, RaceId } from './types';

export type NpcFunctionKind =
  | 'buffy'
  | 'healer_clinic'
  | 'shop_alchemist'
  | 'shop_weapon'
  | 'shop_wand'
  | 'shop_armor'
  | 'shop_accessory'
  | 'shop_pet'
  | 'shop_junk'
  | 'shop_goblin'
  | 'shop_sea'
  | 'storage_tollus'
  | 'storage_vault'
  | 'blacksmith_upgrade'
  | 'teleporter_train'
  | 'teleporter_ship'
  | 'teleporter_portal'
  | 'quest_hunter'
  | 'quest_academy'
  | 'quest_commander'
  | 'quest_fortune'
  | 'quest_monk'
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
  exchangeGroup?: 'parvel' | 'marvel' | 'pet' | 'gem' | 'debium' | 'rebirth' | 'all';
  canBindRespawn?: boolean;
}

export const SHOP_ALCHEMIST_ITEMS: string[] = [
  'pot_hp_small',
  'pot_hp_med',
  'pot_mp_small',
  'wiki_1000',
  'wiki_1001',
  'wiki_1002',
  'wiki_1003',
  'wiki_1004',
  'scroll_town',
];

export const SHOP_WEAPON_ITEMS: string[] = [
  'wp_iron_sword',
  'wp_hunter_bow',
  'wp_lotus_mace',
  'wp_oak_staff',
  'wp_asura_blade',
  'wp_asura_knuckle',
  'wp_shadow_dagger',
  'wp_flame_staff',
  'wp_gale_bow',
  'wp_imperial_rifle',
  'wp_celestial_rod',
  'wp_kaiser_flame',
  'wp_glacier_spear',
  'wp_dullahan_bow',
  'wp_jack_rifle',
  'wp_icy_staff',
  'stone_upgrade',
];

export const SHOP_WAND_ITEMS: string[] = [
  'wp_oak_staff',
  'wp_lotus_mace',
  'wp_flame_staff',
  'wp_celestial_rod',
  'wp_icy_staff',
  'wiki_1002',
  'stone_upgrade',
];

export const SHOP_ARMOR_ITEMS: string[] = [
  'arm_traveler',
  'arm_asura_plate',
  'arm_shadow_garb',
  'arm_diamond_plate',
  'acc_jade_ring',
  'acc_dragon_crown',
  'wiki_9994',
  'wiki_9995',
];

export const SHOP_ACCESSORY_ITEMS: string[] = [
  'acc_jade_ring',
  'acc_dragon_crown',
  'wiki_10987',
  'wiki_10992',
  'wiki_10993',
  'wiki_10994',
  'wiki_9994',
  'wiki_9995',
  'amber_insurance',
];

export const SHOP_PET_ITEMS: string[] = [
  'wiki_10941',
  'wiki_2249',
  'wiki_2250',
  'wiki_2251',
  'wiki_2252',
  'wiki_2253',
  'wiki_2254',
  'wiki_2255',
  'wiki_2256',
  'pot_hp_small',
];

export const SHOP_JUNK_ITEMS: string[] = [
  'wiki_40056',
  'scroll_town',
  'pot_hp_small',
  'pot_mp_small',
  'stone_upgrade',
];

export const SHOP_GOBLIN_ITEMS: string[] = [
  'pot_hp_small',
  'pot_mp_small',
  'scroll_town',
  'wiki_1008',
  'wiki_1007',
  'wiki_1095',
  'wiki_1096',
  'wiki_2064',
  'wiki_40056',
];

export const SHOP_SEA_ITEMS: string[] = [
  'wiki_5875',
  'wiki_5878',
  'wiki_5887',
  'wiki_5758',
  'wiki_5785',
  'pot_hp_small',
  'pot_mp_small',
];

export const SHOP_TOLLUS_ITEMS: string[] = [
  'wiki_2210',
  'wiki_2362',
  'wiki_2456',
  'wiki_10996',
  'wiki_3900',
  'wiki_3901',
  'wiki_6090',
  'wiki_6193',
  'wiki_10941',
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
    if (name.includes('โตลัส') || img === 'death_valley_john.png') {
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
        badgeLabel: 'ร้านคู่หู & ผงตะโก้',
        serviceSummary: 'จำหน่ายผงตะโก้ ขนมตะโก้จำแลงคู่หู และของดูแลสัตว์เลี้ยง พร้อมทางลัดหน้าต่างคู่หู/สัตว์ขี่',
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
        badgeLabel: 'ร้านปรุงยา & ประกันชีวิต',
        serviceSummary: 'จำหน่ายน้ำยาฟื้น HP/MP ทุกระดับ โพชั่นชั้นเลิศ ประกันชีวิต และใบวาร์ปกลับเมือง',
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

    if (
      name.includes('ช่างเหล็ก') ||
      name.includes('ช่างตีเหล็ก') ||
      name.includes('ขายอุปกรณ์') ||
      name === 'มอร์แกน' ||
      img === 'southern_fort_godo.png' ||
      img === 'red_cliff_morgan_weapon_seller.png' ||
      img === 'asura_asura_weapon_dealer.png' ||
      img === 'southern_shire_dwarf_bovy.png' ||
      img === 'windonesis_valley_npc_shop_bas.png'
    ) {
      return {
        kind: 'shop_weapon',
        badgeLabel: 'ร้านอาวุธ 22 อาชีพ',
        serviceSummary: 'จำหน่ายอาวุธครบทุกสายอาชีพ (ดาบ, สนับ, มีด, คทา, ธนู, ปืน, กระบอง, หอก) และหินดีเบียมสีแดง',
        loreNote: 'ช่างเหล็กท้องถิ่นผู้หลอมศาสตราสำหรับผู้เล่นทุกคลาส',
        shopItemIds: SHOP_WEAPON_ITEMS,
      };
    }

    if (name.includes('เครื่องประดับ') || name.includes('ลอร่า') || name.includes('แม่หมอ') || img === 'southern_fort_aldo.png') {
      return {
        kind: 'shop_accessory',
        badgeLabel: 'ร้านเครื่องประดับ & มณีวิญญาณ',
        serviceSummary: 'จำหน่ายแหวน มงกุฎ มณีวิญญาณ แผ่นวิญญาณ และอำพันลึกลับ',
        loreNote: 'พ่อค้าเครื่องประดับและวัตถุโบราณเพิ่มค่าสเตตัส',
        shopItemIds: SHOP_ACCESSORY_ITEMS,
      };
    }

    if (name.includes('ช่างทอผ้า')) {
      return {
        kind: 'shop_armor',
        badgeLabel: 'ร้านชุดเกราะ & อาภรณ์',
        serviceSummary: 'จำหน่ายชุดเกราะเบา เกราะหนัก และแผ่นวิญญาณ',
        loreNote: 'ช่างทอผ้าและผู้ตัดเย็บเกราะป้องกัน',
        shopItemIds: SHOP_ARMOR_ITEMS,
      };
    }

    if (
      name.includes('ปลา') ||
      name.includes('หอย') ||
      name.includes('ผลไม้') ||
      name.includes('โทนี่') ||
      title.includes('พ่อค้าทะเล') ||
      img.includes('fish_seller') ||
      img.includes('shell_seller') ||
      img.includes('fruit_seller')
    ) {
      return {
        kind: 'shop_sea',
        badgeLabel: 'เสบียงอาหารทะเล & ผลไม้',
        serviceSummary: 'จำหน่ายอาหารปรุงสุกและน้ำผลไม้ฟื้น HP/MP พร้อมรับซื้อวัตถุดิบ',
        loreNote: 'พ่อค้าอาหารท้องถิ่นริมท่าเรือและตลาดสด',
        shopItemIds: SHOP_SEA_ITEMS,
      };
    }

    if (img === 'southern_shire_goblin_thinky.png' || /กี้$/.test(name)) {
      return {
        kind: 'shop_goblin',
        badgeLabel: 'ร้านก๊อบลินเสบียง & คาถาวาร์ป',
        serviceSummary: 'จำหน่ายโพชั่นพกพา คาถาพาไปเมืองต่างๆ และกล่องสุ่มอุปกรณ์ตามช่วงเลเวล',
        loreNote: 'เครือข่ายพ่อค้าก๊อบลินประจำแทบทุกหมู่บ้านในโลกอสุรา',
        shopItemIds: SHOP_GOBLIN_ITEMS,
      };
    }

    return {
      kind: 'shop_alchemist',
      badgeLabel: 'ร้านค้าเสบียงประจำเมือง',
      serviceSummary: 'ซื้อ-ขายโพชั่น เสบียง คาถาวาร์ป และอาวุธชุดเกราะพื้นฐาน',
      loreNote: 'ร้านค้าทั่วไปประจำแผนที่',
      shopItemIds: [...SHOP_ALCHEMIST_ITEMS, 'arm_traveler', 'wp_iron_sword', 'wp_oak_staff', 'wp_hunter_bow'],
    };
  }

  // 4. Blacksmiths
  if (npc.role === 'blacksmith') {
    return {
      kind: 'blacksmith_upgrade',
      badgeLabel: name.includes('หมอดู') ? 'หมอดูแห่งโชคชะตา & ตีบวก' : 'โรงตีบวกดีเบียม (+1 ถึง +16)',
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
        badgeLabel: 'ตู้แลกเครื่องบูชาจุติ & สัตว์ขี่',
        serviceSummary: 'แลกเปลี่ยนตราจุติ เครื่องบูชา 6 ชิ้น และไอเทมหายาก',
        loreNote: 'ตู้แลกของรางวัลพิเศษด้วยลูกแก้วและเหรียญกิจกรรม',
        exchangeGroup: 'rebirth',
      };
    }
    return {
      kind: 'exchange_special',
      badgeLabel: 'จุดแลกเปลี่ยนไอเทม & เหรียญบอส',
      serviceSummary: 'นำเหรียญภูเขาไฟ เหรียญคลื่น เหรียญป่าดงดิบ และดีเบียมมาแลกของรางวัลระดับสูง',
      loreNote: 'NPC แลกเปลี่ยนไอเทมเฉพาะทางของอสุราออนไลน์',
      exchangeGroup: 'all',
    };
  }

  // 7. Jobmasters (Specialized per trainer!)
  if (npc.role === 'jobmaster') {
    if (name.includes('สการ์เล็ต')) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'สมาคมเรนเจอร์ · สายธนู/มีด/ปืน',
        serviceSummary: 'แนะแนวการเปลี่ยนอาชีพสายเรนเจอร์, แอสแซสซิน, ชาร์ปชูตเตอร์ และเทรเชอร์ฮันเตอร์',
        loreNote: 'หัวหน้าสมาคมเรนเจอร์แห่งเร้ดคลิฟ',
        recommendedRace: 'human',
        focusJobs: ['ranger', 'assassin', 'sharpshooter', 'treasurehunter'],
      };
    }
    if (name.includes('เซรีน')) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'สมาคมผู้ใช้เวท · แคสเตอร์/วิซาร์ด/เคลริค',
        serviceSummary: 'แนะแนวสายเวทมนุษย์: แคสเตอร์, วิซาร์ด, เคลริค และวอร์ล็อก',
        loreNote: 'หัวหน้าสมาคมผู้ใช้เวทแห่งแคมป์จอมเวท',
        recommendedRace: 'human',
        focusJobs: ['caster', 'wizard', 'cleric', 'warlock'],
      };
    }
    if (name.includes('เฮียโจ') || name.includes('อลัน') || name.includes('แคสก้า') || name.includes('บริทนี่')) {
      return {
        kind: 'jobmaster_specialized',
        badgeLabel: 'สมาคมไฟเตอร์ · สายดาบ/ขวาน/หอก',
        serviceSummary: 'แนะแนวสายนักรบมนุษย์: ไฟเตอร์, เบอร์เซิร์กเกอร์, พาลาดิน, เบลดมาสเตอร์',
        loreNote: 'ครูฝึกสมาคมนักรบแห่งเซาท์เทิร์นฟอร์ท',
        recommendedRace: 'human',
        focusJobs: ['fighter', 'berserker', 'paladin', 'blademaster'],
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
        loreNote: 'ผู้เชี่ยวชาญมนตราแห่งป่าอสุราและหมู่บ้านบางกระท่อม',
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
    if (name.includes('ตัดเย็บ')) {
      return {
        kind: 'crafter_specialized',
        badgeLabel: 'อาจารย์สายช่างตัดเย็บ & ฟอกหนัง',
        serviceSummary: 'เปิดตำราการงานเน้นสายช่างตัดเย็บเสื้อผ้า ผ้าคลุม และหมวก',
        loreNote: 'ครูฝึกการผลิตอาภรณ์และเครื่องนุ่งห่ม',
        focusProfId: 9040,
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

  if (name.includes('อะคาเดมี') || name.includes('อควาเมทีส')) {
    return {
      kind: 'quest_academy',
      badgeLabel: 'สถาบันอะคาเดมี · แนะแนวเก็บเลเวล',
      serviceSummary: 'แนะนำแผนที่เก็บเลเวลที่เหมาะกับระดับปัจจุบันของคุณ พร้อมบริการวาร์ปไปฝึกฝนและรับเควสฝึกหัด',
      loreNote: 'เจ้าหน้าที่อะคาเดมีผู้ดูแลนักผจญภัยหน้าใหม่ประจำเมืองต่างๆ',
    };
  }

  if (name.includes('ลูลู่') || name.includes('ทำนาย')) {
    return {
      kind: 'quest_fortune',
      badgeLabel: 'ลูลู่นักทำนาย · พยากรณ์ธาตุประจำตัว',
      serviceSummary: 'ทำนายธาตุนำโชคและเคลือบธาตุอาวุธฟรี (ไฟ/น้ำ/ลม/ดิน/แสง/มืด) พร้อมเควสย่อยประจำเมือง',
      loreNote: 'หมอดูแห่งตลาดเซาท์เทิร์น ผู้รอบรู้เรื่องธาตุและเควสปลดล็อกพิเศษ',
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

  return {
    kind: 'quest_local',
    badgeLabel: 'NPC ประจำแผนที่ & ข้อมูลพื้นที่',
    serviceSummary: 'ให้ข้อมูลมอนสเตอร์ จุดเชื่อมต่อของแผนที่นี้ และภารกิจย่อยที่เหมาะกับเขตนี้',
    loreNote: 'ผู้พำนักและผู้พิทักษ์ประจำแผนที่',
  };
}
