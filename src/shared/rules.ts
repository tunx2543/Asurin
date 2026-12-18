import {
  CHARACTER_REBIRTH_BONUS_PER_ROUND,
  CHARACTER_REBIRTH_EXP_PENALTY_PCT,
  CHARACTER_REBIRTH_MAX,
  CHARACTER_REBIRTH_TIERS,
  ENHANCE_TIER_RULES,
  MOUNT_EVOLUTION_TIERS,
  REBIRTH_OFFERINGS,
  REBIRTH_RACE_SEALS,
  REBIRTH_TABLET_RULES,
} from './asuraSystemsData';
import { CLASSES, ITEMS, JOBS, MAPS } from './gameData';
import { resolveWikiItemDef } from './itemResolver';
import { resolveGridMovement } from './mapCollision';
import { LEARNABLE_PET_SKILLS, PET_SKILL_UNLOCK_LEVELS } from './petsData';
import { ASURA_GATHER_TABLE, ASURA_PROFESSIONS } from './professionsData';
import { DEBIUM_UPGRADE_TABLE, WIKI_MONSTERS } from './wikiCatalog';
import { WIKI_ITEMS_FULL } from './wikiItemsCatalog';
import {
  type AsuraEventBuffSpec,
  getAsuraEventById,
} from './asuraEventsData';
import {
  C3_AWAKEN_COST_GOLD,
  C3_JOB_CONFIGS,
  C3_MIN_LEVEL,
  EXTRA_ACTIVE_SKILLS_BY_JOB,
  PASSIVE_SKILLS_BY_JOB,
} from './class3AndSkillsData';
import type {
  ActivePetState,
  AmmoKind,
  BaseStats,
  BuffProfileId,
  ClassId,
  DerivedStats,
  EquipSlot,
  EquippedGear,
  FashionLoadout,
  GearBonusOption,
  InventoryItem,
  ItemDef,
  JobId,
  MapId,
  PassiveSkillBonus,
  PassiveSkillDef,
  PlayerState,
  ProfessionProgress,
  RaceId,
  SkillDef,
  SkillVfxStyle,
  SpiritBonus,
  WeaponElement,
  WeaponVisualKind,
} from './types';

export function getItemDef(itemId: string): ItemDef | undefined {
  return ITEMS[itemId] ?? resolveWikiItemDef(itemId);
}

export const ALL_EQUIP_SLOTS: EquipSlot[] = [
  'weapon',
  'shield',
  'helmet',
  'armor',
  'cloak',
  'shoes',
  'mask',
  'accessory',
  'accessory2',
  'ammo',
];

export const UPGRADEABLE_EQUIP_SLOTS: EquipSlot[] = [
  'weapon',
  'shield',
  'helmet',
  'armor',
  'cloak',
  'shoes',
  'mask',
  'accessory',
  'accessory2',
];

export const EQUIP_SLOT_LABELS: Record<EquipSlot, string> = {
  weapon: 'อาวุธ',
  shield: 'โล่ / แขนซ้าย',
  helmet: 'หมวก',
  armor: 'ชุดเกราะ',
  cloak: 'ผ้าคลุม',
  shoes: 'รองเท้า',
  mask: 'หน้ากาก',
  accessory: 'เครื่องประดับ 1',
  accessory2: 'เครื่องประดับ 2',
  ammo: 'ลูกธนู / กระสุน',
};

export const AMMO_KIND_LABELS: Record<AmmoKind, string> = {
  arrow: 'ลูกธนู',
  bolt: 'หมุดหน้าไม้',
  pistol_bullet: 'กระสุนปืนพก',
  rifle_bullet: 'กระสุนปืนไรเฟิล',
  shuriken: 'ดาวกระจาย',
};

export function createEmptyEquippedGear(): EquippedGear {
  return {
    weapon: null,
    shield: null,
    helmet: null,
    armor: null,
    cloak: null,
    shoes: null,
    mask: null,
    accessory: null,
    accessory2: null,
    ammo: null,
  };
}

export function getItemUnitWeight(itemId: string): number {
  const def = getItemDef(itemId);
  if (!def) return 1;
  if (typeof def.weight === 'number' && Number.isFinite(def.weight) && def.weight >= 0) {
    return def.weight;
  }
  if (def.category === 'ammo') return 0.1;
  if (def.category === 'weapon') return def.isTwoHanded ? 18 : 10;
  if (def.category === 'armor') return def.equipSlot === 'armor' ? 10 : def.equipSlot === 'shield' ? 8 : 3;
  if (def.category === 'accessory') return 1;
  if (def.category === 'scroll') return 0.5;
  return 1;
}

export function getRequiredAmmoKind(weaponItemId?: string): AmmoKind | undefined {
  if (!weaponItemId) return undefined;
  const def = getItemDef(weaponItemId);
  if (!def) return undefined;
  if (def.requiredAmmoKind) return def.requiredAmmoKind;
  const name = def.name || '';
  if (name.includes('หน้าไม้')) return 'bolt';
  if (name.includes('ธนู') || name.includes('คันศร')) return 'arrow';
  if (name.includes('ปืนไรเฟิล')) return 'rifle_bullet';
  if (name.includes('ปืนพก')) return 'pistol_bullet';
  return undefined;
}

export function getWeaponTwoHandedConflict(equipped: EquippedGear, incomingDef: ItemDef): EquipSlot | null {
  if (incomingDef.equipSlot === 'weapon' && incomingDef.isTwoHanded && equipped.shield) {
    return 'shield';
  }
  if (incomingDef.equipSlot === 'shield' && equipped.weapon) {
    const wpDef = getItemDef(equipped.weapon.itemId);
    if (wpDef?.isTwoHanded) return 'weapon';
  }
  return null;
}

export function getEquippedAmmoAtkBonus(player: Pick<PlayerState, 'equipped' | 'classId'>): number {
  const ammoInv = player.equipped.ammo;
  if (!ammoInv || ammoInv.quantity <= 0) return 0;
  const ammoDef = getItemDef(ammoInv.itemId);
  if (!ammoDef || ammoDef.category !== 'ammo') return 0;
  const reqAmmo = getRequiredAmmoKind(player.equipped.weapon?.itemId);
  if (reqAmmo) {
    return ammoDef.ammoKind === reqAmmo ? ammoDef.atkBonus ?? 0 : 0;
  }
  if (ammoDef.ammoKind === 'shuriken' && (player.classId === 'assassin' || player.classId === 'ranger')) {
    return ammoDef.atkBonus ?? 0;
  }
  return 0;
}

export function getEffectiveAttackElement(player: Pick<PlayerState, 'activeElement' | 'equipped'>): WeaponElement {
  if (player.activeElement && player.activeElement !== 'ปกติ') {
    return player.activeElement;
  }
  const ammoInv = player.equipped.ammo;
  if (ammoInv && ammoInv.quantity > 0) {
    const ammoDef = getItemDef(ammoInv.itemId);
    const reqAmmo = getRequiredAmmoKind(player.equipped.weapon?.itemId);
    if (ammoDef?.element && ammoDef.element !== 'ปกติ' && (!reqAmmo || ammoDef.ammoKind === reqAmmo)) {
      return ammoDef.element;
    }
  }
  const wpInv = player.equipped.weapon;
  if (wpInv) {
    const wpDef = getItemDef(wpInv.itemId);
    if (wpDef?.element && wpDef.element !== 'ปกติ') {
      return wpDef.element;
    }
  }
  return 'ปกติ';
}

export function getEffectiveDefenseElement(equipped: EquippedGear): WeaponElement {
  const armorInv = equipped.armor;
  if (armorInv) {
    const armorDef = getItemDef(armorInv.itemId);
    if (armorDef?.element && armorDef.element !== 'ปกติ') {
      return armorDef.element;
    }
  }
  const shieldInv = equipped.shield;
  if (shieldInv) {
    const shieldDef = getItemDef(shieldInv.itemId);
    if (shieldDef?.element && shieldDef.element !== 'ปกติ') {
      return shieldDef.element;
    }
  }
  return 'ปกติ';
}

export interface BagWeightStatus {
  currentWeight: number;
  maxWeight: number;
  pct: number;
  stopRegen50: boolean;
  heavyPenalty90: boolean;
  overMax100: boolean;
  speedMult: number;
}

export function calculateMaxWeight(
  baseStats: BaseStats,
  level: number,
  activePet?: ActivePetState | null,
  rebirthCount = 0,
): number {
  const petBonus = getPetBonusSummary(activePet, level);
  return Math.round(
    220 + (baseStats.str ?? 5) * 12 + Math.max(1, level) * 6 + Math.max(0, rebirthCount) * 60 + petBonus.maxWeight,
  );
}

export function calculateEquippedWeight(equipped: EquippedGear): number {
  let total = 0;
  for (const slot of ALL_EQUIP_SLOTS) {
    const inv = equipped[slot];
    if (!inv) continue;
    const qty = slot === 'ammo' ? Math.max(1, inv.quantity || 1) : 1;
    total += getItemUnitWeight(inv.itemId) * qty;
  }
  return Number(total.toFixed(1));
}

export function calculateInventoryWeight(player: Pick<PlayerState, 'inventory' | 'equipped'>): number {
  let total = calculateEquippedWeight(player.equipped);
  for (const item of player.inventory) {
    total += getItemUnitWeight(item.itemId) * Math.max(1, item.quantity || 1);
  }
  return Number(total.toFixed(1));
}

export function getWeightStatus(
  player: Pick<PlayerState, 'baseStats' | 'level' | 'activePet' | 'rebirthCount' | 'inventory' | 'equipped'>,
): BagWeightStatus {
  const maxWeight = calculateMaxWeight(player.baseStats, player.level, player.activePet, player.rebirthCount ?? 0);
  const currentWeight = calculateInventoryWeight(player);
  const pct = maxWeight > 0 ? Math.min(999, Math.round((currentWeight / maxWeight) * 1000) / 10) : 0;
  const stopRegen50 = pct >= 50;
  const heavyPenalty90 = pct >= 90;
  const overMax100 = pct >= 100;
  const speedMult = overMax100 ? 0.35 : heavyPenalty90 ? 0.5 : 1;
  return {
    currentWeight,
    maxWeight,
    pct,
    stopRegen50,
    heavyPenalty90,
    overMax100,
    speedMult,
  };
}

export function getWeaponVisualKind(weaponItemId?: string, classId?: JobId): WeaponVisualKind {
  const def = weaponItemId ? getItemDef(weaponItemId) : undefined;
  const label = `${def?.name ?? ''} ${def?.description ?? ''}`.toLowerCase();
  if (/ดาบใหญ่|greatsword/.test(label)) return 'greatsword';
  if (/ขวาน|axe/.test(label)) return 'axe';
  if (/หอก|ทวน|lance|spear/.test(label)) return 'spear';
  if (/ปืน|rifle|gun|pistol/.test(label)) return 'gun';
  if (/ธนู|คันศร|หน้าไม้|bow/.test(label)) return 'bow';
  if (/ลูกแก้ว|orb/.test(label)) return 'orb';
  if (/คทาแสง|ค้อน|mace|hammer/.test(label)) return 'mace';
  if (/คฑา|คทา|ไม้เท้า|staff|wand/.test(label)) return 'staff';
  if (/มีด|กริช|dagger|knife/.test(label)) return 'dagger';
  if (/สนับ|หมัด|กรงเล็บ|knuckle|claw/.test(label)) return 'knuckle';
  if (/แส้|whip/.test(label)) return 'whip';
  if (/ดาบ|กระบี่|sword/.test(label)) return 'sword';

  const job = classId ? CLASSES[classId] : undefined;
  const firstWep = (job?.weapons?.[0] ?? '').toLowerCase();
  if (/ดาบใหญ่/.test(firstWep)) return 'greatsword';
  if (/ขวาน/.test(firstWep)) return 'axe';
  if (/หอก/.test(firstWep)) return 'spear';
  if (/ปืน/.test(firstWep)) return 'gun';
  if (/ธนู|หน้าไม้/.test(firstWep)) return 'bow';
  if (/ลูกแก้ว/.test(firstWep)) return 'orb';
  if (/คทาแสง|ค้อน/.test(firstWep)) return 'mace';
  if (/คฑา|คทา|ไม้เท้า/.test(firstWep)) return 'staff';
  if (/มีด/.test(firstWep)) return 'dagger';
  if (/สนับ|หมัด/.test(firstWep)) return 'knuckle';
  if (/แส้/.test(firstWep)) return 'whip';
  return 'sword';
}

