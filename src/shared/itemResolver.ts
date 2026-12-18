import { ASURA_PETS } from './petsData';
import { ASURA_CRAFT_ITEMS } from './professionsData';
import type { AmmoKind, EquipSlot, FashionCategory, ItemDef, JobId, MapId, WeaponArchetype, WeaponElement } from './types';
import type { WikiItemEntry } from './wikiCatalog';
import { WIKI_ITEMS_FULL } from './wikiItemsCatalog';

const WIKI_BY_ID = new Map<number, WikiItemEntry>();
for (const entry of WIKI_ITEMS_FULL) {
  WIKI_BY_ID.set(entry.id, entry);
}

const PET_BY_ID = new Map<number, (typeof ASURA_PETS)[number]>();
for (const pet of ASURA_PETS) {
  PET_BY_ID.set(pet.id, pet);
}

const RESOLVED_CACHE = new Map<string, ItemDef>();

const WEAPON_TYPE_JOBS: Record<string, JobId[]> = {
  ดาบ: ['cadet', 'fighter', 'blademaster', 'apprentice', 'warrior', 'warlord'],
  คฑา: ['caster', 'wizard', 'warlock', 'apprentice', 'magician', 'oracle', 'necrolyte'],
  ไม้เท้า: ['caster', 'wizard', 'cleric'],
  ขวาน: ['fighter', 'berserker', 'warlord'],
  ขวานใหญ่: ['berserker'],
  ดาบใหญ่: ['berserker', 'blademaster'],
  หอก: ['fighter', 'paladin', 'warlord'],
  กระบี่: ['paladin', 'centurion'],
  ค้อน: ['paladin', 'cleric'],
  คมแฝก: ['apprentice', 'warrior', 'warlord'],
  สนับมือ: ['warrior', 'champion'],
  มีดสั้น: ['ranger', 'assassin', 'treasurehunter'],
  ปลอกแขน: ['assassin'],
  ธนู: ['ranger', 'sharpshooter'],
  หน้าไม้: ['ranger', 'treasurehunter'],
  ปืนพก: ['treasurehunter'],
  แส้: ['treasurehunter'],
  ปืนไรเฟิล: ['centurion'],
  ลูกแก้ว: ['warlock', 'oracle', 'necrolyte', 'shaman'],
};

function parseWikiAllowedClasses(jobsStr: string, wikiCat: string, itemType: string): JobId[] | undefined {
  const raw = (jobsStr || '').trim();
  if (!raw || raw.includes('ทุกอาชีพ')) return undefined;

  const jobs = new Set<JobId>();
  const add = (...ids: JobId[]) => {
    for (const id of ids) jobs.add(id);
  };

  if (raw.includes('นักรบฝึกหัด')) add('cadet');
  if (raw.includes('ผู้ฝึกตน')) add('apprentice');
  if (raw.includes('ไฟเตอร์คลาส')) add('fighter', 'berserker', 'paladin', 'blademaster');
  else if (raw.includes('ไฟเตอร์')) add('fighter');
  if (raw.includes('เรนเจอร์คลาส')) add('ranger', 'assassin', 'sharpshooter', 'treasurehunter');
  else if (raw.includes('เรนเจอร์')) add('ranger');
  if (raw.includes('แคสเตอร์คลาส')) add('caster', 'wizard', 'cleric', 'warlock');
  else if (raw.includes('แคสเตอร์')) add('caster');
  if (raw.includes('นักรบคลาส')) add('warrior', 'warlord', 'champion');
  else if (raw.includes('นักรบ') && !raw.includes('นักรบฝึกหัด')) add('warrior');
  if (raw.includes('ผู้ใช้มนตราคลาส')) add('magician', 'oracle', 'necrolyte', 'shaman');
  else if (raw.includes('ผู้ใช้มนตรา')) add('magician');

  if (raw.includes('เบอร์เซอร์เกอร์')) add('berserker');
  if (raw.includes('พาลาดิน')) add('paladin');
  if (raw.includes('เบลดมาสเตอร์')) add('blademaster');
  if (raw.includes('แอสแซสซิน')) add('assassin');
  if (raw.includes('ชาร์ปชูตเตอร์')) add('sharpshooter');
  if (raw.includes('เทรเชอร์ฮันเตอร์')) add('treasurehunter');
  if (raw.includes('วิซาร์ด')) add('wizard');
  if (raw.includes('เครลิค')) add('cleric');
  if (raw.includes('วอร์ลอค')) add('warlock');
  if (raw.includes('เซนจูเรี่ยน')) add('centurion');
  if (raw.includes('ขุนศึก')) add('warlord');
  if (raw.includes('จ้าวสังเวียน')) add('champion');
  if (raw.includes('นักพยากรณ์')) add('oracle');
  if (raw.includes('ผู้สื่อวิญญาณ')) add('necrolyte');
  if (raw.includes('คนทรง')) add('shaman');

  // If the Wiki jobs field was truncated with '…', supplement authentic Asura job branches
  if (raw.includes('…')) {
    if (wikiCat === 'อาวุธ') {
      const byType = WEAPON_TYPE_JOBS[itemType.trim()];
      if (byType) add(...byType);
    } else if (itemType.trim() === 'โล่') {
      add('cadet', 'fighter', 'berserker', 'paladin', 'blademaster', 'centurion', 'apprentice', 'warrior', 'warlord');
    } else if (raw.includes('ผู้ใช้มนตรา') || raw.includes('นักพยากรณ์') || raw.includes('ผู้สื่อวิญญาณ') || raw.includes('วิซาร์ด') || raw.includes('วอร์ลอค')) {
      add('magician', 'oracle', 'necrolyte', 'shaman');
    } else if (raw.includes('ไฟเตอร์') || raw.includes('พาลาดิน') || raw.includes('เบลดมาสเตอร์')) {
      add('warlord', 'warrior', 'berserker');
    }
  }

  return jobs.size > 0 ? [...jobs] : undefined;
}

function inferWeaponArchetype(itemType: string): WeaponArchetype {
  const t = itemType.trim();
  if (t.includes('ไม้เท้า') || t.includes('คฑา') || t.includes('ลูกแก้ว')) return 'magic';
  if (t.includes('ธนู') || t.includes('หน้าไม้') || t.includes('ปืน')) return 'ranged';
  if (t.includes('ค้อน') || t.includes('คมแฝก')) return 'hybrid';
  return 'melee';
}

