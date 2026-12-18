export type RaceId = 'human' | 'asura';

export type JobTier = 'T0' | 'T1' | 'T2';

export type GenderId = 'm' | 'f';

export type JobId =
  | 'cadet'
  | 'fighter'
  | 'ranger'
  | 'caster'
  | 'berserker'
  | 'paladin'
  | 'blademaster'
  | 'assassin'
  | 'sharpshooter'
  | 'treasurehunter'
  | 'wizard'
  | 'cleric'
  | 'warlock'
  | 'centurion'
  | 'apprentice'
  | 'warrior'
  | 'magician'
  | 'warlord'
  | 'champion'
  | 'oracle'
  | 'necrolyte'
  | 'shaman';

export type ClassId = JobId;

export type CoreMapId =
  | 'town'
  | 'meadow'
  | 'forest'
  | 'ruins'
  | 'snowfield'
  | 'volcano'
  | 'boss_sanctum';

export type MapId = string;

export type StatKey = 'str' | 'agi' | 'vit' | 'int' | 'dex' | 'luk';

export type WeaponElement =
  | 'ปกติ'
  | 'ธาตุไฟ'
  | 'ธาตุน้ำ'
  | 'ธาตุดิน'
  | 'ธาตุลม'
  | 'ธาตุแสง'
  | 'ธาตุมืด'
  | 'ไร้ธาตุ';

export interface BaseStats {
  str: number;
  agi: number;
  vit: number;
  int: number;
  dex: number;
  luk?: number;
}

export interface SpiritBonus {
  hpMax: number;
  mpMax: number;
  atk: number;
  matk: number;
  hit: number;
  flee: number;
  critPct: number;
  critDmgPct: number;
  def: number;
  mdef: number;
}

export type DebiumColorId = 'red' | 'purple' | 'blue' | 'green' | 'yellow' | 'orange' | 'rainbow';

export type GemSlotType = 'attack' | 'defense' | 'support' | 'special';

export interface DerivedStats {
  maxHp: number;
  maxMp: number;
  atk: number;
  matk: number;
  def: number;
  mdef: number;
  hit: number;
  flee: number;
  critChance: number; // 0..1
  critMultiplier: number; // 1.65+
  attackCooldownMs: number;
  aspdScore?: number; // Asura ASPD rating capped at 216
  moveSpeed: number; // px/sec
  maxWeight?: number;
  blockChancePct?: number;
  critResistPct?: number;
  statusResistPct?: number;
  magicDodgePct?: number;
  hpRegenBonus?: number;
  mpRegenBonus?: number;
  expRatePct?: number;
  dropRatePct?: number;
  castSpeedPct?: number; // Capped at 50% per Asura Online
  defenseElement?: WeaponElement;
}

export type WeaponVisualKind =
  | 'sword'
  | 'greatsword'
  | 'axe'
  | 'spear'
  | 'dagger'
  | 'bow'
  | 'gun'
  | 'staff'
  | 'orb'
  | 'knuckle'
  | 'mace'
  | 'whip';

export type BuffProfileId =
  | 'speed'
  | 'aspd'
  | 'berserk'
  | 'guard'
  | 'magic_shield'
  | 'stealth'
  | 'precision'
  | 'rally'
  | 'holy_ward'
  | 'fountain'
  | 'elemental_field'
  | 'time_stop'
  | 'c3_overdrive';

export type SkillVfxStyle =
  | 'slash'
  | 'axe_cleave'
  | 'dagger_flurry'
  | 'cross_slash'
  | 'whirlwind'
  | 'whip_lash'
  | 'mace_smite'
  | 'spear_thrust'
  | 'punch_combo'
  | 'dash_strike'
  | 'arrow_shot'
  | 'bullet_shot'
  | 'arrow_rain'
  | 'shuriken_storm'
  | 'rock_throw'
  | 'magic_bolt'
  | 'magic_arrow'
  | 'fire_pillar'
  | 'meteor'
  | 'ice_frost'
  | 'lightning'
  | 'earth_quake'
  | 'holy_beam'
  | 'holy_cross'
  | 'sun_flare'
  | 'dark_void'
  | 'dark_rain'
  | 'poison_smoke'
  | 'coin_toss'
  | 'spirit_nova'
  | 'buff_speed'
  | 'buff_aspd'
  | 'buff_berserk'
  | 'buff_guard'
  | 'buff_magic_shield'
  | 'buff_stealth'
  | 'buff_precision'
  | 'buff_rally'
  | 'buff_holy'
  | 'buff_fountain'
  | 'heal_light';

export type StatusAilmentKind =
  | 'stun'
  | 'freeze'
  | 'poison'
  | 'bleed'
  | 'burn'
  | 'slow'
  | 'curse_mark';

export type SkillSpecialMechanic =
  | 'stealth'
  | 'time_stop_invuln'
  | 'trap_hold'
  | 'curse_detonate'
  | 'armor_pierce'
  | 'revive_ally'
  | 'blood_sacrifice';

export interface SkillStatusEffect {
  kind: StatusAilmentKind;
  chance: number; // 0..1
  durationMs: number;
  potency?: number; // DoT damage scale or slow%
}