export function getBasicAttackVfxStyle(weaponKind: WeaponVisualKind, classId?: JobId): SkillVfxStyle {
  switch (weaponKind) {
    case 'spear':
      return 'spear_thrust';
    case 'bow':
      return 'arrow_shot';
    case 'gun':
      return 'bullet_shot';
    case 'dagger':
      return 'dagger_flurry';
    case 'knuckle':
      return 'punch_combo';
    case 'axe':
    case 'greatsword':
      return 'axe_cleave';
    case 'whip':
      return 'whip_lash';
    case 'mace':
      return 'mace_smite';
    case 'staff':
    case 'orb':
      return 'magic_bolt';
    case 'sword':
    default:
      if (
        classId === 'wizard' ||
        classId === 'caster' ||
        classId === 'warlock' ||
        classId === 'magician' ||
        classId === 'oracle' ||
        classId === 'necrolyte'
      ) {
        return 'magic_bolt';
      }
      return 'slash';
  }
}

export function getBasicAttackAsuraEffect(weaponKind: WeaponVisualKind, classId?: JobId): string {
  const isAsuraRace =
    classId === 'apprentice' ||
    classId === 'warrior' ||
    classId === 'magician' ||
    classId === 'warlord' ||
    classId === 'champion' ||
    classId === 'oracle' ||
    classId === 'necrolyte' ||
    classId === 'shaman';
  switch (weaponKind) {
    case 'gun':
      return classId === 'centurion' ? 'centurion_continuous_shot' : 'bullet_gun';
    case 'bow':
      return 'arrow_lock';
    case 'dagger':
      return 'assassin_a_double_dagger';
    case 'knuckle':
      return 'asura_impact';
    case 'axe':
      return 'axe_strike';
    case 'greatsword':
      return 'round_slash';
    case 'spear':
      return 'fighter_a_spear_vacuum';
    case 'whip':
      return 'whip_bash';
    case 'mace':
      return 'paladin_t_light_sword';
    case 'staff':
    case 'orb':
      return isAsuraRace ? 'asura_soul_strike' : 'magic_arrow';
    case 'sword':
    default:
      if (
        classId === 'wizard' ||
        classId === 'caster' ||
        classId === 'warlock' ||
        classId === 'magician' ||
        classId === 'oracle' ||
        classId === 'necrolyte'
      ) {
        return isAsuraRace ? 'asura_soul_strike' : 'magic_arrow';
      }
      if (isAsuraRace) return 'asura_weapon_attack';
      return 'power_strike';
  }
}

export function getElementAccentColor(element?: WeaponElement | string | null, fallback = '#f8fafc'): string {
  switch ((element || '').trim()) {
    case 'ธาตุไฟ':
      return '#f97316';
    case 'ธาตุน้ำ':
      return '#38bdf8';
    case 'ธาตุดิน':
      return '#d97706';
    case 'ธาตุลม':
      return '#4ade80';
    case 'ธาตุแสง':
      return '#fde047';
    case 'ธาตุมืด':
      return '#a855f7';
    case 'ไร้ธาตุ':
      return '#94a3b8';
    default:
      return fallback;
  }
}

export function getBuffProfileLabel(profile?: BuffProfileId | null): string {
  switch (profile) {
    case 'speed':
      return 'เร่งความเร็ว';
    case 'aspd':
      return 'คลั่งความไวโจมตี';
    case 'berserk':
      return 'คลุ้มคลั่งพลังทำลาย';
    case 'guard':
      return 'เกราะเหล็กพิทักษ์';
    case 'magic_shield':
      return 'เกราะมนตรา';
    case 'stealth':
      return 'พรางกายเงา';
    case 'precision':
      return 'สมาธิแม่นยำ';
    case 'rally':
      return 'ปลุกใจกองทัพ';
    case 'holy_ward':
      return 'ปีกศักดิ์สิทธิ์';
    case 'fountain':
      return 'น้ำพุเวทมนตร์';
    case 'elemental_field':
      return 'อาณาเขตธาตุ';
    case 'time_stop':
      return 'หยุดกาลเวลา (อมตะ)';
    case 'c3_overdrive':
      return 'ขีดสุดคลาส 3';
    default:
      return 'พลังบัฟ';
  }
}

export const ELEMENT_OPTIONS: WeaponElement[] = [
  'ปกติ',
  'ธาตุไฟ',
  'ธาตุน้ำ',
  'ธาตุดิน',
  'ธาตุลม',
  'ธาตุแสง',
  'ธาตุมืด',
  'ไร้ธาตุ',
];

const NORMALIZED_ELEMENT_ALIASES: Record<string, WeaponElement> = {
  ปกติ: 'ปกติ',
  ธาตุทั่วไป: 'ปกติ',
  ไม่ระบุธาตุ: 'ปกติ',
  ไฟ: 'ธาตุไฟ',
  ธาตุไฟ: 'ธาตุไฟ',
  น้ำ: 'ธาตุน้ำ',
  ธาตุน้ำ: 'ธาตุน้ำ',
  ดิน: 'ธาตุดิน',
  ธาตุดิน: 'ธาตุดิน',
  ลม: 'ธาตุลม',
  ธาตุลม: 'ธาตุลม',
  แสง: 'ธาตุแสง',
  สว่าง: 'ธาตุแสง',
  ธาตุแสง: 'ธาตุแสง',
  ธาตุสว่าง: 'ธาตุแสง',
  มืด: 'ธาตุมืด',
  ธาตุมืด: 'ธาตุมืด',
  ไร้ธาตุ: 'ไร้ธาตุ',
};

export function normalizeElementName(elem?: string): WeaponElement {
  const raw = (elem || 'ปกติ').trim();
  return NORMALIZED_ELEMENT_ALIASES[raw] ?? 'ปกติ';
}

export function getElementMultiplier(
  atkElem?: string,
  defElem?: string,
): { multiplier: number; relation: 'weak' | 'resist' | 'neutral' | 'heal' } {
  const atk = normalizeElementName(atkElem);
  const def = normalizeElementName(defElem);

  // 1. Neutral / Normal attack cases (Asura 8-element table)
  if (atk === 'ปกติ') {
    if (def === 'ธาตุมืด') return { multiplier: 1.5, relation: 'weak' };
    if (def === 'ไร้ธาตุ') return { multiplier: 1.25, relation: 'weak' };
    return { multiplier: 1, relation: 'neutral' };
  }

  // 2. Defending as Neutral/Normal takes 100% from elemental attacks, except Void (ไร้ธาตุ) hits slightly harder
  if (def === 'ปกติ') {
    if (atk === 'ไร้ธาตุ') return { multiplier: 1.25, relation: 'weak' };
    return { multiplier: 1, relation: 'neutral' };
  }

  // 3. Same-element interactions (Authentic Asura Online forum rule:
  //    attacking Fire/Water/Earth/Wind with the same element heals the target by 50%!)
  if (atk === def) {
    if (atk === 'ธาตุไฟ' || atk === 'ธาตุน้ำ' || atk === 'ธาตุดิน' || atk === 'ธาตุลม') {
      return { multiplier: -0.5, relation: 'heal' };
    }
    // Light vs Light, Dark vs Dark, Void vs Void -> heavily resisted (25%)
    return { multiplier: 0.25, relation: 'resist' };
  }

  // 4. Elemental weakness (1.75x - 2.0x blue damage numbers)
  if (
    (atk === 'ธาตุไฟ' && def === 'ธาตุดิน') ||
    (atk === 'ธาตุดิน' && def === 'ธาตุลม') ||
    (atk === 'ธาตุลม' && def === 'ธาตุน้ำ') ||
    (atk === 'ธาตุน้ำ' && def === 'ธาตุไฟ')
  ) {
    return { multiplier: 1.85, relation: 'weak' };
  }
  if ((atk === 'ธาตุแสง' && def === 'ธาตุมืด') || (atk === 'ธาตุมืด' && def === 'ธาตุแสง')) {
    return { multiplier: 1.75, relation: 'weak' };
  }

  // 5. Elemental resistance (reverse cycle -> 0.5x brown damage numbers)
  if (
    (def === 'ธาตุไฟ' && atk === 'ธาตุดิน') ||
    (def === 'ธาตุดิน' && atk === 'ธาตุลม') ||
    (def === 'ธาตุลม' && atk === 'ธาตุน้ำ') ||
    (def === 'ธาตุน้ำ' && atk === 'ธาตุไฟ')
  ) {
    return { multiplier: 0.5, relation: 'resist' };
  }

  // 6. Dark armor resists normal/natural elements (75%), Void resists elemental slightly
  if (def === 'ธาตุมืด' && (atk === 'ธาตุไฟ' || atk === 'ธาตุน้ำ' || atk === 'ธาตุดิน' || atk === 'ธาตุลม')) {
    return { multiplier: 0.75, relation: 'resist' };
  }
  if (def === 'ไร้ธาตุ' && atk !== 'ไร้ธาตุ') {
    return { multiplier: 0.85, relation: 'resist' };
  }

  return { multiplier: 1, relation: 'neutral' };
}

export function inferSkillElement(
  skillName: string,
  fallbackElement: WeaponElement = 'ปกติ',
): WeaponElement {
  const lower = skillName.toLowerCase();
  if (/ไร้ธาตุ|สูญญากาศ|มิติ|void/.test(lower)) return 'ไร้ธาตุ';
  if (/ไฟ|เพลิง|อัคคี|fire|flame|inferno|meteor/.test(lower)) return 'ธาตุไฟ';
  if (/น้ำ|เหมันต์|วารี|แข็ง|frost|ice|aqua/.test(lower)) return 'ธาตุน้ำ';
  if (/ดิน|หิน|พสุธา|earth|quake/.test(lower)) return 'ธาตุดิน';
  if (/ลม|วายุ|พายุ|สายฟ้า|อสนี|wind|gale|thunder|tempest/.test(lower)) return 'ธาตุลม';
  if (/แสง|ศักดิ์สิทธิ์|สวรรค์|เทพ|สุริย|holy|nova|light|sun/.test(lower)) return 'ธาตุแสง';
  if (/มืด|ทมิฬ|เงา|วิญญาณ|คำสาป|ปิศาจ|shadow|dark|curse|soul/.test(lower)) return 'ธาตุมืด';
  return fallbackElement;
}

export const TILE_LOGICAL = 24;
export const ISO_TILE_W = 64;
export const ISO_TILE_H = 32;

export function worldToIso(wx: number, wy: number): { isoX: number; isoY: number } {
  const tx = wx / TILE_LOGICAL;
  const ty = wy / TILE_LOGICAL;
  return {
    isoX: (tx - ty) * (ISO_TILE_W * 0.5),
    isoY: (tx + ty) * (ISO_TILE_H * 0.5),
  };
}

export function isoToWorld(isoX: number, isoY: number): { x: number; y: number } {
  const halfW = ISO_TILE_W * 0.5;
  const halfH = ISO_TILE_H * 0.5;
  const tx = (isoX / halfW + isoY / halfH) * 0.5;
  const ty = (isoY / halfH - isoX / halfW) * 0.5;
  return {
    x: tx * TILE_LOGICAL,
    y: ty * TILE_LOGICAL,
  };
}

export function screenDirToWorldDir(sx: number, sy: number): { x: number; y: number } {
  const rawX = sx + sy * 2;
  const rawY = sy * 2 - sx;
  const len = Math.hypot(rawX, rawY);
  if (len < 1e-6) return { x: 0, y: 0 };
  return { x: rawX / len, y: rawY / len };
}

export function worldDirToScreenDir(wx: number, wy: number): { x: number; y: number } {
  const rawX = wx - wy;
  const rawY = (wx + wy) * 0.5;
  const len = Math.hypot(rawX, rawY);
  if (len < 1e-6) return { x: 0, y: 1 };
  return { x: rawX / len, y: rawY / len };
}

export function getSkillEffectiveStats(
  skill: import('./types').SkillDef,
  skillLevel = 1,
): {
  level: number;
  multiplier: number;
  mpCost: number;
  cooldownMs: number;
} {
  const lv = Math.max(1, Math.min(10, Math.floor(skillLevel || 1)));
  return {
    level: lv,
    multiplier: Number((skill.multiplier * (1 + (lv - 1) * 0.12)).toFixed(2)),
    mpCost: Math.max(2, Math.round(skill.mpCost * (1 + (lv - 1) * 0.04))),
    cooldownMs: Math.max(350, Math.round(skill.cooldownMs * (1 - (lv - 1) * 0.03))),
  };
}

export function getJobActiveSkills(jobId: JobId): SkillDef[] {
  const base = JOBS[jobId]?.skills ?? [];
  const extra = EXTRA_ACTIVE_SKILLS_BY_JOB[jobId] ?? [];
  return [...base, ...extra];
}

export function getJobPassiveSkills(jobId: JobId): PassiveSkillDef[] {
  return PASSIVE_SKILLS_BY_JOB[jobId] ?? [];
}