const TWO_HANDED_WEAPON_TYPES = new Set([
  'ดาบใหญ่',
  'ขวานใหญ่',
  'หอก',
  'ไม้เท้า',
  'ธนู',
  'หน้าไม้',
  'ปืนไรเฟิล',
]);

function inferRequiredAmmoKind(weaponType: string): AmmoKind | undefined {
  const t = weaponType.trim();
  if (t === 'ธนู') return 'arrow';
  if (t === 'หน้าไม้') return 'bolt';
  if (t === 'ปืนพก') return 'pistol_bullet';
  if (t === 'ปืนไรเฟิล') return 'rifle_bullet';
  return undefined;
}

function inferAmmoKindFromName(name: string): AmmoKind | undefined {
  const n = name.trim();
  if (n.startsWith('ลูกธนู')) return 'arrow';
  if (n.startsWith('หมุด')) return 'bolt';
  if (n.startsWith('กระสุนไรเฟิล')) return 'rifle_bullet';
  if (n.startsWith('กระสุน')) return 'pistol_bullet';
  if (n.startsWith('ดาวกระจาย')) return 'shuriken';
  return undefined;
}

function inferAmmoElement(name: string): WeaponElement {
  if (name.includes('ธาตุไฟ') || name.includes('อัคคี') || name.includes('เพลิง')) return 'ธาตุไฟ';
  if (name.includes('ธาตุน้ำ') || name.includes('วารี') || name.includes('น้ำแข็ง')) return 'ธาตุน้ำ';
  if (name.includes('ธาตุดิน') || name.includes('ปฐพี')) return 'ธาตุดิน';
  if (name.includes('ธาตุลม') || name.includes('วายุ')) return 'ธาตุลม';
  if (name.includes('ธาตุแสง') || name.includes('ศักดิ์สิทธิ์')) return 'ธาตุแสง';
  if (name.includes('ธาตุมืด') || name.includes('เงา') || name.includes('พิษ')) return 'ธาตุมืด';
  return 'ปกติ';
}

function resolveArmorEquipSlot(itemType: string): EquipSlot {
  const t = itemType.trim();
  if (t === 'โล่') return 'shield';
  if (t === 'หมวก') return 'helmet';
  if (t === 'ผ้าคลุม') return 'cloak';
  if (t === 'รองเท้า') return 'shoes';
  if (t === 'หน้ากาก') return 'mask';
  return 'armor';
}

function inferWarpMap(name: string): MapId {
  if (name.includes('สถานที่ฝึกทักษะ')) {
    if (
      name.includes('กาลเวลา') ||
      name.includes('อาทรัม') ||
      name.includes('แรงดึงดูด') ||
      name.includes('แสงแห่งเทพ')
    ) {
      return 'asura_caster_forest_town';
    }
    return 'asura_fighter_mountain_town';
  }
  if (name.includes('วินโดเนีย')) return 'windonia_town';
  if (name.includes('วินเดิ้ลวู้ด') || name.includes('วินเดิลวู้ด')) return 'windle_wood_town';
  if (name.includes('เซาท์เทิร์นไชร์')) return 'southern_shire_town';
  if (name.includes('เดธวอลเลย์')) return 'death_valley_fort';
  if (name.includes('เรดคลิฟ')) return 'red_cliff_town';
  if (name.includes('เอลฟ์')) return 'grand_forest_elf_town';
  if (name.includes('เมทาลิกาน่า') || name.includes('เมทัลลิกาน่า')) return 'metaligana_metaligana_church';
  if (name.includes('ป้อมปราการตะวันออก')) return 'southern_fort_plain_fort';
  return 'town';
}

function categoryColor(cat: string, itemType: string): string {
  if (cat === 'อาวุธ') return '#f97316';
  if (cat === 'เกราะ') return '#60a5fa';
  if (cat === 'เครื่องประดับ') return '#facc15';
  if (cat === 'แฟชั่น' || cat === 'ปีก' || cat === 'สัตว์ขี่') return '#ec4899';
  if (cat === 'ของใช้') {
    if (itemType.includes('กล่อง') || cat.includes('กล่อง')) return '#fbbf24';
    return '#34d399';
  }
  return '#a3e635';
}

const WIKI_FALLBACK_ITEMS: Record<number, { name: string; category: string; itemType: string; buyPrice: number; sellPrice: number }> = {
  2062: { name: 'ใบเพิ่มโอกาส', category: 'ของทั่วไป', itemType: 'ใบเพิ่มโอกาส (+5%)', buyPrice: 1500, sellPrice: 380 },
  2067: { name: 'ใบเพิ่มโอกาสของคหบดี', category: 'ของทั่วไป', itemType: 'ใบเพิ่มโอกาส (+35%)', buyPrice: 8500, sellPrice: 2100 },
  2242: { name: 'ค้อนประกันไม่ลดยศ 100%', category: 'ของทั่วไป', itemType: 'ประกันดีเบียม 100%', buyPrice: 12000, sellPrice: 3000 },
  2281: { name: 'อำพันลึกลับ', category: 'ของทั่วไป', itemType: 'ประกันดีเบียม', buyPrice: 2500, sellPrice: 650 },
  10991: { name: 'วิญญาณแห่งการคงรูป', category: 'ของทั่วไป', itemType: 'วิญญาณปรับแต่ง', buyPrice: 6000, sellPrice: 1500 },
  10995: { name: 'มณีวิญญาณ พิเศษ', category: 'ของทั่วไป', itemType: 'มณีวิญญาณ', buyPrice: 12000, sellPrice: 3000 },
};