export interface SkillDef {
  id: string;
  wikiId?: number;
  slotIndex: number; // 0..11
  name: string;
  nameEn: string;
  description: string;
  mpCost: number;
  cooldownMs: number;
  castTimeMs?: number;
  range: number;
  aoeRadius: number; // 0 = single target
  multiplier: number; // damage or heal scale
  isMagic: boolean;
  kind: 'damage' | 'heal' | 'buff' | 'dash';
  color: string;
  isSpiritSkill?: boolean;
  isC3?: boolean;
  c3Order?: 1 | 2 | 3;
  prereqSkillId?: string;
  prereqLevel?: number;
  vfxStyle?: SkillVfxStyle;
  asuraEffectName?: string;
  buffProfile?: BuffProfileId;
  hitCount?: number;
  drainHpPct?: number;
  drainMpPct?: number;
  durationMs?: number;
  element?: WeaponElement;
  applyStatus?: SkillStatusEffect;
  specialMechanic?: SkillSpecialMechanic;
}

export interface PassiveSkillBonus {
  atkPct?: number;
  matkPct?: number;
  defFlat?: number;
  mdefFlat?: number;
  maxHpFlat?: number;
  maxMpFlat?: number;
  hitFlat?: number;
  fleeFlat?: number;
  critPct?: number;
  critDmgPct?: number;
  aspdPct?: number;
  castSpeedPct?: number;
  moveSpeedPct?: number;
  hpRegenFlat?: number;
  mpRegenFlat?: number;
}

export interface PassiveSkillDef {
  id: string;
  wikiId?: number;
  name: string;
  description: string;
  maxLevel: number;
  prereqSkillId?: string;
  prereqLevel?: number;
  isC3?: boolean;
  perLevelBonus: PassiveSkillBonus;
}

export interface CastingState {
  skillId: string;
  skillName: string;
  startedAt: number;
  completesAt: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetMonsterUid?: string;
  color: string;
}

export interface MonsterStatusInstance {
  kind: StatusAilmentKind;
  until: number;
  potency: number;
  sourcePlayerId?: string;
  nextTickAt?: number;
}

export interface WikiSkillEntry {
  id: string;
  name: string;
  meta: string;
  description: string;
}

export interface JobDef {
  id: JobId;
  race: RaceId;
  tier: JobTier;
  minLevel: number;
  requiredJobs: JobId[];
  name: string;
  nameEn: string;
  title: string;
  roleSummary: string;
  weapons: string[];
  portraitUrl: string;
  accentColor: string;
  cloakColor: string;
  baseStats: BaseStats;
  attackRange: number;
  isMagicBasic: boolean;
  starterWeaponId: string;
  emblemUrl?: string;
  portraitWikiUrl?: string;
  spiritName: string;
  spiritSkillName: string | null;
  spiritBonus: SpiritBonus;
  skills: SkillDef[];
  wikiSkills: WikiSkillEntry[];
}

export type ClassDef = JobDef;

export type ItemCategory = 'consumable' | 'weapon' | 'armor' | 'accessory' | 'ammo' | 'material' | 'scroll';

export type AmmoKind = 'arrow' | 'bolt' | 'pistol_bullet' | 'rifle_bullet' | 'shuriken';

export type EquipSlot =
  | 'weapon'
  | 'shield'
  | 'helmet'
  | 'armor'
  | 'cloak'
  | 'shoes'
  | 'mask'
  | 'accessory'
  | 'accessory2'
  | 'ammo';

export type WeaponArchetype = 'melee' | 'ranged' | 'magic' | 'hybrid';

export interface ItemDef {
  id: string;
  wikiId?: number;
  name: string;
  category: ItemCategory;
  equipSlot?: EquipSlot;
  weaponArchetype?: WeaponArchetype;
  allowedClasses?: JobId[];
  description: string;
  buyPrice: number;
  sellPrice: number;
  weight?: number;
  isTwoHanded?: boolean;
  ammoKind?: AmmoKind;
  requiredAmmoKind?: AmmoKind;
  element?: WeaponElement;
  blockChancePct?: number;
  moveSpeedBonus?: number;
  hpRestore?: number;
  mpRestore?: number;
  buffDurationMs?: number;
  isMysteryBox?: boolean;
  isAmmoPack?: boolean;
  boxMinLevel?: number;
  boxMaxLevel?: number;
  warpMapId?: MapId;
  petId?: number;
  fashionCategory?: FashionCategory;
  fashionId?: number | string;
  minLevel?: number;
  requiredRebirth?: number;
  atkBonus?: number;
  matkBonus?: number;
  defBonus?: number;
  statBonuses?: Partial<BaseStats>;
  color: string;
}

export interface GearBonusOption {
  stat:
    | 'atk'
    | 'matk'
    | 'def'
    | 'mdef'
    | 'maxHp'
    | 'maxMp'
    | 'hit'
    | 'flee'
    | 'critPct'
    | 'hpRegen'
    | 'mpRegen'
    | 'expRate'
    | 'dropRate';
  label: string;
  value: number;
}

export interface SocketedGem {
  type: GemSlotType;
  rank: 1 | 2 | 3;
  stat: GearBonusOption['stat'];
  label: string;
  value: number;
}