export function findJobSkillById(jobId: JobId, skillId: string): SkillDef | undefined {
  return getJobActiveSkills(jobId).find((s) => s.id === skillId);
}

export function getEffectiveSkillLevel(
  jobId: JobId,
  skillId: string,
  skillLevels?: Record<string, number>,
): number {
  const explicit = skillLevels?.[skillId];
  if (typeof explicit === 'number' && Number.isFinite(explicit)) {
    return Math.max(0, Math.floor(explicit));
  }
  const baseSkills = JOBS[jobId]?.skills ?? [];
  if (baseSkills.some((s) => s.id === skillId)) return 1;
  const extra = (EXTRA_ACTIVE_SKILLS_BY_JOB[jobId] ?? []).find((s) => s.id === skillId);
  if (extra && !extra.isC3 && !extra.prereqSkillId) return 1;
  return 0;
}

export function canAwakenC3(
  player: Pick<PlayerState, 'classId' | 'level' | 'gold' | 'unlockedJobs' | 'c3UnlockedJobs'>,
  jobId: JobId,
): { ok: boolean; reason?: string } {
  const cfg = C3_JOB_CONFIGS[jobId];
  if (!cfg) {
    return { ok: false, reason: 'เฉพาะอาชีพขั้นสูง (T2) เท่านั้นที่ปลุกพลังคลาส 3 ได้' };
  }
  const unlocked = new Set<JobId>([...(player.unlockedJobs ?? []), player.classId]);
  if (!unlocked.has(jobId)) {
    return { ok: false, reason: `ต้องเปลี่ยนเป็นอาชีพ ${JOBS[jobId]?.name ?? jobId} ก่อน` };
  }
  if (player.c3UnlockedJobs?.includes(jobId)) {
    return { ok: false, reason: 'ปลุกพลังคลาส 3 ของอาชีพนี้ไปแล้ว' };
  }
  if (player.level < C3_MIN_LEVEL) {
    return { ok: false, reason: `ต้องมีเลเวลอย่างน้อย Lv.${C3_MIN_LEVEL} (ปัจจุบัน Lv.${player.level})` };
  }
  if (player.gold < C3_AWAKEN_COST_GOLD) {
    return { ok: false, reason: `ต้องใช้เงิน ${C3_AWAKEN_COST_GOLD.toLocaleString()} G เพื่อปลุกพลังคลาส 3` };
  }
  return { ok: true };
}

export function canUpgradeSkill(
  player: Pick<PlayerState, 'classId' | 'skillPoints' | 'skillLevels' | 'c3UnlockedJobs'>,
  skillId: string,
): { ok: boolean; reason?: string; kind?: 'active' | 'passive'; nextLevel?: number } {
  if ((player.skillPoints ?? 0) <= 0) {
    return { ok: false, reason: 'ไม่มีแต้มสกิล (SP) คงเหลือ' };
  }
  const c3Done = Boolean(player.c3UnlockedJobs?.includes(player.classId));
  const active = findJobSkillById(player.classId, skillId);
  if (active) {
    if (active.isC3 && !c3Done) {
      return { ok: false, reason: 'ต้องปลุกพลังคลาส 3 ของอาชีพนี้ก่อน' };
    }
    if (active.prereqSkillId) {
      const reqLv = active.prereqLevel ?? 1;
      const hasLv = getEffectiveSkillLevel(player.classId, active.prereqSkillId, player.skillLevels);
      if (hasLv < reqLv) {
        const reqName =
          findJobSkillById(player.classId, active.prereqSkillId)?.name ??
          getJobPassiveSkills(player.classId).find((p) => p.id === active.prereqSkillId)?.name ??
          active.prereqSkillId;
        return { ok: false, reason: `ต้องมีสกิล "${reqName}" Lv.${reqLv} ก่อน` };
      }
    }
    const curLv = getEffectiveSkillLevel(player.classId, skillId, player.skillLevels);
    if (curLv >= 10) {
      return { ok: false, reason: 'สกิลนี้อยู่ที่ระดับสูงสุด (Lv.10) แล้ว' };
    }
    return { ok: true, kind: 'active', nextLevel: curLv + 1 };
  }

  const passive = getJobPassiveSkills(player.classId).find((p) => p.id === skillId);
  if (passive) {
    if (passive.isC3 && !c3Done) {
      return { ok: false, reason: 'ต้องปลุกพลังคลาส 3 ของอาชีพนี้ก่อน' };
    }
    if (passive.prereqSkillId) {
      const reqLv = passive.prereqLevel ?? 1;
      const hasLv = getEffectiveSkillLevel(player.classId, passive.prereqSkillId, player.skillLevels);
      if (hasLv < reqLv) {
        const reqName =
          getJobPassiveSkills(player.classId).find((p) => p.id === passive.prereqSkillId)?.name ??
          findJobSkillById(player.classId, passive.prereqSkillId)?.name ??
          passive.prereqSkillId;
        return { ok: false, reason: `ต้องมีสกิล "${reqName}" Lv.${reqLv} ก่อน` };
      }
    }
    const curLv = getEffectiveSkillLevel(player.classId, skillId, player.skillLevels);
    if (curLv >= passive.maxLevel) {
      return { ok: false, reason: `สกิลติดตัวนี้อยู่ที่ระดับสูงสุด (Lv.${passive.maxLevel}) แล้ว` };
    }
    return { ok: true, kind: 'passive', nextLevel: curLv + 1 };
  }

  return { ok: false, reason: 'ไม่พบสกิลนี้ในสายอาชีพปัจจุบัน' };
}

export function calculatePassiveSkillBonuses(
  jobId: JobId,
  skillLevels?: Record<string, number>,
  c3UnlockedJobs?: JobId[],
): Required<PassiveSkillBonus> {
  const total: Required<PassiveSkillBonus> = {
    atkPct: 0,
    matkPct: 0,
    defFlat: 0,
    mdefFlat: 0,
    maxHpFlat: 0,
    maxMpFlat: 0,
    hitFlat: 0,
    fleeFlat: 0,
    critPct: 0,
    critDmgPct: 0,
    aspdPct: 0,
    castSpeedPct: 0,
    moveSpeedPct: 0,
    hpRegenFlat: 0,
    mpRegenFlat: 0,
  };
  if (!skillLevels) return total;
  const c3Done = Boolean(c3UnlockedJobs?.includes(jobId));
  for (const p of getJobPassiveSkills(jobId)) {
    if (p.isC3 && !c3Done) continue;
    const lv = Math.max(0, Math.min(p.maxLevel, Math.floor(skillLevels[p.id] ?? 0)));
    if (lv <= 0) continue;
    const b = p.perLevelBonus;
    total.atkPct += (b.atkPct ?? 0) * lv;
    total.matkPct += (b.matkPct ?? 0) * lv;
    total.defFlat += (b.defFlat ?? 0) * lv;
    total.mdefFlat += (b.mdefFlat ?? 0) * lv;
    total.maxHpFlat += (b.maxHpFlat ?? 0) * lv;
    total.maxMpFlat += (b.maxMpFlat ?? 0) * lv;
    total.hitFlat += (b.hitFlat ?? 0) * lv;
    total.fleeFlat += (b.fleeFlat ?? 0) * lv;
    total.critPct += (b.critPct ?? 0) * lv;
    total.critDmgPct += (b.critDmgPct ?? 0) * lv;
    total.aspdPct += (b.aspdPct ?? 0) * lv;
    total.castSpeedPct += (b.castSpeedPct ?? 0) * lv;
    total.moveSpeedPct += (b.moveSpeedPct ?? 0) * lv;
    total.hpRegenFlat += (b.hpRegenFlat ?? 0) * lv;
    total.mpRegenFlat += (b.mpRegenFlat ?? 0) * lv;
  }
  return total;
}

export function getEffectiveCastTimeMs(
  baseCastMs: number | undefined,
  dex: number,
  castSpeedPct = 0,
): number {
  if (!baseCastMs || baseCastMs <= 0) return 0;
  // Authentic Asura Online cap: total cast-time reduction caps strictly at 50%
  const dexPct = Math.min(35, Math.max(0, dex - 5) * 0.45);
  const totalReductionPct = Math.min(50, Math.max(0, dexPct + castSpeedPct));
  const scaled = Math.round(baseCastMs * (1 - totalReductionPct / 100));
  return Math.max(250, scaled);
}

export function createDefaultHotbar(classId: JobId): Array<import('./types').HotbarEntry | null> {
  const cls = CLASSES[classId] ?? CLASSES.cadet;
  const slots: Array<import('./types').HotbarEntry | null> = [null, null, null, null, null, null, null, null];
  for (let i = 0; i < 5; i++) {
    const sk = cls.skills[i];
    if (sk) {
      slots[i] = { kind: 'skill', refId: sk.id };
    }
  }
  slots[5] = { kind: 'item', refId: 'pot_hp_small' };
  slots[6] = { kind: 'item', refId: 'pot_mp_small' };
  slots[7] = { kind: 'item', refId: 'scroll_town' };
  return slots;
}

export function createDefaultHotbarPage2(classId: JobId): Array<import('./types').HotbarEntry | null> {
  const extra = EXTRA_ACTIVE_SKILLS_BY_JOB[classId] ?? [];
  const slots: Array<import('./types').HotbarEntry | null> = [null, null, null, null, null, null, null, null];
  for (let i = 0; i < 5 && i < extra.length; i++) {
    slots[i] = { kind: 'skill', refId: extra[i].id };
  }
  slots[5] = { kind: 'item', refId: 'pot_hp_small' };
  slots[6] = { kind: 'item', refId: 'pot_mp_small' };
  slots[7] = { kind: 'item', refId: 'scroll_town' };
  return slots;
}

export function expRequiredForLevel(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return Math.floor(70 * Math.pow(lv, 1.48) + 35 * lv);
}

export function createDefaultFashion(override?: Partial<FashionLoadout>): FashionLoadout {
  return {
    gender: override?.gender ?? 'm',
    hairStyle: override?.hairStyle ?? 0,
    hairColor: override?.hairColor ?? '#1f2430',
    costumeId: override?.costumeId ?? null,
    helmetId: override?.helmetId ?? null,
    maskId: override?.maskId ?? null,
    wingId: override?.wingId ?? null,
    mountId: override?.mountId ?? null,
    auraId: override?.auraId ?? null,
  };
}

export function calculateSpiritBonuses(collectedSpirits: JobId[], race: RaceId): SpiritBonus {
  const total: SpiritBonus = {
    hpMax: 0,
    mpMax: 0,
    atk: 0,
    matk: 0,
    hit: 0,
    flee: 0,
    critPct: 0,
    critDmgPct: 0,
    def: 0,
    mdef: 0,
  };

  const seen = new Set<JobId>();
  for (const jobId of collectedSpirits) {
    if (seen.has(jobId)) continue;
    seen.add(jobId);
    const job = JOBS[jobId];
    if (!job || job.race !== race) continue;
    total.hpMax += job.spiritBonus.hpMax;
    total.mpMax += job.spiritBonus.mpMax;
    total.atk += job.spiritBonus.atk;
    total.matk += job.spiritBonus.matk;
    total.hit += job.spiritBonus.hit;
    total.flee += job.spiritBonus.flee;
    total.critPct += job.spiritBonus.critPct;
    total.critDmgPct += job.spiritBonus.critDmgPct;
    total.def += job.spiritBonus.def;
    total.mdef += job.spiritBonus.mdef;
  }

  return total;
}

export function canAdvanceJob(
  player: Pick<PlayerState, 'race' | 'classId' | 'level' | 'unlockedJobs'>,
  targetJobId: JobId,
): { ok: boolean; reason?: string } {
  const job = JOBS[targetJobId];
  if (!job) return { ok: false, reason: 'ไม่พบข้อมูลสายอาชีพนี้' };
  if (job.race !== player.race) {
    return {
      ok: false,
      reason: `อาชีพ ${job.name} เฉพาะเผ่า${job.race === 'human' ? 'มนุษย์' : 'อสุรา'}เท่านั้น`,
    };
  }
  if (player.classId === targetJobId) {
    return { ok: false, reason: 'กำลังสวมใส่อาชีพนี้อยู่แล้ว' };
  }

  const unlocked = new Set<JobId>([...player.unlockedJobs, player.classId]);
  if (unlocked.has(targetJobId)) {
    return { ok: true };
  }

  if (player.level < job.minLevel) {
    return { ok: false, reason: `ต้องมีเลเวลอย่างน้อย Lv.${job.minLevel}` };
  }

  for (const reqJob of job.requiredJobs) {
    if (!unlocked.has(reqJob)) {
      const reqName = JOBS[reqJob]?.name ?? reqJob;
      return { ok: false, reason: `ต้องผ่านอาชีพ ${reqName} ก่อน` };
    }
  }

  return { ok: true };
}