const WIKI_PRICE_OVERRIDES: Record<number, { buyPrice: number; sellPrice: number }> = {
  // Potions & Recovery
  20007: { buyPrice: 30, sellPrice: 10 }, // โพชั่นทั่วไป
  1051: { buyPrice: 120, sellPrice: 40 }, // น้ำยาโพชั่นเพิ่มพลังกายอย่างดี
  20008: { buyPrice: 150, sellPrice: 50 }, // โพชั่นชั้นดี
  20009: { buyPrice: 450, sellPrice: 150 }, // โพชั่นชั้นเยี่ยม
  1094: { buyPrice: 50, sellPrice: 18 }, // น้ำยาโพชั่นเพิ่มพลังเวทอย่างดี
  1000: { buyPrice: 2500, sellPrice: 600 }, // โพชั่นฟื้นสภาพชั้นเลิศ (Soul)
  1001: { buyPrice: 1500, sellPrice: 380 }, // โพชั่นฟื้นพลังกายชั้นเลิศ (Soul)
  1002: { buyPrice: 1500, sellPrice: 380 }, // โพชั่นฟื้นพลังเวทชั้นเลิศ (Soul)
  1003: { buyPrice: 3000, sellPrice: 750 }, // ประกันชีวิต (Soul)
  1004: { buyPrice: 6000, sellPrice: 1500 }, // ประกันชีวิตชั้นดี (Soul)
  1109: { buyPrice: 5000, sellPrice: 1250 }, // ใบชุบชีวิต (Soul)
  1060: { buyPrice: 2500, sellPrice: 600 }, // ซุปเปอร์ฮึดสู้
  1064: { buyPrice: 5000, sellPrice: 1200 }, // ใบแจ้งลบฉายา
  1093: { buyPrice: 15000, sellPrice: 3500 }, // น้ำยาลืมทักษะ
  1114: { buyPrice: 3500, sellPrice: 900 }, // ยาเรียนรู้เร็วมาก(เช่า)
  1128: { buyPrice: 12000, sellPrice: 3000 }, // ชุดเรียนรู้เร็วมากสุดคุ้ม
  1220: { buyPrice: 4500, sellPrice: 1100 }, // ยาเพิ่ม EXP 200
  1332: { buyPrice: 4000, sellPrice: 1000 }, // หนูขอบัฟเส้น
  2054: { buyPrice: 2500, sellPrice: 600 }, // ยาเพิ่มกล้ามเนื้อขา (เช่า)
  2055: { buyPrice: 2500, sellPrice: 600 }, // ยาเก็บของ (เช่า)
  2463: { buyPrice: 5000, sellPrice: 1250 }, // ยาเพิ่มขนาดพื้นที่เก็บของ
  // Warps & Scrolls
  1095: { buyPrice: 100, sellPrice: 30 }, // คาถาพาไปเซาท์เทิร์นฟอร์ท
  1007: { buyPrice: 150, sellPrice: 45 }, // คาถาพาไปวินเดิ้ลวู้ด
  1008: { buyPrice: 120, sellPrice: 35 }, // คาถาพาไปเซาท์เทิร์นไชร์
  1092: { buyPrice: 200, sellPrice: 60 }, // คาถาพาไปเดธวอลเลย์
  1096: { buyPrice: 180, sellPrice: 55 }, // คาถาพาไปเรดคลิฟ
  2046: { buyPrice: 220, sellPrice: 65 }, // คาถาพาไปหมู่บ้านเอลฟ์
  2047: { buyPrice: 160, sellPrice: 50 }, // คาถาพาไปป้อมปราการตะวันออก
  2063: { buyPrice: 220, sellPrice: 65 }, // คาถาพาไปโบสถ์เมทาลิกาน่า
  2064: { buyPrice: 220, sellPrice: 65 }, // คาถาพาไปวินโดเนีย
  1108: { buyPrice: 500, sellPrice: 125 }, // คาถาพาไปหาเพื่อน
  1605: { buyPrice: 350, sellPrice: 90 }, // คาถาพาไปหาเพื่อน (เช่า)
  1202: { buyPrice: 500, sellPrice: 125 }, // คาถาถอนของทางไกล
  1204: { buyPrice: 500, sellPrice: 125 }, // คาถาเคลื่อนย้าย
  40000: { buyPrice: 100, sellPrice: 25 }, // คาถาพากลับ
  40001: { buyPrice: 100, sellPrice: 25 }, // คาถาพาไปตาย
  40002: { buyPrice: 250, sellPrice: 65 }, // คาถาพาไปตายชั้นดี
  // Upgrade, Debium, Fusion & Soul Gems
  10214: { buyPrice: 500, sellPrice: 150 }, // ดีเบียมสีแดง
  10935: { buyPrice: 1500, sellPrice: 400 },
  10936: { buyPrice: 1500, sellPrice: 400 },
  10937: { buyPrice: 1500, sellPrice: 400 },
  10938: { buyPrice: 1500, sellPrice: 400 },
  10939: { buyPrice: 8000, sellPrice: 2000 }, // ดีเบียมสีรุ้ง
  2281: { buyPrice: 2500, sellPrice: 650 }, // อำพันลึกลับ
  2210: { buyPrice: 3500, sellPrice: 900 }, // เศษอเล็กซานไดรท์
  2362: { buyPrice: 18000, sellPrice: 4500 }, // อเล็กซานไดรท์
  2456: { buyPrice: 12000, sellPrice: 3000 }, // อีเทอร์ลึกลับ
  10996: { buyPrice: 8000, sellPrice: 2000 }, // วิญญาณแห่งฟิวชัน
  10991: { buyPrice: 6000, sellPrice: 1500 }, // วิญญาณแห่งการคงรูป
  10987: { buyPrice: 5000, sellPrice: 1250 }, // มณีวิญญาณ
  10992: { buyPrice: 12000, sellPrice: 3000 }, // มณีวิญญาณ โจมตี
  10993: { buyPrice: 12000, sellPrice: 3000 }, // มณีวิญญาณ ป้องกัน
  10994: { buyPrice: 12000, sellPrice: 3000 }, // มณีวิญญาณ สนับสนุน
  10995: { buyPrice: 12000, sellPrice: 3000 },
  9994: { buyPrice: 1500, sellPrice: 400 }, // แผ่นวิญญาณระดับทาส
  9995: { buyPrice: 4500, sellPrice: 1100 }, // แผ่นวิญญาณระดับสามัญชน
  // Tako & Boxes
  10941: { buyPrice: 1500, sellPrice: 450 }, // ผงตะโก้เกรด B
  10942: { buyPrice: 4500, sellPrice: 1350 }, // ผงตะโก้เกรด A
  10943: { buyPrice: 12000, sellPrice: 3600 }, // ผงตะโก้เกรด S
  2908: { buyPrice: 25000, sellPrice: 6000 }, // กล่องสุ่มตะโก้บอส
  2513: { buyPrice: 15000, sellPrice: 3800 }, // กระจาดสุ่มตะโก้ S
  2519: { buyPrice: 6000, sellPrice: 1500 }, // กระจาดสุ่มตะโก้ A
  2518: { buyPrice: 2200, sellPrice: 550 }, // กระจาดสุ่มตะโก้ B
  // Professions: Empty Bottle (official 200 Billa), Tools & Manuals
  10020: { buyPrice: 200, sellPrice: 50 }, // ขวดยาเปล่า
  3823: { buyPrice: 500, sellPrice: 150 }, // กระทะเหล็ก
  3900: { buyPrice: 500, sellPrice: 150 }, // เตาหลอมอุปกรณ์
  3901: { buyPrice: 500, sellPrice: 150 }, // ค้อนนายช่าง
  6090: { buyPrice: 500, sellPrice: 150 }, // อุปกรณ์ช่างเจียระไน
  6193: { buyPrice: 500, sellPrice: 150 }, // ถุงมือช่าง
  6215: { buyPrice: 300, sellPrice: 75 }, // ค้อน
  6223: { buyPrice: 800, sellPrice: 200 },
  5718: { buyPrice: 200, sellPrice: 50 }, // ใบผสมโพชั่นทั่วไป
  5721: { buyPrice: 600, sellPrice: 150 }, // ใบผสมโพชั่นชั้นดี
  5724: { buyPrice: 1500, sellPrice: 400 }, // ใบผสมโพชั่นชั้นเยี่ยม
  // Pet Foods & Fruits
  10001: { buyPrice: 35, sellPrice: 10 }, // ใบไม้ขาด
  20000: { buyPrice: 40, sellPrice: 12 }, // หญ้า
  20010: { buyPrice: 60, sellPrice: 18 }, // แอปเปิ้ล
  20011: { buyPrice: 60, sellPrice: 18 }, // ส้ม
  20012: { buyPrice: 60, sellPrice: 18 }, // กล้วยหอม
  20013: { buyPrice: 65, sellPrice: 20 }, // องุ่น
  20015: { buyPrice: 70, sellPrice: 22 }, // ฟักทอง
  28100: { buyPrice: 120, sellPrice: 35 },
  28101: { buyPrice: 140, sellPrice: 40 },
  28102: { buyPrice: 120, sellPrice: 35 },
  28103: { buyPrice: 130, sellPrice: 38 },
  28104: { buyPrice: 120, sellPrice: 35 },
  28105: { buyPrice: 120, sellPrice: 35 },
  28106: { buyPrice: 150, sellPrice: 45 },
  28107: { buyPrice: 150, sellPrice: 45 },
  28108: { buyPrice: 140, sellPrice: 40 },
  28109: { buyPrice: 120, sellPrice: 35 },
  28110: { buyPrice: 160, sellPrice: 48 },
  // Foods & Drinks
  5779: { buyPrice: 90, sellPrice: 28 },
  5783: { buyPrice: 85, sellPrice: 25 },
  5785: { buyPrice: 85, sellPrice: 25 },
  5758: { buyPrice: 110, sellPrice: 32 },
  5875: { buyPrice: 110, sellPrice: 35 },
  5878: { buyPrice: 140, sellPrice: 42 },
  5879: { buyPrice: 150, sellPrice: 45 },
  5880: { buyPrice: 160, sellPrice: 48 },
  5884: { buyPrice: 180, sellPrice: 55 },
  5885: { buyPrice: 210, sellPrice: 65 },
  5887: { buyPrice: 240, sellPrice: 75 },
  5899: { buyPrice: 95, sellPrice: 30 },
};