export interface WrappedGiftPayload {
  itemId: string;
  plusLevel: number;
  debiumColor?: DebiumColorId;
  enhanceTier?: number;
  enhanceStep?: number;
  rebirthLevel?: number;
  fusionOptions?: GearBonusOption[];
  gemSlotType?: GemSlotType;
  gemSlotLevel?: number;
  socketedGem?: SocketedGem | null;
  wrappedBy?: string;
  message?: string;
}

export interface InventoryItem {
  uid: string;
  itemId: string;
  quantity: number;
  plusLevel: number; // 0..16 for equipment
  debiumColor?: DebiumColorId;
  enhanceTier?: number; // 0..4
  enhanceStep?: number; // 0..9
  rebirthLevel?: number; // 0..6
  fusionOptions?: GearBonusOption[];
  gemSlotType?: GemSlotType;
  gemSlotLevel?: number; // 1..3
  socketedGem?: SocketedGem | null;
  wrappedItem?: WrappedGiftPayload;
}

export interface EquippedGear {
  weapon: InventoryItem | null;
  shield?: InventoryItem | null;
  helmet?: InventoryItem | null;
  armor: InventoryItem | null;
  cloak?: InventoryItem | null;
  shoes?: InventoryItem | null;
  mask?: InventoryItem | null;
  accessory: InventoryItem | null;
  accessory2?: InventoryItem | null;
  ammo?: InventoryItem | null;
}

export type FashionCategory = 'costume' | 'helmet' | 'mask' | 'wing' | 'mount' | 'aura';

export interface FashionItemDef {
  id: number | string;
  category: FashionCategory;
  name: string;
  spec: string;
  price: number;
  primaryColor: string;
  secondaryColor: string;
  motif: string;
  imgUrl?: string;
  forms?: string[];
}

export interface FashionLoadout {
  gender: GenderId;
  hairStyle: number;
  hairColor: string;
  costumeId: number | null;
  helmetId: number | null;
  maskId: number | null;
  wingId: number | null;
  mountId: number | null;
  auraId: string | null;
}

export interface QuestDef {
  id: string;
  title: string;
  giverNpcId: string;
  description: string;
  targetMonsterId: string;
  targetMonsterName: string;
  requiredCount: number;
  rewardExp: number;
  rewardGold: number;
  rewardItemId?: string;
  minLevel: number;
}

export interface QuestProgress {
  questId: string;
  kills: number;
  status: 'active' | 'completed' | 'claimed';
}

export type MonsterBehavior = 'patrol' | 'flanker' | 'charger' | 'kiter' | 'boss';

export interface MonsterDef {
  id: string;
  wikiId?: string;
  wikiImgUrl?: string;
  element?: string;
  rank?: string;
  race?: string;
  spawnMapLabel?: string;
  mvpDrops?: string[];
  name: string;
  level: number;
  maxHp: number;
  atk: number;
  def: number;
  flee: number;
  expReward: number;
  goldMin: number;
  goldMax: number;
  moveSpeed: number;
  aggroRange: number;
  attackRange: number;
  attackCooldownMs: number;
  behavior: MonsterBehavior;
  radius: number;
  color: string;
  accentColor: string;
  isBoss?: boolean;
  respawnMs: number;
  drops: Array<{ itemId: string; chance: number }>;
}

export type BuildingStyle =
  | 'castle'
  | 'wooden_house'
  | 'stone_house'
  | 'shop'
  | 'blacksmith'
  | 'storage'
  | 'gacha'
  | 'shrine'
  | 'inn'
  | 'guild_hall'
  | 'temple';

export interface MapRoadDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'stone' | 'dirt' | 'bridge' | 'carpet' | 'river';
}

export interface RectObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'wall' | 'pillar' | 'water' | 'tree' | 'rock' | 'shrine' | 'void';
  label?: string;
  buildingStyle?: BuildingStyle;
}

export interface PortalDef {
  id: string;
  x: number;
  y: number;
  radius: number;
  targetMap: MapId;
  targetX: number;
  targetY: number;
  label: string;
}

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  mapId: MapId;
  x: number;
  y: number;
  role:
    | 'quest'
    | 'shop'
    | 'blacksmith'
    | 'healer'
    | 'jobmaster'
    | 'stylist'
    | 'teleporter'
    | 'crafter'
    | 'rebirth'
    | 'exchange'
    | 'storage'
    | 'gacha'
    | 'mayor';
  greeting: string;
  color: string;
  wikiImgUrl?: string;
}

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  width: number;
  height: number;
  isSafeZone: boolean;
  recommendedLevel: string;
  groundColor: string;
  groundAccent: string;
  spawnX: number;
  spawnY: number;
  obstacles: RectObstacle[];
  roads?: MapRoadDef[];
  portals: PortalDef[];
  monsterSpawns: Array<{ monsterId: string; x: number; y: number; count: number; spread: number }>;
}

export interface ProfessionProgress {
  level: number;
  exp: number;
}

export interface ActivePetState {
  petId: number;
  name: string;
  line: string;
  imgUrl: string;
  level: number;
  exp: number;
  hunger: number; // 0..100
  skills?: number[]; // Rolled at Lv.21, Lv.41, Lv.61 (max 3 slots)
  controlMode?: 'assist' | 'passive';
  isRental?: boolean;
  rentalId?: string;
  morphName?: string;
}