export function canDrawSpirit(
  player: Pick<PlayerState, 'race' | 'classId' | 'unlockedJobs' | 'collectedSpirits'>,
  jobId: JobId,
): { ok: boolean; reason?: string } {
  const job = JOBS[jobId];
  if (!job) return { ok: false, reason: 'ไม่พบข้อมูลดวงจิตอาชีพ' };
  if (job.race !== player.race) {
    return { ok: false, reason: 'ไม่สามารถดึงดวงจิตต่างเผ่าได้' };
  }
  if (player.collectedSpirits.includes(jobId)) {
    return { ok: false, reason: 'ดึงดวงจิตแห่งอาชีพนี้ไปแล้ว' };
  }
  const unlocked = new Set<JobId>([...player.unlockedJobs, player.classId]);
  if (!unlocked.has(jobId)) {
    return { ok: false, reason: `ต้องเปลี่ยนเป็นอาชีพ ${job.name} ก่อนจึงจะดึงดวงจิตได้` };
  }
  return { ok: true };
}

export function canEquipItemForJob(
  itemDef: ItemDef,
  jobId: JobId,
  rebirthCount = 0,
  playerLevel?: number,
): boolean {
  if (!itemDef.equipSlot) return false;
  if (itemDef.requiredRebirth && rebirthCount < itemDef.requiredRebirth) {
    return false;
  }
  if (playerLevel != null && itemDef.minLevel && playerLevel < itemDef.minLevel) {
    return false;
  }
  if (itemDef.allowedClasses && itemDef.allowedClasses.length > 0) {
    return itemDef.allowedClasses.includes(jobId);
  }
  if (itemDef.equipSlot !== 'weapon') return true;
  const job = JOBS[jobId];
  if (!job) return true;
  const arch = itemDef.weaponArchetype;
  if (!arch) return true;
  if (job.tier === 'T0') return true;
  if (job.id === 'centurion' || job.id === 'shaman' || job.id === 'paladin' || job.id === 'cleric') {
    return true;
  }
  if (job.isMagicBasic) {
    return arch === 'magic' || arch === 'hybrid';
  }
  if (job.attackRange >= 200) {
    return arch === 'ranged' || arch === 'melee';
  }
  return arch === 'melee' || arch === 'hybrid';
}

export interface DebiumEquipBonuses {
  atkPct: number;
  matkPct: number;
  maxHpPct: number;
  castSpeedPct: number;
  defFlat: number;
  mdefFlat: number;
  hitFlat: number;
  fleeFlat: number;
  hpRegenFlat: number;
  mpRegenFlat: number;
  blockPct: number;
  critResistPct: number;
  magicDodgePct: number;
  dropRatePct: number;
  expRatePct: number;
  allStatBonus: number;
}

export function getEquipmentStatTotals(equipped: EquippedGear): {
  atk: number;
  matk: number;
  def: number;
  moveSpeedBonus: number;
  blockChancePct: number;
  bonusStats: BaseStats;
  extraDerived: Record<GearBonusOption['stat'], number>;
  debiumBonuses: DebiumEquipBonuses;
} {
  const bonusStats: BaseStats = { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 };
  const extraDerived: Record<GearBonusOption['stat'], number> = {
    atk: 0,
    matk: 0,
    def: 0,
    mdef: 0,
    maxHp: 0,
    maxMp: 0,
    hit: 0,
    flee: 0,
    critPct: 0,
    hpRegen: 0,
    mpRegen: 0,
    expRate: 0,
    dropRate: 0,
  };
  const debiumBonuses: DebiumEquipBonuses = {
    atkPct: 0,
    matkPct: 0,
    maxHpPct: 0,
    castSpeedPct: 0,
    defFlat: 0,
    mdefFlat: 0,
    hitFlat: 0,
    fleeFlat: 0,
    hpRegenFlat: 0,
    mpRegenFlat: 0,
    blockPct: 0,
    critResistPct: 0,
    magicDodgePct: 0,
    dropRatePct: 0,
    expRatePct: 0,
    allStatBonus: 0,
  };
  let atk = 0;
  let matk = 0;
  let def = 0;
  let moveSpeedBonus = 0;
  let blockChancePct = 0;

  for (const slot of UPGRADEABLE_EQUIP_SLOTS) {
    const invItem = equipped[slot] ?? null;
    if (!invItem) continue;
    const itemDef = getItemDef(invItem.itemId);
    if (!itemDef) continue;

    const plus = Math.max(0, invItem.plusLevel || 0);
    const enhanceSteps = Math.max(0, (invItem.enhanceTier ?? 0) * 10 + (invItem.enhanceStep ?? 0));
    const rebirthMult = 1 + Math.max(0, invItem.rebirthLevel ?? 0) * 0.15;

    // +N upgrade scaling: +5 ATK/MATK per +1 on weapon, +3 DEF per +1 on armor/shield/helmet/cloak/shoes/mask/acc
    if (slot === 'weapon' || itemDef.equipSlot === 'weapon') {
      const baseAtk = (itemDef.atkBonus ?? 0) * rebirthMult;
      const baseMatk = (itemDef.matkBonus ?? 0) * rebirthMult;
      atk += Math.round(baseAtk) + (itemDef.atkBonus ? plus * 5 : 0) + enhanceSteps * 3;
      matk += Math.round(baseMatk) + (itemDef.matkBonus ? plus * 5 : 0) + (itemDef.matkBonus ? enhanceSteps * 3 : 0);
      if (!itemDef.atkBonus && !itemDef.matkBonus) atk += plus * 4 + enhanceSteps * 3;
    } else {
      const baseDef = (itemDef.defBonus ?? 0) * rebirthMult;
      def += Math.round(baseDef) + plus * 3 + enhanceSteps * 2;
    }

    // Authentic Asura Online 7-Color Debium effects scaled by +plusLevel
    if (plus > 0 && invItem.debiumColor) {
      switch (invItem.debiumColor) {
        case 'red':
          // ดีเบียมสีแดง แห่งการทำลาย / ศาสตราเวท
          debiumBonuses.atkPct += plus * 1.5;
          debiumBonuses.matkPct += plus * 1.2;
          break;
        case 'purple':
          // ดีเบียมสีม่วง แห่งกาลเวลา / มหาเวท
          debiumBonuses.castSpeedPct += plus * 1.2;
          debiumBonuses.mpRegenFlat += plus * 2;
          debiumBonuses.matkPct += plus * 0.8;
          break;
        case 'blue':
          // ดีเบียมสีฟ้า แห่งความว่างเปล่า / ผู้พิทักษ์
          debiumBonuses.fleeFlat += plus * 3;
          debiumBonuses.defFlat += plus * 2;
          debiumBonuses.mdefFlat += plus * 2;
          break;
        case 'green':
          // ดีเบียมสีเขียว แห่งความสมบูรณ์ / พลังชีวิต
          debiumBonuses.maxHpPct += plus * 1.5;
          debiumBonuses.hpRegenFlat += plus * 3;
          break;
        case 'yellow':
          // ดีเบียมสีเหลือง แห่งความลวง / มหาทรัพย์
          debiumBonuses.hitFlat += plus * 3;
          debiumBonuses.dropRatePct += plus * 1.5;
          debiumBonuses.magicDodgePct += plus * 1.0;
          break;
        case 'orange':
          // ดีเบียมสีส้ม แห่งมหาโชค / การป้องกัน
          debiumBonuses.blockPct += plus * 1.1;
          debiumBonuses.critResistPct += plus * 1.5;
          break;
        case 'rainbow':
          // ดีเบียมสีรุ้ง แห่งแฟชั่น
          debiumBonuses.expRatePct += plus * 1.5;
          debiumBonuses.allStatBonus += Math.floor(plus / 3);
          break;
      }
    }

    if (itemDef.moveSpeedBonus) {
      moveSpeedBonus += itemDef.moveSpeedBonus + Math.floor(plus / 4);
    }
    if (itemDef.blockChancePct) {
      blockChancePct = Math.min(38, blockChancePct + itemDef.blockChancePct + Math.floor(plus / 3));
    }

    if (itemDef.statBonuses) {
      bonusStats.str += itemDef.statBonuses.str ?? 0;
      bonusStats.agi += itemDef.statBonuses.agi ?? 0;
      bonusStats.vit += itemDef.statBonuses.vit ?? 0;
      bonusStats.int += itemDef.statBonuses.int ?? 0;
      bonusStats.dex += itemDef.statBonuses.dex ?? 0;
      bonusStats.luk = (bonusStats.luk ?? 0) + (itemDef.statBonuses.luk ?? 0);
    }

    if (Array.isArray(invItem.fusionOptions)) {
      for (const opt of invItem.fusionOptions) {
        extraDerived[opt.stat] = (extraDerived[opt.stat] ?? 0) + opt.value;
      }
    }
    if (invItem.socketedGem) {
      const gemEffRank = Math.min(invItem.socketedGem.rank, invItem.gemSlotLevel ?? 1);
      const scale = gemEffRank / invItem.socketedGem.rank;
      extraDerived[invItem.socketedGem.stat] =
        (extraDerived[invItem.socketedGem.stat] ?? 0) + Math.round(invItem.socketedGem.value * scale);
    }
  }

  if (debiumBonuses.allStatBonus > 0) {
    bonusStats.str += debiumBonuses.allStatBonus;
    bonusStats.agi += debiumBonuses.allStatBonus;
    bonusStats.vit += debiumBonuses.allStatBonus;
    bonusStats.int += debiumBonuses.allStatBonus;
    bonusStats.dex += debiumBonuses.allStatBonus;
    bonusStats.luk = (bonusStats.luk ?? 0) + debiumBonuses.allStatBonus;
  }
  blockChancePct = Math.min(48, Math.round(blockChancePct + debiumBonuses.blockPct));

  return { atk, matk, def, moveSpeedBonus, blockChancePct, bonusStats, extraDerived, debiumBonuses };
}

export function getPetUnlockedSlotCount(level: number): number {
  const lv = Math.max(1, Math.floor(level || 1));
  return PET_SKILL_UNLOCK_LEVELS.filter((reqLv) => lv >= reqLv).length;
}

export function rollRandomDistinctPetSkill(
  existingSkills: number[],
  rng: () => number = Math.random,
): number {
  const used = new Set(existingSkills);
  const available = LEARNABLE_PET_SKILLS.filter((s) => !used.has(s.id));
  const pool = available.length > 0 ? available : LEARNABLE_PET_SKILLS;
  const r = Math.max(0, Math.min(0.999999, rng()));
  return pool[Math.floor(r * pool.length)].id;
}

export function ensurePetSkillsForLevel(
  pet: ActivePetState,
  rng: () => number = Math.random,
): number[] {
  if (!Array.isArray(pet.skills)) {
    pet.skills = [];
  }
  const targetSlots = getPetUnlockedSlotCount(pet.level || 1);
  const newlyLearned: number[] = [];
  while (pet.skills.length < targetSlots) {
    const picked = rollRandomDistinctPetSkill(pet.skills, rng);
    pet.skills.push(picked);
    newlyLearned.push(picked);
  }
  return newlyLearned;
}