const WIKI_HEAL_OVERRIDES: Record<number, { hp?: number; mp?: number }> = {
  20007: { hp: 120 }, // โพชั่นทั่วไป
  1051: { hp: 420 }, // น้ำยาโพชั่นเพิ่มพลังกายอย่างดี
  20008: { hp: 450, mp: 80 }, // โพชั่นชั้นดี
  20009: { hp: 1200, mp: 180 }, // โพชั่นชั้นเยี่ยม
  1094: { mp: 110 }, // น้ำยาโพชั่นเพิ่มพลังเวทอย่างดี
  1000: { hp: 1500, mp: 600 }, // โพชั่นฟื้นสภาพชั้นเลิศ
  1001: { hp: 1500, mp: 100 }, // โพชั่นฟื้นพลังกายชั้นเลิศ
  1002: { hp: 100, mp: 750 }, // โพชั่นฟื้นพลังเวทชั้นเลิศ
  20000: { hp: 30 }, // หญ้า
  20010: { hp: 80, mp: 20 },
  20011: { hp: 80, mp: 25 },
  20012: { hp: 90, mp: 20 },
  20013: { hp: 85, mp: 30 },
  5779: { hp: 120, mp: 140 },
  5783: { hp: 130, mp: 110 },
  5785: { hp: 130, mp: 110 },
  5875: { hp: 220, mp: 80 },
  5878: { hp: 280, mp: 90 },
  5879: { hp: 300, mp: 95 },
  5880: { hp: 310, mp: 100 },
  5884: { hp: 340, mp: 110 },
  5885: { hp: 420, mp: 130 },
  5887: { hp: 500, mp: 150 },
  5899: { hp: 200, mp: 60 },
};