export interface HotbarEntry {
  kind: 'skill' | 'item';
  refId: string;
}

export interface PartyMemberView {
  id: string;
  name: string;
  classId: JobId;
  level: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  mapId: MapId;
  online: boolean;
}

export interface PartyInfo {
  id: string;
  leaderId: string;
  members: PartyMemberView[];
}

export interface GuildMemberView {
  id: string;
  name: string;
  classId: JobId;
  level: number;
  role: 'leader' | 'officer' | 'member';
  online: boolean;
  mapId?: MapId;
}

export interface GuildInfo {
  id: string;
  name: string;
  tag: string;
  leaderId: string;
  leaderName: string;
  level: number;
  treasuryGold: number;
  notice: string;
  members: GuildMemberView[];
}

export interface TradeOfferView {
  playerId: string;
  playerName: string;
  gold: number;
  items: InventoryItem[];
  locked: boolean;
  confirmed: boolean;
}

export interface TradeSessionView {
  id: string;
  selfOffer: TradeOfferView;
  partnerOffer: TradeOfferView;
}

export interface StorageVaultView {
  items: InventoryItem[];
  gold: number;
  maxSlots: number;
}

export interface GachaRewardResult {
  itemId: string;
  itemName: string;
  rarity: 'common' | 'rare' | 'epic' | 'legend';
  quantity: number;
}

export interface SavedCharacterSummary {
  characterId: string;
  accountKey: string;
  name: string;
  race: RaceId;
  classId: JobId;
  level: number;
  mapId: MapId;
  gold: number;
  rebirthCount: number;
  guildName?: string | null;
  fashion: FashionLoadout;
  updatedAt: number;
}

export interface KeybindConfig {
  attack: string;
  interact: string;
  autoHunt: string;
  slots: string[]; // length 8 -> Keycodes for slots 1..8
}

export interface ClientSettings {
  cameraZoom: number; // 0.35 .. 2.0
  hudScale: number; // 0.85 .. 1.15
  showTouchControls: 'auto' | 'on' | 'off';
  graphicsQuality: 'high' | 'medium';
  showDamageNumbers: boolean;
  showOtherNames: boolean;
  keybinds: KeybindConfig;
}

export interface PlayerState {
  id: string;
  characterId?: string;
  accountKey?: string;
  updatedAt?: number;
  name: string;
  race: RaceId;
  classId: JobId;
  unlockedJobs: JobId[];
  collectedSpirits: JobId[];
  fashion: FashionLoadout;
  ownedFashionKeys: string[];
  mapId: MapId;
  respawnMapId?: MapId;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  level: number;
  exp: number;
  expToNext: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  gold: number;
  cashGems?: number;
  statPoints: number;
  skillPoints?: number;
  skillLevels?: Record<string, number>;
  hotbarBindings?: Array<HotbarEntry | null>;
  hotbarBindingsPage2?: Array<HotbarEntry | null>;
  c3UnlockedJobs?: JobId[];
  c3DyeByJob?: Partial<Record<JobId, number>>;
  casting?: CastingState | null;
  invulnUntil?: number;
  title?: string;
  unlockedTitles?: string[];
  guildId?: string | null;
  guildName?: string | null;
  partyId?: string | null;
  isGm?: boolean;
  baseStats: BaseStats;
  equipped: EquippedGear;
  inventory: InventoryItem[];
  quests: QuestProgress[];
  killsTotal: number;
  skillCooldowns: Record<string, number>; // timestamp ms when ready
  buffUntil: number;
  activeBuffProfile?: BuffProfileId | null;
  lastAttackAt: number;
  lastHurtAt?: number;
  lastCastAt?: number;
  isMoving: boolean;
  activeElement?: WeaponElement;
  professions?: Record<number, ProfessionProgress>;
  activePet?: ActivePetState | null;
  mountRank?: number;
  rebirthCount?: number;
  rebirthBonusPoints?: number;
  extractedFusionOptions?: GearBonusOption[];
  activeEmote?: { kind: 'emotion' | 'sticker'; id: number; expiresAt: number } | null;
  mutedUntil?: number;
  activityStats?: PlayerActivityStats;
  activeDuelId?: string | null;
  autoLootUntil?: number;
  fortuneLuckUntil?: number;
  fortuneLuckTier?: 'great' | 'good' | 'steady' | null;
  marvelBuffUntil?: number;
  marvelBuffKind?: 'exp_100' | 'drop_20' | 'hp_regen' | null;
  houseBuffUntil?: number;
  mentorFame?: number;
  mentorPrestige?: number;
  rebirthQuizPassed?: boolean;
  ailmentDebuff?: { kind: 'burn' | 'freeze' | 'poison' | 'slow'; until: number } | null;
  eventState?: PlayerEventState;
}

export interface PlayerEventState {
  dailyDateKey: string;
  dailyCheckinEventIds: string[];
  eventKillsById: Record<string, number>;
  claimedEventMissionIds: string[];
  matchCardPlaysToday: number;
  matchCardWinsTotal: number;
  lastBasicResetDateKey?: string;
  campfireBuffUntil?: number;
}

