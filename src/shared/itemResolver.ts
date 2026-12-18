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
  if (name.includes('วินโดเนีย')) return 'windonia_town';
  if (name.includes('วินเดิ้ลวู้ด') || name.includes('วินเดิลวู้ด')) return 'windle_wood_town';
  if (name.includes('เซาท์เทิร์นไชร์')) return 'southern_shire_town';
  if (name.includes('เดธวอลเลย์')) return 'death_valley_fort';
  if (name.includes('เรดคลิฟ')) return 'red_cliff_town';
  if (name.includes('เอลฟ์')) return 'grand_forest_elf_town';
  if (name.includes('เมทาลิกาน่า')) return 'metaligana_metaligana_church';
  if (name.includes('ป้อมปราการตะวันออก')) return 'bangkratom_village_town';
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
  2062: { name: 'ใบเพิ่มโอกาส', category: 'ของทั่วไป', itemType: 'ใบเพิ่มโอกาส (+5%)', buyPrice: 300, sellPrice: 80 },
  2067: { name: 'ใบเพิ่มโอกาสของคหบดี', category: 'ของทั่วไป', itemType: 'ใบเพิ่มโอกาส (+35%)', buyPrice: 1800, sellPrice: 450 },
  2242: { name: 'ค้อนประกันไม่ลดยศ 100%', category: 'ของทั่วไป', itemType: 'ประกันดีเบียม 100%', buyPrice: 2200, sellPrice: 550 },
  2281: { name: 'อำพันลึกลับ', category: 'ของทั่วไป', itemType: 'ประกันดีเบียม', buyPrice: 900, sellPrice: 250 },
  10991: { name: 'วิญญาณแห่งการคงรูป', category: 'ของทั่วไป', itemType: 'วิญญาณปรับแต่ง', buyPrice: 1200, sellPrice: 300 },
  10995: { name: 'มณีวิญญาณ พิเศษ', category: 'ของทั่วไป', itemType: 'มณีวิญญาณ', buyPrice: 1500, sellPrice: 400 },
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
    const isBox = name.includes('กล่อง');
    const isWarp = name.includes('คาถาพาไป');
    const boxRange = name.match(/(\d+)\s*-\s*(\d+)/);
    const isMp = /MP|เวท|มานา|ชา|กาแฟ/.test(name);
    const isBuff = /เพิ่มพลัง|ฮึดสู้|ซุปเปอร์|แรร์|สลัด|สเต็ก|แกง|ต้ม|ผัด|ยำ|EXP|Boost/i.test(name);
    const hpRestore = isBox || isWarp ? undefined : isMp ? Math.round(60 + lv * 4) : Math.round(160 + lv * 14);
    const mpRestore = isBox || isWarp ? undefined : isMp ? Math.round(130 + lv * 10) : Math.round(55 + lv * 5);

    def = {
      id: itemId,
      wikiId,
      name,
      category: isWarp ? 'scroll' : 'consumable',
      isMysteryBox: isBox,
      boxMinLevel: boxRange ? Number(boxRange[1]) : 1,
      boxMaxLevel: boxRange ? Number(boxRange[2]) : 99,
      warpMapId: isWarp ? inferWarpMap(name) : undefined,
      hpRestore,
      mpRestore,
      buffDurationMs: isBuff ? 60000 : undefined,
      description: isBox
        ? `กดใช้เพื่อเปิด ${name} ลุ้นรับอุปกรณ์และวัตถุดิบตามช่วงเลเวล`
        : isWarp
          ? `กดใช้เพื่อวาร์ปไปยังจุดหมายทันที`
          : `ของใช้ (${itemType}) · ฟื้นฟู ${hpRestore ? `HP +${hpRestore}` : ''}${mpRestore ? ` MP +${mpRestore}` : ''}${isBuff ? ' พร้อมบัฟพลัง 60 วิ' : ''}`,
      buyPrice: isBox ? 950 : Math.round(35 + lv * 4),
      sellPrice: isBox ? 250 : Math.round(12 + lv * 1.5),
      color: categoryColor(wikiCat, itemType),
    };
  } else if (
    wikiId === 1108 ||
    wikiId === 1204 ||
    name.includes('คาถาพาไปหาเพื่อน') ||
    name.includes('คาถาเคลื่อนย้าย')
  ) {
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'scroll',
      description:
        wikiId === 1108 || name.includes('หาเพื่อน')
          ? 'กดใช้เพื่อวาร์ปไปหาหัวหน้า/สมาชิกปาร์ตี้ที่ออนไลน์ (หรือเมืองหลวงหากไม่มีปาร์ตี้)'
          : 'กดใช้เพื่อเคลื่อนย้ายสู่จุดยุทธศาสตร์หรือกลับปราสาทเซาท์เทิร์นฟอร์ททันที',
      buyPrice: 180,
      sellPrice: 45,
      color: '#38bdf8',
    };
  } else if (wikiId === 1093 || name.includes('น้ำยาลืมทักษะ')) {
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'consumable',
      description: 'กดใช้เพื่อรีเซ็ตแต้มสกิลที่อัปไว้ทั้งหมดกลับคืนเป็นแต้มทักษะอิสระทันที',
      buyPrice: 1200,
      sellPrice: 300,
      color: '#a855f7',
    };
  } else {
    def = {
      id: itemId,
      wikiId,
      name,
      category: 'material',
      description: `${itemType} — วัตถุดิบ/ของสะสมจาก Asura Wiki (#${wikiId}) ใช้คราฟต์หรือแลกของได้`,
      buyPrice: Math.round(28 + lv * 3),
      sellPrice: Math.max(12, Math.round(14 + lv * 1.5)),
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