export function getPetBonusSummary(
  pet?: ActivePetState | null,
  ownerLevel?: number,
): {
  atk: number;
  matk: number;
  def: number;
  maxHp: number;
  hit: number;
  flee: number;
  hpRegen: number;
  mpRegen: number;
  critPct: number;
  critDmgPct: number;
  dropRatePct: number;
  maxWeight: number;
  unlockedSkills: number;
} {
  if (!pet) {
    return {
      atk: 0,
      matk: 0,
      def: 0,
      maxHp: 0,
      hit: 0,
      flee: 0,
      hpRegen: 0,
      mpRegen: 0,
      critPct: 0,
      critDmgPct: 0,
      dropRatePct: 0,
      maxWeight: 0,
      unlockedSkills: 0,
    };
  }
  const lv = Math.max(1, Math.min(99, pet.level || 1));
  const effLv = ownerLevel != null ? Math.min(lv, Math.max(1, Math.floor(ownerLevel))) : lv;
  const unlockedSkills = getPetUnlockedSlotCount(lv);
  const skillScale = 1 + unlockedSkills * 0.25;
  const line = pet.line || 'สายสมดุล';

  let atk = Math.round((6 + effLv * 1.1) * skillScale);
  let matk = Math.round((6 + effLv * 1.1) * skillScale);
  let def = Math.round((4 + effLv * 0.6) * skillScale);
  let maxHp = Math.round((60 + effLv * 12) * skillScale);
  let hit = Math.round((4 + effLv * 0.4) * skillScale);
  let flee = Math.round((3 + effLv * 0.35) * skillScale);

  if (line.includes('กำลัง')) {
    atk = Math.round(atk * 1.45);
    maxHp = Math.round(maxHp * 1.25);
  } else if (line.includes('ปัญญา')) {
    matk = Math.round(matk * 1.45);
    hit = Math.round(hit * 1.3);
  } else if (line.includes('ว่องไว')) {
    flee = Math.round(flee * 1.6);
    hit = Math.round(hit * 1.35);
  } else {
    def = Math.round(def * 1.3);
    maxHp = Math.round(maxHp * 1.25);
  }

  let hpRegen = 0;
  let mpRegen = 0;
  let critPct = 0;
  let critDmgPct = 0;
  let dropRatePct = 0;
  let maxWeight = 0;

  const activeSkills = (pet.skills ?? []).slice(0, unlockedSkills);
  for (const sid of activeSkills) {
    if (sid === 9400) {
      atk += 5 * effLv;
      matk += 5 * effLv;
    } else if (sid === 9401) {
      hpRegen += effLv;
      mpRegen += effLv;
    } else if (sid === 9402) {
      critPct += 0.1 * effLv;
      critDmgPct += effLv;
    } else if (sid === 9403) {
      maxWeight += 250;
      dropRatePct += 0.1 * effLv;
    } else if (sid === 9500) {
      hpRegen += effLv;
      mpRegen += effLv;
      critPct += 0.1 * effLv;
      critDmgPct += effLv;
    } else if (sid === 9501) {
      atk += 5 * effLv;
      matk += 5 * effLv;
      maxWeight += 250;
      dropRatePct += 0.1 * effLv;
    } else if (sid === 9502) {
      atk += 3 * effLv;
      matk += 3 * effLv;
      def += 3 * effLv;
      critPct += 0.08 * effLv;
      dropRatePct += 0.08 * effLv;
    }
  }

  return {
    atk,
    matk,
    def,
    maxHp,
    hit,
    flee,
    hpRegen: Math.round(hpRegen),
    mpRegen: Math.round(mpRegen),
    critPct: Number(critPct.toFixed(2)),
    critDmgPct: Math.round(critDmgPct),
    dropRatePct: Number(dropRatePct.toFixed(2)),
    maxWeight,
    unlockedSkills,
  };
}

export function getActiveEventBuffForPlayer(
  player: Pick<PlayerState, 'eventState'> | null | undefined,
  activeEventId?: string | null,
  nowMs: number = Date.now(),
): AsuraEventBuffSpec {
  const ev = activeEventId ? getAsuraEventById(activeEventId) : undefined;
  const b = ev?.buff;
  const hasCampfire = Boolean(player?.eventState?.campfireBuffUntil && player.eventState.campfireBuffUntil > nowMs);
  return {
    expPct: (b?.expPct ?? 0) + (hasCampfire ? 10 : 0),
    dropPct: b?.dropPct ?? 0,
    goldPct: b?.goldPct ?? 0,
    atkPct: (b?.atkPct ?? 0) + (hasCampfire ? 5 : 0),
    matkPct: (b?.matkPct ?? 0) + (hasCampfire ? 5 : 0),
    defPct: b?.defPct ?? 0,
    maxHpPct: b?.maxHpPct ?? 0,
    moveSpeedPct: b?.moveSpeedPct ?? 0,
    critPct: b?.critPct ?? 0,
    hpRegenFlat: (b?.hpRegenFlat ?? 0) + (hasCampfire ? 25 : 0),
    mpRegenFlat: (b?.mpRegenFlat ?? 0) + (hasCampfire ? 15 : 0),
  };
}

export function calculateDerivedStats(
  baseStats: BaseStats,
  level: number,
  equipped: EquippedGear,
  classId: ClassId,
  buffActive: boolean | BuffProfileId | null = false,
  collectedSpirits: JobId[] = [],
  raceOverride?: RaceId,
  fashion?: FashionLoadout,
  activePet?: ActivePetState | null,
  mountRank = 0,
  skillLevels?: Record<string, number>,
  c3UnlockedJobs?: JobId[],
  eventBonus?: Partial<AsuraEventBuffSpec> | null,
): DerivedStats {
  const job = CLASSES[classId] ?? CLASSES.cadet;
  const race = raceOverride ?? job.race;
  const eq = getEquipmentStatTotals(equipped);
  const spirit = calculateSpiritBonuses(collectedSpirits, race);
  const petBonus = getPetBonusSummary(activePet, level);
  const passive = calculatePassiveSkillBonuses(classId, skillLevels, c3UnlockedJobs);
  const isC3Awakened = Boolean(c3UnlockedJobs?.includes(classId));
  const c3StatMult = isC3Awakened ? 1.1 : 1;
  const c3VitalMult = isC3Awakened ? 1.12 : 1;
  const c3DefMult = isC3Awakened ? 1.06 : 1;
  const mountTier = fashion?.mountId
    ? MOUNT_EVOLUTION_TIERS.find((t) => t.toRank === mountRank)
    : undefined;
  const mountMult = mountTier ? 1 + mountTier.statBonusPct / 100 : 1;

  const str = baseStats.str + eq.bonusStats.str;
  const agi = baseStats.agi + eq.bonusStats.agi;
  const vit = baseStats.vit + eq.bonusStats.vit;
  const int = baseStats.int + eq.bonusStats.int;
  const dex = baseStats.dex + eq.bonusStats.dex;
  const luk = (baseStats.luk ?? 5) + (eq.bonusStats.luk ?? 0);

  const tierBonusHp = job.tier === 'T2' ? 180 : job.tier === 'T1' ? 60 : 0;
  const tierBonusMp = job.tier === 'T2' ? 80 : job.tier === 'T1' ? 25 : 0;
  const tierBonusOffense = job.tier === 'T2' ? 20 : job.tier === 'T1' ? 8 : 0;

  const evMaxHpPct = eventBonus?.maxHpPct ?? 0;
  const evAtkPct = eventBonus?.atkPct ?? 0;
  const evMatkPct = eventBonus?.matkPct ?? 0;
  const evDefPct = eventBonus?.defPct ?? 0;
  const evMoveSpeedPct = eventBonus?.moveSpeedPct ?? 0;
  const evCritPct = eventBonus?.critPct ?? 0;
  const evHpRegen = eventBonus?.hpRegenFlat ?? 0;
  const evMpRegen = eventBonus?.mpRegenFlat ?? 0;
  const evExpPct = eventBonus?.expPct ?? 0;
  const evDropPct = eventBonus?.dropPct ?? 0;

  const maxHp = Math.round(
    (110 + level * 26 + vit * 14 + tierBonusHp + spirit.hpMax + eq.extraDerived.maxHp + petBonus.maxHp + passive.maxHpFlat) *
      mountMult *
      c3VitalMult *
      (1 + (eq.debiumBonuses.maxHpPct + evMaxHpPct) / 100),
  );
  const maxMp = Math.round(
    (50 + level * 10 + int * 9 + tierBonusMp + spirit.mpMax + eq.extraDerived.maxMp + passive.maxMpFlat) *
      c3VitalMult,
  );

  const rawAtk =
    (10 + level * 2.5 + str * 2.4 + dex * 0.7 + eq.atk + tierBonusOffense + spirit.atk + eq.extraDerived.atk + petBonus.atk) *
    (1 + (passive.atkPct + eq.debiumBonuses.atkPct + evAtkPct) / 100);
  const rawMatk =
    (10 + level * 2.5 + int * 2.8 + dex * 0.5 + eq.matk + tierBonusOffense + spirit.matk + eq.extraDerived.matk + petBonus.matk) *
    (1 + (passive.matkPct + eq.debiumBonuses.matkPct + evMatkPct) / 100);
  const rawDef =
    (4 +
      level * 1.2 +
      vit * 1.3 +
      eq.def +
      eq.debiumBonuses.defFlat +
      Math.round(spirit.def * 0.25) +
      eq.extraDerived.def +
      petBonus.def +
      passive.defFlat) *
    (1 + evDefPct / 100);
  const rawMdef =
    4 +
    level * 1.1 +
    int * 0.8 +
    vit * 0.6 +
    eq.debiumBonuses.mdefFlat +
    Math.round(spirit.mdef * 0.25) +
    eq.extraDerived.mdef +
    passive.mdefFlat;

  const activeProfile: BuffProfileId | null =
    typeof buffActive === 'string' ? buffActive : buffActive ? 'rally' : null;

  let atkBuff = 1;
  let matkBuff = 1;
  let defBuff = 1;
  let mdefBuff = 1;
  let hitBonus = 0;
  let fleeBonus = 0;
  let critBonus = 0;
  let aspdScale = 1;
  let speedScale = 1;
  let extraHpRegen = 0;
  let extraMpRegen = 0;
  let extraCastSpeedPct = 0;

  if (activeProfile === 'speed') {
    speedScale = 1.28;
    fleeBonus = 18;
  } else if (activeProfile === 'aspd') {
    aspdScale = 0.75;
    atkBuff = 1.14;
    hitBonus = 12;
  } else if (activeProfile === 'berserk') {
    atkBuff = 1.35;
    matkBuff = 1.2;
    defBuff = 0.9;
    critBonus = 0.16;
    hitBonus = 18;
  } else if (activeProfile === 'guard') {
    defBuff = 1.42;
    mdefBuff = 1.35;
    atkBuff = 1.08;
  } else if (activeProfile === 'magic_shield') {
    mdefBuff = 1.38;
    defBuff = 1.28;
    matkBuff = 1.22;
    extraMpRegen = 12;
  } else if (activeProfile === 'stealth') {
    fleeBonus = 36;
    critBonus = 0.22;
    speedScale = 1.16;
    atkBuff = 1.15;
  } else if (activeProfile === 'precision') {
    hitBonus = 45;
    atkBuff = 1.22;
    critBonus = 0.16;
  } else if (activeProfile === 'rally') {
    atkBuff = 1.22;
    matkBuff = 1.22;
    defBuff = 1.18;
    mdefBuff = 1.18;
    hitBonus = 15;
  } else if (activeProfile === 'holy_ward') {
    defBuff = 1.4;
    mdefBuff = 1.4;
    atkBuff = 1.15;
    matkBuff = 1.15;
    extraHpRegen = 18;
  } else if (activeProfile === 'fountain') {
    matkBuff = 1.18;
    atkBuff = 1.12;
    extraHpRegen = 14;
    extraMpRegen = 22;
  } else if (activeProfile === 'elemental_field') {
    matkBuff = 1.28;
    mdefBuff = 1.22;
    critBonus = 0.08;
  } else if (activeProfile === 'time_stop') {
    fleeBonus = 50;
    speedScale = 1.25;
    atkBuff = 1.2;
    matkBuff = 1.2;
    extraCastSpeedPct = 15;
  } else if (activeProfile === 'c3_overdrive') {
    atkBuff = 1.32;
    matkBuff = 1.32;
    defBuff = 1.2;
    mdefBuff = 1.2;
    aspdScale = 0.72;
    critBonus = 0.14;
    hitBonus = 25;
    extraCastSpeedPct = 22;
  }

  const atk = Math.round(rawAtk * atkBuff * mountMult * c3StatMult);
  const matk = Math.round(rawMatk * matkBuff * mountMult * c3StatMult);
  const def = Math.round(rawDef * defBuff * mountMult * c3DefMult);
  const mdef = Math.round(rawMdef * mdefBuff * mountMult * c3DefMult);

  const hit = Math.round(
    78 +
      level * 2 +
      dex * 2.2 +
      agi * 0.5 +
      spirit.hit +
      eq.extraDerived.hit +
      eq.debiumBonuses.hitFlat +
      petBonus.hit +
      passive.hitFlat +
      hitBonus,
  );
  const flee = Math.round(
    8 +
      level * 1.2 +
      agi * 1.8 +
      spirit.flee +
      eq.extraDerived.flee +
      eq.debiumBonuses.fleeFlat +
      petBonus.flee +
      passive.fleeFlat +
      fleeBonus,
  );
  // Authentic Asura forum: STR adds slight physical crit/dmg, LUK adds crit rate & crit dmg + crit resist
  const critChance = Math.min(
    0.75,
    0.05 +
      dex * 0.005 +
      agi * 0.003 +
      Math.max(0, str - 5) * 0.001 +
      Math.max(0, luk - 5) * 0.0045 +
      critBonus +
      (isC3Awakened ? 0.04 : 0) +
      (spirit.critPct + eq.extraDerived.critPct + petBonus.critPct + passive.critPct + evCritPct) / 100,
  );
  const critMultiplier =
    1.65 +
    Math.max(0, str - 5) * 0.002 +
    Math.max(0, luk - 5) * 0.005 +
    (spirit.critDmgPct + petBonus.critDmgPct + passive.critDmgPct) / 100;
  const weaponKind = getWeaponVisualKind(equipped.weapon?.itemId, classId);
  const [baseAtkDelayMs, minAtkDelayMs] =
    weaponKind === 'dagger' || weaponKind === 'knuckle'
      ? [640, 300]
      : weaponKind === 'bow' || weaponKind === 'gun' || weaponKind === 'whip'
        ? [690, 330]
        : weaponKind === 'greatsword' || weaponKind === 'axe' || weaponKind === 'spear'
          ? [800, 380]
          : [730, 350];
  const passiveAspdMult = Math.max(0.65, 1 - passive.aspdPct / 100);
  const attackCooldownMs = Math.max(
    minAtkDelayMs,
    Math.round((baseAtkDelayMs - agi * 6.5 - dex * 3.0) * aspdScale * passiveAspdMult),
  );
  // Authentic Asura Online ASPD rating capped strictly at 216
  const aspdScore = Math.min(
    216,
    Math.max(100, Math.round(128 + (800 - attackCooldownMs) * 0.176)),
  );
  const mountBonus = fashion?.mountId ? 44 + (mountTier?.speedBonus ?? 0) : 0;
  const moveSpeed = Math.min(
    480,
    Math.round((192 + agi * 1.9 + mountBonus + eq.moveSpeedBonus) * speedScale * (1 + (passive.moveSpeedPct + evMoveSpeedPct) / 100)),
  );
  const maxWeight = calculateMaxWeight(baseStats, level, activePet, 0);

  // Authentic Asura cast-speed cap at 50% (including magic crit-damage cast reduction)
  const magicCritCastBonus = Math.floor(Math.max(0, (critMultiplier - 1.65) * 100) / 10);
  const castSpeedPct = Math.min(
    50,
    Number((passive.castSpeedPct + extraCastSpeedPct + eq.debiumBonuses.castSpeedPct + magicCritCastBonus).toFixed(1)),
  );
  const critResistPct = Math.min(
    60,
    Number((Math.max(0, luk - 5) * 0.25 + eq.debiumBonuses.critResistPct).toFixed(1)),
  );
  const statusResistPct = Math.min(
    75,
    Math.round(Math.max(0, vit - 5) * 0.45 + Math.max(0, int - 5) * 0.25 + Math.max(0, luk - 5) * 0.2),
  );
  const magicDodgePct = Math.min(45, Number(eq.debiumBonuses.magicDodgePct.toFixed(1)));
  const defenseElement = getEffectiveDefenseElement(equipped);

  return {
    maxHp,
    maxMp,
    atk,
    matk,
    def,
    mdef,
    hit,
    flee,
    critChance,
    critMultiplier,
    attackCooldownMs,
    aspdScore,
    moveSpeed,
    maxWeight,
    blockChancePct: eq.blockChancePct,
    critResistPct,
    statusResistPct,
    magicDodgePct,
    hpRegenBonus: eq.extraDerived.hpRegen + eq.debiumBonuses.hpRegenFlat + petBonus.hpRegen + passive.hpRegenFlat + extraHpRegen + evHpRegen,
    mpRegenBonus: eq.extraDerived.mpRegen + eq.debiumBonuses.mpRegenFlat + petBonus.mpRegen + passive.mpRegenFlat + extraMpRegen + evMpRegen,
    expRatePct: eq.extraDerived.expRate + eq.debiumBonuses.expRatePct + evExpPct,
    dropRatePct: Number((eq.extraDerived.dropRate + eq.debiumBonuses.dropRatePct + petBonus.dropRatePct + Math.max(0, luk - 5) * 0.2 + evDropPct).toFixed(1)),
    castSpeedPct,
    defenseElement,
  };
}