export interface ServerEventStateView {
  currentAutoFestivalId: string;
  activeEventId: string;
  activeEventName: string;
  seasonLabel: string;
  buffSummary: string;
  activeWaveMapId?: MapId;
  activeWaveAliveCount: number;
  waveSpawnedAt?: number;
}

export interface PublicPlayer {
  id: string;
  name: string;
  race: RaceId;
  classId: JobId;
  fashion: FashionLoadout;
  mapId: MapId;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  level: number;
  hp: number;
  maxHp: number;
  weaponItemId?: string;
  weaponPlus: number;
  weaponColor?: DebiumColorId;
  isMoving: boolean;
  lastSwingAt: number;
  lastHurtAt?: number;
  lastCastAt?: number;
  lastAttackVfx?: SkillVfxStyle;
  buffActive: boolean;
  buffProfile?: BuffProfileId | null;
  c3Awakened?: boolean;
  c3DyeRow?: number;
  casting?: CastingState | null;
  invulnUntil?: number;
  activePet?: { petId: number; name: string; imgUrl: string; level: number; morphName?: string } | null;
  mountRank?: number;
  rebirthCount?: number;
  title?: string;
  guildId?: string | null;
  guildName?: string | null;
  partyId?: string | null;
  isGm?: boolean;
  activeEmote?: { kind: 'emotion' | 'sticker'; id: number; expiresAt: number } | null;
}

export interface MonsterEntity {
  uid: string;
  monsterId: string;
  mapId: MapId;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnAt: number;
  targetPlayerId: string | null;
  aiState: 'idle' | 'chase' | 'windup' | 'recover';
  windupUntil: number;
  windupX: number;
  windupY: number;
  windupKind: 'charge' | 'aoe' | 'orb' | 'melee' | 'cross' | 'nova';
  windupDurationMs?: number;
  windupRadius?: number;
  windupElement?: WeaponElement;
  windupSkillName?: string;
  lastHitAt: number;
  koAt: number;
  statusEffects?: MonsterStatusInstance[];
  bossPhase?: 1 | 2 | 3;
  bossShieldHp?: number;
  bossEnragedUntil?: number;
  towerOwnerId?: string;
  towerFloor?: number;
  dungeonInstanceId?: string;
  dungeonStage?: number;
  mvpTop?: Array<{ playerName: string; damage: number }>;
}

export interface LootDrop {
  uid: string;
  mapId: MapId;
  x: number;
  y: number;
  gold: number;
  itemId?: string;
  plusLevel?: number;
  isMvp?: boolean;
  createdAt: number;
}

export interface GatheringNodeEntity {
  uid: string;
  mapId: MapId;
  profId: number; // 9002 | 9003 | 9005 | 9006 | 9007
  tierLevel: number; // 1..5
  label: string;
  x: number;
  y: number;
  alive: boolean;
  respawnAt: number;
}

export interface CombatEffectEvent {
  id: string;
  mapId: MapId;
  kind:
    | 'slash'
    | 'firestorm'
    | 'arrow_rain'
    | 'holy_nova'
    | 'heal'
    | 'buff'
    | 'dash'
    | 'projectile'
    | 'boss_slam'
    | 'level_up';
  vfxStyle?: SkillVfxStyle;
  asuraEffectName?: string;
  weaponKind?: WeaponVisualKind;
  hitCount?: number;
  dirX?: number;
  dirY?: number;
  skillName?: string;
  x: number;
  y: number;
  targetX?: number;
  targetY?: number;
  radius?: number;
  color: string;
  createdAt: number;
}

export interface FloatingTextEvent {
  id: string;
  mapId: MapId;
  x: number;
  y: number;
  text: string;
  tone:
    | 'normal'
    | 'crit'
    | 'magic'
    | 'heal'
    | 'miss'
    | 'player_hurt'
    | 'exp'
    | 'gold'
    | 'elem_weak'
    | 'elem_resist'
    | 'elem_heal';
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  channel: 'world' | 'map' | 'party' | 'guild' | 'system';
  sender: string;
  text: string;
  timestamp: number;
}

export interface BossStatusEntry {
  monsterId: string;
  name: string;
  wikiId?: string;
  wikiImgUrl?: string;
  rank: string;
  element: string;
  race?: string;
  spawnMapLabel?: string;
  level: number;
  mapId: MapId;
  mapName: string;
  alive: boolean;
  respawnRemainingMs: number;
  mvpDrops?: string[];
  currentHp?: number;
  maxHp?: number;
  bossPhase?: 1 | 2 | 3;
}

export interface PlayerActivityStats {
  dailyDateKey: string;
  dailyKills: number;
  dailyBossKills: number;
  dailyCrafts: number;
  dailyEnhances: number;
  dailyMarketTrades: number;
  dailyTowerClears: number;
  dailyPvpWins: number;
  totalBossKills: number;
  totalCrafts: number;
  totalEnhances: number;
  totalMarketSales: number;
  pvpWins: number;
  pvpLosses: number;
  honorPoints: number;
  highestTowerFloor: number;
  claimedMissionIds: string[];
  dailyDungeonClears?: number;
  totalDungeonClears?: number;
  dungeonClearedIds?: string[];
  dailyDungeonEntriesById?: Record<string, number>;
}

export type BossTelegraphShape = 'aoe' | 'charge' | 'cross' | 'nova' | 'orb';

