import { ASURA_PETS } from './petsData';
import { ASURA_CRAFT_ITEMS } from './professionsData';
import type { FashionCategory, ItemDef, MapId, WeaponArchetype } from './types';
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

function inferWeaponArchetype(itemType: string): WeaponArchetype {
  const t = itemType.trim();
  if (t.includes('ไม้เท้า') || t.includes('คฑา') || t.includes('ลูกแก้ว')) return 'magic';
  if (t.includes('ธนู') || t.includes('หน้าไม้') || t.includes('ปืน')) return 'ranged';
  if (t.includes('ค้อน') || t.includes('คมแฝก')) return 'hybrid';
  return 'melee';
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
      description: `คู่หู (${pet.line}) — กดใช้เพื่ออัญเชิญ ${pet.name} ร่วมต่อสู้และเก็บเลเวล (อาหาร: ${pet.food || 'อาหารคู่หู'})`,
      buyPrice: 2800,
      sellPrice: 900,
      color: '#f472b6',
    };
  } else if (wikiCat === 'อาวุธ') {
    const arch = inferWeaponArchetype(itemType);
    const atkPower = Math.round((14 + lv * 1.45) * rebPowerMult);
    const isMagic = arch === 'magic';
    const isHybrid = arch === 'hybrid';
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'weapon',
      equipSlot: 'weapon',
      weaponArchetype: arch,
      requiredRebirth,
      description: `${itemType} Lv.${lv}${requiredRebirth ? ` · ต้องจุติ ${requiredRebirth}` : ''}${jobsLabel} · +${atkPower} ${isMagic ? 'MATK' : 'ATK'}`,
      buyPrice: Math.round((180 + lv * 28) * rebPowerMult),
      sellPrice: Math.round((60 + lv * 10) * rebPowerMult),
      atkBonus: isMagic ? Math.round(atkPower * 0.35) : atkPower,
      matkBonus: isMagic || isHybrid ? atkPower : 0,
      statBonuses: isMagic
        ? { int: Math.max(1, Math.floor(lv / 10)), dex: Math.max(1, Math.floor(lv / 20)) }
        : arch === 'ranged'
          ? { agi: Math.max(1, Math.floor(lv / 12)), dex: Math.max(1, Math.floor(lv / 12)) }
          : { str: Math.max(1, Math.floor(lv / 10)), vit: Math.max(1, Math.floor(lv / 22)) },
      color: categoryColor(wikiCat, itemType),
    };
  } else if (wikiCat === 'เกราะ') {
    const defPower = Math.round((8 + lv * 1.1) * rebPowerMult);
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'armor',
      equipSlot: 'armor',
      requiredRebirth,
      description: `${itemType} Lv.${lv}${requiredRebirth ? ` · ต้องจุติ ${requiredRebirth}` : ''}${jobsLabel} · +${defPower} DEF`,
      buyPrice: Math.round((160 + lv * 24) * rebPowerMult),
      sellPrice: Math.round((55 + lv * 8) * rebPowerMult),
      defBonus: defPower,
      statBonuses: { vit: Math.max(1, Math.floor(lv / 11)), str: Math.floor(lv / 25) },
      color: categoryColor(wikiCat, itemType),
    };
  } else if (wikiCat === 'เครื่องประดับ') {
    const defPower = Math.round((4 + lv * 0.55) * rebPowerMult);
    const bonus = Math.max(1, Math.floor(lv / 14)) + (requiredRebirth ? requiredRebirth : 0);
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'accessory',
      equipSlot: 'accessory',
      requiredRebirth,
      description: `${itemType} Lv.${lv}${requiredRebirth ? ` · ต้องจุติ ${requiredRebirth}` : ''}${jobsLabel} · +${defPower} DEF, +${bonus} All Stats`,
      buyPrice: Math.round((220 + lv * 26) * rebPowerMult),
      sellPrice: Math.round((75 + lv * 9) * rebPowerMult),
      defBonus: defPower,
      statBonuses: { str: bonus, agi: bonus, vit: bonus, int: bonus, dex: bonus, luk: Math.max(1, Math.floor(lv / 18)) },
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
      description: `${wikiCat} (${itemType}) — กดใช้เพื่อปลดล็อกแฟชั่นเข้าสู่ห้องลองชุดทันที`,
      buyPrice: 1200,
      sellPrice: 300,
      color: '#ec4899',
    };
  } else if (wikiCat === 'ของใช้') {
    const isTakoSnack = name.includes('ขนมตะโก้') || name.includes('ขนมจำแลง');
    const isSkillWarp = name.includes('คาถาพาไปยังสถานที่ฝึกทักษะ');
    const isSuicideScroll = wikiId === 40001 || wikiId === 40002 || name.includes('คาถาพาไปตาย');
    const isRemoteStorage = wikiId === 1202 || name.includes('คาถาถอนของทางไกล');
    const isReturnWarp = wikiId === 40000 || name.includes('คาถาพากลับ');
    const isWarp = !isTakoSnack && !isSuicideScroll && !isRemoteStorage && (name.includes('คาถาพาไป') || isSkillWarp || isReturnWarp);
    const isLipo = /^ลิโปรส\s+/i.test(name);
    const isTitleReset = wikiId === 1064 || name.includes('ใบแจ้งลบฉายา');
    const isBox =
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
    const isMp = /MP|เวท|มานา|ชา|กาแฟ/.test(name);
    const isBuff = /เพิ่มพลัง|ฮึดสู้|ซุปเปอร์|แรร์|สลัด|สเต็ก|แกง|ต้ม|ผัด|ยำ|EXP|Boost|ลิโปรส|ลิโป/i.test(name);
    const noHeal = isTakoSnack || isBox || isWarp || isSuicideScroll || isRemoteStorage || isLipo || isTitleReset;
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
      (isBox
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
      (isBox
        ? Math.round(defaultBoxBuy * 0.25)
        : isTakoSnack
          ? 700
          : Math.max(12, Math.round(computedBuy * 0.3)));

    def = {
      id: itemId,
      wikiId,
      name,
      category: isWarp || isSuicideScroll ? 'scroll' : 'consumable',
      isMysteryBox: isBox,
      boxMinLevel: minBoxLv,
      boxMaxLevel: boxRange ? Number(boxRange[2]) : 99,
      warpMapId: isWarp && !isReturnWarp ? inferWarpMap(name) : undefined,
      hpRestore,
      mpRestore,
      buffDurationMs: isBuff ? 60000 : undefined,
      description: isTakoSnack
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