export function calculateDamage(params: {
  atkPower: number;
  targetDef: number;
  attackerHit: number;
  targetFlee: number;
  critChance: number;
  critMultiplier?: number;
  skillMultiplier?: number;
  isMagic?: boolean;
  attackerElement?: string;
  targetElement?: string;
  targetCritResistPct?: number;
  targetMagicDodgePct?: number;
  rng?: () => number;
}): {
  damage: number;
  healTargetAmount: number;
  isCrit: boolean;
  isMiss: boolean;
  elementRelation: 'weak' | 'resist' | 'neutral' | 'heal';
} {
  const rng = params.rng ?? Math.random;
  const mult = params.skillMultiplier ?? 1;
  const elem = getElementMultiplier(params.attackerElement, params.targetElement);

  // Magic spells never physically miss, though high magicDodgePct can graze/evade
  if (!params.isMagic) {
    // Authentic Asura Hit vs Flee floor/ceiling (15%..95%)
    const hitProb = Math.max(0.15, Math.min(0.95, 0.86 + (params.attackerHit - params.targetFlee) * 0.0055));
    if (rng() > hitProb) {
      return { damage: 0, healTargetAmount: 0, isCrit: false, isMiss: true, elementRelation: elem.relation };
    }
  } else if (params.targetMagicDodgePct && params.targetMagicDodgePct > 0) {
    const mDodge = Math.min(0.45, params.targetMagicDodgePct / 100);
    if (rng() < mDodge) {
      return { damage: 0, healTargetAmount: 0, isCrit: false, isMiss: true, elementRelation: elem.relation };
    }
  }

  // Same-element natural attack (Fire->Fire, Water->Water, Earth->Earth, Wind->Wind) heals target!
  if (elem.relation === 'heal') {
    const healBase = Math.max(8, params.atkPower * mult * Math.abs(elem.multiplier));
    return {
      damage: 0,
      healTargetAmount: Math.max(1, Math.round(healBase)),
      isCrit: false,
      isMiss: false,
      elementRelation: 'heal',
    };
  }

  const effectiveCritChance = Math.max(0, params.critChance - (params.targetCritResistPct ?? 0) / 100);
  const isCrit = rng() < effectiveCritChance;
  const variance = 0.92 + rng() * 0.16;
  // Authentic Asura forum: Crits pierce 50% of DEF, and V3 Flee interlock softens crit if target Flee > Hit
  const baseTargetDef = params.isMagic ? params.targetDef * 0.55 : params.targetDef;
  const effectiveDef = isCrit ? baseTargetDef * 0.5 : baseTargetDef;
  const baseDamage = Math.max(4, params.atkPower * mult - effectiveDef * 0.72);
  let critScale = params.critMultiplier ?? 1.65;
  if (isCrit && params.targetFlee > params.attackerHit) {
    const fleeGap = Math.min(0.25, (params.targetFlee - params.attackerHit) * 0.0025);
    critScale = Math.max(1.25, critScale * (1 - fleeGap));
  }
  const finalDamage = Math.max(1, Math.round(baseDamage * elem.multiplier * variance * (isCrit ? critScale : 1)));

  return {
    damage: finalDamage,
    healTargetAmount: 0,
    isCrit,
    isMiss: false,
    elementRelation: elem.relation,
  };
}

export function applyExpAndLevelUp(
  player: Pick<
    PlayerState,
    | 'level'
    | 'exp'
    | 'expToNext'
    | 'statPoints'
    | 'skillPoints'
    | 'baseStats'
    | 'equipped'
    | 'classId'
    | 'race'
    | 'collectedSpirits'
    | 'fashion'
    | 'activePet'
    | 'mountRank'
    | 'rebirthCount'
    | 'hp'
    | 'mp'
    | 'maxHp'
    | 'maxMp'
  > & { skillLevels?: Record<string, number>; c3UnlockedJobs?: JobId[] },
  gainedExp: number,
): { leveledUp: boolean; levelsGained: number } {
  const rebPenalty = Math.max(0.5, 1 - ((player.rebirthCount ?? 0) * CHARACTER_REBIRTH_EXP_PENALTY_PCT) / 100);
  const rawGain = Math.max(0, Math.floor(gainedExp));
  const adjustedGain = rawGain > 0 ? Math.max(1, Math.floor(rawGain * rebPenalty)) : 0;
  player.exp += adjustedGain;
  let levelsGained = 0;

  while (player.exp >= player.expToNext && player.level < 99) {
    player.exp -= player.expToNext;
    player.level += 1;
    player.statPoints += 5;
    player.skillPoints = (player.skillPoints ?? 0) + 1;
    player.expToNext = expRequiredForLevel(player.level);
    levelsGained += 1;
  }

  const derived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    player.classId,
    false,
    player.collectedSpirits,
    player.race,
    player.fashion,
    player.activePet,
    player.mountRank ?? 0,
    player.skillLevels,
    player.c3UnlockedJobs,
  );
  player.maxHp = derived.maxHp;
  player.maxMp = derived.maxMp;

  if (levelsGained > 0) {
    player.hp = player.maxHp;
    player.mp = player.maxMp;
  }

  return { leveledUp: levelsGained > 0, levelsGained };
}

export function getUpgradeSuccessRate(currentPlus: number): number {
  const tier = DEBIUM_UPGRADE_TABLE.find((t) => t.fromPlus === currentPlus);
  return tier ? tier.successRatePct / 100 : 0;
}

export function getDebiumRankName(plusLevel: number): string {
  if (plusLevel <= 0) return 'ธรรมดา';
  const tier = DEBIUM_UPGRADE_TABLE.find((t) => t.toPlus === plusLevel);
  return tier?.rank ?? 'เทพ';
}

export function getDebiumUpgradeCost(currentPlus: number): {
  stones: number;
  gold: number;
  amberInsurance: string;
  rank: string;
} {
  const tier = DEBIUM_UPGRADE_TABLE.find((t) => t.fromPlus === currentPlus);
  return {
    stones: tier?.stonesRequired ?? 1,
    gold: tier?.billaCost ?? 50,
    amberInsurance: tier?.amberInsurance ?? '—',
    rank: tier?.rank ?? 'เทพ',
  };
}

export function getDebiumAmberCount(currentPlus: number): number {
  const tier = DEBIUM_UPGRADE_TABLE.find((t) => t.fromPlus === currentPlus);
  if (!tier) return 0;
  const match = /\d+/.exec(tier.amberInsurance);
  return match ? Number(match[0]) : 0;
}

export function attemptUpgrade(
  currentPlus: number,
  rng: () => number = Math.random,
  useAmber = false,
  bonusRatePct = 0,
  protectSaveRatePct = 0,
): { success: boolean; newPlus: number; savedByProtect: boolean } {
  if (currentPlus >= 16) {
    return { success: false, newPlus: 16, savedByProtect: false };
  }
  const rate = Math.min(1, getUpgradeSuccessRate(currentPlus) + Math.max(0, bonusRatePct) / 100);
  const success = rng() <= rate;
  if (success) {
    return {
      success: true,
      newPlus: currentPlus + 1,
      savedByProtect: false,
    };
  }
  const savedByProtect = useAmber || (protectSaveRatePct > 0 && rng() * 100 <= protectSaveRatePct);
  return {
    success: false,
    newPlus: savedByProtect ? currentPlus : Math.max(0, currentPlus - 1),
    savedByProtect,
  };
}

export function createDefaultProfessions(): Record<number, ProfessionProgress> {
  const result: Record<number, ProfessionProgress> = {};
  for (const p of ASURA_PROFESSIONS) {
    result[p.id] = { level: 1, exp: 0 };
  }
  return result;
}

export function professionExpRequired(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return Math.round(25 * lv * lv + 35 * lv);
}

export function applyProfessionExp(
  prog: ProfessionProgress,
  gainedExp: number,
  maxLevel: number,
): { leveledUp: boolean; newLevel: number } {
  let leveledUp = false;
  prog.exp += Math.max(0, Math.floor(gainedExp));
  while (prog.level < maxLevel) {
    const need = professionExpRequired(prog.level);
    if (prog.exp < need) break;
    prog.exp -= need;
    prog.level += 1;
    leveledUp = true;
  }
  if (prog.level >= maxLevel) {
    prog.exp = 0;
  }
  return { leveledUp, newLevel: prog.level };
}

export function getGatherItemsForNode(profId: number, tierLevel: number): string[] {
  const matches: string[] = [];
  for (const [key, sources] of Object.entries(ASURA_GATHER_TABLE)) {
    if (sources.some((s) => s.profId === profId && s.reqLevel <= tierLevel)) {
      matches.push(`wiki_${key}`);
    }
  }
  return matches;
}

export function petExpRequired(level: number): number {
  const lv = Math.max(1, Math.floor(level));
  return Math.round(60 * lv * lv + 80 * lv);
}