export interface BossSkillPattern {
  id: string;
  name: string;
  shape: BossTelegraphShape;
  element: WeaponElement;
  windupMs: number;
  radius: number;
  damageMult: number;
  asuraEffectName: string;
  ailment?: 'burn' | 'freeze' | 'poison' | 'slow';
  ailmentMs?: number;
  minPhase?: 1 | 2 | 3;
  description: string;
}

export interface AsuraDungeonStageDef {
  stage: number;
  title: string;
  monsterIds: string[];
  hpScale: number;
  atkScale: number;
  isBossStage: boolean;
}

export interface AsuraDungeonDef {
  id: string;
  name: string;
  subtitle: string;
  recommendedLevel: number;
  maxLevelHint: number;
  mapId: MapId;
  dpackPreviewName?: string;
  themeColor: string;
  elementHint: WeaponElement;
  weaknessHint: string;
  bossMonsterId: string;
  bossSignatureSkills: BossSkillPattern[];
  stages: AsuraDungeonStageDef[];
  timeLimitSec: number;
  dailyLimit: number;
  rewardGold: number;
  rewardExp: number;
  rewardCashGems: number;
  rewardItems: Array<{ itemId: string; qty: number }>;
  firstClearItem?: { itemId: string; qty: number };
}

export interface DungeonRunView {
  instanceId: string;
  dungeonId: string;
  dungeonName: string;
  mapId: MapId;
  stage: number;
  totalStages: number;
  stageTitle: string;
  isBossStage: boolean;
  totalMobs: number;
  remainingMobs: number;
  startedAt: number;
  expiresAt: number;
  status: 'fighting' | 'stage_cleared' | 'dungeon_cleared' | 'failed';
  partyMemberCount: number;
  bossMob?: {
    uid: string;
    name: string;
    hp: number;
    maxHp: number;
    shieldHp: number;
    phase: 1 | 2 | 3;
    enraged: boolean;
    windupSkillName?: string;
    windupRemainingMs?: number;
  } | null;
}

export interface TowerFloorDef {
  floor: number;
  title: string;
  recommendedLevel: number;
  isBossFloor: boolean;
  timeLimitSec: number;
  monsterIds: string[];
  hpScale: number;
  atkScale: number;
  rewardGold: number;
  rewardExp: number;
  rewardCashGems: number;
  milestoneItemId?: string;
  milestoneItemQty?: number;
}

export interface TowerRunView {
  floor: number;
  title: string;
  isBossFloor: boolean;
  totalMobs: number;
  remainingMobs: number;
  startedAt: number;
  expiresAt: number;
  status: 'fighting' | 'cleared' | 'failed';
  highestCleared: number;
}

export interface PvpDuelView {
  duelId: string;
  opponentId: string;
  opponentName: string;
  opponentClassId: JobId;
  opponentLevel: number;
  opponentHp: number;
  opponentMaxHp: number;
  startedAt: number;
  countdownUntil: number;
  expiresAt: number;
}

export interface GuildSiegeDamageEntry {
  guildId: string;
  guildName: string;
  guildTag: string;
  damage: number;
}

export interface GuildSiegeStateView {
  castleName: string;
  ownerGuildId: string | null;
  ownerGuildName: string | null;
  ownerGuildTag: string | null;
  crystalHp: number;
  crystalMaxHp: number;
  crystalX: number;
  crystalY: number;
  capturedAt: number;
  shieldUntil: number;
  totalCaptures: number;
  damageByGuild: GuildSiegeDamageEntry[];
}

export interface MarketListing {
  id: string;
  sellerAccountKey: string;
  sellerCharacterId: string;
  sellerName: string;
  item: InventoryItem;
  itemName: string;
  category: ItemCategory;
  plusLevel: number;
  priceGold: number;
  listedAt: number;
  expiresAt: number;
}

export interface MailAttachment {
  gold?: number;
  cashGems?: number;
  items?: InventoryItem[];
}

export interface MailMessage {
  id: string;
  toCharacterId: string;
  toName: string;
  fromName: string;
  subject: string;
  body: string;
  attachments: MailAttachment;
  createdAt: number;
  read: boolean;
  claimed: boolean;
  kind: 'system' | 'market' | 'mvp' | 'tower' | 'siege' | 'player' | 'dungeon';
}

export interface MissionDef {
  id: string;
  scope: 'daily' | 'achievement';
  title: string;
  description: string;
  metric:
    | 'dailyKills'
    | 'dailyBossKills'
    | 'dailyCrafts'
    | 'dailyEnhances'
    | 'dailyTowerClears'
    | 'dailyPvpWins'
    | 'killsTotal'
    | 'totalBossKills'
    | 'totalCrafts'
    | 'totalEnhances'
    | 'totalMarketSales'
    | 'pvpWins'
    | 'highestTowerFloor'
    | 'level'
    | 'rebirthCount';
  target: number;
  rewardGold: number;
  rewardExp: number;
  rewardCashGems: number;
  rewardHonor?: number;
  rewardItemId?: string;
  rewardItemQty?: number;
}

export interface RankingEntry {
  rank: number;
  characterId: string;
  name: string;
  classId: JobId;
  race: RaceId;
  level: number;
  rebirthCount: number;
  guildName?: string | null;
  guildTag?: string | null;
  score: number;
  extraLabel: string;
}