export function resolveWikiItemDef(itemId: string): ItemDef | undefined {
  if (!itemId.startsWith('wiki_')) return undefined;
  const cached = RESOLVED_CACHE.get(itemId);
  if (cached) return cached;

  const rawKey = itemId.slice(5);
  const craftMeta = ASURA_CRAFT_ITEMS[rawKey];
  const numericPart = Number(rawKey.split('|')[0]);
  const wikiEntry = Number.isFinite(numericPart) ? WIKI_BY_ID.get(numericPart) : undefined;
  const fallbackEntry = Number.isFinite(numericPart) ? WIKI_FALLBACK_ITEMS[numericPart] : undefined;

  if (!craftMeta && !wikiEntry && !fallbackEntry) return undefined;

  const wikiId = wikiEntry?.id ?? craftMeta?.id ?? numericPart;
  const name = craftMeta?.name || wikiEntry?.name || fallbackEntry?.name || `ไอเทม #${wikiId}`;
  const wikiCat = wikiEntry?.category || fallbackEntry?.category || (craftMeta?.type === 'ของใช้' ? 'ของใช้' : 'ของทั่วไป');
  const itemType = wikiEntry?.itemType || fallbackEntry?.itemType || craftMeta?.type || 'ของทั่วไป';
  const lv = Math.max(1, wikiEntry?.level ?? 15);
  const jobsLabel = wikiEntry?.jobs && wikiEntry.jobs !== 'ทุกอาชีพ' ? ` (${wikiEntry.jobs})` : '';

  const rawWeight = wikiEntry?.weight != null ? Number(wikiEntry.weight) : NaN;
  const parsedWeight = Number.isFinite(rawWeight) && rawWeight >= 0 ? Number(rawWeight.toFixed(2)) : undefined;

  let def: ItemDef;
  const pet = PET_BY_ID.get(wikiId);
  const rebMatch = /\(\s*จุติ\s*(\d+)\s*\)/.exec(name);
  const requiredRebirth = rebMatch ? Math.max(1, Math.min(6, Number(rebMatch[1]))) : undefined;
  const rebPowerMult = requiredRebirth ? 1 + requiredRebirth * 0.22 : 1;

  if (pet) {
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'consumable',
      petId: pet.id,
      weight: parsedWeight ?? 1,
      description: `คู่หู (${pet.line}) — กดใช้เพื่ออัญเชิญ ${pet.name} ร่วมต่อสู้และเก็บเลเวล (อาหาร: ${pet.food || 'อาหารคู่หู'})`,
      buyPrice: 2800,
      sellPrice: 900,
      color: '#f472b6',
    };
  } else if (wikiCat === 'อาวุธ') {
    const t = itemType.trim();
    const arch = inferWeaponArchetype(t);
    const reqLv = Math.min(99, Math.max(1, wikiEntry?.level ?? 15));
    const allowedClasses = parseWikiAllowedClasses(wikiEntry?.jobs ?? '', wikiCat, t) ?? WEAPON_TYPE_JOBS[t];
    const isTwoHanded = TWO_HANDED_WEAPON_TYPES.has(t);
    const requiredAmmoKind = inferRequiredAmmoKind(t);
    const baseOffense = 12 + reqLv * 1.48;
    const typeScale =
      t === 'ดาบใหญ่' || t === 'ขวานใหญ่'
        ? 1.22
        : t === 'ขวาน' || t === 'หอก' || t === 'ปืนไรเฟิล'
          ? 1.12
          : t === 'ไม้เท้า'
            ? 1.14
            : t === 'คฑา'
              ? 1.06
              : t === 'มีดสั้น' || t === 'ปลอกแขน' || t === 'สนับมือ' || t === 'ปืนพก' || t === 'แส้'
                ? 0.92
                : 1.0;
    const atkPower = Math.round(baseOffense * typeScale * rebPowerMult);
    const isOrb = t === 'ลูกแก้ว';
    const isMace = t === 'ค้อน';
    const isDualBlade = t === 'คมแฝก';
    const isSpear = t === 'หอก';
    const isMagic = arch === 'magic' && !isOrb;
    const isHybrid = arch === 'hybrid' || isOrb || isSpear || isDualBlade;
    const atkBonus = isMagic
      ? Math.round(atkPower * 0.25)
      : isOrb
        ? Math.round(atkPower * 0.55)
        : isMace
          ? Math.round(atkPower * 0.82)
          : atkPower;
    const matkBonus = isMagic
      ? atkPower
      : isOrb
        ? Math.round(atkPower * 1.08)
        : isMace
          ? Math.round(atkPower * 0.88)
          : isDualBlade
            ? Math.round(atkPower * 0.55)
            : isSpear
              ? Math.round(atkPower * 0.35)
              : 0;
    const mainStat = Math.max(1, Math.floor(reqLv / 10));
    const subStat = Math.max(1, Math.floor(reqLv / 18));
    const statBonuses = isMagic || isOrb
      ? { int: mainStat, dex: subStat, vit: isOrb ? subStat : 0 }
      : isMace
        ? { int: mainStat, vit: mainStat }
        : arch === 'ranged'
          ? t === 'ปืนไรเฟิล' || t === 'ปืนพก'
            ? { dex: mainStat, vit: subStat, luk: Math.floor(reqLv / 25) }
            : { agi: mainStat, dex: mainStat }
          : t === 'สนับมือ' || t === 'มีดสั้น' || t === 'ปลอกแขน'
            ? { agi: mainStat, str: subStat, dex: subStat }
            : { str: mainStat, vit: subStat };

    const eqBuy = Math.round((220 + reqLv * 38 + (reqLv >= 50 ? (reqLv - 45) * 90 : 0)) * typeScale * rebPowerMult);
    const eqSell = Math.max(45, Math.round(eqBuy * 0.32));
    const statLabel = isMagic
      ? `+${matkBonus} MATK`
      : isHybrid && matkBonus > 0
        ? `+${atkBonus} ATK / +${matkBonus} MATK`
        : `+${atkBonus} ATK`;
    const handTag = isTwoHanded ? ' (2 มือ)' : '';
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'weapon',
      equipSlot: 'weapon',
      weaponArchetype: isOrb ? 'hybrid' : arch,
      allowedClasses,
      isTwoHanded,
      requiredAmmoKind,
      weight: parsedWeight ?? (isTwoHanded ? 18 : 10),
      minLevel: reqLv,
      requiredRebirth,
      description: `${t}${handTag} Lv.${reqLv}${requiredRebirth ? ` · ต้องจุติ ${requiredRebirth}` : ''}${jobsLabel} · ${statLabel}`,
      buyPrice: eqBuy,
      sellPrice: eqSell,
      atkBonus,
      matkBonus,
      statBonuses,
      color: categoryColor(wikiCat, itemType),
    };
  } else if (wikiCat === 'เกราะ') {
    const t = itemType.trim();
    const ammoKind = t === 'โล่' && (parsedWeight ?? 0) <= 1 ? inferAmmoKindFromName(name) : undefined;
    if (ammoKind) {
      const reqLv = Math.min(99, Math.max(1, wikiEntry?.level ?? 1));
      const element = inferAmmoElement(name);
      const isSpecialMat = /เงิน|ทอง|มิทริล|อะดาแมน|เจาะเกราะ|พิษ|มรณะ/.test(name);
      const ammoAtk = Math.round(
        4 + reqLv * 0.35 + (element !== 'ปกติ' ? 6 : 0) + (isSpecialMat ? 5 : 0) + (ammoKind === 'rifle_bullet' ? 4 : 0),
      );
      const ammoBuy = Math.max(
        4,
        Math.round(3 + reqLv * 0.3 + (element !== 'ปกติ' ? 5 : 0) + (isSpecialMat ? 4 : 0)),
      );
      const ammoSell = Math.max(1, Math.min(ammoBuy - 1, Math.floor(ammoBuy * 0.35)));
      const ammoTypeLabel =
        ammoKind === 'arrow'
          ? 'ลูกธนู'
          : ammoKind === 'bolt'
            ? 'หมุดหน้าไม้'
            : ammoKind === 'rifle_bullet'
              ? 'กระสุนปืนไรเฟิล'
              : ammoKind === 'pistol_bullet'
                ? 'กระสุนปืนพก'
                : 'ดาวกระจาย';
      def = {
        id: itemId,
        wikiId,
        name,
        category: 'ammo',
        equipSlot: 'ammo',
        ammoKind,
        element,
        weight: parsedWeight ?? 0.1,
        minLevel: reqLv,
        requiredRebirth,
        atkBonus: ammoAtk,
        description: `${ammoTypeLabel}${element !== 'ปกติ' ? ` (${element})` : ''} · +${ammoAtk} ATK · น้ำหนัก ${parsedWeight ?? 0.1}`,
        buyPrice: ammoBuy,
        sellPrice: ammoSell,
        color: element !== 'ปกติ' ? '#fbbf24' : '#38bdf8',
      };
    } else {
      const reqLv = Math.min(99, Math.max(1, wikiEntry?.level ?? 1));
      const equipSlot = resolveArmorEquipSlot(t);
      const allowedClasses = parseWikiAllowedClasses(wikiEntry?.jobs ?? '', wikiCat, t);
      const defBase =
        t === 'เกราะ'
          ? 10 + reqLv * 1.15
          : t === 'โล่'
            ? 6 + reqLv * 0.72
            : t === 'หมวก'
              ? 4 + reqLv * 0.48
              : t === 'ผ้าคลุม' || t === 'รองเท้า'
                ? 3 + reqLv * 0.4
                : 2 + reqLv * 0.35;
      const defPower = Math.round(defBase * rebPowerMult);
      const mainBonus = Math.max(1, Math.floor(reqLv / 12));
      const subBonus = Math.floor(reqLv / 24);
      const statBonuses =
        t === 'ผ้าคลุม' || t === 'รองเท้า'
          ? { agi: mainBonus, dex: subBonus, luk: subBonus }
          : t === 'หน้ากาก'
            ? { dex: mainBonus, luk: Math.max(1, subBonus) }
            : { vit: mainBonus, str: subBonus, int: subBonus };
      const blockChancePct = t === 'โล่' ? Math.min(28, 8 + Math.floor(reqLv / 6)) : undefined;
      const moveSpeedBonus = t === 'รองเท้า' ? Math.min(26, 4 + Math.floor(reqLv / 4)) : undefined;
      const priceScale = t === 'เกราะ' ? 1.0 : t === 'โล่' ? 0.8 : 0.65;
      const armBuy = Math.round((160 + reqLv * 32 + (reqLv >= 50 ? (reqLv - 45) * 75 : 0)) * priceScale * rebPowerMult);
      const armSell = Math.max(35, Math.round(armBuy * 0.32));
      const extraTag = blockChancePct
        ? ` · บล็อก ${blockChancePct}%`
        : moveSpeedBonus
          ? ` · วิ่งไว +${moveSpeedBonus}`
          : '';
      def = {
        id: itemId,
        wikiId,
        name,
        category: 'armor',
        equipSlot,
        allowedClasses,
        blockChancePct,
        moveSpeedBonus,
        weight: parsedWeight ?? (t === 'เกราะ' ? 12 : t === 'โล่' ? 8 : 3),
        minLevel: reqLv,
        requiredRebirth,
        description: `${t} Lv.${reqLv}${requiredRebirth ? ` · ต้องจุติ ${requiredRebirth}` : ''}${jobsLabel} · +${defPower} DEF${extraTag}`,
        buyPrice: armBuy,
        sellPrice: armSell,
        defBonus: defPower,
        statBonuses,
        color: categoryColor(wikiCat, itemType),
      };
    }
  } else if (wikiCat === 'เครื่องประดับ') {
    const reqLv = Math.min(99, Math.max(1, wikiEntry?.level ?? 1));
    const allowedClasses = parseWikiAllowedClasses(wikiEntry?.jobs ?? '', wikiCat, itemType.trim());
    const defPower = Math.round((2 + reqLv * 0.35) * rebPowerMult);
    const bonus = Math.max(1, Math.floor(reqLv / 14)) + (requiredRebirth ?? 0);
    const accBuy = Math.round((260 + reqLv * 40 + (reqLv >= 50 ? (reqLv - 45) * 85 : 0)) * rebPowerMult);
    const accSell = Math.max(60, Math.round(accBuy * 0.32));
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'accessory',
      equipSlot: 'accessory',
      allowedClasses,
      weight: parsedWeight ?? 1,
      minLevel: reqLv,
      requiredRebirth,
      description: `${itemType} Lv.${reqLv}${requiredRebirth ? ` · ต้องจุติ ${requiredRebirth}` : ''}${jobsLabel} · +${defPower} DEF, +${bonus} All Stats`,
      buyPrice: accBuy,
      sellPrice: accSell,
      defBonus: defPower,
      statBonuses: { str: bonus, agi: bonus, vit: bonus, int: bonus, dex: bonus, luk: Math.max(1, Math.floor(reqLv / 16)) },
      color: categoryColor(wikiCat, itemType),
    };
  } else if (wikiCat === 'แฟชั่น' || wikiCat === 'ปีก' || wikiCat === 'สัตว์ขี่') {
    const fCat: FashionCategory =
      wikiCat === 'ปีก' ? 'wing' : wikiCat === 'สัตว์ขี่' ? 'mount' : itemType.includes('หมวก') ? 'helmet' : itemType.includes('หน้ากาก') ? 'mask' : 'costume';
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'consumable',
      fashionCategory: fCat,
      fashionId: wikiId,
      weight: parsedWeight ?? 0,
      description: `${wikiCat} (${itemType}) — กดใช้เพื่อปลดล็อกแฟชั่นเข้าสู่ห้องลองชุดทันที`,
      buyPrice: 1200,
      sellPrice: 300,
      color: '#ec4899',
    };
  } else if (wikiCat === 'ของใช้') {
    const isAmmoPack = wikiId === 40508 || wikiId === 40509;
    const isTakoSnack = name.includes('ขนมตะโก้') || name.includes('ขนมจำแลง');
    const isSkillWarp = name.includes('คาถาพาไปยังสถานที่ฝึกทักษะ');
    const isSuicideScroll = wikiId === 40001 || wikiId === 40002 || name.includes('คาถาพาไปตาย');
    const isRemoteStorage = wikiId === 1202 || name.includes('คาถาถอนของทางไกล');
    const isReturnWarp = wikiId === 40000 || name.includes('คาถาพากลับ');
    const isWarp = !isAmmoPack && !isTakoSnack && !isSuicideScroll && !isRemoteStorage && (name.includes('คาถาพาไป') || isSkillWarp || isReturnWarp);
    const isLipo = /^ลิโปรส\s+/i.test(name);
    const isTitleReset = wikiId === 1064 || name.includes('ใบแจ้งลบฉายา');
    const isBox =
      !isAmmoPack &&
      !isTakoSnack &&
      !isWarp &&
      !isSuicideScroll &&
      !isRemoteStorage &&
      !isTitleReset &&
      (name.includes('กล่อง') ||
        name.includes('กระจาดสุ่ม') ||
        name.includes('ตั๋วสุ่ม') ||
        name.startsWith('แพค'));
    const boxRange = name.match(/(\d+)\s*-\s*(\d+)/);
    const isMp = !isAmmoPack && /MP|เวท|มานา|ชา|กาแฟ/.test(name);
    const isBuff = !isAmmoPack && /เพิ่มพลัง|ฮึดสู้|ซุปเปอร์|แรร์|สลัด|สเต็ก|แกง|ต้ม|ผัด|ยำ|EXP|Boost|ลิโปรส|ลิโป/i.test(name);
    const noHeal = isAmmoPack || isTakoSnack || isBox || isWarp || isSuicideScroll || isRemoteStorage || isLipo || isTitleReset;
    const healOverride = WIKI_HEAL_OVERRIDES[wikiId];
    const hpRestore = noHeal
      ? undefined
      : healOverride
        ? healOverride.hp
        : isMp
          ? Math.round(60 + lv * 4)
          : Math.round(160 + lv * 14);
    const mpRestore = noHeal
      ? undefined
      : healOverride
        ? healOverride.mp
        : isMp
          ? Math.round(130 + lv * 10)
          : Math.round(55 + lv * 5);

    let boxDesc = `กดใช้เพื่อเปิด ${name}`;
    if (wikiId === 2908) {
      boxDesc = 'กดใช้เพื่อสุ่มรับขนมตะโก้จำแลงคู่หูระดับบอส (เกรด S)';
    } else if (wikiId === 2513 || wikiId === 2518 || wikiId === 2519) {
      boxDesc = 'กดใช้เพื่อสุ่มรับขนมตะโก้จำแลงคู่หูตามเกรดของกระจาด';
    } else if (name.includes('กล่องใส่อุปกรณ์')) {
      boxDesc = `กดใช้เพื่อสุ่มรับอุปกรณ์สวมใส่ช่วงเลเวล ${boxRange ? `${boxRange[1]}-${boxRange[2]}` : 'ตามกล่อง'}`;
    } else if (name.includes('กล่องแหวนเอเลเมนทัล')) {
      boxDesc = 'กดใช้เพื่อรับแหวนเอเลเมนทัลประจำธาตุสำหรับสวมใส่';
    } else if (name.includes('กล่องวัตถุดิบ') || name.includes('กล่องของช่าง')) {
      boxDesc = 'กดใช้เพื่อสุ่มรับวัตถุดิบการงานและงานคราฟต์';
    }

    const minBoxLv = boxRange ? Number(boxRange[1]) : 1;
    const defaultBoxBuy =
      minBoxLv >= 80 ? 15000 : minBoxLv >= 60 ? 7500 : minBoxLv >= 40 ? 3500 : minBoxLv >= 20 ? 1500 : 800;
    const priceOverride = WIKI_PRICE_OVERRIDES[wikiId];
    const computedBuy =
      priceOverride?.buyPrice ??
      (isAmmoPack
        ? wikiId === 40509
          ? 1200
          : 650
        : isBox
          ? defaultBoxBuy
          : isTakoSnack
            ? 2800
            : isSkillWarp
              ? 100
              : isWarp
                ? 150
                : Math.round(45 + lv * 5));
    const computedSell =
      priceOverride?.sellPrice ??
      (isAmmoPack
        ? Math.round(computedBuy * 0.35)
        : isBox
          ? Math.round(defaultBoxBuy * 0.25)
          : isTakoSnack
            ? 700
            : Math.max(12, Math.round(computedBuy * 0.3)));

    def = {
      id: itemId,
      wikiId,
      name,
      category: isWarp || isSuicideScroll ? 'scroll' : 'consumable',
      weight: parsedWeight ?? (isAmmoPack ? 25 : 1),
      isMysteryBox: isBox,
      ...(isAmmoPack ? { isAmmoPack: true } : {}),
      boxMinLevel: minBoxLv,
      boxMaxLevel: boxRange ? Number(boxRange[2]) : 99,
      warpMapId: isWarp && !isReturnWarp ? inferWarpMap(name) : undefined,
      hpRestore,
      mpRestore,
      buffDurationMs: isBuff ? 60000 : undefined,
      description: isAmmoPack
        ? `${name} — กดใช้เพื่อเปิดรับกระสุน 200 นัดเข้ากระเป๋า`
        : isTakoSnack
          ? 'ขนมตะโก้จำแลงคู่หู — กดใช้ขณะเรียกผอบคู่หูอยู่เพื่อจำแลงรูปลักษณ์คู่หู หรือนำไปย่อยเป็นผงตะโก้ B/A/S'
          : isBox
            ? boxDesc
            : isSuicideScroll
              ? 'คาถาพาไปตายอันนี้กดใช้แล้วตายชัวร์ (ใช้เพื่อเสียชีวิตทันทีและกลับจุดเซฟ)'
              : isRemoteStorage
                ? 'คาถาถอนของทางไกล — กดใช้เพื่อส่งข้อมูลคลังฝากของทันทีโดยไม่ต้องเดินไปหาโกดัง'
                : isReturnWarp
                  ? 'กดใช้เพื่อวาร์ปกลับไปยังจุดเซฟที่บันทึกไว้ทันที'
                  : isWarp
                    ? 'กดใช้เพื่อวาร์ปไปยังจุดหมายทันที'
                    : isLipo
                      ? `${name} — กดใช้เพื่อรับบัฟเพิ่มค่าพลัง 5 นาที`
                      : isTitleReset
                        ? 'กดใช้เพื่อล้างฉายาที่กำลังสวมใส่อยู่กลับเป็นฉายาเริ่มต้น'
                        : `ของใช้ (${itemType}) · ฟื้นฟู ${hpRestore ? `HP +${hpRestore}` : ''}${mpRestore ? ` MP +${mpRestore}` : ''}${isBuff ? ' พร้อมบัฟพลัง 60 วิ' : ''}`,
      buyPrice: computedBuy,
      sellPrice: computedSell,
      color: isTakoSnack ? '#f472b6' : categoryColor(wikiCat, itemType),
    };
  } else if (
    wikiId === 1108 ||
    wikiId === 1204 ||
    name.includes('คาถาพาไปหาเพื่อน') ||
    name.includes('คาถาเคลื่อนย้าย')
  ) {
    const priceOverride = WIKI_PRICE_OVERRIDES[wikiId];
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'scroll',
      weight: parsedWeight ?? 0.5,
      description:
        wikiId === 1108 || name.includes('หาเพื่อน')
          ? 'กดใช้เพื่อวาร์ปไปหาหัวหน้า/สมาชิกปาร์ตี้ที่ออนไลน์ (หรือเมืองหลวงหากไม่มีปาร์ตี้)'
          : 'กดใช้เพื่อเคลื่อนย้ายสู่จุดยุทธศาสตร์หรือกลับปราสาทเซาท์เทิร์นฟอร์ททันที',
      buyPrice: priceOverride?.buyPrice ?? 500,
      sellPrice: priceOverride?.sellPrice ?? 125,
      color: '#38bdf8',
    };
  } else if (wikiId === 1093 || name.includes('น้ำยาลืมทักษะ')) {
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'consumable',
      weight: parsedWeight ?? 1,
      description: 'กดใช้เพื่อรีเซ็ตแต้มสกิลที่อัปไว้ทั้งหมดกลับคืนเป็นแต้มทักษะอิสระทันที',
      buyPrice: 15000,
      sellPrice: 3500,
      color: '#a855f7',
    };
  } else {
    const priceOverride = WIKI_PRICE_OVERRIDES[wikiId];
    const isManual = name.startsWith('คู่มือการ') || name.startsWith('ใบผสม') || name.startsWith('ตำรา');
    const isGemOrSoul = name.includes('มณีวิญญาณ') || name.includes('แผ่นวิญญาณ') || name.includes('อเล็กซานไดรท์') || name.includes('อีเทอร์');
    const matBuy =
      priceOverride?.buyPrice ??
      (isManual ? 500 : isGemOrSoul ? 4500 : Math.round(35 + lv * 4));
    const matSell =
      priceOverride?.sellPrice ??
      (isManual ? 125 : isGemOrSoul ? 1100 : Math.max(12, Math.round(matBuy * 0.35)));
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'material',
      weight: parsedWeight ?? 1,
      description: `${itemType} — วัตถุดิบ/ของสะสมจาก Asura Wiki (#${wikiId}) ใช้คราฟต์หรือแลกของได้`,
      buyPrice: matBuy,
      sellPrice: matSell,
      color: categoryColor(wikiCat, itemType),
    };
  }

  RESOLVED_CACHE.set(itemId, def);
  return def;
}