export function applyPetExp(
  pet: ActivePetState,
  gainedExp: number,
  rng: () => number = Math.random,
): { leveledUp: boolean; newLevel: number; newlyLearnedSkills: number[] } {
  let leveledUp = false;
  pet.exp += Math.max(0, Math.floor(gainedExp));
  while (pet.level < 99) {
    const need = petExpRequired(pet.level);
    if (pet.exp < need) break;
    pet.exp -= need;
    pet.level += 1;
    leveledUp = true;
  }
  const newlyLearnedSkills = ensurePetSkillsForLevel(pet, rng);
  return { leveledUp, newLevel: pet.level, newlyLearnedSkills };
}

export function attemptGearEnhance(
  currentTier: number,
  currentStep: number,
  rng: () => number = Math.random,
): { success: boolean; newTier: number; newStep: number; promoted: boolean } {
  if (currentTier >= 4 && currentStep >= 9) {
    return { success: false, newTier: 4, newStep: 9, promoted: false };
  }
  const rule = ENHANCE_TIER_RULES[Math.max(0, Math.min(4, currentTier))];
  const isPromote = currentStep >= 9;
  const ratePct = isPromote ? rule.promoteRatePct : rule.stepRatePct;
  const success = rng() * 100 <= ratePct;
  if (!success) {
    return { success: false, newTier: currentTier, newStep: currentStep, promoted: false };
  }
  if (isPromote) {
    return { success: true, newTier: Math.min(4, currentTier + 1), newStep: 0, promoted: true };
  }
  return { success: true, newTier: currentTier, newStep: Math.min(9, currentStep + 1), promoted: false };
}

const FUSION_OPTION_POOL: Array<{ stat: GearBonusOption['stat']; label: string; min: number; max: number }> = [
  { stat: 'atk', label: 'พลังโจมตีกายภาพ', min: 14, max: 36 },
  { stat: 'matk', label: 'พลังโจมตีเวท', min: 14, max: 36 },
  { stat: 'def', label: 'พลังป้องกัน', min: 10, max: 26 },
  { stat: 'mdef', label: 'ต้านทานเวท', min: 10, max: 26 },
  { stat: 'maxHp', label: 'พลังชีวิตสูงสุด', min: 180, max: 520 },
  { stat: 'maxMp', label: 'พลังเวทสูงสุด', min: 90, max: 260 },
  { stat: 'hit', label: 'ความแม่นยำ', min: 12, max: 28 },
  { stat: 'flee', label: 'อัตราหลบหลีก', min: 10, max: 24 },
  { stat: 'critPct', label: 'อัตราคริติคอล (%)', min: 2, max: 6 },
];

export function rollFusionOptions(rng: () => number = Math.random): GearBonusOption[] {
  const count = rng() < 0.35 ? 3 : 2;
  const chosen: GearBonusOption[] = [];
  const remaining = [...FUSION_OPTION_POOL];
  while (chosen.length < count && remaining.length > 0) {
    const idx = Math.min(remaining.length - 1, Math.max(0, Math.floor(rng() * remaining.length)));
    const [pick] = remaining.splice(idx, 1);
    const val = pick.min + Math.floor(rng() * (pick.max - pick.min + 1));
    chosen.push({ stat: pick.stat, label: pick.label, value: val });
  }
  return chosen;
}

export function changeFusionOptions(
  currentOpts: GearBonusOption[],
  lockedIndices: number[],
  rng: () => number = Math.random,
): GearBonusOption[] {
  const lockedSet = new Set(lockedIndices);
  const usedStats = new Set(currentOpts.filter((_, i) => lockedSet.has(i)).map((o) => o.stat));
  const pool = FUSION_OPTION_POOL.filter((p) => !usedStats.has(p.stat));

  return currentOpts.map((opt, idx) => {
    if (lockedSet.has(idx) || pool.length === 0) return { ...opt };
    const pickIdx = Math.min(pool.length - 1, Math.max(0, Math.floor(rng() * pool.length)));
    const [pick] = pool.splice(pickIdx, 1);
    const val = pick.min + Math.floor(rng() * (pick.max - pick.min + 1));
    return { stat: pick.stat, label: pick.label, value: val };
  });
}

export function upgradeFusionValues(
  currentOpts: GearBonusOption[],
  useAmber = false,
  rng: () => number = Math.random,
): { success: boolean; cleared: boolean; options: GearBonusOption[] } {
  const success = rng() < 0.68;
  if (!success) {
    if (useAmber) {
      return { success: false, cleared: false, options: currentOpts.map((o) => ({ ...o })) };
    }
    return { success: false, cleared: true, options: [] };
  }
  const boosted = currentOpts.map((opt) => {
    const delta = Math.max(1, Math.round(opt.value * (0.15 + rng() * 0.15)));
    return { ...opt, value: opt.value + delta };
  });
  return { success: true, cleared: false, options: boosted };
}

const SNACK_POWDER_GRADES: Record<number, 4 | 5 | 6> = {
  2249: 4, 2250: 5, 2251: 5, 2252: 4, 2253: 5, 2254: 4, 2255: 4, 2256: 5, 2257: 4, 2258: 4,
  2285: 6, 2286: 6, 2287: 4, 2288: 5, 2289: 5, 2290: 4, 2291: 5,
  2337: 6, 2338: 6, 2339: 4, 2342: 6, 2343: 6, 2344: 4, 2345: 5, 2347: 4, 2348: 6, 2349: 6,
  2350: 6, 2351: 5, 2352: 5, 2353: 4, 2354: 4, 2355: 5, 2356: 6, 2357: 4,
  2500: 4, 2507: 4, 2508: 5,
  2702: 6, 2703: 4, 2704: 4, 2705: 4, 2706: 5, 2707: 4, 2708: 5, 2709: 6, 2710: 6, 2711: 4,
  2712: 4, 2713: 4, 2714: 4, 2715: 4, 2716: 5, 2717: 4, 2718: 4, 2719: 5, 2720: 6, 2721: 4,
  2722: 4, 2723: 4, 2724: 4, 2725: 4, 2726: 4, 2727: 5, 2728: 5, 2729: 5, 2730: 5, 2731: 5,
  2732: 4, 2733: 5, 2734: 5, 2735: 4, 2736: 4, 2737: 5, 2738: 5, 2739: 5, 2740: 4, 2741: 5,
  2742: 4, 2743: 4, 2744: 5, 2745: 4, 2746: 5, 2747: 5, 2748: 5, 2749: 6, 2750: 4, 2751: 6,
  2752: 6, 2753: 6, 2754: 6, 2755: 5, 2756: 5, 2757: 5, 2758: 6, 2759: 6, 2760: 5, 2761: 6,
  2762: 4, 2763: 6, 2764: 6, 2765: 6, 2766: 5, 2767: 5, 2768: 6, 2769: 6, 2770: 5, 2771: 5,
  2772: 6, 2773: 5, 2774: 6, 2775: 5, 2776: 5, 2777: 5, 2778: 6, 2779: 6, 2780: 6, 2781: 6,
  2782: 6, 2783: 6, 2784: 6, 2785: 6, 2786: 6, 2787: 6, 2789: 6, 2790: 4, 2793: 6, 2795: 6,
  20122: 6, 20123: 6, 20124: 6, 20125: 6, 20126: 6, 20128: 6, 20129: 6, 20130: 6, 20131: 6, 20133: 6,
  20134: 6, 20149: 6, 20150: 6, 20151: 6, 20152: 6, 20157: 6, 20158: 6, 20159: 6, 20160: 6, 20161: 6, 20162: 6, 20176: 6, 20192: 5,
};

export function getPowderForSnackItemId(
  itemId: string,
): { powderItemId: string; grade: 'B' | 'A' | 'S'; qty: number } | null {
  if (itemId.startsWith('wiki_')) {
    const numId = Number(itemId.slice(5).split('|')[0]);
    const rawGrade = SNACK_POWDER_GRADES[numId];
    if (rawGrade === 6) return { powderItemId: 'wiki_10943', grade: 'S', qty: 1 };
    if (rawGrade === 5) return { powderItemId: 'wiki_10942', grade: 'A', qty: 2 };
    if (rawGrade === 4) return { powderItemId: 'wiki_10941', grade: 'B', qty: 2 };
  }
  const def = getItemDef(itemId);
  if (def && (def.name.includes('ขนมตะโก้') || def.name.includes('ขนมจำแลงคู่หู'))) {
    return { powderItemId: 'wiki_10941', grade: 'B', qty: 2 };
  }
  return null;
}

const TAKO_BOSS_ONLY_IDS = new Set<number>([
  2337, 2338, 2349, 2350, 2749, 2751, 2752, 2753, 2754, 2761,
  2784, 2785, 20122, 20123, 20125, 20126, 20134,
]);

export function getTakoSnackIdsByTier(tier: 'boss' | 'S' | 'A' | 'B'): string[] {
  const targetGrade = tier === 'B' ? 4 : tier === 'A' ? 5 : 6;
  const results: string[] = [];
  for (const entry of WIKI_ITEMS_FULL) {
    if (!entry.name.includes('ขนมตะโก้')) continue;
    if (tier === 'boss') {
      if (TAKO_BOSS_ONLY_IDS.has(entry.id) || entry.name.includes('(บอส')) {
        results.push(`wiki_${entry.id}`);
      }
      continue;
    }
    const g = SNACK_POWDER_GRADES[entry.id] ?? 4;
    if (g === targetGrade) {
      results.push(`wiki_${entry.id}`);
    }
  }
  return results;
}

const TAKO_MONSTER_ALIAS: Record<string, string> = {
  'บอสราชินีแห่งป่าไม้': 'ราชินีแห่งป่าไม้',
  'บอสไอซ์ซี่นางพญาน้ำแข็ง': 'ไอซ์ซี่ นางพญาน้ำแข็ง',
  'บอสอินเฟอร์นอส': 'อินเฟอร์นอส',
  'บอสราชินีแมงมุมอาราเนีย': 'ราชินีแมงมุม อาราเนีย',
  'บอสราชามังกรเกเลี่ยน': 'ราชามังกร เกเลี่ยน',
  'บอสไกเซอร์ ออกญาเขี้ยวทมิฬ': 'ไกเซอร์ ออกญาเขี้ยวทมิฬ',
  'บอสบิวโซโลมะ เฮนซุย': 'บิวโซโลมะ เฮนซุย',
  'บอสเกลซเซอร์': 'ราชามังกรน้ำแข็งผู้ดุร้าย เกลซเซอร์',
  'บอสเทอร์ทอยซ์': 'เทอร์ทอยซ์ มังกรจ้าวผลึก',
  'บอสเคออสติค': 'เคออสติค เจ้าแห่งหายนะ',
  'บอสผู้เฒ่าเห็ดหอม': 'ผู้เฒ่าเห็ดหอม',
  'บอสตะเคียนแรกรุ่น': 'ตะเคียน ธิดาแห่งป่าผู้วายชนม์',
  'บอสดรากูนนักรบปฐมวัย': 'ดรากูน จอมทัพแห่งคล๊อกโคเดี้ยน',
  'บอสแจ็คโจรสลัดน้อย': 'แจ็ค ดิ สปอย์เรอร์',
  'ร่างอวตารสี่กร': 'เพชรพญาธร (ร่างอวตารสี่กร)',
  'ดีเซปติโฟร ผู้รอการคืนชีพ': 'ดีเซปติโฟร',
  'คอร์รัปเซอร์ จุดเริ่มของการล่มสลาย': 'คอร์รัปเซอร์ เจ้าแห่งการล่มสลาย',
};

export function resolveTakoMorphTarget(
  itemId: string,
): { formName: string; imgUrl: string; grade: 'B' | 'A' | 'S' } | null {
  const def = getItemDef(itemId);
  if (!def) return null;
  if (!def.name.includes('ขนมตะโก้') && !def.name.includes('ขนมจำแลง')) return null;

  const cleanName = def.name.replace(/&#039;/g, "'");
  const match = /\(([^)]+)\)\s*$/.exec(cleanName);
  const formName = (match ? match[1] : cleanName).trim();
  const powderInfo = getPowderForSnackItemId(itemId);
  const grade = powderInfo?.grade ?? 'B';

  const aliasTarget = TAKO_MONSTER_ALIAS[formName] ?? formName.replace(/^บอส\s*/, '').trim();
  const norm = (s: string) => s.replace(/\s+/g, '').toLowerCase();
  const needle = norm(aliasTarget);
  const rawNeedle = norm(formName);

  const mon =
    WIKI_MONSTERS.find((m) => norm(m.name) === needle || norm(m.name) === rawNeedle) ??
    WIKI_MONSTERS.find((m) => norm(m.name).includes(needle) || needle.includes(norm(m.name))) ??
    WIKI_MONSTERS.find((m) => m.rank === 'บอส' && formName.includes('บอส'));

  const imgUrl = mon?.imgUrl ?? 'https://asura-wiki.online/assets/img/monsters/m_401.gif?v=5';
  return { formName, imgUrl, grade };
}