export interface ServerRankingsView {
  updatedAt: number;
  byLevel: RankingEntry[];
  byTower: RankingEntry[];
  byPvp: RankingEntry[];
  byGuild: Array<{
    rank: number;
    guildId: string;
    guildName: string;
    guildTag: string;
    level: number;
    treasuryGold: number;
    memberCount: number;
    siegeCaptures: number;
    isCastleOwner: boolean;
  }>;
}

export interface GmPlayerOverview {
  id: string;
  name: string;
  accountKey?: string;
  level: number;
  classId: JobId;
  mapId: MapId;
  hp: number;
  maxHp: number;
  gold: number;
  cashGems: number;
  mutedUntil?: number;
  isGm?: boolean;
}

export interface WorldSnapshot {
  mapId: MapId;
  serverTime: number;
  self: PlayerState;
  players: PublicPlayer[];
  monsters: MonsterEntity[];
  loot: LootDrop[];
  gatheringNodes?: GatheringNodeEntity[];
  onlineCount: number;
  bossStatuses?: BossStatusEntry[];
  party?: PartyInfo | null;
  guild?: GuildInfo | null;
  storage?: StorageVaultView;
  trade?: TradeSessionView | null;
  gmPlayers?: GmPlayerOverview[];
  towerRun?: TowerRunView | null;
  dungeonRun?: DungeonRunView | null;
  duel?: PvpDuelView | null;
  siege?: GuildSiegeStateView;
  marketListings?: MarketListing[];
  mailbox?: MailMessage[];
  rankings?: ServerRankingsView;
  eventWorld?: ServerEventStateView;
}