export function getRandomWikiEquipIdsInRange(minLv: number, maxLv: number, count = 1): string[] {
  const pool = WIKI_ITEMS_FULL.filter(
    (it) =>
      (it.category === 'อาวุธ' || it.category === 'เกราะ' || it.category === 'เครื่องประดับ') &&
      (it.level ?? 25) >= minLv &&
      (it.level ?? 25) <= maxLv,
  );
  const source = pool.length > 0 ? pool : WIKI_ITEMS_FULL.filter((it) => it.category === 'อาวุธ' || it.category === 'เกราะ');
  const picks: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const picked = source[Math.floor(Math.random() * source.length)];
    if (picked) picks.push(`wiki_${picked.id}`);
  }
  return picks;
}

export function getRandomWikiWeaponIdsInRange(
  minLv: number,
  maxLv: number,
  predicate?: (def: ItemDef) => boolean,
): string[] {
  const basePool = WIKI_ITEMS_FULL.filter(
    (it) => it.category === 'อาวุธ' && (it.level ?? 25) >= minLv && (it.level ?? 25) <= maxLv,
  );
  if (!predicate) {
    return basePool.map((it) => `wiki_${it.id}`);
  }
  const matched = basePool
    .map((it) => `wiki_${it.id}`)
    .filter((id) => {
      const def = resolveWikiItemDef(id);
      return def ? predicate(def) : false;
    });
  return matched.length > 0 ? matched : basePool.map((it) => `wiki_${it.id}`);
}

export function getRandomRebirthGearIds(rebirthRound: number, count = 1): string[] {
  const targetTier = Math.max(1, Math.min(6, Math.floor(rebirthRound || 1)));
  const exactTag = `จุติ${targetTier}`;
  const exactPool = WIKI_ITEMS_FULL.filter(
    (it) =>
      (it.category === 'อาวุธ' || it.category === 'เกราะ' || it.category === 'เครื่องประดับ') &&
      it.name.includes(exactTag),
  );
  const anyRebirthPool =
    exactPool.length > 0
      ? exactPool
      : WIKI_ITEMS_FULL.filter(
          (it) =>
            (it.category === 'อาวุธ' || it.category === 'เกราะ' || it.category === 'เครื่องประดับ') &&
            /\(\s*จุติ\s*[1-6]\s*\)/.test(it.name),
        );
  const picks: string[] = [];
  for (let i = 0; i < count && anyRebirthPool.length > 0; i += 1) {
    const picked = anyRebirthPool[Math.floor(Math.random() * anyRebirthPool.length)];
    if (picked) picks.push(`wiki_${picked.id}`);
  }
  return picks;
}