export function attemptGearRebirth(
  currentRebirth: number,
  tabletItemId: string,
  rng: () => number = Math.random,
): { success: boolean; newRebirth: number; ratePct: number } {
  if (currentRebirth >= 6) {
    return { success: false, newRebirth: 6, ratePct: 0 };
  }
  const tablet = REBIRTH_TABLET_RULES.find((t) => t.itemId === tabletItemId);
  const ratePct = tablet ? tablet.ratesPct[currentRebirth] ?? 0 : 0;
  if (ratePct <= 0) {
    return { success: false, newRebirth: currentRebirth, ratePct: 0 };
  }
  const success = rng() * 100 <= ratePct;
  return {
    success,
    newRebirth: success ? currentRebirth + 1 : currentRebirth,
    ratePct,
  };
}

export function getCharacterRebirthCheck(
  player: Pick<PlayerState, 'level' | 'gold' | 'race' | 'inventory' | 'rebirthCount'>,
  mode: 'quest' | 'billa',
): {
  ok: boolean;
  reason?: string;
  currentRebirth: number;
  nextRound: number;
  fee: number;
  missingItems: string[];
} {
  const currentRebirth = Math.max(0, Math.floor(player.rebirthCount ?? 0));
  if (currentRebirth >= CHARACTER_REBIRTH_MAX) {
    return {
      ok: false,
      reason: `ตัวละครจุติครบสูงสุด ${CHARACTER_REBIRTH_MAX} รอบแล้ว`,
      currentRebirth,
      nextRound: CHARACTER_REBIRTH_MAX,
      fee: 0,
      missingItems: [],
    };
  }
  const nextRule = CHARACTER_REBIRTH_TIERS[currentRebirth];
  const fee = mode === 'billa' ? nextRule.billaFee : nextRule.questFee;

  if (player.level < nextRule.reqLevel) {
    return {
      ok: false,
      reason: `ต้องมีเลเวล ${nextRule.reqLevel} ก่อนจึงจะจุติได้ (ปัจจุบัน Lv.${player.level})`,
      currentRebirth,
      nextRound: nextRule.round,
      fee,
      missingItems: [],
    };
  }

  const missingItems: string[] = [];
  if (mode === 'quest') {
    const countItem = (id: string) =>
      player.inventory.reduce((sum, it) => (it.itemId === id ? sum + it.quantity : sum), 0);
    for (const off of REBIRTH_OFFERINGS) {
      if (countItem(off.itemId) < 1) {
        missingItems.push(off.label);
      }
    }
    const seal = REBIRTH_RACE_SEALS[player.race];
    if (seal && countItem(seal.itemId) < 1) {
      missingItems.push(seal.label);
    }
    if (missingItems.length > 0) {
      return {
        ok: false,
        reason: `ยังขาดเครื่องบูชาแห่งเทพ: ${missingItems.slice(0, 3).join(', ')}${missingItems.length > 3 ? ` และอีก ${missingItems.length - 3} ชิ้น` : ''}`,
        currentRebirth,
        nextRound: nextRule.round,
        fee,
        missingItems,
      };
    }
  }

  if (player.gold < fee) {
    return {
      ok: false,
      reason: `ต้องใช้เงิน ${fee.toLocaleString()} G สำหรับค่าธรรมเนียมจุติรอบที่ ${nextRule.round}`,
      currentRebirth,
      nextRound: nextRule.round,
      fee,
      missingItems,
    };
  }

  return {
    ok: true,
    currentRebirth,
    nextRound: nextRule.round,
    fee,
    missingItems: [],
  };
}

export function executeCharacterRebirth(
  player: PlayerState,
  mode: 'quest' | 'billa',
): {
  ok: boolean;
  reason?: string;
  newRebirth: number;
  bonusPointsAdded: number;
  totalBonusPoints: number;
} {
  const check = getCharacterRebirthCheck(player, mode);
  if (!check.ok) {
    return {
      ok: false,
      reason: check.reason,
      newRebirth: check.currentRebirth,
      bonusPointsAdded: 0,
      totalBonusPoints: player.rebirthBonusPoints ?? check.currentRebirth * CHARACTER_REBIRTH_BONUS_PER_ROUND,
    };
  }

  player.gold -= check.fee;

  if (mode === 'quest') {
    const consumeOne = (itemId: string) => {
      for (let i = player.inventory.length - 1; i >= 0; i -= 1) {
        if (player.inventory[i].itemId !== itemId) continue;
        player.inventory[i].quantity -= 1;
        if (player.inventory[i].quantity <= 0) {
          player.inventory.splice(i, 1);
        }
        return;
      }
    };
    for (const off of REBIRTH_OFFERINGS) consumeOne(off.itemId);
    const seal = REBIRTH_RACE_SEALS[player.race];
    if (seal) consumeOne(seal.itemId);
  }

  const nextRebirth = check.nextRound;
  player.rebirthCount = nextRebirth;
  player.rebirthBonusPoints = nextRebirth * CHARACTER_REBIRTH_BONUS_PER_ROUND;

  const starterClass: JobId = player.race === 'asura' ? 'apprentice' : 'cadet';
  const starterDef = CLASSES[starterClass];
  player.classId = starterClass;
  player.level = 1;
  player.exp = 0;
  player.expToNext = expRequiredForLevel(1);
  player.baseStats = { ...starterDef.baseStats, luk: starterDef.baseStats.luk ?? 5 };
  player.statPoints = 3 + player.rebirthBonusPoints;
  player.skillCooldowns = {};

  // Unequip weapon or shield if starter job cannot wield it (keeping inventory safe)
  for (const checkSlot of ['weapon', 'shield'] as const) {
    const slotted = player.equipped[checkSlot];
    if (!slotted) continue;
    const eqDef = getItemDef(slotted.itemId);
    if (eqDef && !canEquipItemForJob(eqDef, starterClass, nextRebirth) && player.inventory.length < 80) {
      player.inventory.push(slotted);
      player.equipped[checkSlot] = null;
    }
  }

  const derived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    player.classId,
    false,
    player.collectedSpirits,
    player.race,
    player.fashion,
    player.activePet,
    player.mountRank ?? 0,
    player.skillLevels,
    player.c3UnlockedJobs,
  );
  player.maxHp = derived.maxHp;
  player.maxMp = derived.maxMp;
  player.hp = player.maxHp;
  player.mp = player.maxMp;

  return {
    ok: true,
    newRebirth: nextRebirth,
    bonusPointsAdded: CHARACTER_REBIRTH_BONUS_PER_ROUND,
    totalBonusPoints: player.rebirthBonusPoints,
  };
}

export function createStarterPlayer(
  id: string,
  name: string,
  classId: ClassId = 'cadet',
  fashionOverride?: Partial<FashionLoadout>,
): PlayerState {
  const cls = CLASSES[classId] ?? CLASSES.cadet;
  const baseStats: BaseStats = { ...cls.baseStats, luk: cls.baseStats.luk ?? 5 };
  const starterWeapon: InventoryItem = {
    uid: `${id}_wp_start`,
    itemId: cls.starterWeaponId,
    quantity: 1,
    plusLevel: 0,
  };
  const reqAmmoKind = getRequiredAmmoKind(cls.starterWeaponId);
  const starterAmmoId =
    reqAmmoKind === 'arrow'
      ? 'wiki_50590'
      : reqAmmoKind === 'bolt'
        ? 'wiki_50594'
        : reqAmmoKind === 'rifle_bullet'
          ? 'wiki_50990'
          : reqAmmoKind === 'pistol_bullet'
            ? 'wiki_50992'
            : null;
  const equipped: EquippedGear = {
    ...createEmptyEquippedGear(),
    weapon: starterWeapon,
    ammo: starterAmmoId
      ? {
          uid: `${id}_ammo_start`,
          itemId: starterAmmoId,
          quantity: 200,
          plusLevel: 0,
        }
      : null,
  };
  const fashion = createDefaultFashion(fashionOverride);
  const unlockedJobs: JobId[] = [cls.id];
  if (cls.tier === 'T1') {
    unlockedJobs.unshift(cls.race === 'human' ? 'cadet' : 'apprentice');
  } else if (cls.tier === 'T2') {
    unlockedJobs.unshift(cls.race === 'human' ? 'cadet' : 'apprentice', ...cls.requiredJobs);
  }

  const professions = createDefaultProfessions();
  const derived = calculateDerivedStats(baseStats, 1, equipped, cls.id, false, [], cls.race, fashion);
  const town = MAPS.town;

  return {
    id,
    name: name.trim() || 'นักผจญภัย',
    race: cls.race,
    classId: cls.id,
    unlockedJobs: [...new Set(unlockedJobs)],
    c3UnlockedJobs: [],
    c3DyeByJob: {},
    collectedSpirits: [],
    fashion,
    ownedFashionKeys: [],
    mapId: 'town',
    x: town.spawnX,
    y: town.spawnY,
    dirX: 0,
    dirY: 1,
    level: 1,
    exp: 0,
    expToNext: expRequiredForLevel(1),
    hp: derived.maxHp,
    maxHp: derived.maxHp,
    mp: derived.maxMp,
    maxMp: derived.maxMp,
    gold: 800,
    cashGems: 300,
    statPoints: 3,
    skillPoints: 2,
    skillLevels: {},
    hotbarBindings: createDefaultHotbar(cls.id),
    hotbarBindingsPage2: createDefaultHotbarPage2(cls.id),
    title: 'นักผจญภัยฝึกหัด',
    unlockedTitles: ['นักผจญภัยฝึกหัด', 'ผู้พิทักษ์เซาท์เทิร์นฟอร์ท'],
    guildId: null,
    guildName: null,
    partyId: null,
    isGm: false,
    baseStats,
    equipped,
    inventory: [
      { uid: `${id}_pot_hp`, itemId: 'pot_hp_small', quantity: 6, plusLevel: 0 },
      { uid: `${id}_pot_mp`, itemId: 'pot_mp_small', quantity: 4, plusLevel: 0 },
      { uid: `${id}_scroll`, itemId: 'scroll_town', quantity: 2, plusLevel: 0 },
      { uid: `${id}_stone`, itemId: 'stone_upgrade', quantity: 3, plusLevel: 0 },
      { uid: `${id}_amber`, itemId: 'amber_insurance', quantity: 3, plusLevel: 0 },
      { uid: `${id}_alex`, itemId: 'wiki_2210', quantity: 5, plusLevel: 0 },
      { uid: `${id}_ether`, itemId: 'wiki_2456', quantity: 2, plusLevel: 0 },
    ],
    quests: [],
    killsTotal: 0,
    skillCooldowns: {},
    buffUntil: 0,
    lastAttackAt: 0,
    lastHurtAt: 0,
    lastCastAt: 0,
    isMoving: false,
    activeElement: 'ปกติ',
    professions,
    activePet: null,
    mountRank: 0,
    rebirthCount: 0,
    rebirthBonusPoints: 0,
  };
}

export function resolveMapPosition(
  mapId: MapId,
  x: number,
  y: number,
  radius = 18,
  prevX?: number,
  prevY?: number,
): { x: number; y: number } {
  const map = MAPS[mapId];
  if (!map) return { x, y };
  let nx = Math.max(radius + 16, Math.min(map.width - radius - 16, x));
  let ny = Math.max(radius + 16, Math.min(map.height - radius - 16, y));

  for (const obs of map.obstacles) {
    const closestX = Math.max(obs.x, Math.min(nx, obs.x + obs.w));
    const closestY = Math.max(obs.y, Math.min(ny, obs.y + obs.h));
    const dx = nx - closestX;
    const dy = ny - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        const push = radius - dist;
        nx += (dx / dist) * push;
        ny += (dy / dist) * push;
      } else {
        const leftPen = nx - obs.x;
        const rightPen = obs.x + obs.w - nx;
        const topPen = ny - obs.y;
        const bottomPen = obs.y + obs.h - ny;
        const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
        if (minPen === leftPen) nx = obs.x - radius;
        else if (minPen === rightPen) nx = obs.x + obs.w + radius;
        else if (minPen === topPen) ny = obs.y - radius;
        else ny = obs.y + obs.h + radius;
      }
    }
  }

  nx = Math.max(radius + 16, Math.min(map.width - radius - 16, nx));
  ny = Math.max(radius + 16, Math.min(map.height - radius - 16, ny));

  const slid = resolveGridMovement(mapId, nx, ny, radius, map.width, map.height, prevX, prevY);
  return {
    x: Math.max(radius + 16, Math.min(map.width - radius - 16, slid.x)),
    y: Math.max(radius + 16, Math.min(map.height - radius - 16, slid.y)),
  };
}