export type ClientMessage =
  | {
      type: 'join';
      name: string;
      classId: JobId;
      race?: RaceId;
      fashion?: Partial<FashionLoadout>;
      starterStatAlloc?: Partial<BaseStats>;
      trialLv45?: boolean;
      savedPlayer?: Partial<PlayerState>;
      accountKey?: string;
      authToken?: string;
      characterId?: string;
    }
  | { type: 'move'; x: number; y: number; dirX: number; dirY: number; isMoving: boolean }
  | { type: 'attack'; targetMonsterUid?: string; dirX: number; dirY: number }
  | { type: 'skill'; skillId: string; targetX: number; targetY: number; targetMonsterUid?: string }
  | { type: 'pickup'; lootUid?: string }
  | { type: 'gather_node'; nodeUid: string }
  | { type: 'craft_recipe'; recipeId: number; count?: number }
  | { type: 'allocate_stat'; stat: StatKey }
  | { type: 'upgrade_skill'; skillId: string }
  | { type: 'set_hotbar'; slotIndex: number; page?: 1 | 2; entry: HotbarEntry | null }
  | { type: 'awaken_c3'; jobId: JobId }
  | { type: 'set_c3_dye'; jobId: JobId; dyeRow: number }
  | { type: 'trial_boost_c3' }
  | { type: 'set_title'; title: string }
  | { type: 'save_character' }
  | { type: 'use_item'; itemUid: string }
  | { type: 'equip_item'; itemUid: string; targetSlot?: 'accessory' | 'accessory2' }
  | { type: 'unequip_item'; slot: EquipSlot }
  | { type: 'buy_item'; itemId: string; quantity?: number }
  | { type: 'sell_item'; itemUid: string; npcId?: string }
  | {
      type: 'npc_action';
      npcId: string;
      action:
        | 'buffy_buff'
        | 'buffy_autoloot'
        | 'bind_respawn'
        | 'sell_all_materials'
        | 'fortune_element'
        | 'lulu_horoscope'
        | 'gordon_lockpick'
        | 'marvel_buff'
        | 'parvel_blessing'
        | 'clergy_cleanse'
        | 'house_blessing'
        | 'rebirth_quiz'
        | 'gift_wrap';
      param?: string;
      message?: string;
    }
  | {
      type: 'upgrade_equip';
      slot: EquipSlot;
      useAmber?: boolean;
      debiumItemId?: string;
      chanceItemId?: string;
      protectItemId?: string;
    }
  | { type: 'enhance_slot'; slot: EquipSlot }
  | {
      type: 'fuse_slot';
      slot: EquipSlot;
      action?: 'fuse' | 'change' | 'value' | 'extract' | 'imprint';
      lockedIndices?: number[];
      useAmber?: boolean;
    }
  | { type: 'reset_slot'; slot: EquipSlot; target: 'enhance' | 'refine' | 'fusion' }
  | { type: 'powder_snack'; itemUid: string; count?: number }
  | { type: 'rebirth_slot'; slot: EquipSlot; tabletItemId: string }
  | {
      type: 'gem_slot';
      slot: EquipSlot;
      action: 'drill' | 'socket' | 'upgrade_slot' | 'rank_up' | 'chaos' | 'alteration' | 'remove';
      gemType?: GemSlotType;
      rank?: 1 | 2 | 3;
      gemStatIndex?: number;
    }
  | { type: 'evolve_mount' }
  | { type: 'adopt_pet'; petId: number }
  | { type: 'rent_pet'; rentalId: string; levelTier: 15 | 40 | 65 | 90 }
  | { type: 'feed_pet'; foodItemId?: string }
  | { type: 'toggle_pet_control' }
  | { type: 'reroll_pet_skills'; slotIndex?: number }
  | { type: 'exchange_item'; offerId: string }
  | { type: 'character_rebirth'; mode: 'quest' | 'billa'; quizPassed?: boolean }
  | { type: 'quest_accept'; questId: string }
  | { type: 'quest_claim'; questId: string }
  | { type: 'heal_fountain' }
  | { type: 'portal_enter'; portalId: string }
  | { type: 'warp_map'; mapId: MapId }
  | { type: 'set_element'; element: WeaponElement }
  | { type: 'advance_job'; targetJobId: JobId }
  | { type: 'draw_spirit'; jobId: JobId }
  | { type: 'trial_boost' }
  | { type: 'equip_fashion'; fashion: Partial<FashionLoadout> }
  | { type: 'buy_fashion'; category: FashionCategory; itemId: number | string; equipNow?: boolean }
  | {
      type: 'storage_action';
      action: 'deposit_item' | 'withdraw_item' | 'deposit_gold' | 'withdraw_gold';
      itemUid?: string;
      goldAmount?: number;
    }
  | { type: 'gacha_roll'; bannerId: 'normal' | 'premium'; count?: 1 | 5 }
  | { type: 'buy_premium'; offerId: string; quantity?: number; useNow?: boolean }
  | {
      type: 'party_action';
      action: 'create' | 'invite' | 'accept' | 'decline' | 'leave' | 'kick';
      targetPlayerId?: string;
    }
  | {
      type: 'guild_action';
      action: 'create' | 'invite' | 'accept' | 'decline' | 'leave' | 'kick' | 'deposit_gold' | 'set_notice';
      name?: string;
      tag?: string;
      targetPlayerId?: string;
      guildId?: string;
      goldAmount?: number;
      notice?: string;
    }
  | {
      type: 'trade_action';
      action: 'request' | 'accept' | 'decline' | 'add_item' | 'remove_item' | 'set_gold' | 'lock' | 'confirm' | 'cancel';
      targetPlayerId?: string;
      itemUid?: string;
      goldAmount?: number;
    }
  | { type: 'gm_command'; command: string }
  | { type: 'tower_action'; action: 'enter' | 'next_floor' | 'leave'; floor?: number }
  | { type: 'dungeon_action'; action: 'enter' | 'next_stage' | 'leave'; dungeonId?: string }
  | { type: 'pvp_action'; action: 'challenge' | 'accept' | 'decline' | 'forfeit'; targetPlayerId?: string }
  | { type: 'siege_action'; action: 'enter' | 'leave' | 'claim_tribute' }
  | {
      type: 'market_action';
      action: 'list' | 'buy' | 'cancel';
      itemUid?: string;
      priceGold?: number;
      quantity?: number;
      listingId?: string;
    }
  | {
      type: 'mail_action';
      action: 'claim' | 'claim_all' | 'delete' | 'mark_read' | 'send';
      mailId?: string;
      toName?: string;
      subject?: string;
      body?: string;
      goldAmount?: number;
      itemUid?: string;
    }
  | { type: 'claim_mission'; missionId: string }
  | {
      type: 'event_action';
      action:
        | 'activate'
        | 'checkin'
        | 'claim_mission'
        | 'exchange'
        | 'spawn_wave'
        | 'warp_event'
        | 'matchcard_start'
        | 'matchcard_complete'
        | 'campfire_rest'
        | 'basic_stat_reset'
        | 'random_ride_roll';
      eventId?: string;
      missionId?: string;
      offerId?: string;
      moves?: number;
    }
  | { type: 'respawn' }
  | { type: 'ping'; ts?: number }
  | { type: 'emote'; kind: 'emotion' | 'sticker'; id: number }
  | { type: 'chat'; channel: 'world' | 'map' | 'party' | 'guild'; text: string };

export type ServerMessage =
  | { type: 'welcome'; snapshot: WorldSnapshot }
  | { type: 'state'; snapshot: WorldSnapshot }
  | { type: 'pong'; ts: number }
  | { type: 'effects'; effects: CombatEffectEvent[]; texts: FloatingTextEvent[] }
  | { type: 'chat'; message: ChatMessage }
  | { type: 'notice'; text: string; tone?: 'info' | 'success' | 'warning' | 'error' }
  | { type: 'upgrade_result'; success: boolean; slot: EquipSlot; newPlus: number; message: string }
  | { type: 'gacha_result'; bannerId: 'normal' | 'premium'; results: GachaRewardResult[] }
  | { type: 'party_invite'; partyId: string; inviterId: string; inviterName: string }
  | { type: 'guild_invite'; guildId: string; guildName: string; inviterName: string }
  | { type: 'trade_invite'; fromPlayerId: string; fromPlayerName: string }
  | { type: 'pvp_invite'; fromPlayerId: string; fromPlayerName: string; fromLevel: number; fromClassId: JobId }
  | { type: 'saved_ack'; characterId: string; savedAt: number }
  | { type: 'kicked'; reason: string };

export interface AuthUserInfo {
  username: string;
  accountKey: string;
}


