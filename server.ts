import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ASURA_EXCHANGE_OFFERS,
  CHARACTER_REBIRTH_MAX,
  CHARACTER_REBIRTH_TIERS,
  DEBIUM_COLOR_STONES,
  ENHANCE_TIER_RULES,
  GACHA_BANNERS,
  GEM_MODIFY_COSTS,
  MODIFY_CHANCE_SCROLLS,
  MODIFY_PROTECT_ITEMS,
  MOUNT_EVOLUTION_TIERS,
  PLAYER_TITLE_LIST,
  PREMIUM_SHOP_ITEMS,
  REBIRTH_OFFERINGS,
  REBIRTH_TABLET_RULES,
  SOUL_GEM_OPTIONS,
} from './src/shared/asuraSystemsData';
import { serverDb } from './src/server/database';
import {
  buildDpackCatalog,
  buildLocalAtlas,
  hasLocalSkillEffect,
  patchDressCoreWithLocalDpacks,
  renderEmotionStripPng,
  renderGuildIconPng,
  renderJobPortraitPng,
  renderSingleFramePng,
  renderStickerStripPng,
  synthesizePopupEffect,
} from './src/server/dpackLoader';
import { ensureServerMapCollision } from './src/server/mapCollisionLoader';
import {
  FASHION_COSTUMES,
  FASHION_HELMETS,
  FASHION_MOUNTS,
  FASHION_WINGS,
  getFashionItem,
} from './src/shared/fashionData';
import { CLASSES, JOBS, MAP_ORDER, MAPS, MONSTERS, NPCS, QUESTS, SHOP_ITEM_IDS } from './src/shared/gameData';
import {
  getRandomRebirthGearIds,
  getRandomWikiEquipIdsInRange,
  getRandomWikiWeaponIdsInRange,
} from './src/shared/itemResolver';
import { isPointWalkableOnGrid, snapToWalkableGrid } from './src/shared/mapCollision';
import {
  ALL_NPC_SHOP_ITEM_IDS,
  BUFFY_AUTOLOOT_BLESSING,
  BUFFY_BLESSINGS,
  BUFFY_FREE_MAX_LEVEL,
  BUFFY_HIGH_LEVEL_FEE_GOLD,
  GIFT_WRAP_BOX_ITEM_ID,
  GIFT_WRAP_FEE_GOLD,
  GORDON_LOCKPICK_FEE_GOLD,
  MARVEL_BLESSINGS,
  REBIRTH_SHADOW_QUIZ,
  resolveNpcProfile,
} from './src/shared/npcCatalog';
import { ASURA_PETS, ASURA_RENTAL_PETS, getPetSkillDef } from './src/shared/petsData';
import { ASURA_CRAFT_RECIPES, ASURA_GATHER_TABLE, ASURA_PROFESSIONS } from './src/shared/professionsData';
import { C3_AWAKEN_COST_GOLD, C3_JOB_CONFIGS } from './src/shared/class3AndSkillsData';
import {
  ALL_EQUIP_SLOTS,
  AMMO_KIND_LABELS,
  ELEMENT_OPTIONS,
  UPGRADEABLE_EQUIP_SLOTS,
  applyExpAndLevelUp,
  applyPetExp,
  applyProfessionExp,
  attemptGearEnhance,
  attemptGearRebirth,
  attemptUpgrade,
  calculateDamage,
  calculateDerivedStats,
  canAdvanceJob,
  canAwakenC3,
  canDrawSpirit,
  canEquipItemForJob,
  canUpgradeSkill,
  changeFusionOptions,
  createDefaultFashion,
  createDefaultHotbar,
  createDefaultHotbarPage2,
  createDefaultProfessions,
  createEmptyEquippedGear,
  createStarterPlayer,
  ensurePetSkillsForLevel,
  executeCharacterRebirth,
  expRequiredForLevel,
  findJobSkillById,
  getBasicAttackAsuraEffect,
  getBasicAttackVfxStyle,
  getBuffProfileLabel,
  getDebiumAmberCount,
  getDebiumRankName,
  getDebiumUpgradeCost,
  getEffectiveAttackElement,
  getEffectiveCastTimeMs,
  getEffectiveSkillLevel,
  getElementAccentColor,
  getElementMultiplier,
  getEquipmentStatTotals,
  getEquippedAmmoAtkBonus,
  getGatherItemsForNode,
  getItemDef,
  getItemUnitWeight,
  getJobActiveSkills,
  getJobPassiveSkills,
  getPetBonusSummary,
  getPetUnlockedSlotCount,
  getPowderForSnackItemId,
  getRequiredAmmoKind,
  getActiveEventBuffForPlayer,
  getSkillEffectiveStats,
  getTakoSnackIdsByTier,
  getWeaponTwoHandedConflict,
  getWeaponVisualKind,
  getWeightStatus,
  inferSkillElement,
  resolveMapPosition,
  resolveTakoMorphTarget,
  rollFusionOptions,
  rollRandomDistinctPetSkill,
  upgradeFusionValues,
} from './src/shared/rules';
import { buildGatheringNodesForMap, CORE_WIKI_ALIAS } from './src/shared/worldBuilder';
import {
  ASURA_MISSIONS,
  ASURA_TOWER_FLOORS,
  MARKET_LISTING_DURATION_MS,
  MARKET_MAX_LISTINGS_PER_ACCOUNT,
  MARKET_MAX_PRICE,
  MARKET_MIN_PRICE,
  MARKET_TAX_RATE,
  SIEGE_CASTLE_BONUS,
  SIEGE_CASTLE_NAME,
  SIEGE_CRYSTAL_MAX_HP,
  SIEGE_SHIELD_DURATION_MS,
  calculateCharacterCombatScore,
  createDefaultActivityStats,
  ensureFreshDailyActivityStats,
  getMissionClaimStorageKey,
  getMissionProgressValue,
  getTodayDateKey,
  getTowerFloorDef,
} from './src/shared/endgameAndMarketData';
import {
  ASURA_DUNGEONS,
  getBossSkillPatterns,
  getDungeonDef,
} from './src/shared/asuraDungeonsData';
import {
  ASURA_EVENTS,
  ASURA_EVENT_EXCHANGE_OFFERS,
  EVENT_CURRENCY_ITEMS,
  EVENT_TITLES,
  RANDOM_RIDE_MOUNT_POOL,
  getAsuraEventById,
  getSeasonalEventForDate,
} from './src/shared/asuraEventsData';
import type {
  BossSkillPattern,
  BossStatusEntry,
  ChatMessage,
  ClientMessage,
  CombatEffectEvent,
  DebiumColorId,
  DungeonRunView,
  EquipSlot,
  FloatingTextEvent,
  GachaRewardResult,
  GatheringNodeEntity,
  GemSlotType,
  GmPlayerOverview,
  GuildInfo,
  GuildSiegeDamageEntry,
  GuildSiegeStateView,
  InventoryItem,
  ItemDef,
  LootDrop,
  MailMessage,
  MapId,
  MarketListing,
  MonsterEntity,
  PartyInfo,
  PlayerEventState,
  PlayerState,
  PublicPlayer,
  PvpDuelView,
  RankingEntry,
  ServerEventStateView,
  ServerMessage,
  ServerRankingsView,
  SkillDef,
  SkillVfxStyle,
  StorageVaultView,
  TowerRunView,
  TradeSessionView,
  WeaponElement,
} from './src/shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const MAX_WEBSOCKET_CONNECTIONS = 500;
const MAX_WEBSOCKET_MESSAGES_PER_SECOND = 180;

interface AuthSessionRecord {
  username: string;
  accountKey: string;
  expiresAt: number;
}

const AUTH_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const authSessions = new Map<string, AuthSessionRecord>();
const authRateLimit = new Map<string, { count: number; resetAt: number }>();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derived = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derived.length) return false;
    return crypto.timingSafeEqual(keyBuf, derived);
  } catch {
    return false;
  }
}

function normalizeUsername(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function isValidUsername(username: string): boolean {
  return /^[a-z0-9_]{3,20}$/.test(username);
}

function hashAuthToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function issueAuthSession(username: string, accountKey: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashAuthToken(token);
  const session = {
    username,
    accountKey,
    expiresAt: Date.now() + AUTH_SESSION_TTL_MS,
  };
  await serverDb.saveAuthSession(tokenHash, session);
  authSessions.set(tokenHash, session);
  return token;
}

function getAuthSessionByToken(token?: string | null): AuthSessionRecord | null {
  if (!token || typeof token !== 'string') return null;
  const clean = token.trim();
  if (!/^[a-f0-9]{64}$/i.test(clean)) return null;
  const tokenHash = hashAuthToken(clean);
  const sess = authSessions.get(tokenHash);
  if (!sess) return null;
  if (Date.now() > sess.expiresAt) {
    authSessions.delete(tokenHash);
    void serverDb.deleteAuthSession(tokenHash).catch(() => {
      console.warn('[auth] Unable to remove an expired session from PostgreSQL.');
    });
    return null;
  }
  return sess;
}

function extractBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

function checkAuthRateLimit(ip: string, maxRequests = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const entry = authRateLimit.get(ip);
  if (!entry || now > entry.resetAt) {
    authRateLimit.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function isRegisteredAccountKey(accountKey: string): boolean {
  return accountKey.startsWith('usr_');
}

function isGuestAccountKey(accountKey: string): boolean {
  return /^acc_[a-z0-9_-]{4,60}$/i.test(accountKey);
}

interface ClientSession {
  ws: WebSocket;
  player: PlayerState | null;
  lastSwingAt: number;
  lastAttackVfx?: SkillVfxStyle;
  lastPetSkillAt: number;
  lastWarpAt?: number;
  cachedStorage?: StorageVaultView;
}

interface ServerParty {
  id: string;
  leaderId: string;
  memberIds: string[];
}

interface ServerTradeSession {
  id: string;
  playerA: string;
  playerB: string;
  offers: Record<string, { gold: number; items: InventoryItem[]; locked: boolean; confirmed: boolean }>;
}

const sessions = new Map<WebSocket, ClientSession>();
const monstersByMap: Record<MapId, MonsterEntity[]> = {};
const lootByMap: Record<MapId, LootDrop[]> = {};
const gatheringNodesByMap: Record<MapId, GatheringNodeEntity[]> = {};
const pendingEffects: Record<MapId, CombatEffectEvent[]> = {};
const pendingTexts: Record<MapId, FloatingTextEvent[]> = {};

const parties = new Map<string, ServerParty>();
const pendingPartyInvites = new Map<string, { partyId: string; inviterId: string; inviterName: string; expiresAt: number }>();
const guilds = new Map<string, GuildInfo>(Object.entries(serverDb.getAllGuilds()));
const pendingGuildInvites = new Map<string, { guildId: string; guildName: string; inviterName: string; expiresAt: number }>();
const trades = new Map<string, ServerTradeSession>();
const activeTradeByPlayer = new Map<string, string>();
const pendingTradeRequests = new Map<string, { fromPlayerId: string; fromPlayerName: string; expiresAt: number }>();

interface TowerRunRuntime {
  ownerPlayerId: string;
  floor: number;
  title: string;
  isBossFloor: boolean;
  totalMobs: number;
  startedAt: number;
  expiresAt: number;
  status: 'fighting' | 'cleared' | 'failed';
}

interface DungeonRunRuntime {
  instanceId: string;
  dungeonId: string;
  dungeonName: string;
  mapId: MapId;
  leaderPlayerId: string;
  memberPlayerIds: string[];
  stage: number;
  totalStages: number;
  stageTitle: string;
  isBossStage: boolean;
  totalMobs: number;
  startedAt: number;
  expiresAt: number;
  status: 'fighting' | 'stage_cleared' | 'dungeon_cleared' | 'failed';
}

interface ServerDuelSession {
  id: string;
  playerA: string;
  playerB: string;
  mapId: MapId;
  startedAt: number;
  countdownUntil: number;
  expiresAt: number;
}

const mobDamageMap = new Map<string, Record<string, { playerName: string; damage: number }>>();
const temporaryMobUids = new Set<string>();
const eventMobUids = new Set<string>();
const matchCardSessions = new Map<string, { startedAt: number; eventId: string }>();

const initialSeasonEvent = getSeasonalEventForDate(Date.now());
const serverEventRuntime: {
  activeEventId: string;
  activeWaveMapId?: MapId;
  waveSpawnedAt: number;
  lastWaveSpawnAt: number;
} = {
  activeEventId: initialSeasonEvent.id,
  activeWaveMapId: undefined,
  waveSpawnedAt: 0,
  lastWaveSpawnAt: 0,
};

function ensurePlayerEventState(player: PlayerState, now: number = Date.now()): PlayerEventState {
  const today = getTodayDateKey(now);
  if (!player.eventState) {
    player.eventState = {
      dailyDateKey: today,
      dailyCheckinEventIds: [],
      eventKillsById: {},
      claimedEventMissionIds: [],
      matchCardPlaysToday: 0,
      matchCardWinsTotal: 0,
    };
  }
  if (player.eventState.dailyDateKey !== today) {
    player.eventState.dailyDateKey = today;
    player.eventState.dailyCheckinEventIds = [];
    player.eventState.matchCardPlaysToday = 0;
  }
  if (!Array.isArray(player.eventState.dailyCheckinEventIds)) player.eventState.dailyCheckinEventIds = [];
  if (!player.eventState.eventKillsById || typeof player.eventState.eventKillsById !== 'object') {
    player.eventState.eventKillsById = {};
  }
  if (!Array.isArray(player.eventState.claimedEventMissionIds)) player.eventState.claimedEventMissionIds = [];
  if (typeof player.eventState.matchCardPlaysToday !== 'number') player.eventState.matchCardPlaysToday = 0;
  if (typeof player.eventState.matchCardWinsTotal !== 'number') player.eventState.matchCardWinsTotal = 0;
  return player.eventState;
}

function countAliveEventMobs(mapId?: MapId): number {
  let count = 0;
  const targets = mapId ? [mapId] : (Object.keys(monstersByMap) as MapId[]);
  for (const mId of targets) {
    for (const mob of monstersByMap[mId] ?? []) {
      if (mob.alive && eventMobUids.has(mob.uid)) count += 1;
    }
  }
  return count;
}

function buildServerEventWorldView(): ServerEventStateView {
  const autoEv = getSeasonalEventForDate(Date.now());
  const activeEv = getAsuraEventById(serverEventRuntime.activeEventId) ?? autoEv;
  const aliveWaveCount = countAliveEventMobs(serverEventRuntime.activeWaveMapId);
  if (aliveWaveCount === 0) {
    serverEventRuntime.activeWaveMapId = undefined;
  }
  return {
    currentAutoFestivalId: autoEv.id,
    activeEventId: activeEv.id,
    activeEventName: activeEv.name,
    seasonLabel: activeEv.seasonLabel,
    buffSummary: activeEv.buffSummary,
    activeWaveMapId: aliveWaveCount > 0 ? serverEventRuntime.activeWaveMapId : undefined,
    activeWaveAliveCount: aliveWaveCount,
    waveSpawnedAt: aliveWaveCount > 0 ? serverEventRuntime.waveSpawnedAt : undefined,
  };
}

const towerRunsByPlayerId = new Map<string, TowerRunRuntime>();
const dungeonRunsById = new Map<string, DungeonRunRuntime>();
const dungeonInstanceByPlayerId = new Map<string, string>();
const activeBossWindupPattern = new Map<string, BossSkillPattern>();
const duelsById = new Map<string, ServerDuelSession>();
const pendingPvpInvites = new Map<string, { fromPlayerId: string; fromPlayerName: string; expiresAt: number }>();

const persistedSiege = serverDb.getSiegeState();
const siegeRuntime = {
  ownerGuildId: persistedSiege.ownerGuildId,
  ownerGuildName: persistedSiege.ownerGuildName,
  ownerGuildTag: persistedSiege.ownerGuildTag,
  capturedAt: persistedSiege.capturedAt,
  totalCaptures: persistedSiege.totalCaptures,
  guildCapturesById: { ...persistedSiege.guildCapturesById },
  lastTributeClaimByGuild: { ...persistedSiege.lastTributeClaimByGuild },
  crystalHp: SIEGE_CRYSTAL_MAX_HP,
  crystalMaxHp: SIEGE_CRYSTAL_MAX_HP,
  crystalX: 750,
  crystalY: 420,
  shieldUntil: 0,
  damageByGuild: new Map<string, GuildSiegeDamageEntry>(),
};

const dbFlushTimer = setInterval(() => {
  serverDb.flushIfDirty();
}, 30000);
dbFlushTimer.unref();

let uidCounter = 1;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function getPlayerActivity(player: PlayerState, now = Date.now()) {
  player.activityStats = ensureFreshDailyActivityStats(player.activityStats, now);
  return player.activityStats;
}

function hasCastleSiegeBuff(player: PlayerState): boolean {
  return Boolean(player.guildId && siegeRuntime.ownerGuildId && player.guildId === siegeRuntime.ownerGuildId);
}

function isMobVisibleToPlayer(mob: MonsterEntity, player: PlayerState): boolean {
  const playerDungeonInst = dungeonInstanceByPlayerId.get(player.id);
  if (mob.dungeonInstanceId) {
    return Boolean(playerDungeonInst && mob.dungeonInstanceId === playerDungeonInst);
  }
  if (playerDungeonInst) {
    return false;
  }
  if (!mob.towerOwnerId) return true;
  if (mob.towerOwnerId === player.id) return true;
  if (player.partyId) {
    const ownerSess = findSessionByPlayerId(mob.towerOwnerId);
    if (ownerSess?.player?.partyId === player.partyId) return true;
  }
  return false;
}

function deliverMailToCharacter(
  toCharacterId: string,
  toName: string,
  payload: Omit<MailMessage, 'id' | 'toCharacterId' | 'toName' | 'createdAt' | 'read' | 'claimed'>,
): MailMessage {
  const mail: MailMessage = {
    id: nextUid('mail'),
    toCharacterId,
    toName,
    createdAt: Date.now(),
    read: false,
    claimed: false,
    ...payload,
  };
  serverDb.addMail(toCharacterId, mail, true);
  return mail;
}

function getMailboxForPlayer(player: PlayerState): MailMessage[] {
  const charId = player.characterId || player.id;
  return serverDb.getMailbox(charId);
}

function buildSiegeView(): GuildSiegeStateView {
  return {
    castleName: SIEGE_CASTLE_NAME,
    ownerGuildId: siegeRuntime.ownerGuildId,
    ownerGuildName: siegeRuntime.ownerGuildName,
    ownerGuildTag: siegeRuntime.ownerGuildTag,
    crystalHp: Math.max(0, Math.round(siegeRuntime.crystalHp)),
    crystalMaxHp: siegeRuntime.crystalMaxHp,
    crystalX: siegeRuntime.crystalX,
    crystalY: siegeRuntime.crystalY,
    capturedAt: siegeRuntime.capturedAt,
    shieldUntil: siegeRuntime.shieldUntil,
    totalCaptures: siegeRuntime.totalCaptures,
    damageByGuild: Array.from(siegeRuntime.damageByGuild.values()).sort((a, b) => b.damage - a.damage),
  };
}

function buildTowerRunView(player: PlayerState): TowerRunView | null {
  const run = towerRunsByPlayerId.get(player.id);
  if (!run) return null;
  const mobs = (monstersByMap.trial_tower ?? []).filter((m) => m.towerOwnerId === player.id && m.alive);
  return {
    floor: run.floor,
    title: run.title,
    isBossFloor: run.isBossFloor,
    totalMobs: run.totalMobs,
    remainingMobs: mobs.length,
    startedAt: run.startedAt,
    expiresAt: run.expiresAt,
    status: run.status,
    highestCleared: player.activityStats?.highestTowerFloor ?? 0,
  };
}

function buildDungeonRunView(player: PlayerState, now = Date.now()): DungeonRunView | null {
  const instId = dungeonInstanceByPlayerId.get(player.id);
  if (!instId) return null;
  const run = dungeonRunsById.get(instId);
  if (!run) return null;
  const mobs = (monstersByMap[run.mapId] ?? []).filter(
    (m) => m.dungeonInstanceId === run.instanceId && m.alive,
  );
  const activeBoss = mobs.find((m) => MONSTERS[m.monsterId]?.isBoss);
  const bossDef = activeBoss ? MONSTERS[activeBoss.monsterId] : undefined;
  return {
    instanceId: run.instanceId,
    dungeonId: run.dungeonId,
    dungeonName: run.dungeonName,
    mapId: run.mapId,
    stage: run.stage,
    totalStages: run.totalStages,
    stageTitle: run.stageTitle,
    isBossStage: run.isBossStage,
    totalMobs: run.totalMobs,
    remainingMobs: mobs.length,
    startedAt: run.startedAt,
    expiresAt: run.expiresAt,
    status: run.status,
    partyMemberCount: run.memberPlayerIds.length,
    bossMob: activeBoss
      ? {
          uid: activeBoss.uid,
          name: bossDef?.name ?? activeBoss.monsterId,
          hp: Math.round(activeBoss.hp),
          maxHp: Math.round(activeBoss.maxHp),
          shieldHp: Math.round(activeBoss.bossShieldHp ?? 0),
          phase: activeBoss.bossPhase ?? 1,
          enraged: Boolean(activeBoss.bossEnragedUntil && activeBoss.bossEnragedUntil > now),
          windupSkillName: activeBoss.aiState === 'windup' ? activeBoss.windupSkillName : undefined,
          windupRemainingMs:
            activeBoss.aiState === 'windup' ? Math.max(0, activeBoss.windupUntil - now) : undefined,
        }
      : null,
  };
}

function buildDuelView(player: PlayerState): PvpDuelView | null {
  if (!player.activeDuelId) return null;
  const duel = duelsById.get(player.activeDuelId);
  if (!duel) return null;
  const oppId = duel.playerA === player.id ? duel.playerB : duel.playerA;
  const opp = findSessionByPlayerId(oppId)?.player;
  if (!opp) return null;
  return {
    duelId: duel.id,
    opponentId: opp.id,
    opponentName: opp.name,
    opponentClassId: opp.classId,
    opponentLevel: opp.level,
    opponentHp: Math.round(opp.hp),
    opponentMaxHp: Math.round(opp.maxHp),
    startedAt: duel.startedAt,
    countdownUntil: duel.countdownUntil,
    expiresAt: duel.expiresAt,
  };
}

function buildServerRankings(now = Date.now()): ServerRankingsView {
  const byCharKey = new Map<string, PlayerState>();
  for (const c of serverDb.listAllCharacters()) {
    const key = c.characterId || c.id || c.name;
    byCharKey.set(key, c);
  }
  for (const s of sessions.values()) {
    if (!s.player) continue;
    const key = s.player.characterId || s.player.id || s.player.name;
    byCharKey.set(key, s.player);
  }
  const allChars = Array.from(byCharKey.values());

  const toRankEntry = (
    p: PlayerState,
    idx: number,
    score: number,
    extraLabel: string,
  ): RankingEntry => {
    const g = p.guildId ? guilds.get(p.guildId) : undefined;
    return {
      rank: idx + 1,
      characterId: p.characterId || p.id,
      name: p.name,
      classId: p.classId,
      race: p.race,
      level: p.level,
      rebirthCount: p.rebirthCount ?? 0,
      guildName: g?.name ?? p.guildName ?? null,
      guildTag: g?.tag ?? null,
      score,
      extraLabel,
    };
  };

  const byLevel = allChars
    .slice()
    .sort(
      (a, b) =>
        calculateCharacterCombatScore({
          level: b.level,
          rebirthCount: b.rebirthCount,
          highestTowerFloor: b.activityStats?.highestTowerFloor,
          pvpWins: b.activityStats?.pvpWins,
          killsTotal: b.killsTotal,
        }) -
        calculateCharacterCombatScore({
          level: a.level,
          rebirthCount: a.rebirthCount,
          highestTowerFloor: a.activityStats?.highestTowerFloor,
          pvpWins: a.activityStats?.pvpWins,
          killsTotal: a.killsTotal,
        }),
    )
    .slice(0, 15)
    .map((p, idx) =>
      toRankEntry(
        p,
        idx,
        calculateCharacterCombatScore({
          level: p.level,
          rebirthCount: p.rebirthCount,
          highestTowerFloor: p.activityStats?.highestTowerFloor,
          pvpWins: p.activityStats?.pvpWins,
          killsTotal: p.killsTotal,
        }),
        `Lv.${p.level}${(p.rebirthCount ?? 0) > 0 ? ` · จุติ ★${p.rebirthCount}` : ''}`,
      ),
    );

  const byTower = allChars
    .slice()
    .sort(
      (a, b) =>
        (b.activityStats?.highestTowerFloor ?? 0) - (a.activityStats?.highestTowerFloor ?? 0) ||
        b.level - a.level,
    )
    .slice(0, 15)
    .map((p, idx) =>
      toRankEntry(
        p,
        idx,
        p.activityStats?.highestTowerFloor ?? 0,
        `ชั้นสูงสุด ${p.activityStats?.highestTowerFloor ?? 0}/30`,
      ),
    );

  const byPvp = allChars
    .slice()
    .sort(
      (a, b) =>
        (b.activityStats?.pvpWins ?? 0) - (a.activityStats?.pvpWins ?? 0) ||
        (b.activityStats?.honorPoints ?? 0) - (a.activityStats?.honorPoints ?? 0),
    )
    .slice(0, 15)
    .map((p, idx) =>
      toRankEntry(
        p,
        idx,
        p.activityStats?.pvpWins ?? 0,
        `ชนะ ${p.activityStats?.pvpWins ?? 0} · เกียรติยศ ${p.activityStats?.honorPoints ?? 0}`,
      ),
    );

  const byGuild = Array.from(guilds.values())
    .slice()
    .sort(
      (a, b) =>
        Number(b.id === siegeRuntime.ownerGuildId) - Number(a.id === siegeRuntime.ownerGuildId) ||
        (siegeRuntime.guildCapturesById[b.id] ?? 0) - (siegeRuntime.guildCapturesById[a.id] ?? 0) ||
        b.level - a.level ||
        b.treasuryGold - a.treasuryGold,
    )
    .slice(0, 15)
    .map((g, idx) => ({
      rank: idx + 1,
      guildId: g.id,
      guildName: g.name,
      guildTag: g.tag,
      level: g.level,
      treasuryGold: g.treasuryGold,
      memberCount: g.members.length,
      siegeCaptures: siegeRuntime.guildCapturesById[g.id] ?? 0,
      isCastleOwner: g.id === siegeRuntime.ownerGuildId,
    }));

  return { updatedAt: now, byLevel, byTower, byPvp, byGuild };
}

function spawnAllMonsters() {
  for (const mapId of Object.keys(MAPS) as MapId[]) {
    const mapDef = MAPS[mapId];
    monstersByMap[mapId] = [];
    lootByMap[mapId] = [];
    gatheringNodesByMap[mapId] = buildGatheringNodesForMap(mapDef);
    pendingEffects[mapId] = [];
    pendingTexts[mapId] = [];
    for (const spawner of mapDef.monsterSpawns) {
      const mDef = MONSTERS[spawner.monsterId];
      if (!mDef) continue;
      for (let i = 0; i < spawner.count; i += 1) {
        const angle = (Math.PI * 2 * i) / Math.max(1, spawner.count);
        const dist = spawner.count === 1 ? 0 : 40 + (i % 3) * (spawner.spread / 3);
        const rawX = spawner.x + Math.cos(angle) * dist;
        const rawY = spawner.y + Math.sin(angle) * dist;
        const pos = resolveMapPosition(mapId, rawX, rawY, mDef.radius);
        monstersByMap[mapId].push({
          uid: nextUid('mob'),
          monsterId: mDef.id,
          mapId,
          x: pos.x,
          y: pos.y,
          homeX: pos.x,
          homeY: pos.y,
          vx: 0,
          vy: 0,
          hp: mDef.maxHp,
          maxHp: mDef.maxHp,
          alive: true,
          respawnAt: 0,
          targetPlayerId: null,
          aiState: 'idle',
          windupUntil: 0,
          windupX: pos.x,
          windupY: pos.y,
          windupKind: 'melee',
          lastHitAt: 0,
          koAt: 0,
        });
      }
    }
  }
}

spawnAllMonsters();

const MAP_COLLISION_CACHE_DIR = path.resolve(process.cwd(), '.asura_map_cache');
const snappedServerCollisionMaps = new Set<string>();

function activateServerMapCollision(mapId: MapId): void {
  const mapDef = MAPS[mapId];
  if (!mapDef) return;
  void ensureServerMapCollision(mapId, MAP_COLLISION_CACHE_DIR, () => {
    if (snappedServerCollisionMaps.has(mapId)) return;
    snappedServerCollisionMaps.add(mapId);

    // Snap any monsters or gathering nodes that spawned inside buildings/walls onto walkable ground
    const mobs = monstersByMap[mapId] ?? [];
    for (const mob of mobs) {
      const mDef = MONSTERS[mob.monsterId];
      const rad = mDef?.radius ?? 20;
      if (!isPointWalkableOnGrid(mapId, mob.x, mob.y, rad, mapDef.width, mapDef.height)) {
        const safe = snapToWalkableGrid(mapId, mob.x, mob.y, mapDef.width, mapDef.height, rad);
        mob.x = safe.x;
        mob.y = safe.y;
        mob.homeX = safe.x;
        mob.homeY = safe.y;
      }
    }

    const nodes = gatheringNodesByMap[mapId] ?? [];
    for (const node of nodes) {
      if (!isPointWalkableOnGrid(mapId, node.x, node.y, 14, mapDef.width, mapDef.height)) {
        const safe = snapToWalkableGrid(mapId, node.x, node.y, mapDef.width, mapDef.height, 14);
        node.x = safe.x;
        node.y = safe.y;
      }
    }

    for (const sess of sessions.values()) {
      if (sess.player && sess.player.mapId === mapId) {
        if (!isPointWalkableOnGrid(mapId, sess.player.x, sess.player.y, 18, mapDef.width, mapDef.height)) {
          const safe = snapToWalkableGrid(mapId, sess.player.x, sess.player.y, mapDef.width, mapDef.height, 18);
          sess.player.x = safe.x;
          sess.player.y = safe.y;
        }
      }
    }
  });
}

// Pre-warm collision grid for starting town
activateServerMapCollision('town');

const ALIAS_WIKI_SLUGS = new Set(Object.values(CORE_WIKI_ALIAS));

function buildBossStatuses(now: number): BossStatusEntry[] {
  const entries: BossStatusEntry[] = [];
  const seenBossKey = new Set<string>();
  const orderedMapIds: MapId[] = [
    ...MAP_ORDER,
    ...Object.keys(MAPS).filter((id) => !MAP_ORDER.includes(id) && !ALIAS_WIKI_SLUGS.has(id)),
  ];
  for (const mapId of orderedMapIds) {
    const mobs = monstersByMap[mapId] ?? [];
    for (const mob of mobs) {
      const mDef = MONSTERS[mob.monsterId];
      if (!mDef || !mDef.isBoss) continue;
      const dedupKey = `${mapId}:${mob.monsterId}`;
      if (seenBossKey.has(dedupKey)) continue;
      seenBossKey.add(dedupKey);
      entries.push({
        monsterId: mob.monsterId,
        name: mDef.name,
        wikiId: mDef.wikiId,
        wikiImgUrl: mDef.wikiImgUrl,
        rank: mDef.rank || 'บอส',
        element: mDef.element || 'ปกติ',
        race: mDef.race,
        spawnMapLabel: mDef.spawnMapLabel,
        level: mDef.level,
        mapId,
        mapName: MAPS[mapId].name,
        alive: mob.alive,
        respawnRemainingMs: mob.alive ? 0 : Math.max(0, mob.respawnAt - now),
        mvpDrops: mDef.mvpDrops,
        currentHp: mob.alive ? Math.round(mob.hp) : 0,
        maxHp: Math.round(mob.maxHp),
        bossPhase: mob.bossPhase ?? 1,
      });
    }
  }
  entries.sort((a, b) => {
    const rankOrder = (r: string) => (r === 'บอส' ? 0 : 1);
    const diff = rankOrder(a.rank) - rankOrder(b.rank);
    if (diff !== 0) return diff;
    return b.level - a.level;
  });
  return entries;
}

let cachedBossStatuses: BossStatusEntry[] = buildBossStatuses(Date.now());
let cachedRankings: ServerRankingsView = buildServerRankings(Date.now());

function sendTo(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState !== WebSocket.OPEN) return;
  if (msg.type === 'state' && ws.bufferedAmount > 2 * 1024 * 1024) {
    return;
  }
  try {
    ws.send(JSON.stringify(msg));
  } catch (err) {
    console.warn('[ws] send failed:', err instanceof Error ? err.message : err);
  }
}

function findSessionByPlayerId(playerId: string): ClientSession | undefined {
  for (const s of sessions.values()) {
    if (s.player && s.player.id === playerId) return s;
  }
  return undefined;
}

function buildGmPlayersOverview(): GmPlayerOverview[] {
  const list: GmPlayerOverview[] = [];
  for (const s of sessions.values()) {
    if (!s.player) continue;
    const p = s.player;
    list.push({
      id: p.id,
      name: p.name,
      accountKey: p.accountKey,
      level: p.level,
      classId: p.classId,
      mapId: p.mapId,
      hp: Math.round(p.hp),
      maxHp: Math.round(p.maxHp),
      gold: Math.floor(p.gold),
      cashGems: Math.floor(p.cashGems ?? 0),
      mutedUntil: p.mutedUntil,
      isGm: Boolean(p.isGm),
    });
  }
  list.sort((a, b) => Number(Boolean(b.isGm)) - Number(Boolean(a.isGm)) || b.level - a.level || a.name.localeCompare(b.name));
  return list;
}

function getStorageViewForSession(session: ClientSession): StorageVaultView {
  if (session.cachedStorage) return session.cachedStorage;
  const accountKey = session.player?.accountKey || 'default';
  const raw = serverDb.getStorage(accountKey);
  session.cachedStorage = { items: raw.items, gold: raw.gold, maxSlots: 120 };
  return session.cachedStorage;
}

function refreshSessionStorageCache(accountKey: string) {
  const raw = serverDb.getStorage(accountKey);
  const view: StorageVaultView = { items: raw.items, gold: raw.gold, maxSlots: 120 };
  for (const s of sessions.values()) {
    if (s.player && (s.player.accountKey || 'default') === (accountKey || 'default')) {
      s.cachedStorage = view;
    }
  }
}

function buildPartyInfo(player: PlayerState): PartyInfo | null {
  if (!player.partyId) return null;
  const party = parties.get(player.partyId);
  if (!party) return null;
  const members = party.memberIds.map((id) => {
    const sess = findSessionByPlayerId(id);
    if (sess?.player) {
      return {
        id: sess.player.id,
        name: sess.player.name,
        classId: sess.player.classId,
        level: sess.player.level,
        hp: sess.player.hp,
        maxHp: sess.player.maxHp,
        mp: sess.player.mp,
        maxMp: sess.player.maxMp,
        mapId: sess.player.mapId,
        online: true,
      };
    }
    return {
      id,
      name: 'ออฟไลน์',
      classId: 'cadet' as const,
      level: 1,
      hp: 0,
      maxHp: 1,
      mp: 0,
      maxMp: 1,
      mapId: 'town' as const,
      online: false,
    };
  });
  return { id: party.id, leaderId: party.leaderId, members };
}

function buildGuildInfo(player: PlayerState): GuildInfo | null {
  if (!player.guildId) return null;
  const g = guilds.get(player.guildId);
  if (!g) return null;
  return {
    ...g,
    members: g.members.map((m) => {
      const onlineSess = findSessionByPlayerId(m.id);
      if (onlineSess?.player) {
        return {
          ...m,
          name: onlineSess.player.name,
          classId: onlineSess.player.classId,
          level: onlineSess.player.level,
          online: true,
          mapId: onlineSess.player.mapId,
        };
      }
      return { ...m, online: false };
    }),
  };
}

function buildTradeView(playerId: string): TradeSessionView | null {
  const tradeId = activeTradeByPlayer.get(playerId);
  if (!tradeId) return null;
  const t = trades.get(tradeId);
  if (!t) return null;
  const partnerId = t.playerA === playerId ? t.playerB : t.playerA;
  const selfSess = findSessionByPlayerId(playerId);
  const partnerSess = findSessionByPlayerId(partnerId);
  const selfOffer = t.offers[playerId];
  const partnerOffer = t.offers[partnerId];
  if (!selfOffer || !partnerOffer) return null;
  return {
    id: t.id,
    selfOffer: {
      playerId,
      playerName: selfSess?.player?.name ?? 'คุณ',
      gold: selfOffer.gold,
      items: selfOffer.items,
      locked: selfOffer.locked,
      confirmed: selfOffer.confirmed,
    },
    partnerOffer: {
      playerId: partnerId,
      playerName: partnerSess?.player?.name ?? 'ผู้เล่น',
      gold: partnerOffer.gold,
      items: partnerOffer.items,
      locked: partnerOffer.locked,
      confirmed: partnerOffer.confirmed,
    },
  };
}

function persistPlayer(player: PlayerState, flushNow = false): PlayerState {
  return serverDb.saveCharacter(player, flushNow);
}

function cancelTradeForPlayer(playerId: string, reason?: string) {
  const tradeId = activeTradeByPlayer.get(playerId);
  if (!tradeId) return;
  const t = trades.get(tradeId);
  activeTradeByPlayer.delete(playerId);
  if (!t) return;
  const partnerId = t.playerA === playerId ? t.playerB : t.playerA;
  activeTradeByPlayer.delete(partnerId);
  trades.delete(tradeId);
  if (reason) {
    const partnerSess = findSessionByPlayerId(partnerId);
    if (partnerSess) sendTo(partnerSess.ws, { type: 'notice', text: reason, tone: 'warning' });
  }
}

function removePlayerFromParty(player: PlayerState) {
  if (!player.partyId) return;
  const party = parties.get(player.partyId);
  player.partyId = null;
  if (!party) return;
  party.memberIds = party.memberIds.filter((id) => id !== player.id);
  if (party.memberIds.length === 0) {
    parties.delete(party.id);
    return;
  }
  if (party.leaderId === player.id) {
    party.leaderId = party.memberIds[0];
  }
}

function broadcastChat(
  message: ChatMessage,
  filter?: MapId | { mapId?: MapId; partyId?: string; guildId?: string },
) {
  const opts = typeof filter === 'string' ? { mapId: filter } : filter;
  for (const session of sessions.values()) {
    if (!session.player) continue;
    if (opts?.mapId && session.player.mapId !== opts.mapId) continue;
    if (opts?.partyId && session.player.partyId !== opts.partyId) continue;
    if (opts?.guildId && session.player.guildId !== opts.guildId) continue;
    sendTo(session.ws, { type: 'chat', message });
  }
}

function addEffect(mapId: MapId, effect: Omit<CombatEffectEvent, 'id' | 'mapId' | 'createdAt'>) {
  pendingEffects[mapId].push({
    ...effect,
    id: nextUid('fx'),
    mapId,
    createdAt: Date.now(),
  });
}

function addFloatingText(mapId: MapId, text: Omit<FloatingTextEvent, 'id' | 'mapId' | 'createdAt'>) {
  pendingTexts[mapId].push({
    ...text,
    id: nextUid('txt'),
    mapId,
    createdAt: Date.now(),
  });
}

function getPlayersOnMap(mapId: MapId): ClientSession[] {
  const result: ClientSession[] = [];
  for (const s of sessions.values()) {
    if (s.player && s.player.mapId === mapId) {
      result.push(s);
    }
  }
  return result;
}

function toPublicPlayer(s: ClientSession): PublicPlayer {
  const p = s.player!;
  const now = Date.now();
  const buffActive = p.buffUntil > now;
  return {
    id: p.id,
    name: p.name,
    race: p.race,
    classId: p.classId,
    fashion: p.fashion,
    mapId: p.mapId,
    x: p.x,
    y: p.y,
    dirX: p.dirX,
    dirY: p.dirY,
    level: p.level,
    hp: p.hp,
    maxHp: p.maxHp,
    weaponItemId: p.equipped.weapon?.itemId,
    weaponPlus: p.equipped.weapon?.plusLevel ?? 0,
    weaponColor: p.equipped.weapon?.debiumColor,
    isMoving: p.isMoving,
    lastSwingAt: s.lastSwingAt,
    lastHurtAt: p.lastHurtAt ?? 0,
    lastCastAt: p.lastCastAt ?? 0,
    lastAttackVfx: s.lastAttackVfx,
    buffActive,
    buffProfile: buffActive ? (p.activeBuffProfile ?? null) : null,
    c3Awakened: Boolean(p.c3UnlockedJobs?.includes(p.classId)),
    c3DyeRow: p.c3UnlockedJobs?.includes(p.classId) ? (p.c3DyeByJob?.[p.classId] ?? 0) : 0,
    casting: p.casting ?? null,
    invulnUntil: p.invulnUntil ?? 0,
    activePet: p.activePet
      ? {
          petId: p.activePet.petId,
          name: p.activePet.name,
          imgUrl: p.activePet.imgUrl,
          level: p.activePet.level,
          morphName: p.activePet.morphName,
        }
      : null,
    mountRank: p.mountRank ?? 0,
    rebirthCount: p.rebirthCount ?? 0,
    title: p.title ?? '',
    guildId: p.guildId ?? null,
    guildName: p.guildName ?? null,
    partyId: p.partyId ?? null,
    isGm: Boolean(p.isGm),
    activeEmote: p.activeEmote && p.activeEmote.expiresAt > now ? p.activeEmote : null,
  };
}

function countInventoryItem(player: PlayerState, itemId: string): number {
  return player.inventory.reduce((sum, it) => (it.itemId === itemId ? sum + it.quantity : sum), 0);
}

function consumeInventoryItem(player: PlayerState, itemId: string, qty: number): boolean {
  if (qty <= 0) return true;
  if (countInventoryItem(player, itemId) < qty) return false;
  let remaining = qty;
  for (let i = player.inventory.length - 1; i >= 0 && remaining > 0; i -= 1) {
    const it = player.inventory[i];
    if (it.itemId !== itemId) continue;
    const take = Math.min(remaining, it.quantity);
    it.quantity -= take;
    remaining -= take;
    if (it.quantity <= 0) player.inventory.splice(i, 1);
  }
  return true;
}

function countDebiumStone(player: PlayerState, stoneItemId: string): number {
  if (stoneItemId === 'stone_upgrade' || stoneItemId === 'wiki_10214') {
    return countInventoryItem(player, 'stone_upgrade') + countInventoryItem(player, 'wiki_10214');
  }
  return countInventoryItem(player, stoneItemId);
}

function consumeDebiumStone(player: PlayerState, stoneItemId: string, qty: number): boolean {
  if (stoneItemId === 'stone_upgrade' || stoneItemId === 'wiki_10214') {
    if (countDebiumStone(player, stoneItemId) < qty) return false;
    const baseHave = countInventoryItem(player, 'stone_upgrade');
    const takeBase = Math.min(qty, baseHave);
    if (takeBase > 0) consumeInventoryItem(player, 'stone_upgrade', takeBase);
    const takeAlt = qty - takeBase;
    if (takeAlt > 0) consumeInventoryItem(player, 'wiki_10214', takeAlt);
    return true;
  }
  return consumeInventoryItem(player, stoneItemId, qty);
}

function isStackableCategory(category: ItemDef['category']): boolean {
  return category === 'consumable' || category === 'material' || category === 'scroll' || category === 'ammo';
}

function wouldExceedMaxWeight(player: PlayerState, entries: Array<{ itemId: string; qty: number }>): boolean {
  const status = getWeightStatus(player);
  let addedWeight = 0;
  for (const { itemId, qty } of entries) {
    addedWeight += getItemUnitWeight(itemId) * Math.max(1, qty || 1);
  }
  return status.currentWeight + addedWeight > status.maxWeight;
}

function addItemToInventory(player: PlayerState, itemId: string, quantity = 1, plusLevel = 0): boolean {
  const itemDef = getItemDef(itemId);
  if (!itemDef) return false;
  const stackable = isStackableCategory(itemDef.category);

  if (stackable) {
    const existing = player.inventory.find((it) => it.itemId === itemId && !it.wrappedItem);
    if (existing) {
      existing.quantity += quantity;
      return true;
    }
  }

  if (player.inventory.length >= 80) {
    return false;
  }

  player.inventory.push({
    uid: nextUid('inv'),
    itemId,
    quantity,
    plusLevel,
  });
  return true;
}

function canAddItemsToInventory(player: PlayerState, entries: Array<{ itemId: string; qty: number }>): boolean {
  let neededSlots = 0;
  const virtualStackIds = new Set<string>();
  for (const { itemId } of entries) {
    const itemDef = getItemDef(itemId);
    if (!itemDef) return false;
    const stackable = isStackableCategory(itemDef.category);
    if (stackable) {
      const hasExisting =
        player.inventory.some((it) => it.itemId === itemId && !it.wrappedItem) || virtualStackIds.has(itemId);
      if (!hasExisting) {
        neededSlots += 1;
        virtualStackIds.add(itemId);
      }
    } else {
      neededSlots += 1;
    }
  }
  return player.inventory.length + neededSlots <= 80;
}

function ensureAndConsumeAmmo(
  ws: WebSocket,
  player: PlayerState,
  reqAmmoKind: ReturnType<typeof getRequiredAmmoKind>,
  consumeCount = 1,
): boolean {
  if (!reqAmmoKind) return true;
  const matchesReq = (itemId: string) => {
    const def = getItemDef(itemId);
    return Boolean(def && def.category === 'ammo' && def.ammoKind === reqAmmoKind);
  };

  if (!player.equipped.ammo || player.equipped.ammo.quantity <= 0 || !matchesReq(player.equipped.ammo.itemId)) {
    const bagIdx = player.inventory.findIndex((it) => it.quantity > 0 && matchesReq(it.itemId));
    if (bagIdx === -1) {
      const label = AMMO_KIND_LABELS[reqAmmoKind] ?? 'กระสุน';
      sendTo(ws, {
        type: 'notice',
        text: `ไม่มี${label}เหลืออยู่! กรุณาสวมใส่หรือซื้อ${label}จากร้านอาวุธ`,
        tone: 'warning',
      });
      return false;
    }
    const prevAmmo = player.equipped.ammo;
    const nextAmmo = player.inventory.splice(bagIdx, 1)[0];
    player.equipped.ammo = nextAmmo;
    if (prevAmmo && prevAmmo.quantity > 0) {
      addItemToInventory(player, prevAmmo.itemId, prevAmmo.quantity, 0);
    }
    const loadedName = getItemDef(nextAmmo.itemId)?.name ?? 'กระสุน';
    sendTo(ws, { type: 'notice', text: `ใส่ ${loadedName} (×${nextAmmo.quantity}) อัตโนมัติ`, tone: 'info' });
  }

  if (consumeCount > 0 && player.equipped.ammo) {
    const spent = Math.min(player.equipped.ammo.quantity, consumeCount);
    player.equipped.ammo.quantity -= spent;
    if (player.equipped.ammo.quantity <= 0) {
      const emptyName = getItemDef(player.equipped.ammo.itemId)?.name ?? 'ลูกธนู/กระสุน';
      player.equipped.ammo = null;
      const refillIdx = player.inventory.findIndex((it) => it.quantity > 0 && matchesReq(it.itemId));
      if (refillIdx !== -1) {
        const refill = player.inventory.splice(refillIdx, 1)[0];
        player.equipped.ammo = refill;
        const refillName = getItemDef(refill.itemId)?.name ?? 'กระสุน';
        sendTo(ws, { type: 'notice', text: `${emptyName} หมด — เติม ${refillName} (×${refill.quantity}) แล้ว`, tone: 'info' });
      } else {
        sendTo(ws, { type: 'notice', text: `${emptyName} หมดแล้ว!`, tone: 'warning' });
      }
    }
  }
  return true;
}

function refreshPlayerVitals(player: PlayerState) {
  const now = Date.now();
  const derived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    player.classId,
    player.buffUntil > now ? (player.activeBuffProfile ?? true) : false,
    player.collectedSpirits,
    player.race,
    player.fashion,
    player.activePet,
    player.mountRank ?? 0,
    player.skillLevels,
    player.c3UnlockedJobs,
    getActiveEventBuffForPlayer(player, serverEventRuntime.activeEventId, now),
  );
  player.maxHp = derived.maxHp;
  player.maxMp = derived.maxMp;
  player.hp = Math.min(player.hp, player.maxHp);
  player.mp = Math.min(player.mp, player.maxMp);
}

function cleanupTowerRunForPlayer(playerId: string) {
  towerRunsByPlayerId.delete(playerId);
  const towerMobs = monstersByMap.trial_tower ?? [];
  for (let i = towerMobs.length - 1; i >= 0; i -= 1) {
    if (towerMobs[i].towerOwnerId === playerId) {
      mobDamageMap.delete(towerMobs[i].uid);
      towerMobs.splice(i, 1);
    }
  }
}

function startTowerRunForPlayer(ws: WebSocket, player: PlayerState, floor: number, now: number) {
  const floorDef = getTowerFloorDef(floor);
  if (!floorDef) {
    sendTo(ws, { type: 'notice', text: 'ไม่พบข้อมูลชั้นหอคอยที่เลือก', tone: 'warning' });
    return;
  }
  const act = getPlayerActivity(player, now);
  if (floor > act.highestTowerFloor + 1) {
    sendTo(ws, {
      type: 'notice',
      text: `ต้องผ่านชั้นที่ ${act.highestTowerFloor + 1} ก่อนจึงจะท้าทายชั้นที่ ${floor} ได้`,
      tone: 'warning',
    });
    return;
  }
  cleanupTowerRunForPlayer(player.id);
  const towerMap = MAPS.trial_tower;
  player.mapId = 'trial_tower';
  activateServerMapCollision('trial_tower');
  const spawnPos = resolveMapPosition('trial_tower', towerMap.spawnX, towerMap.spawnY, 18);
  player.x = spawnPos.x;
  player.y = spawnPos.y;
  player.isMoving = false;
  refreshPlayerVitals(player);
  player.hp = player.maxHp;
  player.mp = player.maxMp;

  const towerMobs = monstersByMap.trial_tower ?? (monstersByMap.trial_tower = []);
  const count = floorDef.monsterIds.length;
  floorDef.monsterIds.forEach((mId, idx) => {
    const mDef = MONSTERS[mId];
    if (!mDef) return;
    const angle = (Math.PI * 2 * idx) / Math.max(1, count);
    const radius = count === 1 ? 0 : idx === 0 && floorDef.isBossFloor ? 0 : 120;
    const rawX = 700 + Math.cos(angle) * radius;
    const rawY = 390 + Math.sin(angle) * radius * 0.7;
    const pos = resolveMapPosition('trial_tower', rawX, rawY, mDef.radius);
    const scaledMaxHp = Math.max(80, Math.round(mDef.maxHp * floorDef.hpScale));
    towerMobs.push({
      uid: nextUid('twr'),
      monsterId: mDef.id,
      mapId: 'trial_tower',
      x: pos.x,
      y: pos.y,
      homeX: pos.x,
      homeY: pos.y,
      vx: 0,
      vy: 0,
      hp: scaledMaxHp,
      maxHp: scaledMaxHp,
      alive: true,
      respawnAt: now + 999_999_999,
      targetPlayerId: player.id,
      aiState: 'idle',
      windupUntil: 0,
      windupX: pos.x,
      windupY: pos.y,
      windupKind: 'melee',
      lastHitAt: 0,
      koAt: 0,
      towerOwnerId: player.id,
      towerFloor: floorDef.floor,
    });
  });

  towerRunsByPlayerId.set(player.id, {
    ownerPlayerId: player.id,
    floor: floorDef.floor,
    title: floorDef.title,
    isBossFloor: floorDef.isBossFloor,
    totalMobs: count,
    startedAt: now,
    expiresAt: now + floorDef.timeLimitSec * 1000,
    status: 'fighting',
  });

  sendTo(ws, {
    type: 'notice',
    text: `เข้าสู่หอคอยอสุรา ${floorDef.title} (เวลา ${floorDef.timeLimitSec} วิ)`,
    tone: 'success',
  });
}

function checkTowerWaveClear(ownerPlayerId: string, now: number) {
  const run = towerRunsByPlayerId.get(ownerPlayerId);
  if (!run || run.status !== 'fighting') return;
  const remaining = (monstersByMap.trial_tower ?? []).some((m) => m.towerOwnerId === ownerPlayerId && m.alive);
  if (remaining) return;

  run.status = 'cleared';
  const ownerSess = findSessionByPlayerId(ownerPlayerId);
  const player = ownerSess?.player;
  if (!player) return;
  const floorDef = getTowerFloorDef(run.floor);
  if (!floorDef) return;

  const act = getPlayerActivity(player, now);
  act.dailyTowerClears += 1;
  act.highestTowerFloor = Math.max(act.highestTowerFloor, floorDef.floor);
  player.gold += floorDef.rewardGold;
  player.cashGems = (player.cashGems ?? 0) + floorDef.rewardCashGems;
  applyExpAndLevelUp(player, floorDef.rewardExp);

  let milestoneNote = '';
  if (floorDef.milestoneItemId && getItemDef(floorDef.milestoneItemId)) {
    const qty = floorDef.milestoneItemQty ?? 1;
    const added = addItemToInventory(player, floorDef.milestoneItemId, qty, 0);
    const itemName = getItemDef(floorDef.milestoneItemId)?.name ?? floorDef.milestoneItemId;
    if (!added) {
      deliverMailToCharacter(player.characterId || player.id, player.name, {
        fromName: 'ผู้พิทักษ์หอคอยอสุรา',
        subject: `รางวัลพิชิตหอคอยชั้นที่ ${floorDef.floor}`,
        body: `ขอแสดงความยินดีกับการพิชิต ${floorDef.title}! กระเป๋าเต็มระบบจึงส่งของรางวัลมาที่จดหมาย`,
        attachments: {
          items: [{ uid: nextUid('mailinv'), itemId: floorDef.milestoneItemId, quantity: qty, plusLevel: 0 }],
        },
        kind: 'tower',
      });
      milestoneNote = ` · ${itemName} ×${qty} (ส่งเข้าจดหมาย)`;
    } else {
      milestoneNote = ` · ${itemName} ×${qty}`;
    }
  }
  persistPlayer(player, false);
  addFloatingText('trial_tower', {
    x: player.x,
    y: player.y - 46,
    text: `พิชิตชั้นที่ ${floorDef.floor}!`,
    tone: 'gold',
  });
  sendTo(ownerSess.ws, {
    type: 'notice',
    text: `พิชิตหอคอยชั้นที่ ${floorDef.floor} สำเร็จ! +${floorDef.rewardGold.toLocaleString()} G · +${floorDef.rewardExp} EXP · +${floorDef.rewardCashGems} โซล${milestoneNote}`,
    tone: 'success',
  });
}

function cleanupDungeonInstance(instanceId: string) {
  const run = dungeonRunsById.get(instanceId);
  if (!run) return;
  dungeonRunsById.delete(instanceId);
  for (const pid of run.memberPlayerIds) {
    if (dungeonInstanceByPlayerId.get(pid) === instanceId) {
      dungeonInstanceByPlayerId.delete(pid);
    }
  }
  const mapMobs = monstersByMap[run.mapId] ?? [];
  for (let i = mapMobs.length - 1; i >= 0; i -= 1) {
    if (mapMobs[i].dungeonInstanceId === instanceId) {
      mobDamageMap.delete(mapMobs[i].uid);
      activeBossWindupPattern.delete(mapMobs[i].uid);
      temporaryMobUids.delete(mapMobs[i].uid);
      mapMobs.splice(i, 1);
    }
  }
}

function removePlayerFromDungeonRun(playerId: string) {
  const instId = dungeonInstanceByPlayerId.get(playerId);
  if (!instId) return;
  dungeonInstanceByPlayerId.delete(playerId);
  const run = dungeonRunsById.get(instId);
  if (!run) return;
  run.memberPlayerIds = run.memberPlayerIds.filter((id) => id !== playerId);
  if (run.memberPlayerIds.length === 0) {
    cleanupDungeonInstance(instId);
  } else if (run.leaderPlayerId === playerId) {
    run.leaderPlayerId = run.memberPlayerIds[0];
  }
}

function spawnDungeonStageMobs(
  run: DungeonRunRuntime,
  dungeonDef: (typeof ASURA_DUNGEONS)[number],
  stageIdx: number,
  now: number,
) {
  const mapDef = MAPS[run.mapId];
  const stageDef = dungeonDef.stages[stageIdx];
  if (!mapDef || !stageDef) return;

  const mapMobs = monstersByMap[run.mapId] ?? (monstersByMap[run.mapId] = []);
  for (let i = mapMobs.length - 1; i >= 0; i -= 1) {
    if (mapMobs[i].dungeonInstanceId === run.instanceId) {
      mobDamageMap.delete(mapMobs[i].uid);
      activeBossWindupPattern.delete(mapMobs[i].uid);
      mapMobs.splice(i, 1);
    }
  }

  activateServerMapCollision(run.mapId);
  const bossSpawnHint =
    mapDef.monsterSpawns.find((sp) => sp.monsterId === dungeonDef.bossMonsterId) ??
    mapDef.monsterSpawns[Math.floor(mapDef.monsterSpawns.length / 2)];
  const rawCenterX = bossSpawnHint ? bossSpawnHint.x : Math.round(mapDef.width * 0.55);
  const rawCenterY = bossSpawnHint ? bossSpawnHint.y : Math.round(mapDef.height * 0.48);
  const arenaCenter = resolveMapPosition(run.mapId, rawCenterX, rawCenterY, 24);

  run.stage = stageDef.stage;
  run.stageTitle = stageDef.title;
  run.isBossStage = stageDef.isBossStage;
  run.totalMobs = stageDef.monsterIds.length;
  run.status = 'fighting';

  const count = stageDef.monsterIds.length;
  stageDef.monsterIds.forEach((mId, idx) => {
    const mDef = MONSTERS[mId];
    if (!mDef) return;
    const isMainBoss = mDef.isBoss && idx === 0;
    const angle = (Math.PI * 2 * idx) / Math.max(1, count);
    const radius = isMainBoss || count === 1 ? 0 : 95 + (idx % 2) * 35;
    const rawX = arenaCenter.x + Math.cos(angle) * radius;
    const rawY = arenaCenter.y + Math.sin(angle) * radius * 0.65;
    const pos = resolveMapPosition(run.mapId, rawX, rawY, mDef.radius, arenaCenter.x, arenaCenter.y);
    const scaledMaxHp = Math.max(120, Math.round(mDef.maxHp * stageDef.hpScale));
    mapMobs.push({
      uid: nextUid('dng'),
      monsterId: mDef.id,
      mapId: run.mapId,
      x: pos.x,
      y: pos.y,
      homeX: pos.x,
      homeY: pos.y,
      vx: 0,
      vy: 0,
      hp: scaledMaxHp,
      maxHp: scaledMaxHp,
      alive: true,
      respawnAt: now + 999_999_999,
      targetPlayerId: run.leaderPlayerId,
      aiState: 'idle',
      windupUntil: 0,
      windupX: pos.x,
      windupY: pos.y,
      windupKind: 'melee',
      lastHitAt: 0,
      koAt: 0,
      bossPhase: mDef.isBoss ? 1 : undefined,
      bossShieldHp: 0,
      bossEnragedUntil: 0,
      dungeonInstanceId: run.instanceId,
      dungeonStage: stageDef.stage,
    });
  });
}

function startDungeonRunForPlayer(ws: WebSocket, player: PlayerState, dungeonId: string, now: number) {
  const dungeonDef = getDungeonDef(dungeonId);
  if (!dungeonDef) {
    sendTo(ws, { type: 'notice', text: 'ไม่พบข้อมูลดันเจี้ยนที่เลือก', tone: 'warning' });
    return;
  }
  const minReqLv = Math.max(1, dungeonDef.recommendedLevel - 12);
  if (player.level < minReqLv) {
    sendTo(ws, {
      type: 'notice',
      text: `ต้องมีระดับ Lv.${minReqLv} ขึ้นไปจึงจะเข้าสู่ "${dungeonDef.name}" ได้`,
      tone: 'warning',
    });
    return;
  }

  const act = getPlayerActivity(player, now);
  if (!act.dailyDungeonEntriesById) act.dailyDungeonEntriesById = {};
  const entriesUsed = act.dailyDungeonEntriesById[dungeonDef.id] ?? 0;
  if (entriesUsed >= dungeonDef.dailyLimit) {
    sendTo(ws, {
      type: 'notice',
      text: `ลงดันเจี้ยน "${dungeonDef.name}" ครบโควตาวันนี้แล้ว (${dungeonDef.dailyLimit}/${dungeonDef.dailyLimit})`,
      tone: 'warning',
    });
    return;
  }

  const mapDef = MAPS[dungeonDef.mapId];
  if (!mapDef) {
    sendTo(ws, { type: 'notice', text: 'ไม่พบแผนที่ของดันเจี้ยนนี้', tone: 'warning' });
    return;
  }

  cleanupTowerRunForPlayer(player.id);
  removePlayerFromDungeonRun(player.id);

  // Gather solo or party participants
  const party = player.partyId ? parties.get(player.partyId) : undefined;
  const participants: Array<{ ws: WebSocket; player: PlayerState }> = [{ ws, player }];
  if (party) {
    for (const memberId of party.memberIds) {
      if (memberId === player.id) continue;
      const ms = findSessionByPlayerId(memberId);
      if (
        ms?.player &&
        ms.player.hp > 0 &&
        !ms.player.activeDuelId &&
        ms.player.level >= minReqLv
      ) {
        cleanupTowerRunForPlayer(ms.player.id);
        removePlayerFromDungeonRun(ms.player.id);
        participants.push({ ws: ms.ws, player: ms.player });
      }
    }
  }

  const instanceId = nextUid('dngrun');
  activateServerMapCollision(dungeonDef.mapId);
  const spawnPos = resolveMapPosition(dungeonDef.mapId, mapDef.spawnX, mapDef.spawnY, 18);

  const memberIds: string[] = [];
  for (let i = 0; i < participants.length; i += 1) {
    const part = participants[i];
    const p = part.player;
    const pAct = getPlayerActivity(p, now);
    if (!pAct.dailyDungeonEntriesById) pAct.dailyDungeonEntriesById = {};
    pAct.dailyDungeonEntriesById[dungeonDef.id] = (pAct.dailyDungeonEntriesById[dungeonDef.id] ?? 0) + 1;

    p.mapId = dungeonDef.mapId;
    p.x = spawnPos.x + (i % 3) * 18;
    p.y = spawnPos.y + Math.floor(i / 3) * 18;
    p.isMoving = false;
    p.ailmentDebuff = null;
    refreshPlayerVitals(p);
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    dungeonInstanceByPlayerId.set(p.id, instanceId);
    memberIds.push(p.id);
  }

  const firstStage = dungeonDef.stages[0];
  const run: DungeonRunRuntime = {
    instanceId,
    dungeonId: dungeonDef.id,
    dungeonName: dungeonDef.name,
    mapId: dungeonDef.mapId,
    leaderPlayerId: player.id,
    memberPlayerIds: memberIds,
    stage: firstStage.stage,
    totalStages: dungeonDef.stages.length,
    stageTitle: firstStage.title,
    isBossStage: firstStage.isBossStage,
    totalMobs: firstStage.monsterIds.length,
    startedAt: now,
    expiresAt: now + dungeonDef.timeLimitSec * 1000,
    status: 'fighting',
  };
  dungeonRunsById.set(instanceId, run);
  spawnDungeonStageMobs(run, dungeonDef, 0, now);

  for (const part of participants) {
    sendTo(part.ws, {
      type: 'notice',
      text: `เข้าสู่ดันเจี้ยน "${dungeonDef.name}" (${firstStage.title})! หลบวงเตือนสกิลบอสให้ดี!`,
      tone: 'success',
    });
  }
}

function checkDungeonStageClear(instanceId: string, now: number) {
  const run = dungeonRunsById.get(instanceId);
  if (!run || run.status !== 'fighting') return;
  const remaining = (monstersByMap[run.mapId] ?? []).some(
    (m) => m.dungeonInstanceId === instanceId && m.alive,
  );
  if (remaining) return;

  const dungeonDef = getDungeonDef(run.dungeonId);
  if (!dungeonDef) return;

  if (run.stage < run.totalStages) {
    run.status = 'stage_cleared';
    for (const pid of run.memberPlayerIds) {
      const sess = findSessionByPlayerId(pid);
      if (sess?.player) {
        addFloatingText(run.mapId, {
          x: sess.player.x,
          y: sess.player.y - 44,
          text: `ผ่านชั้นที่ ${run.stage}/${run.totalStages}!`,
          tone: 'gold',
        });
        sendTo(sess.ws, {
          type: 'notice',
          text: `เคลียร์ ${run.stageTitle} สำเร็จ! กด "ไปด่านถัดไป" เพื่อลุยชั้นต่อไป`,
          tone: 'success',
        });
      }
    }
    return;
  }

  // Final Boss Stage Cleared!
  run.status = 'dungeon_cleared';
  for (const pid of run.memberPlayerIds) {
    const sess = findSessionByPlayerId(pid);
    const member = sess?.player;
    if (!member) continue;

    const act = getPlayerActivity(member, now);
    if (!act.dungeonClearedIds) act.dungeonClearedIds = [];
    const isFirstClear = !act.dungeonClearedIds.includes(dungeonDef.id);
    if (isFirstClear) act.dungeonClearedIds.push(dungeonDef.id);
    act.dailyDungeonClears = (act.dailyDungeonClears ?? 0) + 1;
    act.totalDungeonClears = (act.totalDungeonClears ?? 0) + 1;

    member.gold += dungeonDef.rewardGold;
    member.cashGems = (member.cashGems ?? 0) + dungeonDef.rewardCashGems;
    applyExpAndLevelUp(member, dungeonDef.rewardExp);

    const overflowItems: InventoryItem[] = [];
    const grantedLabels: string[] = [];
    for (const ri of dungeonDef.rewardItems) {
      if (!getItemDef(ri.itemId)) continue;
      const itemName = getItemDef(ri.itemId)?.name ?? ri.itemId;
      if (addItemToInventory(member, ri.itemId, ri.qty, 0)) {
        grantedLabels.push(`${itemName} ×${ri.qty}`);
      } else {
        overflowItems.push({ uid: nextUid('dngmail'), itemId: ri.itemId, quantity: ri.qty, plusLevel: 0 });
      }
    }

    if (isFirstClear && dungeonDef.firstClearItem && getItemDef(dungeonDef.firstClearItem.itemId)) {
      const fc = dungeonDef.firstClearItem;
      const fcName = getItemDef(fc.itemId)?.name ?? fc.itemId;
      if (addItemToInventory(member, fc.itemId, fc.qty, 0)) {
        grantedLabels.push(`★ ${fcName} ×${fc.qty} (เคลียร์ครั้งแรก)`);
      } else {
        overflowItems.push({ uid: nextUid('dngmail'), itemId: fc.itemId, quantity: fc.qty, plusLevel: 0 });
      }
    }

    if (overflowItems.length > 0) {
      deliverMailToCharacter(member.characterId || member.id, member.name, {
        fromName: 'กองบัญชาการดันเจี้ยนอสุรา',
        subject: `สมบัติพิชิตดันเจี้ยน: ${dungeonDef.name}`,
        body: `ขอแสดงความยินดีกับการพิชิต ${dungeonDef.name}! กระเป๋าเต็มจึงส่งไอเทมรางวัลมาที่ตู้จดหมาย`,
        attachments: { items: overflowItems },
        kind: 'dungeon',
      });
    }

    persistPlayer(member, false);
    addFloatingText(run.mapId, {
      x: member.x,
      y: member.y - 48,
      text: `พิชิตดันเจี้ยนสำเร็จ!`,
      tone: 'gold',
    });
    sendTo(sess.ws, {
      type: 'notice',
      text: `พิชิต "${dungeonDef.name}" สำเร็จ! +${dungeonDef.rewardGold.toLocaleString()} G · +${dungeonDef.rewardExp.toLocaleString()} EXP · +${dungeonDef.rewardCashGems} โซล${grantedLabels.length ? ` · ${grantedLabels.join(', ')}` : ''}`,
      tone: 'success',
    });
  }

  const leaderName = findSessionByPlayerId(run.leaderPlayerId)?.player?.name ?? 'ผู้กล้า';
  broadcastChat({
    id: nextUid('chat'),
    channel: 'world',
    sender: 'DUNGEON CLEAR',
    text: `[ดันเจี้ยน] ${leaderName}${run.memberPlayerIds.length > 1 ? ` และปาร์ตี้ (${run.memberPlayerIds.length} คน)` : ''} พิชิต "${dungeonDef.name}" สำเร็จ!`,
    timestamp: now,
  });
}

function endDuelWithWinner(duel: ServerDuelSession, winner: PlayerState, loser: PlayerState, reason: string, now: number) {
  duelsById.delete(duel.id);
  winner.activeDuelId = null;
  loser.activeDuelId = null;

  const wAct = getPlayerActivity(winner, now);
  const lAct = getPlayerActivity(loser, now);
  wAct.pvpWins += 1;
  wAct.dailyPvpWins += 1;
  wAct.honorPoints += 25;
  lAct.pvpLosses += 1;
  lAct.honorPoints += 5;
  winner.gold += 350;

  refreshPlayerVitals(winner);
  refreshPlayerVitals(loser);
  winner.hp = winner.maxHp;
  winner.mp = winner.maxMp;
  loser.hp = loser.maxHp;
  loser.mp = loser.maxMp;
  persistPlayer(winner, false);
  persistPlayer(loser, false);

  const wSess = findSessionByPlayerId(winner.id);
  const lSess = findSessionByPlayerId(loser.id);
  if (wSess) {
    sendTo(wSess.ws, {
      type: 'notice',
      text: `ชนะการประลองกับ ${loser.name}! (+350 G · +25 เกียรติยศ)`,
      tone: 'success',
    });
  }
  if (lSess) {
    sendTo(lSess.ws, {
      type: 'notice',
      text: `${winner.name} ชนะการประลอง (${reason}) — ฟื้นพลังเต็มให้ทั้งคู่แล้ว`,
      tone: 'info',
    });
  }
  broadcastChat(
    {
      id: nextUid('chat'),
      channel: 'map',
      sender: 'ลานประลอง',
      text: `[PvP] ${winner.name} เอาชนะ ${loser.name} ในการประลอง 1v1!`,
      timestamp: now,
    },
    duel.mapId,
  );
}

function recordDamageAndCheckBossPhase(
  mob: MonsterEntity,
  mDef: (typeof MONSTERS)[string],
  attacker: PlayerState,
  rawDamage: number,
  now: number,
): number {
  let damage = Math.max(1, Math.round(rawDamage));
  if (hasCastleSiegeBuff(attacker)) {
    damage = Math.max(1, Math.round(damage * (1 + SIEGE_CASTLE_BONUS.atkPct / 100)));
  }

  // Track contribution for MVP ranking
  let dMap = mobDamageMap.get(mob.uid);
  if (!dMap) {
    dMap = {};
    mobDamageMap.set(mob.uid, dMap);
  }
  const prev = dMap[attacker.id];
  dMap[attacker.id] = {
    playerName: attacker.name,
    damage: (prev?.damage ?? 0) + damage,
  };
  mob.mvpTop = Object.values(dMap)
    .sort((a, b) => b.damage - a.damage)
    .slice(0, 3);

  // Boss Shield Absorption
  if (mob.bossShieldHp && mob.bossShieldHp > 0) {
    const absorbed = Math.min(mob.bossShieldHp, damage);
    mob.bossShieldHp -= absorbed;
    damage -= absorbed;
    if (mob.bossShieldHp <= 0) {
      mob.bossShieldHp = 0;
      addFloatingText(mob.mapId, { x: mob.x, y: mob.y - 46, text: 'เกราะอสุราแตก!', tone: 'gold' });
    }
  }

  if (damage > 0) {
    mob.hp = Math.max(0, mob.hp - damage);
  }
  mob.lastHitAt = now;
  mob.targetPlayerId = attacker.id;

  // Multi-Phase World Boss Mechanics
  if (mDef.isBoss && !mob.towerOwnerId && mob.hp > 0) {
    const hpRatio = mob.hp / Math.max(1, mob.maxHp);
    const curPhase = mob.bossPhase ?? 1;
    if (curPhase < 2 && hpRatio <= 0.65) {
      mob.bossPhase = 2;
      mob.bossShieldHp = Math.round(mob.maxHp * 0.14);
      addEffect(mob.mapId, {
        kind: 'holy_nova',
        asuraEffectName: 'asura_warlord_aura',
        x: mob.x,
        y: mob.y,
        radius: 170,
        color: '#f59e0b',
      });
      addFloatingText(mob.mapId, { x: mob.x, y: mob.y - 52, text: 'ระยะที่ 2: เกราะอสุรา!', tone: 'gold' });
      broadcastChat(
        {
          id: nextUid('chat'),
          channel: 'map',
          sender: 'BOSS PHASE',
          text: `${mDef.name} เข้าสู่ระยะที่ 2! สร้างเกราะอสุราและเรียกสมุนผู้พิทักษ์!`,
          timestamp: now,
        },
        mob.mapId,
      );
      const minionId = mDef.level >= 55 ? 'skeleton_warrior' : 'goblin_raider';
      const minionDef = MONSTERS[minionId];
      if (minionDef) {
        for (let i = 0; i < 2; i += 1) {
          const ang = i === 0 ? 0.8 : -2.3;
          const pos = resolveMapPosition(mob.mapId, mob.x + Math.cos(ang) * 90, mob.y + Math.sin(ang) * 70, minionDef.radius);
          const mUid = nextUid('min');
          temporaryMobUids.add(mUid);
          monstersByMap[mob.mapId].push({
            uid: mUid,
            monsterId: minionDef.id,
            mapId: mob.mapId,
            x: pos.x,
            y: pos.y,
            homeX: pos.x,
            homeY: pos.y,
            vx: 0,
            vy: 0,
            hp: minionDef.maxHp,
            maxHp: minionDef.maxHp,
            alive: true,
            respawnAt: now + 999_999_999,
            targetPlayerId: attacker.id,
            aiState: 'chase',
            windupUntil: 0,
            windupX: pos.x,
            windupY: pos.y,
            windupKind: 'melee',
            lastHitAt: now,
            koAt: 0,
            dungeonInstanceId: mob.dungeonInstanceId,
            dungeonStage: mob.dungeonStage,
          });
        }
      }
    } else if (curPhase < 3 && hpRatio <= 0.3) {
      mob.bossPhase = 3;
      mob.bossEnragedUntil = now + 30000;
      mob.aiState = 'windup';
      mob.windupKind = 'aoe';
      mob.windupX = mob.x;
      mob.windupY = mob.y;
      mob.windupUntil = now + 950;
      mob.windupDurationMs = 950;
      mob.windupRadius = 210;
      mob.windupElement = mDef.element as WeaponElement | undefined;
      mob.windupSkillName = 'พิโรธอสุรา (คลั่งเต็มพิกัด!)';
      addEffect(mob.mapId, {
        kind: 'firestorm',
        asuraEffectName: 'asura_earth_scream',
        x: mob.x,
        y: mob.y,
        radius: 210,
        color: '#ef4444',
      });
      addFloatingText(mob.mapId, { x: mob.x, y: mob.y - 52, text: 'ระยะที่ 3: คลั่งอสุรา!', tone: 'crit' });
      broadcastChat(
        {
          id: nextUid('chat'),
          channel: 'map',
          sender: 'BOSS ENRAGE',
          text: `${mDef.name} เข้าสู่ระยะที่ 3 (คลั่งเต็มพิกัด)! ระวังวงเวททำลายล้าง!`,
          timestamp: now,
        },
        mob.mapId,
      );
    }
  }
  return damage;
}

function applyPvpAndSiegeHit(
  attacker: PlayerState,
  rawPower: number,
  radius: number,
  castX: number,
  castY: number,
  isMagic: boolean,
  now: number,
) {
  // 1. Guild Castle Siege Crystal Damage
  if (attacker.mapId === 'guild_siege') {
    const distCrystal = Math.hypot(siegeRuntime.crystalX - castX, siegeRuntime.crystalY - castY);
    if (distCrystal <= radius + 68) {
      if (!attacker.guildId || !guilds.has(attacker.guildId)) {
        addFloatingText('guild_siege', { x: siegeRuntime.crystalX, y: siegeRuntime.crystalY - 45, text: 'ต้องมีกิลด์!', tone: 'miss' });
      } else if (attacker.guildId === siegeRuntime.ownerGuildId) {
        addFloatingText('guild_siege', { x: siegeRuntime.crystalX, y: siegeRuntime.crystalY - 45, text: 'กิลด์คุณครองปราสาทอยู่!', tone: 'info' as 'magic' });
      } else if (now < siegeRuntime.shieldUntil) {
        const rem = Math.ceil((siegeRuntime.shieldUntil - now) / 1000);
        addFloatingText('guild_siege', { x: siegeRuntime.crystalX, y: siegeRuntime.crystalY - 45, text: `โล่ป้องกัน (${rem}s)`, tone: 'magic' });
      } else {
        const g = guilds.get(attacker.guildId)!;
        const crystalDmg = Math.max(15, Math.round(rawPower * (hasCastleSiegeBuff(attacker) ? 1.15 : 1)));
        siegeRuntime.crystalHp = Math.max(0, siegeRuntime.crystalHp - crystalDmg);
        const existingG = siegeRuntime.damageByGuild.get(g.id);
        siegeRuntime.damageByGuild.set(g.id, {
          guildId: g.id,
          guildName: g.name,
          guildTag: g.tag,
          damage: (existingG?.damage ?? 0) + crystalDmg,
        });
        addEffect('guild_siege', {
          kind: 'slash',
          asuraEffectName: 'asura_impact',
          x: siegeRuntime.crystalX,
          y: siegeRuntime.crystalY,
          radius: 56,
          color: '#fbbf24',
        });
        addFloatingText('guild_siege', {
          x: siegeRuntime.crystalX + (Math.random() - 0.5) * 20,
          y: siegeRuntime.crystalY - 40,
          text: `ศิลาปราสาท -${crystalDmg}`,
          tone: 'crit',
        });
        if (siegeRuntime.crystalHp <= 0) {
          const topEntry = Array.from(siegeRuntime.damageByGuild.values()).sort((a, b) => b.damage - a.damage)[0];
          const winGuild = (topEntry ? guilds.get(topEntry.guildId) : undefined) ?? g;
          siegeRuntime.ownerGuildId = winGuild.id;
          siegeRuntime.ownerGuildName = winGuild.name;
          siegeRuntime.ownerGuildTag = winGuild.tag;
          siegeRuntime.capturedAt = now;
          siegeRuntime.totalCaptures += 1;
          siegeRuntime.guildCapturesById[winGuild.id] = (siegeRuntime.guildCapturesById[winGuild.id] ?? 0) + 1;
          siegeRuntime.crystalHp = SIEGE_CRYSTAL_MAX_HP;
          siegeRuntime.shieldUntil = now + SIEGE_SHIELD_DURATION_MS;
          siegeRuntime.damageByGuild.clear();
          winGuild.treasuryGold += 2500;
          winGuild.level = Math.min(10, 1 + Math.floor(winGuild.treasuryGold / 10000));
          serverDb.saveGuild(winGuild, false);
          serverDb.saveSiegeState(
            {
              ownerGuildId: siegeRuntime.ownerGuildId,
              ownerGuildName: siegeRuntime.ownerGuildName,
              ownerGuildTag: siegeRuntime.ownerGuildTag,
              capturedAt: siegeRuntime.capturedAt,
              totalCaptures: siegeRuntime.totalCaptures,
              guildCapturesById: siegeRuntime.guildCapturesById,
              lastTributeClaimByGuild: siegeRuntime.lastTributeClaimByGuild,
            },
            true,
          );
          deliverMailToCharacter(attacker.characterId || attacker.id, attacker.name, {
            fromName: 'กองบัญชาการศึกชิงปราสาท',
            subject: `ยึดครองปราสาทในนาม [${winGuild.tag}] ${winGuild.name}!`,
            body: `กิลด์ของคุณทำลายศิลาปราสาทสำเร็จ รับโบนัสคลังกิลด์ +2,500 G และบัฟปราสาท!`,
            attachments: { gold: 1200, cashGems: 20 },
            kind: 'siege',
          });
          broadcastChat({
            id: nextUid('chat'),
            channel: 'world',
            sender: 'GUILD SIEGE',
            text: `[ศึกชิงปราสาท] กิลด์ [${winGuild.tag}] ${winGuild.name} ทำลายผลึกศิลาและยึดครอง ${SIEGE_CASTLE_NAME} สำเร็จ!`,
            timestamp: now,
          });
        }
      }
    }
  }

  // 2. PvP Duel or Rival Guild Combat in guild_siege
  const mapPeers = getPlayersOnMap(attacker.mapId);
  for (const peerSess of mapPeers) {
    const target = peerSess.player;
    if (!target || target.id === attacker.id || target.hp <= 0) continue;
    if (target.invulnUntil && target.invulnUntil > now) continue;

    const activeDuel =
      attacker.activeDuelId && target.activeDuelId && attacker.activeDuelId === target.activeDuelId
        ? duelsById.get(attacker.activeDuelId)
        : undefined;
    const isDuelValid = Boolean(activeDuel && now >= activeDuel.countdownUntil);
    const isSiegeEnemy =
      attacker.mapId === 'guild_siege' &&
      Boolean(attacker.guildId && target.guildId && attacker.guildId !== target.guildId);

    if (!isDuelValid && !isSiegeEnemy) continue;
    if (Math.hypot(target.x - castX, target.y - castY) > radius + 24) continue;

    const tDerived = calculateDerivedStats(
      target.baseStats,
      target.level,
      target.equipped,
      target.classId,
      target.buffUntil > now ? (target.activeBuffProfile ?? true) : false,
      target.collectedSpirits,
      target.race,
      target.fashion,
      target.activePet,
      target.mountRank ?? 0,
      target.skillLevels,
      target.c3UnlockedJobs,
      getActiveEventBuffForPlayer(target, serverEventRuntime.activeEventId, now),
    );
    const pvpRaw = Math.max(8, Math.round((rawPower - (isMagic ? tDerived.mdef : tDerived.def) * 0.45) * 0.35));
    const dmg = Math.max(5, pvpRaw);
    target.lastHurtAt = now;

    if (isDuelValid && activeDuel && target.hp - dmg <= 1) {
      target.hp = 1;
      endDuelWithWinner(activeDuel, attacker, target, 'น็อกเอาต์', now);
      return;
    }
    target.hp = Math.max(0, target.hp - dmg);
    addFloatingText(attacker.mapId, {
      x: target.x + (Math.random() - 0.5) * 14,
      y: target.y - 34,
      text: `PvP -${dmg}`,
      tone: 'player_hurt',
    });
    if (target.hp <= 0 && isSiegeEnemy) {
      const aAct = getPlayerActivity(attacker, now);
      aAct.honorPoints += 10;
      addFloatingText(attacker.mapId, { x: attacker.x, y: attacker.y - 42, text: '+10 เกียรติยศ', tone: 'gold' });
    }
  }
}

function handleMonsterDeath(mob: MonsterEntity, killer: PlayerState, now: number) {
  const mDef = MONSTERS[mob.monsterId];
  if (!mDef) return;
  mob.alive = false;
  mob.koAt = now;
  mob.respawnAt = now + mDef.respawnMs;
  mob.targetPlayerId = null;
  mob.aiState = 'idle';
  mob.statusEffects = [];
  activeBossWindupPattern.delete(mob.uid);

  const killerAct = getPlayerActivity(killer, now);
  killer.killsTotal += 1;
  killerAct.dailyKills += 1;

  if (mob.towerOwnerId) {
    mobDamageMap.delete(mob.uid);
    checkTowerWaveClear(mob.towerOwnerId, now);
    return;
  }

  if (temporaryMobUids.has(mob.uid)) {
    temporaryMobUids.delete(mob.uid);
    mobDamageMap.delete(mob.uid);
    return;
  }

  const isEventMob = eventMobUids.has(mob.uid);
  if (isEventMob) {
    eventMobUids.delete(mob.uid);
  }

  if (mob.dungeonInstanceId) {
    mobDamageMap.delete(mob.uid);
    checkDungeonStageClear(mob.dungeonInstanceId, now);
  }

  if (mDef.isBoss && !mob.dungeonInstanceId) {
    killerAct.dailyBossKills += 1;
    killerAct.totalBossKills += 1;
  }

  const killerEventBuff = getActiveEventBuffForPlayer(killer, serverEventRuntime.activeEventId, now);
  const rawGoldDrop = mDef.goldMin + Math.floor(Math.random() * (mDef.goldMax - mDef.goldMin + 1));
  const goldDrop = Math.max(1, Math.round(rawGoldDrop * (1 + (killerEventBuff.goldPct ?? 0) / 100)));

  // Find nearby party members on the same map for shared EXP and quest kill sync
  const party = killer.partyId ? parties.get(killer.partyId) : undefined;
  const partyReceivers: PlayerState[] = [killer];
  if (party) {
    for (const memberId of party.memberIds) {
      if (memberId === killer.id) continue;
      const ms = findSessionByPlayerId(memberId);
      if (
        ms?.player &&
        ms.player.hp > 0 &&
        ms.player.mapId === mob.mapId &&
        Math.hypot(ms.player.x - mob.x, ms.player.y - mob.y) <= 1500
      ) {
        partyReceivers.push(ms.player);
      }
    }
  }

  const activeEvDef = getAsuraEventById(serverEventRuntime.activeEventId);
  for (const receiver of partyReceivers) {
    const evState = ensurePlayerEventState(receiver, now);
    if (activeEvDef) {
      const bonusStep = isEventMob || mob.mapId === activeEvDef.battleMapId ? 1 : 1;
      evState.eventKillsById[activeEvDef.id] = (evState.eventKillsById[activeEvDef.id] ?? 0) + bonusStep;
    }
    for (const qp of receiver.quests) {
      if (qp.status !== 'active') continue;
      const qDef = QUESTS.find((q) => q.id === qp.questId);
      if (qDef && qDef.targetMonsterId === mob.monsterId) {
        qp.kills = Math.min(qDef.requiredCount, qp.kills + 1);
        if (qp.kills >= qDef.requiredCount) {
          qp.status = 'completed';
        }
      }
    }
  }

  // Grant EXP (with Soul Gem / Fusion EXP bonus + Event Buff + Party bonus) & Pet EXP
  const killerDerived = calculateDerivedStats(
    killer.baseStats,
    killer.level,
    killer.equipped,
    killer.classId,
    killer.buffUntil > now ? (killer.activeBuffProfile ?? true) : false,
    killer.collectedSpirits,
    killer.race,
    killer.fashion,
    killer.activePet,
    killer.mountRank ?? 0,
    killer.skillLevels,
    killer.c3UnlockedJobs,
    killerEventBuff,
  );
  const siegeExpBonus = hasCastleSiegeBuff(killer) ? SIEGE_CASTLE_BONUS.expPct : 0;
  const marvelExpBonus =
    killer.marvelBuffUntil && killer.marvelBuffUntil > now && killer.marvelBuffKind === 'exp_100' ? 100 : 0;
  const fortuneExpBonus =
    killer.fortuneLuckUntil && killer.fortuneLuckUntil > now
      ? killer.fortuneLuckTier === 'great'
        ? 15
        : killer.fortuneLuckTier === 'good'
          ? 5
          : 0
      : 0;
  const houseExpBonus = killer.houseBuffUntil && killer.houseBuffUntil > now ? 10 : 0;
  const baseExpGain = Math.max(
    1,
    Math.round(
      mDef.expReward *
        (1 +
          ((killerDerived.expRatePct ?? 0) +
            siegeExpBonus +
            marvelExpBonus +
            fortuneExpBonus +
            houseExpBonus) /
            100),
    ),
  );
  const partyMult = partyReceivers.length > 1 ? 1 + Math.min(0.8, (partyReceivers.length - 1) * 0.25) : 1;
  const perMemberExp =
    partyReceivers.length > 1
      ? Math.max(1, Math.round((baseExpGain * partyMult) / partyReceivers.length))
      : baseExpGain;

  // Authentic Asura Parvel (Lv.21+ mentoring Cadet <=21 -> ค่าชื่อเสียง) & Marvel (Lv.61+ mentoring Lv.21..60 -> ค่าบารมี)
  if (partyReceivers.length === 2) {
    const [pA, pB] = partyReceivers;
    const awardMentorCurrency = (mentor: PlayerState, apprentice: PlayerState) => {
      if (mentor.level >= 21 && mentor.classId !== 'cadet' && apprentice.classId === 'cadet' && apprentice.level <= 21) {
        mentor.mentorFame = (mentor.mentorFame ?? 0) + 1;
      }
      if (mentor.level >= 61 && apprentice.level >= 21 && apprentice.level <= 60) {
        mentor.mentorPrestige = (mentor.mentorPrestige ?? 0) + 1;
      }
    };
    awardMentorCurrency(pA, pB);
    awardMentorCurrency(pB, pA);
  }

  let killerLeveledUp = false;
  let killerOldLevel = killer.level;
  for (const receiver of partyReceivers) {
    const oldLv = receiver.level;
    const lvlRes = applyExpAndLevelUp(receiver, perMemberExp);
    if (receiver.id === killer.id) {
      killerLeveledUp = lvlRes.leveledUp;
      killerOldLevel = oldLv;
    } else if (lvlRes.leveledUp) {
      addEffect(mob.mapId, {
        kind: 'level_up',
        asuraEffectName: 'cleric_m_god_decree',
        x: receiver.x,
        y: receiver.y,
        radius: 75,
        color: '#fbbf24',
      });
      persistPlayer(receiver, false);
    }
  }

  addFloatingText(mob.mapId, {
    x: mob.x,
    y: mob.y - 24,
    text: partyReceivers.length > 1 ? `+${perMemberExp} EXP (ปาร์ตี้)` : `+${perMemberExp} EXP`,
    tone: 'exp',
  });

  if (killer.activePet) {
    const petExpGain = Math.max(8, Math.round(mDef.expReward * 0.45));
    const petLvl = applyPetExp(killer.activePet, petExpGain);
    if (petLvl.leveledUp || petLvl.newlyLearnedSkills.length > 0) {
      refreshPlayerVitals(killer);
      if (petLvl.leveledUp) {
        addFloatingText(mob.mapId, {
          x: killer.x - 16,
          y: killer.y - 44,
          text: `${killer.activePet.name} Lv.${petLvl.newLevel}!`,
          tone: 'gold',
        });
      }
      if (petLvl.newlyLearnedSkills.length > 0) {
        const names = petLvl.newlyLearnedSkills
          .map((sid) => getPetSkillDef(sid)?.name ?? `#${sid}`)
          .join(', ');
        addFloatingText(mob.mapId, {
          x: killer.x,
          y: killer.y - 62,
          text: `สกิลคู่หูใหม่: ${names}`,
          tone: 'gold',
        });
        for (const sess of sessions.values()) {
          if (sess.player?.id === killer.id) {
            sendTo(sess.ws, {
              type: 'notice',
              text: `${killer.activePet.name} Lv.${petLvl.newLevel} สุ่มได้รับทักษะคู่หู: ${names}!`,
              tone: 'success',
            });
            break;
          }
        }
      }
    }
  }

  // Profession EXP & Hunting / Skinning drops (9001 ล่าสัตว์, 9004 ลอกหนังสัตว์)
  if (!killer.professions) killer.professions = createDefaultProfessions();
  const huntProg = killer.professions[9001] ?? (killer.professions[9001] = { level: 1, exp: 0 });
  const skinProg = killer.professions[9004] ?? (killer.professions[9004] = { level: 1, exp: 0 });
  const huntTier = Math.min(5, huntProg.level);
  const skinTier = Math.min(5, skinProg.level);

  const raceStr = `${mDef.race ?? ''} ${mDef.name}`;
  if (Math.random() < 0.34) {
    let meatId = 'wiki_5148';
    if (/ปลา|ปู|เงือก|น้ำ|กุ้ง|หอย/.test(raceStr)) meatId = 'wiki_5148';
    else if (/นก|วิหค|ค้างคาว|อินทรี|แร้ง|ผึ้ง|แมลง/.test(raceStr)) meatId = 'wiki_3825';
    else if (/มังกร|ไวเวิร์น|อสูร/.test(raceStr)) meatId = 'wiki_5149';
    else {
      const pool9001 = getGatherItemsForNode(9001, huntTier);
      if (pool9001.length > 0) meatId = pool9001[Math.floor(Math.random() * pool9001.length)];
    }
    if (getItemDef(meatId)) {
      addItemToInventory(killer, meatId, 1, 0);
    }
    applyProfessionExp(huntProg, 12 + Math.floor(mDef.level * 0.6), 5);
  }

  if (Math.random() < 0.28) {
    const pool9004 = getGatherItemsForNode(9004, skinTier);
    const hideId = pool9004.length > 0 ? pool9004[Math.floor(Math.random() * pool9004.length)] : 'wiki_5500';
    if (getItemDef(hideId)) {
      addItemToInventory(killer, hideId, 1, 0);
    }
    applyProfessionExp(skinProg, 10 + Math.floor(mDef.level * 0.5), 5);
  }

  if (killerLeveledUp) {
    persistPlayer(killer, false);
    addEffect(mob.mapId, {
      kind: 'level_up',
      asuraEffectName: 'cleric_m_god_decree',
      x: killer.x,
      y: killer.y,
      radius: 75,
      color: '#fbbf24',
    });
    broadcastChat(
      {
        id: nextUid('chat'),
        channel: 'system',
        sender: 'ระบบ',
        text: `${killer.name} เลื่อนระดับเป็น Lv.${killer.level}! (จาก Lv.${killerOldLevel})`,
        timestamp: now,
      },
      mob.mapId,
    );
  }

  // Broadcast MVP Boss Kill & Distribute MVP Mailbox Chests by Contribution (Open-world bosses)
  if (mDef.isBoss && !mob.dungeonInstanceId) {
    const contribMap = mobDamageMap.get(mob.uid) ?? {};
    mobDamageMap.delete(mob.uid);
    mob.bossPhase = 1;
    mob.bossShieldHp = 0;
    mob.bossEnragedUntil = 0;
    mob.mvpTop = undefined;

    const ranked = Object.entries(contribMap)
      .sort((a, b) => b[1].damage - a[1].damage)
      .slice(0, 3);
    const mvpPlayerId = ranked[0]?.[0] ?? killer.id;
    const mvpSess = findSessionByPlayerId(mvpPlayerId);
    const mvpWinner = mvpSess?.player ?? killer;

    const isWorldBoss = mDef.rank === 'บอส';
    for (let i = 0; i < ranked.length; i += 1) {
      const [pid, info] = ranked[i];
      const pSess = findSessionByPlayerId(pid);
      const targetP = pSess?.player;
      if (!targetP) continue;
      const isFirst = i === 0;
      const bonusGold = isFirst ? (isWorldBoss ? 3500 : 1400) : isWorldBoss ? 1200 : 500;
      const bonusGems = isFirst ? (isWorldBoss ? 35 : 15) : isWorldBoss ? 12 : 6;
      const chestItemId = isFirst ? (mDef.level >= 50 ? 'wiki_10992' : 'wiki_2362') : 'stone_upgrade';
      const items = getItemDef(chestItemId)
        ? [{ uid: nextUid('mvp'), itemId: chestItemId, quantity: isFirst ? 2 : 1, plusLevel: 0 }]
        : [];
      deliverMailToCharacter(targetP.characterId || targetP.id, targetP.name, {
        fromName: 'สมาคมนักล่าอสุรา (MVP)',
        subject: isFirst
          ? `รางวัล MVP อันดับ 1 · ปราบ ${mDef.name}`
          : `รางวัลร่วมปราบบอสอันดับ ${i + 1} · ${mDef.name}`,
        body: `คุณสร้างความเสียหายรวม ${info.damage.toLocaleString()} หน่วย ต่อ ${mDef.name} (Lv.${mDef.level}) ณ ${MAPS[mob.mapId].name}`,
        attachments: { gold: bonusGold, cashGems: bonusGems, items },
        kind: 'mvp',
      });
      if (pSess) {
        sendTo(pSess.ws, {
          type: 'notice',
          text: isFirst
            ? `คุณคว้าตำแหน่ง MVP อันดับ 1 เหนือ ${mDef.name}! รางวัลถูกส่งเข้าตู้จดหมายแล้ว`
            : `คุณติดอันดับ ${i + 1} ปราบ ${mDef.name}! รางวัลผู้ร่วมล่าถูกส่งเข้าจดหมายแล้ว`,
          tone: 'success',
        });
      }
    }

    broadcastChat({
      id: nextUid('chat'),
      channel: 'world',
      sender: 'MVP ประกาศ',
      text: isWorldBoss
        ? `[WORLD BOSS MVP] ${mvpWinner.name} คว้า MVP ปราบมหาบอส ${mDef.name} (Lv.${mDef.level}) ณ ${MAPS[mob.mapId].name} สำเร็จ!`
        : `[MINIBOSS] ${mvpWinner.name} กำจัด ${mDef.name} ณ ${MAPS[mob.mapId].name}!`,
      timestamp: now,
    });
  } else {
    mobDamageMap.delete(mob.uid);
  }

  // Spawn gold loot on ground
  lootByMap[mob.mapId].push({
    uid: nextUid('loot'),
    mapId: mob.mapId,
    x: mob.x + (Math.random() - 0.5) * 28,
    y: mob.y + (Math.random() - 0.5) * 28,
    gold: goldDrop,
    isMvp: Boolean(mDef.isBoss),
    createdAt: now,
  });

  // Spawn item drops on ground (LUK, Drop Rate, Marvel & Lulu Fortune increase drop luck)
  const marvelDropBonus =
    killer.marvelBuffUntil && killer.marvelBuffUntil > now && killer.marvelBuffKind === 'drop_20' ? 20 : 0;
  const fortuneDropBonus =
    killer.fortuneLuckUntil && killer.fortuneLuckUntil > now
      ? killer.fortuneLuckTier === 'great'
        ? 20
        : killer.fortuneLuckTier === 'good'
          ? 10
          : 5
      : 0;
  const dropBonus = 1 + ((killerDerived.dropRatePct ?? 0) + marvelDropBonus + fortuneDropBonus) / 100;
  const lukFactor = (1 + Math.max(0, (killer.baseStats.luk ?? 5) - 5) * 0.006) * dropBonus;
  for (const drop of mDef.drops) {
    if (Math.random() <= Math.min(1, drop.chance * lukFactor)) {
      lootByMap[mob.mapId].push({
        uid: nextUid('loot'),
        mapId: mob.mapId,
        x: mob.x + (Math.random() - 0.5) * 44,
        y: mob.y + (Math.random() - 0.5) * 44,
        gold: 0,
        itemId: drop.itemId,
        plusLevel: 0,
        isMvp: Boolean(mDef.isBoss && drop.itemId !== 'pot_hp_med'),
        createdAt: now,
      });
    }
  }

  // Asura System & Modify Drops (Enhance shards, Ether, Colored Debium, Chance/Protect catalysts, Gem Mods, Snacks)
  const spawnGroundDrop = (itemId: string, isMvp = false) => {
    if (!getItemDef(itemId)) return;
    lootByMap[mob.mapId].push({
      uid: nextUid('loot'),
      mapId: mob.mapId,
      x: mob.x + (Math.random() - 0.5) * 52,
      y: mob.y + (Math.random() - 0.5) * 52,
      gold: 0,
      itemId,
      plusLevel: 0,
      isMvp,
      createdAt: now,
    });
  };

  if (Math.random() <= 0.18 * lukFactor) spawnGroundDrop('wiki_2210');
  if (Math.random() <= 0.1 * lukFactor) spawnGroundDrop('wiki_2456');
  if (mDef.level >= 15 && Math.random() <= 0.08 * lukFactor) {
    const snackPool = ['wiki_2249', 'wiki_2250', 'wiki_2252', 'wiki_2287', 'wiki_2288', 'wiki_2285'];
    spawnGroundDrop(snackPool[Math.floor(Math.random() * snackPool.length)]);
  }
  if (mDef.level >= 22 && Math.random() <= 0.09 * lukFactor) {
    spawnGroundDrop(Math.random() < 0.55 ? 'wiki_2362' : 'wiki_10941');
  }
  if (mDef.level >= 28 && Math.random() <= 0.07 * lukFactor) {
    const modPool = ['wiki_10215', 'wiki_10216', 'wiki_10217', 'wiki_10218', 'wiki_10219', 'wiki_2062', 'wiki_2065'];
    spawnGroundDrop(modPool[Math.floor(Math.random() * modPool.length)]);
  }
  if (mDef.level >= 35 && Math.random() <= 0.06 * lukFactor) {
    spawnGroundDrop(Math.random() < 0.5 ? 'wiki_9994' : 'wiki_10987');
  }

  if (mDef.isBoss) {
    const coins = ['wiki_10262', 'wiki_10263', 'wiki_10264', 'wiki_10265', 'wiki_10266'];
    const coinPick = coins[Math.min(coins.length - 1, Math.floor(mDef.level / 20))];
    spawnGroundDrop(coinPick, true);
    spawnGroundDrop(mDef.level >= 40 ? 'wiki_2362' : 'wiki_2210', true);
    spawnGroundDrop(Math.random() < 0.5 ? 'wiki_10996' : 'wiki_10987', true);
    const gemDrops = ['wiki_10992', 'wiki_10993', 'wiki_10994', 'wiki_10995'];
    if (Math.random() <= 0.55) {
      spawnGroundDrop(gemDrops[Math.floor(Math.random() * gemDrops.length)], true);
    }
    if (Math.random() <= 0.45) {
      const debiumColors = ['wiki_10215', 'wiki_10216', 'wiki_10217', 'wiki_10218', 'wiki_10219', 'wiki_10939', 'wiki_10940'];
      spawnGroundDrop(debiumColors[Math.floor(Math.random() * debiumColors.length)], true);
    }
    if (Math.random() <= 0.45) {
      const catalysts = ['wiki_2061', 'wiki_2062', 'wiki_2065', 'wiki_2066', 'wiki_2067', 'wiki_2068', 'wiki_2242'];
      spawnGroundDrop(catalysts[Math.floor(Math.random() * catalysts.length)], true);
    }
    if (Math.random() <= 0.4) {
      const gemMods = ['wiki_10988', 'wiki_10989', 'wiki_10990', 'wiki_10991'];
      spawnGroundDrop(gemMods[Math.floor(Math.random() * gemMods.length)], true);
    }
    if (Math.random() <= 0.45) {
      spawnGroundDrop(mDef.level >= 60 ? 'wiki_9996' : 'wiki_9995', true);
    }
    if (Math.random() <= 0.4) {
      spawnGroundDrop(mDef.level >= 55 ? 'wiki_10943' : 'wiki_10942', true);
    }
    if (Math.random() <= 0.28) {
      const petDrops = ['wiki_40023', 'wiki_40024', 'wiki_40025', 'wiki_40026', 'wiki_40046', 'wiki_40047'];
      spawnGroundDrop(petDrops[Math.floor(Math.random() * petDrops.length)], true);
    }
    // Character Rebirth Divine Offerings & Race Seals
    if (Math.random() <= 0.55) {
      const offering = REBIRTH_OFFERINGS[Math.floor(Math.random() * REBIRTH_OFFERINGS.length)];
      if (offering) spawnGroundDrop(offering.itemId, true);
    }
    if (Math.random() <= 0.35) {
      spawnGroundDrop(Math.random() < 0.5 ? 'wiki_10259' : 'wiki_10261', true);
    }
  }

  // Seasonal Event & Festival Currency Drops (เหรียญกิจกรรม / ชิ้นส่วนลูกแก้ว / ของเทศกาล)
  if (isEventMob || mDef.isBoss || Math.random() <= 0.28 * lukFactor) {
    spawnGroundDrop(EVENT_CURRENCY_ITEMS.COIN, isEventMob || mDef.isBoss);
    if (mDef.isBoss) {
      spawnGroundDrop(EVENT_CURRENCY_ITEMS.COIN, true);
    }
  }
  if (mDef.isBoss ? Math.random() <= 0.48 : Math.random() <= 0.1 * lukFactor) {
    spawnGroundDrop(EVENT_CURRENCY_ITEMS.ORB_SHARD, mDef.isBoss);
  }
  if (serverEventRuntime.activeEventId === 'event_china_new_year' && (isEventMob || Math.random() <= 0.14)) {
    spawnGroundDrop('wiki_20185', isEventMob);
  } else if (serverEventRuntime.activeEventId === 'festival_valentine' && (isEventMob || Math.random() <= 0.16)) {
    spawnGroundDrop('wiki_20016', isEventMob);
  } else if (serverEventRuntime.activeEventId === 'festival_loy_krathong' && (isEventMob || Math.random() <= 0.18)) {
    spawnGroundDrop('wiki_10445', isEventMob);
  }

  // Buffy's "หนูขี้เกียจเก็บของ" Auto-Loot immediately collects drops around the killer
  if (killer.autoLootUntil && killer.autoLootUntil > now) {
    autoCollectDropsForPlayer(killer, 260);
  }
}

function autoCollectDropsForPlayer(player: PlayerState, radius: number) {
  const drops = lootByMap[player.mapId];
  if (!drops || drops.length === 0) return;
  for (let i = drops.length - 1; i >= 0; i -= 1) {
    const drop = drops[i];
    if (Math.hypot(drop.x - player.x, drop.y - player.y) > radius) continue;
    if (drop.gold > 0) {
      player.gold += drop.gold;
      addFloatingText(player.mapId, {
        x: player.x,
        y: player.y - 36,
        text: `+${drop.gold} G`,
        tone: 'gold',
      });
      drops.splice(i, 1);
    } else if (drop.itemId) {
      if (wouldExceedMaxWeight(player, [{ itemId: drop.itemId, qty: 1 }])) continue;
      if (addItemToInventory(player, drop.itemId, 1, drop.plusLevel ?? 0)) {
        const itemName = getItemDef(drop.itemId)?.name ?? drop.itemId;
        addFloatingText(player.mapId, {
          x: player.x,
          y: player.y - 36,
          text: `เก็บ ${itemName}`,
          tone: 'gold',
        });
        drops.splice(i, 1);
      }
    }
  }
}

const DEFAULT_GM_UNLOCK_SALT = 'asurin_gm_v1_9f4c2b8a';
const DEFAULT_GM_UNLOCK_HASH_HEX =
  '22156dd5c3a392244db54f8558227cf79aad4ca74a22f53c6fa22487ca67be2f';

function verifyGmUnlockCommand(rawChatText: string): boolean {
  const trimmed = rawChatText.trim();
  if (!trimmed.startsWith('/')) return false;
  const candidate = trimmed.replace(/^\/+/, '');
  if (!candidate) return false;

  const envOverride = process.env.GM_UNLOCK_COMMAND?.trim().replace(/^\/+/, '');
  if (envOverride) {
    const candidateBuf = Buffer.from(candidate, 'utf8');
    const expectedBuf = Buffer.from(envOverride, 'utf8');
    if (candidateBuf.length !== expectedBuf.length) return false;
    return crypto.timingSafeEqual(candidateBuf, expectedBuf);
  }

  const derived = crypto.scryptSync(candidate, DEFAULT_GM_UNLOCK_SALT, 32);
  const expected = Buffer.from(DEFAULT_GM_UNLOCK_HASH_HEX, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function hydrateSavedPlayer(
  saved: Partial<PlayerState>,
  newId: string,
  trustServerGm = false,
): PlayerState | null {
  if (!saved || typeof saved.name !== 'string' || !saved.classId) {
    return null;
  }
  const legacyMap: Record<string, keyof typeof CLASSES> = { mage: 'caster' };
  const resolvedClass = CLASSES[saved.classId]
    ? saved.classId
    : legacyMap[String(saved.classId)] ?? 'cadet';
  const base = createStarterPlayer(newId, saved.name, resolvedClass, saved.fashion);
  if (saved.race === 'human' || saved.race === 'asura') {
    base.race = saved.race;
  }
  if (Array.isArray(saved.unlockedJobs)) {
    const validJobs = saved.unlockedJobs.filter((j) => Boolean(JOBS[j]) && JOBS[j].race === base.race);
    base.unlockedJobs = [...new Set([resolvedClass, ...validJobs])];
  }
  if (Array.isArray(saved.collectedSpirits)) {
    base.collectedSpirits = [
      ...new Set(saved.collectedSpirits.filter((j) => Boolean(JOBS[j]) && JOBS[j].race === base.race)),
    ];
  }
  if (Array.isArray(saved.ownedFashionKeys)) {
    base.ownedFashionKeys = saved.ownedFashionKeys.filter((k) => typeof k === 'string').slice(0, 400);
  }
  if (saved.fashion) {
    base.fashion = createDefaultFashion(saved.fashion);
  }
  if (typeof saved.level === 'number' && saved.level >= 1 && saved.level <= 99) {
    base.level = Math.floor(saved.level);
    base.expToNext = expRequiredForLevel(base.level);
  }
  if (typeof saved.exp === 'number' && saved.exp >= 0) {
    base.exp = Math.floor(saved.exp);
  }
  if (typeof saved.gold === 'number' && saved.gold >= 0) {
    base.gold = Math.floor(saved.gold);
  }
  if (typeof saved.statPoints === 'number' && saved.statPoints >= 0) {
    base.statPoints = Math.floor(saved.statPoints);
  }
  if (typeof saved.killsTotal === 'number' && saved.killsTotal >= 0) {
    base.killsTotal = Math.floor(saved.killsTotal);
  }
  if (saved.baseStats) {
    base.baseStats = {
      str: Math.max(1, Number(saved.baseStats.str) || base.baseStats.str),
      agi: Math.max(1, Number(saved.baseStats.agi) || base.baseStats.agi),
      vit: Math.max(1, Number(saved.baseStats.vit) || base.baseStats.vit),
      int: Math.max(1, Number(saved.baseStats.int) || base.baseStats.int),
      dex: Math.max(1, Number(saved.baseStats.dex) || base.baseStats.dex),
      luk: Math.max(1, Number(saved.baseStats.luk) || base.baseStats.luk || 5),
    };
  }
  if (saved.activeElement && ELEMENT_OPTIONS.includes(saved.activeElement)) {
    base.activeElement = saved.activeElement;
  }
  const validColors: DebiumColorId[] = ['red', 'purple', 'blue', 'green', 'yellow', 'orange', 'rainbow'];
  const validGemTypes: GemSlotType[] = ['attack', 'defense', 'support', 'special'];
  const sanitizeGearItem = (raw: InventoryItem, prefix: string): InventoryItem => ({
    uid: nextUid(prefix),
    itemId: raw.itemId,
    quantity: Math.max(1, Math.floor(raw.quantity || 1)),
    plusLevel: Math.max(0, Math.min(16, Math.floor(raw.plusLevel || 0))),
    debiumColor: raw.debiumColor && validColors.includes(raw.debiumColor) ? raw.debiumColor : undefined,
    enhanceTier: typeof raw.enhanceTier === 'number' ? Math.max(0, Math.min(4, Math.floor(raw.enhanceTier))) : 0,
    enhanceStep: typeof raw.enhanceStep === 'number' ? Math.max(0, Math.min(9, Math.floor(raw.enhanceStep))) : 0,
    rebirthLevel: typeof raw.rebirthLevel === 'number' ? Math.max(0, Math.min(6, Math.floor(raw.rebirthLevel))) : 0,
    fusionOptions: Array.isArray(raw.fusionOptions) ? raw.fusionOptions.slice(0, 3) : undefined,
    gemSlotType: raw.gemSlotType && validGemTypes.includes(raw.gemSlotType) ? raw.gemSlotType : undefined,
    gemSlotLevel: typeof raw.gemSlotLevel === 'number' ? Math.max(1, Math.min(3, Math.floor(raw.gemSlotLevel))) : undefined,
    socketedGem: raw.socketedGem ?? null,
  });

  if (Array.isArray(saved.extractedFusionOptions)) {
    base.extractedFusionOptions = saved.extractedFusionOptions.slice(0, 3);
  }

  if (saved.equipped) {
    base.equipped = createEmptyEquippedGear();
    for (const eqSlot of ALL_EQUIP_SLOTS) {
      const raw = saved.equipped[eqSlot];
      if (!raw || !getItemDef(raw.itemId)) continue;
      if (eqSlot === 'ammo') {
        base.equipped.ammo = sanitizeGearItem(raw, 'eq');
      } else {
        base.equipped[eqSlot] = { ...sanitizeGearItem(raw, 'eq'), quantity: 1 };
      }
    }
  }
  if (Array.isArray(saved.inventory)) {
    base.inventory = saved.inventory
      .filter((it) => it && getItemDef(it.itemId) && it.quantity > 0)
      .slice(0, 80)
      .map((it) => sanitizeGearItem(it, 'inv'));
  }
  if (saved.professions && typeof saved.professions === 'object') {
    const merged = createDefaultProfessions();
    for (const p of ASURA_PROFESSIONS) {
      const savedP = (saved.professions as Record<number, { level?: number; exp?: number }>)[p.id];
      if (savedP && typeof savedP.level === 'number') {
        merged[p.id] = {
          level: Math.max(1, Math.min(p.maxLevel, Math.floor(savedP.level))),
          exp: Math.max(0, Math.floor(savedP.exp || 0)),
        };
      }
    }
    base.professions = merged;
  }
  if (saved.activePet && typeof saved.activePet.petId === 'number') {
    const petDef = ASURA_PETS.find((pt) => pt.id === saved.activePet!.petId);
    const rentalDef = saved.activePet.rentalId
      ? ASURA_RENTAL_PETS.find((rt) => rt.id === saved.activePet!.rentalId)
      : undefined;
    if (petDef || rentalDef) {
      const validSkills = Array.isArray(saved.activePet.skills)
        ? saved.activePet.skills.filter((sid) => Boolean(getPetSkillDef(sid)?.learnable)).slice(0, 3)
        : [];
      const preservedMorph = saved.activePet.morphName?.trim() || undefined;
      base.activePet = {
        petId: petDef ? petDef.id : saved.activePet.petId,
        name: petDef ? petDef.name : rentalDef!.name,
        line: petDef ? petDef.line : rentalDef!.roleSummary,
        imgUrl: preservedMorph && saved.activePet.imgUrl ? saved.activePet.imgUrl : petDef ? petDef.imgUrl : rentalDef!.imgUrl,
        level: Math.max(1, Math.min(99, Math.floor(saved.activePet.level || 1))),
        exp: Math.max(0, Math.floor(saved.activePet.exp || 0)),
        hunger: Math.max(0, Math.min(100, Math.floor(saved.activePet.hunger ?? 100))),
        skills: validSkills,
        controlMode: saved.activePet.controlMode === 'passive' ? 'passive' : 'assist',
        isRental: Boolean(rentalDef || saved.activePet.isRental),
        rentalId: rentalDef ? rentalDef.id : saved.activePet.rentalId,
        morphName: preservedMorph,
      };
      ensurePetSkillsForLevel(base.activePet);
    }
  }
  if (typeof saved.mountRank === 'number') {
    base.mountRank = Math.max(0, Math.min(4, Math.floor(saved.mountRank)));
  }
  if (typeof saved.rebirthCount === 'number') {
    base.rebirthCount = Math.max(0, Math.min(CHARACTER_REBIRTH_MAX, Math.floor(saved.rebirthCount)));
    base.rebirthBonusPoints = base.rebirthCount * 33;
  }
  if (Array.isArray(saved.quests)) {
    base.quests = saved.quests.filter((q) => QUESTS.some((qd) => qd.id === q.questId));
  }
  if (saved.mapId && MAPS[saved.mapId]) {
    base.mapId = saved.mapId;
    const pos = resolveMapPosition(
      saved.mapId,
      typeof saved.x === 'number' ? saved.x : MAPS[saved.mapId].spawnX,
      typeof saved.y === 'number' ? saved.y : MAPS[saved.mapId].spawnY,
    );
    base.x = pos.x;
    base.y = pos.y;
  }
  if (typeof saved.characterId === 'string') base.characterId = saved.characterId;
  if (typeof saved.accountKey === 'string') base.accountKey = saved.accountKey;
  if (typeof saved.cashGems === 'number' && saved.cashGems >= 0) base.cashGems = Math.floor(saved.cashGems);
  if (typeof saved.skillPoints === 'number' && saved.skillPoints >= 0) base.skillPoints = Math.floor(saved.skillPoints);
  if (saved.skillLevels && typeof saved.skillLevels === 'object') {
    base.skillLevels = {};
    for (const [skId, lv] of Object.entries(saved.skillLevels)) {
      if (typeof lv === 'number' && lv >= 1 && lv <= 10) {
        base.skillLevels[skId] = Math.floor(lv);
      }
    }
  }
  if (Array.isArray(saved.hotbarBindings) && saved.hotbarBindings.length === 8) {
    base.hotbarBindings = saved.hotbarBindings.slice(0, 8);
  }
  if (Array.isArray(saved.hotbarBindingsPage2) && saved.hotbarBindingsPage2.length === 8) {
    base.hotbarBindingsPage2 = saved.hotbarBindingsPage2.slice(0, 8);
  } else {
    base.hotbarBindingsPage2 = createDefaultHotbarPage2(base.classId);
  }
  if (Array.isArray(saved.c3UnlockedJobs)) {
    base.c3UnlockedJobs = [...new Set(saved.c3UnlockedJobs.filter((j) => Boolean(C3_JOB_CONFIGS[j])))];
  }
  if (saved.c3DyeByJob && typeof saved.c3DyeByJob === 'object') {
    base.c3DyeByJob = {};
    for (const [jid, row] of Object.entries(saved.c3DyeByJob)) {
      const cfg = C3_JOB_CONFIGS[jid as keyof typeof C3_JOB_CONFIGS];
      if (cfg && typeof row === 'number' && cfg.dyeOptions.some((o) => o.row === row)) {
        base.c3DyeByJob[jid as keyof typeof C3_JOB_CONFIGS] = Math.floor(row);
      }
    }
  }
  if (typeof saved.title === 'string') base.title = saved.title.slice(0, 40);
  if (Array.isArray(saved.unlockedTitles)) {
    base.unlockedTitles = [...new Set(saved.unlockedTitles.filter((t) => typeof t === 'string'))].slice(0, 40);
  }
  if (typeof saved.guildId === 'string' && guilds.has(saved.guildId)) {
    const g = guilds.get(saved.guildId)!;
    base.guildId = g.id;
    base.guildName = g.name;
  } else {
    base.guildId = null;
    base.guildName = null;
  }
  if (trustServerGm && saved.isGm) base.isGm = true;
  if (trustServerGm && typeof saved.mutedUntil === 'number' && saved.mutedUntil > Date.now()) {
    base.mutedUntil = Math.floor(saved.mutedUntil);
  }
  base.activityStats = ensureFreshDailyActivityStats(saved.activityStats);
  if (saved.eventState && typeof saved.eventState === 'object') {
    base.eventState = {
      dailyDateKey: typeof saved.eventState.dailyDateKey === 'string' ? saved.eventState.dailyDateKey : getTodayDateKey(),
      dailyCheckinEventIds: Array.isArray(saved.eventState.dailyCheckinEventIds)
        ? saved.eventState.dailyCheckinEventIds.filter((x) => typeof x === 'string')
        : [],
      eventKillsById:
        saved.eventState.eventKillsById && typeof saved.eventState.eventKillsById === 'object'
          ? { ...saved.eventState.eventKillsById }
          : {},
      claimedEventMissionIds: Array.isArray(saved.eventState.claimedEventMissionIds)
        ? saved.eventState.claimedEventMissionIds.filter((x) => typeof x === 'string')
        : [],
      matchCardPlaysToday:
        typeof saved.eventState.matchCardPlaysToday === 'number' ? Math.max(0, Math.floor(saved.eventState.matchCardPlaysToday)) : 0,
      matchCardWinsTotal:
        typeof saved.eventState.matchCardWinsTotal === 'number' ? Math.max(0, Math.floor(saved.eventState.matchCardWinsTotal)) : 0,
      ...(typeof saved.eventState.lastBasicResetDateKey === 'string'
        ? { lastBasicResetDateKey: saved.eventState.lastBasicResetDateKey }
        : {}),
      ...(typeof saved.eventState.campfireBuffUntil === 'number'
        ? { campfireBuffUntil: saved.eventState.campfireBuffUntil }
        : {}),
    };
  }
  ensurePlayerEventState(base, Date.now());
  base.activeDuelId = null;
  if (base.mapId === 'trial_tower' || base.mapId === 'guild_siege') {
    base.mapId = 'town';
    base.x = MAPS.town.spawnX;
    base.y = MAPS.town.spawnY;
  }
  refreshPlayerVitals(base);
  base.hp = typeof saved.hp === 'number' && saved.hp > 0 ? Math.min(base.maxHp, saved.hp) : base.maxHp;
  base.mp = typeof saved.mp === 'number' && saved.mp >= 0 ? Math.min(base.maxMp, saved.mp) : base.maxMp;
  return base;
}

function handleClientMessage(ws: WebSocket, msg: ClientMessage) {
  const session = sessions.get(ws);
  if (!session) return;
  const now = Date.now();

  if (msg.type === 'ping') {
    sendTo(ws, { type: 'pong', ts: now });
    return;
  }

  if (msg.type === 'join') {
    const id = nextUid('plr');
    const authSess = getAuthSessionByToken(msg.authToken);
    let accountKey = (msg.accountKey || 'default').trim().slice(0, 64) || 'default';
    if (authSess) {
      accountKey = authSess.accountKey;
    } else if (isRegisteredAccountKey(accountKey) || !isGuestAccountKey(accountKey)) {
      sendTo(ws, { type: 'kicked', reason: 'กรุณาเข้าสู่ระบบด้วยไอดีและรหัสผ่านใหม่อีกครั้ง' });
      setTimeout(() => {
        try {
          if (ws.readyState === WebSocket.OPEN) ws.close(4001, 'Auth required');
        } catch {
          // ignore
        }
      }, 80);
      return;
    }
    const banRecord = serverDb.isBanned(accountKey, msg.name);
    if (banRecord) {
      const reasonText = `บัญชีของคุณถูกแบนจากเซิร์ฟเวอร์: ${banRecord.reason} (โดย ${banRecord.bannedBy})`;
      sendTo(ws, { type: 'kicked', reason: reasonText });
      setTimeout(() => {
        try {
          if (ws.readyState === WebSocket.OPEN) ws.close(4003, 'Account banned');
        } catch {
          // ignore
        }
      }, 80);
      return;
    }
    const existingDbChar = msg.characterId ? serverDb.getCharacter(msg.characterId) : null;
    if (
      existingDbChar &&
      isRegisteredAccountKey(existingDbChar.accountKey || '') &&
      existingDbChar.accountKey !== accountKey
    ) {
      sendTo(ws, { type: 'kicked', reason: 'ไม่มีสิทธิ์เข้าใช้งานตัวละครของไอดีอื่น' });
      return;
    }
    const dbSaved =
      existingDbChar && (existingDbChar.accountKey || 'default') === accountKey
        ? existingDbChar
        : null;
    const rawSaved = dbSaved;
    const hydrated = rawSaved ? hydrateSavedPlayer(rawSaved, id, true) : null;
    const defaultJob = msg.race === 'asura' ? 'apprentice' : 'cadet';
    const player = hydrated ?? createStarterPlayer(id, msg.name, msg.classId ?? defaultJob, msg.fashion);
    player.accountKey = accountKey;
    player.characterId = dbSaved?.characterId || (!existingDbChar ? msg.characterId : undefined) || nextUid('chr');
    player.partyId = null;
    player.activeDuelId = null;
    player.activityStats = ensureFreshDailyActivityStats(player.activityStats, now);
    ensurePlayerEventState(player, now);

    if (!hydrated && msg.trialLv45 && process.env.NODE_ENV !== 'production') {
      player.level = 45;
      player.expToNext = expRequiredForLevel(45);
      player.statPoints = 220;
      player.skillPoints = 46;
      player.gold = 50000;
      player.cashGems = 800;
      addItemToInventory(player, 'stone_upgrade', 27, 0);
      addItemToInventory(player, 'amber_insurance', 15, 0);
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
    }

    if (!hydrated && msg.starterStatAlloc) {
      const statKeys: Array<'str' | 'agi' | 'vit' | 'int' | 'dex' | 'luk'> = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
      let remaining = Math.min(3, Math.max(0, player.statPoints));
      for (const k of statKeys) {
        const raw = Math.floor(Number(msg.starterStatAlloc[k] ?? 0));
        if (!Number.isFinite(raw) || raw <= 0 || remaining <= 0) continue;
        const applyAmt = Math.min(remaining, raw);
        player.baseStats[k] = (player.baseStats[k] ?? 0) + applyAmt;
        player.statPoints -= applyAmt;
        remaining -= applyAmt;
      }
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
    }
    // Cleanly replace any stale/half-open session for the exact same character on reconnect
    for (const [otherWs, otherSess] of Array.from(sessions.entries())) {
      if (otherWs === ws || !otherSess.player) continue;
      if (
        otherSess.player.accountKey === accountKey &&
        otherSess.player.characterId === player.characterId
      ) {
        persistPlayer(otherSess.player, true);
        otherSess.player = null;
        sessions.delete(otherWs);
        try {
          if (otherWs.readyState === WebSocket.OPEN || otherWs.readyState === WebSocket.CONNECTING) {
            otherWs.terminate();
          }
        } catch {
          // ignore
        }
      }
    }

    session.player = player;
    if (player.guildId && guilds.has(player.guildId)) {
      const g = guilds.get(player.guildId)!;
      const member = g.members.find((m) => m.name === player.name);
      if (member) {
        member.id = player.id;
        member.classId = player.classId;
        member.level = player.level;
        member.online = true;
        member.mapId = player.mapId;
        serverDb.saveGuild(g, false);
      }
      player.guildName = g.name;
    }
    persistPlayer(player, true);
    cachedBossStatuses = buildBossStatuses(now);
    cachedRankings = buildServerRankings(now);

    const mapPlayers = getPlayersOnMap(player.mapId).map(toPublicPlayer);
    sendTo(ws, {
      type: 'welcome',
      snapshot: {
        mapId: player.mapId,
        serverTime: now,
        self: player,
        players: mapPlayers,
        monsters: (monstersByMap[player.mapId] ?? []).filter((m) => isMobVisibleToPlayer(m, player)),
        loot: lootByMap[player.mapId],
        gatheringNodes: gatheringNodesByMap[player.mapId] ?? [],
        onlineCount: Array.from(sessions.values()).filter((s) => s.player).length,
        bossStatuses: cachedBossStatuses,
        party: buildPartyInfo(player),
        guild: buildGuildInfo(player),
        storage: getStorageViewForSession(session),
        trade: buildTradeView(player.id),
        gmPlayers: player.isGm ? buildGmPlayersOverview() : undefined,
        towerRun: buildTowerRunView(player),
        dungeonRun: buildDungeonRunView(player),
        duel: buildDuelView(player),
        siege: buildSiegeView(),
        marketListings: serverDb.getMarketListings(),
        mailbox: getMailboxForPlayer(player),
        rankings: cachedRankings,
        eventWorld: buildServerEventWorldView(),
      },
    });
    broadcastChat({
      id: nextUid('chat'),
      channel: 'system',
      sender: 'ระบบ',
      text: `${player.name} (${CLASSES[player.classId].name} · เผ่า${player.race === 'human' ? 'มนุษย์' : 'อสุรา'}) เข้าสู่โลกอสุรินทร์แล้ว`,
      timestamp: now,
    });
    return;
  }

  const player = session.player;
  if (!player) return;

  if (msg.type === 'respawn') {
    cleanupTowerRunForPlayer(player.id);
    removePlayerFromDungeonRun(player.id);
    player.ailmentDebuff = null;
    if (player.activeDuelId) {
      const duel = duelsById.get(player.activeDuelId);
      if (duel) {
        const oppId = duel.playerA === player.id ? duel.playerB : duel.playerA;
        const opp = findSessionByPlayerId(oppId)?.player;
        if (opp) endDuelWithWinner(duel, opp, player, 'ล้มลงในสนาม', now);
      }
      player.activeDuelId = null;
    }
    const respawnId = player.respawnMapId && MAPS[player.respawnMapId] ? player.respawnMapId : 'town';
    const respawnMap = MAPS[respawnId] ?? MAPS.town;
    player.mapId = respawnMap.id;
    activateServerMapCollision(respawnMap.id);
    const pos = resolveMapPosition(respawnMap.id, respawnMap.spawnX, respawnMap.spawnY, 18);
    player.x = pos.x;
    player.y = pos.y;
    refreshPlayerVitals(player);
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    sendTo(ws, {
      type: 'notice',
      text: `ฟื้นคืนชีพที่ ${respawnMap.name} แล้ว`,
      tone: 'info',
    });
    return;
  }

  if (player.hp <= 0) return;

  switch (msg.type) {
    case 'move': {
      if (session.lastWarpAt && now - session.lastWarpAt < 280) {
        return;
      }
      activateServerMapCollision(player.mapId);
      const resolved = resolveMapPosition(player.mapId, msg.x, msg.y, 18, player.x, player.y);
      // Anti-teleport sanity check
      const dist = Math.hypot(resolved.x - player.x, resolved.y - player.y);
      if (dist >= 180) {
        return;
      }
      player.x = resolved.x;
      player.y = resolved.y;
      player.dirX = msg.dirX;
      player.dirY = msg.dirY;
      player.isMoving = msg.isMoving;
      break;
    }

    case 'attack': {
      if (player.casting) {
        player.casting = null;
      }
      const weightStatus = getWeightStatus(player);
      if (weightStatus.heavyPenalty90) {
        sendTo(ws, {
          type: 'notice',
          text: 'น้ำหนักกระเป๋าเกิน 90%! ไม่สามารถโจมตีได้ กรุณาลดน้ำหนักในกระเป๋าก่อน',
          tone: 'warning',
        });
        return;
      }
      const cls = CLASSES[player.classId];
      const derived = calculateDerivedStats(
        player.baseStats,
        player.level,
        player.equipped,
        player.classId,
        player.buffUntil > now ? (player.activeBuffProfile ?? true) : false,
        player.collectedSpirits,
        player.race,
        player.fashion,
        player.activePet,
        player.mountRank ?? 0,
        player.skillLevels,
        player.c3UnlockedJobs,
        getActiveEventBuffForPlayer(player, serverEventRuntime.activeEventId, now),
      );
      if (now - player.lastAttackAt < derived.attackCooldownMs) return;

      const reqAmmoKind = getRequiredAmmoKind(player.equipped.weapon?.itemId);
      if (reqAmmoKind && !ensureAndConsumeAmmo(ws, player, reqAmmoKind, 1)) {
        return;
      }

      player.lastAttackAt = now;
      session.lastSwingAt = now;
      player.dirX = msg.dirX;
      player.dirY = msg.dirY;

      const ammoAtkBonus = cls.isMagicBasic ? 0 : getEquippedAmmoAtkBonus(player);
      const effectiveAttackElement = getEffectiveAttackElement(player);
      const wepKind = getWeaponVisualKind(player.equipped.weapon?.itemId, player.classId);
      const atkVfx: SkillVfxStyle = getBasicAttackVfxStyle(wepKind, player.classId);
      const atkAsuraEffect = getBasicAttackAsuraEffect(wepKind, player.classId);
      const atkColor = getElementAccentColor(effectiveAttackElement, cls.accentColor);
      const isRangedVisual =
        cls.isMagicBasic ||
        cls.attackRange >= 180 ||
        wepKind === 'bow' ||
        wepKind === 'gun' ||
        wepKind === 'staff' ||
        wepKind === 'orb';
      session.lastAttackVfx = atkVfx;

      const mobs = (monstersByMap[player.mapId] ?? []).filter((m) => isMobVisibleToPlayer(m, player));
      let target: MonsterEntity | undefined;
      if (msg.targetMonsterUid) {
        target = mobs.find((m) => m.uid === msg.targetMonsterUid && m.alive);
      }
      if (!target) {
        let bestDist = cls.attackRange + 30;
        for (const m of mobs) {
          if (!m.alive) continue;
          const mDef = MONSTERS[m.monsterId];
          const d = Math.hypot(m.x - player.x, m.y - player.y) - (mDef?.radius ?? 20);
          if (d <= bestDist) {
            bestDist = d;
            target = m;
          }
        }
      }

      if (!target) {
        addEffect(player.mapId, {
          kind: isRangedVisual ? 'projectile' : 'slash',
          vfxStyle: atkVfx,
          asuraEffectName: atkAsuraEffect,
          weaponKind: wepKind,
          dirX: msg.dirX,
          dirY: msg.dirY,
          x: isRangedVisual ? player.x + msg.dirX * 22 : player.x + msg.dirX * 36,
          y: isRangedVisual ? player.y + msg.dirY * 22 - 12 : player.y + msg.dirY * 36,
          targetX: player.x + msg.dirX * (isRangedVisual ? 150 : 80),
          targetY: player.y + msg.dirY * (isRangedVisual ? 150 : 80) - (isRangedVisual ? 12 : 0),
          color: atkColor,
        });
        applyPvpAndSiegeHit(
          player,
          (cls.isMagicBasic ? derived.matk : derived.atk + ammoAtkBonus),
          cls.attackRange + 42,
          player.x + msg.dirX * 55,
          player.y + msg.dirY * 55,
          cls.isMagicBasic,
          now,
        );
        return;
      }

      const mDef = MONSTERS[target.monsterId];
      const dist = Math.hypot(target.x - player.x, target.y - player.y) - (mDef?.radius ?? 20);
      if (dist > cls.attackRange + 28) return;

      if (isRangedVisual) {
        addEffect(player.mapId, {
          kind: 'projectile',
          vfxStyle: atkVfx,
          asuraEffectName: atkAsuraEffect,
          weaponKind: wepKind,
          dirX: target.x - player.x,
          dirY: target.y - player.y,
          x: player.x,
          y: player.y - 12,
          targetX: target.x,
          targetY: target.y - 12,
          color: atkColor,
        });
      } else {
        addEffect(player.mapId, {
          kind: 'slash',
          vfxStyle: atkVfx,
          asuraEffectName: atkAsuraEffect,
          weaponKind: wepKind,
          dirX: target.x - player.x,
          dirY: target.y - player.y,
          x: target.x,
          y: target.y,
          color: atkColor,
        });
      }

      const wasStealthed = player.buffUntil > now && player.activeBuffProfile === 'stealth';
      const res = calculateDamage({
        atkPower: cls.isMagicBasic ? derived.matk : derived.atk + ammoAtkBonus,
        targetDef: mDef.def,
        attackerHit: derived.hit,
        targetFlee: mDef.flee,
        critChance: wasStealthed ? 1 : derived.critChance,
        critMultiplier: derived.critMultiplier,
        skillMultiplier: wasStealthed ? 1.35 : 1,
        isMagic: cls.isMagicBasic,
        attackerElement: effectiveAttackElement,
        targetElement: mDef.element,
      });

      if (wasStealthed) {
        player.buffUntil = 0;
        player.activeBuffProfile = null;
        refreshPlayerVitals(player);
      }

      if (res.isMiss) {
        addFloatingText(player.mapId, { x: target.x, y: target.y - 26, text: 'MISS', tone: 'miss' });
      } else if (res.elementRelation === 'heal') {
        const healed = Math.min(target.maxHp - target.hp, res.healTargetAmount);
        target.hp = Math.min(target.maxHp, target.hp + res.healTargetAmount);
        target.lastHitAt = now;
        target.targetPlayerId = player.id;
        addFloatingText(player.mapId, {
          x: target.x + (Math.random() - 0.5) * 14,
          y: target.y - 28,
          text: `+${healed || res.healTargetAmount} (ธาตุเดียวกัน!)`,
          tone: 'elem_heal',
        });
      } else {
        const dealt = recordDamageAndCheckBossPhase(target, mDef, player, res.damage, now);
        const elemTag = res.elementRelation === 'weak' ? ' แพ้ธาตุ!' : res.elementRelation === 'resist' ? ' ต้านธาตุ' : '';
        const ambushTag = wasStealthed ? ' ลอบสังหาร!' : '';
        const tone = res.isCrit
          ? 'crit'
          : res.elementRelation === 'weak'
            ? 'elem_weak'
            : res.elementRelation === 'resist'
              ? 'elem_resist'
              : cls.isMagicBasic
                ? 'magic'
                : 'normal';
        addFloatingText(player.mapId, {
          x: target.x + (Math.random() - 0.5) * 14,
          y: target.y - 28,
          text: `${dealt}${res.isCrit ? '!' : ''}${elemTag}${ambushTag}`,
          tone,
        });
        if (target.hp <= 0) {
          handleMonsterDeath(target, player, now);
        }
      }
      break;
    }

    case 'skill': {
      const baseSkill = findJobSkillById(player.classId, msg.skillId);
      if (!baseSkill) return;

      if ((baseSkill.kind === 'damage' || baseSkill.kind === 'dash') && getWeightStatus(player).heavyPenalty90) {
        sendTo(ws, {
          type: 'notice',
          text: 'น้ำหนักกระเป๋าเกิน 90%! ไม่สามารถใช้สกิลโจมตีได้ กรุณาลดน้ำหนักในกระเป๋าก่อน',
          tone: 'warning',
        });
        return;
      }

      if (baseSkill.isC3 && !player.c3UnlockedJobs?.includes(player.classId)) {
        sendTo(ws, { type: 'notice', text: 'ต้องปลุกพลัง คลาส 3 ของอาชีพนี้ก่อนจึงจะใช้สกิลนี้ได้', tone: 'warning' });
        return;
      }

      const skillLv = getEffectiveSkillLevel(player.classId, baseSkill.id, player.skillLevels);
      if (skillLv <= 0) {
        sendTo(ws, { type: 'notice', text: `ต้องอัปเกรดปลดล็อกสกิล "${baseSkill.name}" ในสายอาชีพก่อน`, tone: 'warning' });
        return;
      }

      if (player.casting && player.casting.completesAt > now) {
        sendTo(ws, { type: 'notice', text: `กำลังร่าย ${player.casting.skillName} อยู่`, tone: 'info' });
        return;
      }

      const eff = getSkillEffectiveStats(baseSkill, skillLv);
      const readyAt = player.skillCooldowns[baseSkill.id] ?? 0;
      if (now < readyAt) return;
      if (player.mp < eff.mpCost) {
        sendTo(ws, { type: 'notice', text: 'MP ไม่เพียงพอสำหรับใช้สกิลนี้', tone: 'warning' });
        return;
      }

      if (
        (baseSkill.kind === 'damage' || baseSkill.kind === 'dash') &&
        !baseSkill.isMagic &&
        baseSkill.vfxStyle !== 'rock_throw' &&
        baseSkill.vfxStyle !== 'coin_toss'
      ) {
        const reqAmmoKind = getRequiredAmmoKind(player.equipped.weapon?.itemId);
        if (reqAmmoKind && !ensureAndConsumeAmmo(ws, player, reqAmmoKind, 0)) {
          return;
        }
      }

      const derived = calculateDerivedStats(
        player.baseStats,
        player.level,
        player.equipped,
        player.classId,
        player.buffUntil > now ? (player.activeBuffProfile ?? true) : false,
        player.collectedSpirits,
        player.race,
        player.fashion,
        player.activePet,
        player.mountRank ?? 0,
        player.skillLevels,
        player.c3UnlockedJobs,
        getActiveEventBuffForPlayer(player, serverEventRuntime.activeEventId, now),
      );
      const eqDex = getEquipmentStatTotals(player.equipped).bonusStats.dex;
      const castMs = getEffectiveCastTimeMs(baseSkill.castTimeMs, player.baseStats.dex + eqDex, derived.castSpeedPct ?? 0);
      if (castMs > 0) {
        player.casting = {
          skillId: baseSkill.id,
          skillName: baseSkill.name,
          startedAt: now,
          completesAt: now + castMs,
          startX: player.x,
          startY: player.y,
          targetX: msg.targetX,
          targetY: msg.targetY,
          targetMonsterUid: msg.targetMonsterUid,
          color: baseSkill.color,
        };
        addEffect(player.mapId, {
          kind: 'buff',
          asuraEffectName: 'cast_buff',
          skillName: baseSkill.name,
          x: player.x,
          y: player.y,
          radius: 72,
          color: baseSkill.color,
        });
        return;
      }

      executeResolvedSkill(ws, session, player, baseSkill.id, msg.targetX, msg.targetY, msg.targetMonsterUid, now);
      break;
    }

    case 'pickup': {
      const drops = lootByMap[player.mapId];
      for (let i = drops.length - 1; i >= 0; i -= 1) {
        const drop = drops[i];
        if (msg.lootUid && drop.uid !== msg.lootUid) continue;
        if (Math.hypot(drop.x - player.x, drop.y - player.y) <= 75) {
          if (drop.gold > 0) {
            player.gold += drop.gold;
            addFloatingText(player.mapId, {
              x: player.x,
              y: player.y - 36,
              text: `+${drop.gold} G`,
              tone: 'gold',
            });
            drops.splice(i, 1);
          } else if (drop.itemId) {
            if (wouldExceedMaxWeight(player, [{ itemId: drop.itemId, qty: 1 }])) {
              sendTo(ws, { type: 'notice', text: 'น้ำหนักกระเป๋าเกิน 100%! ไม่สามารถเก็บไอเทมเพิ่มได้', tone: 'warning' });
              continue;
            }
            const added = addItemToInventory(player, drop.itemId, 1, drop.plusLevel ?? 0);
            if (added) {
              const itemName = getItemDef(drop.itemId)?.name ?? drop.itemId;
              addFloatingText(player.mapId, {
                x: player.x,
                y: player.y - 36,
                text: `ได้ ${itemName}`,
                tone: 'gold',
              });
              drops.splice(i, 1);
            } else {
              sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็มแล้ว!', tone: 'warning' });
            }
          }
        }
      }
      break;
    }

    case 'gather_node': {
      const nodes = gatheringNodesByMap[player.mapId] ?? [];
      const node = nodes.find((n) => n.uid === msg.nodeUid);
      if (!node || !node.alive) return;
      if (Math.hypot(node.x - player.x, node.y - player.y) > 135) {
        sendTo(ws, { type: 'notice', text: 'เข้าใกล้จุดวัตถุดิบมากกว่านี้อีกนิดเพื่อเก็บเกี่ยว', tone: 'warning' });
        return;
      }
      if (!player.professions) player.professions = createDefaultProfessions();
      const profDef = ASURA_PROFESSIONS.find((p) => p.id === node.profId);
      const prog = player.professions[node.profId] ?? (player.professions[node.profId] = { level: 1, exp: 0 });
      if (prog.level < node.tierLevel) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องมี ${profDef?.name ?? 'การงาน'} Lv.${node.tierLevel} ขึ้นไป (ปัจจุบัน Lv.${prog.level})`,
          tone: 'warning',
        });
        return;
      }

      const pool = getGatherItemsForNode(node.profId, node.tierLevel);
      const fallbackByProf: Record<number, string> = {
        9002: 'wiki_5012',
        9003: 'wiki_5200',
        9005: 'wiki_5321',
        9006: 'wiki_5600',
        9007: 'wiki_10114',
      };
      const pickId = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : (fallbackByProf[node.profId] ?? 'wiki_5200');
      const qty = Math.random() < 0.35 ? 2 : 1;
      if (wouldExceedMaxWeight(player, [{ itemId: pickId, qty }])) {
        sendTo(ws, { type: 'notice', text: 'น้ำหนักกระเป๋าเกิน 100%! กรุณาลดน้ำหนักก่อนเก็บวัตถุดิบ', tone: 'warning' });
        return;
      }
      if (!addItemToInventory(player, pickId, qty, 0)) {
        sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็มแล้ว!', tone: 'warning' });
        return;
      }

      node.alive = false;
      node.respawnAt = now + 12000;
      const itemName = getItemDef(pickId)?.name ?? pickId;
      const expGain = prog.level <= node.tierLevel ? 28 + node.tierLevel * 14 : 14 + node.tierLevel * 5;
      const profRes = applyProfessionExp(prog, expGain, profDef?.maxLevel ?? 5);

      addEffect(player.mapId, { kind: 'buff', asuraEffectName: 'cast_buff', x: node.x, y: node.y, radius: 52, color: '#34d399' });
      addFloatingText(player.mapId, {
        x: node.x,
        y: node.y - 24,
        text: `+${qty} ${itemName}`,
        tone: 'gold',
      });
      if (profRes.leveledUp) {
        sendTo(ws, {
          type: 'notice',
          text: `${profDef?.name ?? 'การงาน'} เลื่อนระดับเป็น Lv.${profRes.newLevel}!`,
          tone: 'success',
        });
      }
      break;
    }

    case 'craft_recipe': {
      const recipe = ASURA_CRAFT_RECIPES.find((r) => r.id === msg.recipeId);
      if (!recipe) return;
      const count = Math.max(1, Math.min(10, Math.floor(msg.count || 1)));
      if (!player.professions) player.professions = createDefaultProfessions();
      const profDef = ASURA_PROFESSIONS.find((p) => p.id === recipe.profId);
      const prog = player.professions[recipe.profId] ?? (player.professions[recipe.profId] = { level: 1, exp: 0 });

      if (prog.level < recipe.reqLevel) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องมีสายงาน ${profDef?.name ?? 'คราฟต์'} Lv.${recipe.reqLevel} (ปัจจุบัน Lv.${prog.level})`,
          tone: 'warning',
        });
        return;
      }

      const totalFee = recipe.fee * count;
      if (player.gold < totalFee) {
        sendTo(ws, { type: 'notice', text: `เงินทองไม่พอค่าผลิต (${totalFee} G)`, tone: 'warning' });
        return;
      }

      for (const ing of recipe.ingredients) {
        const ingId = `wiki_${ing.key}`;
        const need = ing.qty * count;
        if (countInventoryItem(player, ingId) < need) {
          const ingName = getItemDef(ingId)?.name ?? ing.key;
          sendTo(ws, { type: 'notice', text: `วัตถุดิบ ${ingName} ไม่พอ (ต้องการ ${need})`, tone: 'warning' });
          return;
        }
      }

      const outputId = `wiki_${recipe.outputKey}`;
      if (!getItemDef(outputId)) {
        sendTo(ws, { type: 'notice', text: 'ไม่พบข้อมูลไอเทมผลลัพธ์', tone: 'warning' });
        return;
      }

      if (!addItemToInventory(player, outputId, count, 0)) {
        sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็มแล้ว!', tone: 'warning' });
        return;
      }

      player.gold -= totalFee;
      for (const ing of recipe.ingredients) {
        consumeInventoryItem(player, `wiki_${ing.key}`, ing.qty * count);
      }

      const expGain = (35 + recipe.reqLevel * 18) * count;
      const profRes = applyProfessionExp(prog, expGain, profDef?.maxLevel ?? 16);
      const act = getPlayerActivity(player, now);
      act.dailyCrafts += count;
      act.totalCrafts += count;
      const outName = getItemDef(outputId)?.name ?? outputId;
      addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 68, color: '#fbbf24' });
      sendTo(ws, {
        type: 'notice',
        text: `ผลิต ${outName} ×${count} สำเร็จ!${profRes.leveledUp ? ` (${profDef?.name} Lv.${profRes.newLevel}!)` : ''}`,
        tone: 'success',
      });
      break;
    }

    case 'allocate_stat': {
      if (player.statPoints <= 0) return;
      if (!['str', 'agi', 'vit', 'int', 'dex', 'luk'].includes(msg.stat)) return;
      player.baseStats[msg.stat] = (player.baseStats[msg.stat] ?? 5) + 1;
      player.statPoints -= 1;
      refreshPlayerVitals(player);
      break;
    }

    case 'use_item': {
      const idx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
      if (idx === -1) return;
      const invItem = player.inventory[idx];
      const def = getItemDef(invItem.itemId);
      if (!def) return;

      if (
        invItem.itemId === EVENT_CURRENCY_ITEMS.COIN ||
        invItem.itemId === EVENT_CURRENCY_ITEMS.TICKET ||
        invItem.itemId === EVENT_CURRENCY_ITEMS.PREMIUM_TICKET ||
        invItem.itemId === EVENT_CURRENCY_ITEMS.ORB_SHARD ||
        invItem.itemId === EVENT_CURRENCY_ITEMS.ORB_RECIPE
      ) {
        sendTo(ws, {
          type: 'notice',
          text: `${def.name} เป็นไอเทมแลกรางวัลกิจกรรม — เปิดหน้าต่าง [กิจกรรม & เทศกาล (V)] เพื่อนำไปแลกชุดแฟชั่นหรือของรางวัล`,
          tone: 'info',
        });
        return;
      }

      if (invItem.itemId === 'wiki_20185') {
        const rewardGold = 888 + Math.floor(Math.random() * 3001);
        const bonusCoins = 1 + Math.floor(Math.random() * 3);
        if (!canAddItemsToInventory(player, [{ itemId: EVENT_CURRENCY_ITEMS.COIN, qty: bonusCoins }])) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดอั่งเปา', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        player.gold += rewardGold;
        addItemToInventory(player, EVENT_CURRENCY_ITEMS.COIN, bonusCoins, 0);
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 75, color: '#ef4444' });
        sendTo(ws, {
          type: 'notice',
          text: `เปิดอั่งเปาตรุษจีนอย่างดี ได้รับ ${rewardGold.toLocaleString()} G + เหรียญกิจกรรม ×${bonusCoins}!`,
          tone: 'success',
        });
        break;
      }

      if (invItem.itemId === 'wiki_20016') {
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        player.hp = Math.min(player.maxHp, player.hp + 850);
        player.mp = Math.min(player.maxMp, player.mp + 350);
        player.buffUntil = Math.max(player.buffUntil, now + 3 * 60_000);
        if (!player.activeBuffProfile) player.activeBuffProfile = 'holy_ward';
        refreshPlayerVitals(player);
        addEffect(player.mapId, { kind: 'buff', asuraEffectName: 'cast_buff', x: player.x, y: player.y, radius: 70, color: '#f472b6' });
        sendTo(ws, { type: 'notice', text: 'ทานช็อคโกแลตวันวาเลนไทน์! ฟื้นฟูพลังและรับบัฟแห่งความรัก 3 นาที', tone: 'success' });
        break;
      }

      if (invItem.itemId === 'wiki_40508' || invItem.itemId === 'wiki_40509') {
        const reqAmmo = getRequiredAmmoKind(player.equipped.weapon?.itemId);
        const isPistol = reqAmmo === 'pistol_bullet';
        const bulletId =
          invItem.itemId === 'wiki_40509'
            ? isPistol
              ? 'wiki_50999'
              : 'wiki_50991'
            : isPistol
              ? 'wiki_50992'
              : 'wiki_50990';
        const bulletQty = 200;
        if (!canAddItemsToInventory(player, [{ itemId: bulletId, qty: bulletQty }])) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดซองกระสุน', tone: 'warning' });
          return;
        }
        const netAddedWeight =
          getItemUnitWeight(bulletId) * bulletQty - getItemUnitWeight(invItem.itemId);
        const wSt = getWeightStatus(player);
        if (wSt.currentWeight + netAddedWeight > wSt.maxWeight) {
          sendTo(ws, { type: 'notice', text: 'น้ำหนักกระเป๋าเกิน 100%! ไม่สามารถเปิดซองกระสุนได้', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        addItemToInventory(player, bulletId, bulletQty, 0);
        const bulletName = getItemDef(bulletId)?.name ?? 'กระสุน';
        sendTo(ws, { type: 'notice', text: `เปิด ${def.name} ได้รับ ${bulletName} ×${bulletQty} นัด!`, tone: 'success' });
        break;
      }

      if (invItem.wrappedItem) {
        const wrapped = invItem.wrappedItem;
        const giftDef = getItemDef(wrapped.itemId);
        if (!giftDef) {
          sendTo(ws, { type: 'notice', text: 'ไม่พบข้อมูลไอเทมภายในกล่องของขวัญ', tone: 'warning' });
          return;
        }
        const stackableGift =
          (giftDef.category === 'consumable' || giftDef.category === 'material' || giftDef.category === 'scroll') &&
          !wrapped.debiumColor &&
          !wrapped.enhanceTier &&
          !wrapped.rebirthLevel &&
          !wrapped.fusionOptions?.length &&
          !wrapped.socketedGem &&
          (wrapped.plusLevel ?? 0) === 0;
        const hasStackTarget =
          stackableGift && player.inventory.some((it) => it.itemId === wrapped.itemId && !it.wrappedItem);
        if (!hasStackTarget && invItem.quantity > 1 && player.inventory.length >= 80) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่องของขวัญ', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) {
          player.inventory.splice(idx, 1);
        }
        if (stackableGift) {
          addItemToInventory(player, wrapped.itemId, 1, 0);
        } else {
          player.inventory.push({
            uid: nextUid('inv'),
            itemId: wrapped.itemId,
            quantity: 1,
            plusLevel: wrapped.plusLevel ?? 0,
            ...(wrapped.debiumColor ? { debiumColor: wrapped.debiumColor } : {}),
            ...(wrapped.enhanceTier ? { enhanceTier: wrapped.enhanceTier } : {}),
            ...(wrapped.enhanceStep ? { enhanceStep: wrapped.enhanceStep } : {}),
            ...(wrapped.rebirthLevel ? { rebirthLevel: wrapped.rebirthLevel } : {}),
            ...(wrapped.fusionOptions?.length ? { fusionOptions: wrapped.fusionOptions } : {}),
            ...(wrapped.gemSlotType ? { gemSlotType: wrapped.gemSlotType } : {}),
            ...(wrapped.gemSlotLevel ? { gemSlotLevel: wrapped.gemSlotLevel } : {}),
            ...(wrapped.socketedGem ? { socketedGem: wrapped.socketedGem } : {}),
          });
        }
        persistPlayer(player, true);
        addEffect(player.mapId, {
          kind: 'level_up',
          asuraEffectName: 'cleric_m_god_decree',
          x: player.x,
          y: player.y,
          radius: 75,
          color: '#f472b6',
        });
        const fromText = wrapped.wrappedBy ? ` (จาก ${wrapped.wrappedBy})` : '';
        const plusText = wrapped.plusLevel > 0 ? ` +${wrapped.plusLevel}` : '';
        const noteText = wrapped.message ? ` — "${wrapped.message}"` : '';
        sendTo(ws, {
          type: 'notice',
          text: `เปิดกล่องของขวัญ${fromText} ได้รับ: ${giftDef.name}${plusText}${noteText}!`,
          tone: 'success',
        });
        return;
      }

      if (def.warpMapId && MAPS[def.warpMapId]) {
        const dest = MAPS[def.warpMapId];
        removePlayerFromDungeonRun(player.id);
        player.mapId = def.warpMapId;
        activateServerMapCollision(def.warpMapId);
        const pos = resolveMapPosition(def.warpMapId, dest.spawnX, dest.spawnY, 18);
        player.x = pos.x;
        player.y = pos.y;
        player.isMoving = false;
        session.lastWarpAt = now;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        sendTo(ws, { type: 'notice', text: `ใช้วาร์ปไปยัง ${dest.name} แล้ว`, tone: 'success' });
        return;
      }

      if (def.category === 'scroll' && def.id === 'scroll_town') {
        const town = MAPS.town;
        removePlayerFromDungeonRun(player.id);
        player.mapId = 'town';
        activateServerMapCollision('town');
        const pos = resolveMapPosition('town', town.spawnX, town.spawnY, 18);
        player.x = pos.x;
        player.y = pos.y;
        player.isMoving = false;
        session.lastWarpAt = now;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        sendTo(ws, { type: 'notice', text: 'ใช้วาร์ปกลับปราสาทเซาท์เทิร์นฟอร์ทแล้ว', tone: 'success' });
        return;
      }

      if (def.petId) {
        const pet = ASURA_PETS.find((pt) => pt.id === def.petId);
        if (!pet) return;
        player.activePet = {
          petId: pet.id,
          name: pet.name,
          line: pet.line,
          imgUrl: pet.imgUrl,
          level: 1,
          exp: 0,
          hunger: 100,
          skills: [],
          controlMode: 'assist',
          isRental: false,
        };
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        refreshPlayerVitals(player);
        addEffect(player.mapId, { kind: 'buff', asuraEffectName: 'cast_buff', x: player.x, y: player.y, radius: 75, color: '#f472b6' });
        sendTo(ws, { type: 'notice', text: `อัญเชิญคู่หู ${pet.name} (${pet.line}) แล้ว!`, tone: 'success' });
        return;
      }

      if (def.fashionCategory && def.fashionId !== undefined) {
        const fKey = `${def.fashionCategory}:${def.fashionId}`;
        if (!player.ownedFashionKeys.includes(fKey)) {
          player.ownedFashionKeys.push(fKey);
        }
        const catDef = getFashionItem(def.fashionCategory, def.fashionId);
        if (catDef) {
          if (def.fashionCategory === 'costume') player.fashion.costumeId = Number(catDef.id);
          else if (def.fashionCategory === 'helmet') player.fashion.helmetId = Number(catDef.id);
          else if (def.fashionCategory === 'mask') player.fashion.maskId = Number(catDef.id);
          else if (def.fashionCategory === 'wing') player.fashion.wingId = Number(catDef.id);
          else if (def.fashionCategory === 'mount') player.fashion.mountId = Number(catDef.id);
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        refreshPlayerVitals(player);
        sendTo(ws, { type: 'notice', text: `ปลดล็อกแฟชั่น ${def.name} เข้าห้องลองชุดแล้ว!`, tone: 'success' });
        return;
      }

      if (invItem.itemId === 'wiki_1093' || def.name.includes('น้ำยาลืมทักษะ')) {
        let refunded = 0;
        for (const lv of Object.values(player.skillLevels ?? {})) {
          if (typeof lv === 'number' && lv > 1) {
            refunded += Math.floor(lv) - 1;
          }
        }
        player.skillLevels = {};
        player.skillPoints = (player.skillPoints ?? 0) + refunded;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        addEffect(player.mapId, { kind: 'buff', asuraEffectName: 'cast_buff', x: player.x, y: player.y, radius: 75, color: '#c084fc' });
        sendTo(ws, {
          type: 'notice',
          text: `ใช้น้ำยาลืมทักษะสำเร็จ! คืนแต้มสกิลทั้งหมด ${refunded} แต้ม (มีแต้มอิสระ ${player.skillPoints} แต้ม)`,
          tone: 'success',
        });
        return;
      }

      if (invItem.itemId === 'wiki_1108' || def.name.includes('คาถาพาไปหาเพื่อน')) {
        const party = player.partyId ? parties.get(player.partyId) : undefined;
        let friendSess: ClientSession | undefined;
        if (party) {
          const orderedIds = [party.leaderId, ...party.memberIds].filter((id) => id !== player.id);
          for (const memberId of orderedIds) {
            const candidate = findSessionByPlayerId(memberId);
            if (candidate?.player) {
              friendSess = candidate;
              break;
            }
          }
        }
        if (!friendSess?.player) {
          sendTo(ws, {
            type: 'notice',
            text: 'ต้องมีเพื่อนในปาร์ตี้ที่ออนไลน์อยู่จึงจะใช้คาถาพาไปหาเพื่อนได้',
            tone: 'warning',
          });
          return;
        }
        const destMap = MAPS[friendSess.player.mapId];
        if (!destMap) return;
        player.mapId = friendSess.player.mapId;
        activateServerMapCollision(player.mapId);
        const pos = resolveMapPosition(player.mapId, friendSess.player.x + 28, friendSess.player.y + 18, 18);
        player.x = pos.x;
        player.y = pos.y;
        player.isMoving = false;
        session.lastWarpAt = now;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        addEffect(player.mapId, { kind: 'dash', asuraEffectName: 'cast_buff', x: player.x, y: player.y, radius: 75, color: '#38bdf8' });
        sendTo(ws, {
          type: 'notice',
          text: `ใช้คาถาพาไปหาเพื่อน วาร์ปไปหา ${friendSess.player.name} ที่ ${destMap.name} แล้ว!`,
          tone: 'success',
        });
        return;
      }

      if (
        invItem.itemId === 'wiki_1204' ||
        invItem.itemId === 'wiki_40000' ||
        def.name.includes('คาถาเคลื่อนย้าย') ||
        def.name.includes('คาถาพากลับ')
      ) {
        const destId: MapId = player.respawnMapId && MAPS[player.respawnMapId] ? player.respawnMapId : 'town';
        const dest = MAPS[destId] ?? MAPS.town;
        player.mapId = dest.id;
        activateServerMapCollision(dest.id);
        const pos = resolveMapPosition(dest.id, dest.spawnX, dest.spawnY, 18);
        player.x = pos.x;
        player.y = pos.y;
        player.isMoving = false;
        session.lastWarpAt = now;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        sendTo(ws, { type: 'notice', text: `ใช้${def.name} วาร์ปกลับ ${dest.name} แล้ว`, tone: 'success' });
        return;
      }

      if (invItem.itemId === 'wiki_40001' || invItem.itemId === 'wiki_40002' || def.name.includes('คาถาพาไปตาย')) {
        player.hp = 0;
        player.mp = 0;
        player.isMoving = false;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        addEffect(player.mapId, { kind: 'boss_slam', asuraEffectName: 'asura_gates_of_hell', x: player.x, y: player.y, radius: 75, color: '#ef4444' });
        sendTo(ws, {
          type: 'notice',
          text: `ใช้ ${def.name} สำเร็จ! ตัวละครเสียชีวิตทันที (กดฟื้นคืนชีพเพื่อกลับจุดเซฟ)`,
          tone: 'warning',
        });
        return;
      }

      if (invItem.itemId === 'wiki_1202' || def.name.includes('คาถาถอนของทางไกล')) {
        refreshSessionStorageCache(player.accountKey || 'default');
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: 'ใช้คาถาถอนของทางไกลแล้ว! ซิงก์คลังฝากของเรียบร้อย สามารถเปิดเมนูคลังเพื่อฝาก/ถอนจากระยะไกลได้ทันที',
          tone: 'success',
        });
        return;
      }

      const takoMorph = resolveTakoMorphTarget(invItem.itemId);
      if (takoMorph) {
        if (!player.activePet) {
          sendTo(ws, {
            type: 'notice',
            text: 'ต้องเรียกผอบคู่หูออกมาก่อนจึงจะกดใช้ขนมตะโก้จำแลงคู่หูได้ (หรือนำไปย่อยเป็นผงตะโก้ในหน้าต่างคู่หู)',
            tone: 'warning',
          });
          return;
        }
        player.activePet.imgUrl = takoMorph.imgUrl;
        player.activePet.morphName = takoMorph.formName;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        addEffect(player.mapId, {
          kind: 'buff',
          asuraEffectName: 'cast_buff',
          x: player.x,
          y: player.y,
          radius: 75,
          color: '#f472b6',
        });
        sendTo(ws, {
          type: 'notice',
          text: `ป้อน ${def.name} ให้ ${player.activePet.name} จำแลงร่างเป็น "${takoMorph.formName}" (เกรด ${takoMorph.grade}) แล้ว!`,
          tone: 'success',
        });
        return;
      }

      if (invItem.itemId === 'wiki_1064' || def.name.includes('ใบแจ้งลบฉายา')) {
        player.title = 'นักผจญภัยฝึกหัด';
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: 'ใช้ใบแจ้งลบฉายาเรียบร้อย! รีเซ็ตฉายาที่แสดงกลับเป็นเริ่มต้นแล้ว',
          tone: 'success',
        });
        return;
      }

      if (
        invItem.itemId === 'wiki_2908' ||
        invItem.itemId === 'wiki_2513' ||
        invItem.itemId === 'wiki_2519' ||
        invItem.itemId === 'wiki_2518' ||
        invItem.itemId === 'wiki_31076'
      ) {
        let tier: 'boss' | 'S' | 'A' | 'B' = 'boss';
        if (invItem.itemId === 'wiki_2513') tier = 'S';
        else if (invItem.itemId === 'wiki_2519') tier = 'A';
        else if (invItem.itemId === 'wiki_2518') tier = 'B';
        else if (invItem.itemId === 'wiki_31076') {
          const r = Math.random();
          tier = r < 0.2 ? 'S' : r < 0.65 ? 'A' : 'B';
        }
        const pool = getTakoSnackIdsByTier(tier);
        const pickedId = pool[Math.floor(Math.random() * pool.length)] ?? 'wiki_2337';
        if (!addItemToInventory(player, pickedId, 1, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        const pickedName = getItemDef(pickedId)?.name ?? pickedId;
        addEffect(player.mapId, {
          kind: 'level_up',
          asuraEffectName: 'cleric_m_god_decree',
          x: player.x,
          y: player.y,
          radius: 85,
          color: '#f472b6',
        });
        sendTo(ws, {
          type: 'notice',
          text: `เปิด ${def.name} ได้รับ: ${pickedName}!`,
          tone: 'success',
        });
        return;
      }

      const fixedBundles: Record<string, Array<{ itemId: string; qty: number; label: string }>> = {
        wiki_2378: [
          { itemId: 'amber_insurance', qty: 15, label: 'อำพันประกัน x15' },
          { itemId: 'stone_upgrade', qty: 3, label: 'หินดีเบียม x3' },
        ],
        wiki_2115: [{ itemId: 'amber_insurance', qty: 60, label: 'อำพันประกัน x60' }],
        wiki_2363: [{ itemId: 'stone_upgrade', qty: 30, label: 'หินดีเบียม x30' }],
        wiki_2202: [{ itemId: 'stone_upgrade', qty: 30, label: 'หินดีเบียม x30' }],
        wiki_2060: [{ itemId: 'stone_upgrade', qty: 10, label: 'หินดีเบียม x10' }],
        wiki_2116: [{ itemId: 'wiki_2456', qty: 300, label: 'อีเทอร์ลึกลับ x300' }],
        wiki_1672: [{ itemId: 'wiki_1108', qty: 3, label: 'คาถาพาไปหาเพื่อน x3' }],
        wiki_1678: [{ itemId: 'wiki_1060', qty: 3, label: 'ซุปเปอร์ฮึดสู้ x3' }],
        wiki_1687: [{ itemId: 'wiki_2054', qty: 3, label: 'ยาเพิ่มกล้ามเนื้อขา (เช่า) x3' }],
        wiki_1690: [{ itemId: 'wiki_2055', qty: 3, label: 'ยาเก็บของ (เช่า) x3' }],
        wiki_1705: [{ itemId: 'wiki_1114', qty: 2, label: 'ยาเรียนรู้เร็วมาก(เช่า) x2' }],
        wiki_2223: [{ itemId: 'wiki_54028', qty: 1, label: 'หน้ากากอสูรทองคำ x1' }],
        wiki_2224: [{ itemId: 'wiki_53172', qty: 1, label: 'หมวกผู้กล้าทองคำ x1' }],
        wiki_2381: [{ itemId: 'wiki_53234', qty: 1, label: 'หมวกอสูรแพะทองคำ x1' }],
        wiki_2382: [{ itemId: 'wiki_54042', qty: 1, label: 'หน้ากากอสูรแพะทองคำ x1' }],
        wiki_2909: [
          { itemId: 'wiki_7606', qty: 1, label: 'หมวกดิจิตอลเมจ x1' },
          { itemId: 'wiki_7607', qty: 1, label: 'ปีกผ้าคลุมดิจิตอลเมจ x1' },
          { itemId: 'wiki_7608', qty: 1, label: 'หน้ากากดิจิตอลเมจ x1' },
        ],
        wiki_40063: [{ itemId: 'wiki_57065', qty: 1, label: 'แหวนเอเลเมนทัลแห่งไฟ(เช่า) x1' }],
        wiki_40068: [{ itemId: 'wiki_57065', qty: 1, label: 'แหวนเอเลเมนทัลแห่งไฟ(เช่า) x1' }],
        wiki_40064: [{ itemId: 'wiki_57066', qty: 1, label: 'แหวนเอเลเมนทัลแห่งน้ำ(เช่า) x1' }],
        wiki_40069: [{ itemId: 'wiki_57066', qty: 1, label: 'แหวนเอเลเมนทัลแห่งน้ำ(เช่า) x1' }],
        wiki_40065: [{ itemId: 'wiki_57067', qty: 1, label: 'แหวนเอเลเมนทัลแห่งลม(เช่า) x1' }],
        wiki_40070: [{ itemId: 'wiki_57067', qty: 1, label: 'แหวนเอเลเมนทัลแห่งลม(เช่า) x1' }],
        wiki_40066: [{ itemId: 'wiki_57068', qty: 1, label: 'แหวนเอเลเมนทัลแห่งดิน(เช่า) x1' }],
        wiki_40071: [{ itemId: 'wiki_57068', qty: 1, label: 'แหวนเอเลเมนทัลแห่งดิน(เช่า) x1' }],
        wiki_40072: [{ itemId: 'wiki_57069', qty: 1, label: 'แหวนเอเลเมนทัลแห่งวายุเพลิง(เช่า) x1' }],
        wiki_40075: [{ itemId: 'wiki_57069', qty: 1, label: 'แหวนเอเลเมนทัลแห่งวายุเพลิง(เช่า) x1' }],
        wiki_40073: [{ itemId: 'wiki_57070', qty: 1, label: 'แหวนเอเลเมนทัลแห่งหมอกพิษ(เช่า) x1' }],
        wiki_40076: [{ itemId: 'wiki_57070', qty: 1, label: 'แหวนเอเลเมนทัลแห่งหมอกพิษ(เช่า) x1' }],
        wiki_40074: [{ itemId: 'wiki_57071', qty: 1, label: 'แหวนแห่งวอยด์เอเลเมนทัล(เช่า) x1' }],
        wiki_40077: [{ itemId: 'wiki_57071', qty: 1, label: 'แหวนแห่งวอยด์เอเลเมนทัล(เช่า) x1' }],
        wiki_7077: [{ itemId: 'wiki_5878', qty: 5, label: 'แซนวิชทูน่า x5' }],
        wiki_7078: [{ itemId: 'wiki_5879', qty: 5, label: 'ขนมปัง ไส้พริก x5' }],
        wiki_7083: [{ itemId: 'wiki_5884', qty: 5, label: 'เค้กกล้วยหอม x5' }],
        wiki_7084: [{ itemId: 'wiki_5885', qty: 5, label: 'แฮมเบอร์เกอร์ปู x5' }],
        wiki_7091: [{ itemId: 'wiki_5893', qty: 5, label: 'สปาเกตตี้คาโบนารา x5' }],
      };

      if (fixedBundles[invItem.itemId]) {
        const bundle = fixedBundles[invItem.itemId];
        if (!canAddItemsToInventory(player, bundle)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        for (const entry of bundle) {
          addItemToInventory(player, entry.itemId, entry.qty, 0);
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 80, color: '#fbbf24' });
        sendTo(ws, {
          type: 'notice',
          text: `เปิด ${def.name} ได้รับ: ${bundle.map((b) => b.label).join(', ')}!`,
          tone: 'success',
        });
        return;
      }

      if (invItem.itemId === 'wiki_1221') {
        const kit: Array<{ itemId: string; qty: number; label: string }> = [
          { itemId: 'wiki_1114', qty: 3, label: 'ยาเรียนรู้เร็วมาก x3' },
          { itemId: 'wiki_2054', qty: 3, label: 'ยาเพิ่มกล้ามเนื้อขา x3' },
          { itemId: 'wiki_1108', qty: 5, label: 'คาถาพาไปหาเพื่อน x5' },
          { itemId: 'wiki_1204', qty: 5, label: 'คาถาเคลื่อนย้าย x5' },
        ];
        if (!canAddItemsToInventory(player, kit)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่องเด็กเส้น', tone: 'warning' });
          return;
        }
        for (const entry of kit) {
          addItemToInventory(player, entry.itemId, entry.qty, 0);
        }
        player.buffUntil = Math.max(player.buffUntil, now + 30 * 60_000);
        player.activeBuffProfile = 'holy_ward';
        refreshPlayerVitals(player);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        addEffect(player.mapId, { kind: 'buff', vfxStyle: 'buff_rally', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 90, color: '#fbbf24' });
        sendTo(ws, {
          type: 'notice',
          text: `เปิดกล่องเด็กเส้นขั้นเทพ! รับบัฟคุ้มครอง + ${kit.map((k) => k.label).join(', ')}!`,
          tone: 'success',
        });
        return;
      }

      const vipConfigs: Record<string, { durationMs: number; debium: number; amber: number; hpPot: number; label: string }> = {
        wiki_2008: { durationMs: 10 * 60_000, debium: 1, amber: 0, hpPot: 3, label: 'VIP 1 วัน' },
        wiki_2009: { durationMs: 20 * 60_000, debium: 2, amber: 1, hpPot: 5, label: 'VIP 7 วัน' },
        wiki_2058: { durationMs: 30 * 60_000, debium: 5, amber: 3, hpPot: 10, label: 'VIP 30 วัน' },
      };

      if (vipConfigs[invItem.itemId]) {
        const vip = vipConfigs[invItem.itemId];
        const vipItems: Array<{ itemId: string; qty: number }> = [{ itemId: 'stone_upgrade', qty: vip.debium }];
        if (vip.amber > 0) vipItems.push({ itemId: 'amber_insurance', qty: vip.amber });
        if (vip.hpPot > 0) vipItems.push({ itemId: 'pot_hp_med', qty: vip.hpPot });
        if (!canAddItemsToInventory(player, vipItems)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง VIP', tone: 'warning' });
          return;
        }
        for (const vi of vipItems) {
          addItemToInventory(player, vi.itemId, vi.qty, 0);
        }
        player.buffUntil = Math.max(player.buffUntil, now + vip.durationMs);
        player.activeBuffProfile = 'holy_ward';
        refreshPlayerVitals(player);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        addEffect(player.mapId, { kind: 'buff', vfxStyle: 'buff_rally', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 90, color: '#fbbf24' });
        sendTo(ws, {
          type: 'notice',
          text: `เปิดใช้ ${vip.label} สำเร็จ! รับบัฟคุ้มครอง VIP + ดีเบียม x${vip.debium}${vip.amber ? ` + อำพัน x${vip.amber}` : ''} และฟื้นพลังเต็ม 100%!`,
          tone: 'success',
        });
        return;
      }

      if (
        invItem.itemId === 'wiki_1264' ||
        invItem.itemId === 'wiki_2511' ||
        invItem.itemId === 'wiki_2278' ||
        invItem.itemId === 'wiki_2455' ||
        invItem.itemId === 'wiki_31075' ||
        invItem.itemId === 'wiki_31077'
      ) {
        let pickedCat: 'costume' | 'wing' | 'helmet' | 'mount' = 'costume';
        let pool: Array<{ id: string | number; name: string }> = FASHION_COSTUMES;
        if (invItem.itemId === 'wiki_2511') {
          pickedCat = 'wing';
          pool = FASHION_WINGS;
        } else if (invItem.itemId === 'wiki_2278' || invItem.itemId === 'wiki_31077') {
          pickedCat = 'helmet';
          pool = FASHION_HELMETS;
        } else if (invItem.itemId === 'wiki_2455' || invItem.itemId === 'wiki_31075') {
          pickedCat = 'mount';
          pool = FASHION_MOUNTS;
        } else {
          const useHelmet = Math.random() < 0.25 && FASHION_HELMETS.length > 0;
          pickedCat = useHelmet ? 'helmet' : 'costume';
          pool = useHelmet ? FASHION_HELMETS : FASHION_COSTUMES;
        }
        const numericPool = pool.filter((x) => Number.isFinite(Number(x.id)));
        const sourcePool = numericPool.length > 0 ? numericPool : pool;
        const chosen = sourcePool[Math.floor(Math.random() * sourcePool.length)];
        if (!chosen) return;
        const chosenNumId = Number(chosen.id);
        const fKey = `${pickedCat}:${chosen.id}`;
        if (!player.ownedFashionKeys.includes(fKey)) {
          player.ownedFashionKeys.push(fKey);
        }
        if (pickedCat === 'costume') player.fashion.costumeId = chosenNumId;
        else if (pickedCat === 'wing') player.fashion.wingId = chosenNumId;
        else if (pickedCat === 'helmet') player.fashion.helmetId = chosenNumId;
        else if (pickedCat === 'mount') {
          player.fashion.mountId = chosenNumId;
          player.mountRank = Math.max(1, player.mountRank ?? 0);
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        refreshPlayerVitals(player);
        persistPlayer(player, true);
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 85, color: '#f472b6' });
        sendTo(ws, {
          type: 'notice',
          text: `เปิด ${def.name} ปลดล็อก & สวมใส่ "${chosen.name}" ทันที!`,
          tone: 'success',
        });
        return;
      }

      if (invItem.itemId === 'wiki_2498') {
        const lipoPool = ['wiki_2465', 'wiki_2466', 'wiki_2467', 'wiki_2468', 'wiki_2469', 'wiki_2470'];
        const pickedId = lipoPool[Math.floor(Math.random() * lipoPool.length)];
        if (!addItemToInventory(player, pickedId, 1, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        persistPlayer(player, true);
        const pickedName = getItemDef(pickedId)?.name ?? pickedId;
        sendTo(ws, { type: 'notice', text: `เปิด ${def.name} ได้รับ: ${pickedName}!`, tone: 'success' });
        return;
      }

      if (invItem.itemId === 'wiki_1217') {
        const rewardId = Math.random() < 0.2 ? 'wiki_53081' : 'wiki_53079';
        if (!addItemToInventory(player, rewardId, 1, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        const rewardName = getItemDef(rewardId)?.name ?? rewardId;
        sendTo(ws, { type: 'notice', text: `เปิด ${def.name} ได้รับ: ${rewardName}!`, tone: 'success' });
        return;
      }

      if (invItem.itemId === 'wiki_2516' || invItem.itemId === 'wiki_2517') {
        const goldHatPool = ['wiki_53172', 'wiki_54028', 'wiki_10912', 'wiki_10913', 'wiki_53234', 'wiki_54042'];
        const rewardId = goldHatPool[Math.floor(Math.random() * goldHatPool.length)];
        const rewardsToCheck: Array<{ itemId: string; qty: number }> = [{ itemId: rewardId, qty: 1 }];
        if (invItem.itemId === 'wiki_2517') {
          rewardsToCheck.push({ itemId: 'stone_upgrade', qty: 2 });
        }
        if (!canAddItemsToInventory(player, rewardsToCheck)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        addItemToInventory(player, rewardId, 1, invItem.itemId === 'wiki_2517' ? 2 : 0);
        if (invItem.itemId === 'wiki_2517') {
          addItemToInventory(player, 'stone_upgrade', 2, 0);
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        const rewardName = getItemDef(rewardId)?.name ?? rewardId;
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 80, color: '#fbbf24' });
        sendTo(ws, {
          type: 'notice',
          text: `เปิด ${def.name} ได้รับ: ${rewardName}${invItem.itemId === 'wiki_2517' ? ' +2 และหินดีเบียม x2' : ''}!`,
          tone: 'success',
        });
        return;
      }

      if (invItem.itemId === 'wiki_1421') {
        const azId = 1395 + Math.floor(Math.random() * 26); // 1395..1420 (A-Z hats)
        const rewardId = `wiki_${azId}`;
        if (!addItemToInventory(player, rewardId, 1, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        const rewardName = getItemDef(rewardId)?.name ?? rewardId;
        sendTo(ws, { type: 'notice', text: `เปิด ${def.name} ได้รับ: ${rewardName}!`, tone: 'success' });
        return;
      }

      if (invItem.itemId === 'wiki_40034') {
        const basicPool = ['wiki_55028', 'wiki_56024', 'wiki_57042'];
        const rewardId = basicPool[Math.floor(Math.random() * basicPool.length)];
        if (!addItemToInventory(player, rewardId, 1, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        const rewardName = getItemDef(rewardId)?.name ?? rewardId;
        sendTo(ws, { type: 'notice', text: `เปิด ${def.name} ได้รับ: ${rewardName}!`, tone: 'success' });
        return;
      }

      if (
        invItem.itemId === 'wiki_40084' ||
        invItem.itemId === 'wiki_40085' ||
        invItem.itemId === 'wiki_40086' ||
        invItem.itemId === 'wiki_40079' ||
        invItem.itemId === 'wiki_40083'
      ) {
        const minGatherLv = invItem.itemId === 'wiki_40084' ? 1 : invItem.itemId === 'wiki_40085' ? 3 : invItem.itemId === 'wiki_40086' ? 4 : 1;
        const maxGatherLv = invItem.itemId === 'wiki_40084' ? 2 : invItem.itemId === 'wiki_40085' ? 4 : 5;
        const matKeys = Object.entries(ASURA_GATHER_TABLE)
          .filter(([, sources]) => {
            const lv = sources[0]?.reqLevel ?? 1;
            return lv >= minGatherLv && lv <= maxGatherLv;
          })
          .map(([k]) => k);
        const chosenKey = matKeys[Math.floor(Math.random() * matKeys.length)] ?? '3806';
        const rewardId = `wiki_${chosenKey}`;
        const qty = invItem.itemId === 'wiki_40086' ? 3 : 4;
        if (!addItemToInventory(player, rewardId, qty, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        const rewardName = getItemDef(rewardId)?.name ?? rewardId;
        sendTo(ws, { type: 'notice', text: `เปิด ${def.name} ได้รับ: ${rewardName} x${qty}!`, tone: 'success' });
        return;
      }

      if (invItem.itemId === 'wiki_31074') {
        const r = Math.random();
        let rewardId = 'stone_upgrade';
        let qty = 2;
        if (r < 0.28) {
          const petItems = ['wiki_40023', 'wiki_40024', 'wiki_40025', 'wiki_40026', 'wiki_40046', 'wiki_40047', 'wiki_40048'];
          rewardId = petItems[Math.floor(Math.random() * petItems.length)];
          qty = 1;
        } else if (r < 0.58) {
          rewardId = 'amber_insurance';
          qty = 2;
        } else if (r < 0.82) {
          rewardId = 'wiki_10987';
          qty = 2;
        }
        if (!addItemToInventory(player, rewardId, qty, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนใช้ตั๋วสุ่ม', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        const rewardName = getItemDef(rewardId)?.name ?? rewardId;
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 85, color: '#fbbf24' });
        sendTo(ws, { type: 'notice', text: `ใช้ ${def.name} ได้รับ: ${rewardName} x${qty}!`, tone: 'success' });
        return;
      }

      if (
        invItem.itemId === 'wiki_1061' ||
        invItem.itemId === 'wiki_40018' ||
        invItem.itemId === 'wiki_40022' ||
        invItem.itemId === 'wiki_40740' ||
        invItem.itemId === 'wiki_40741' ||
        invItem.itemId === 'wiki_20095' ||
        invItem.itemId === 'wiki_20142' ||
        invItem.itemId === 'wiki_20191' ||
        invItem.itemId === 'wiki_31062' ||
        invItem.itemId === 'wiki_31073' ||
        invItem.itemId === 'wiki_31086' ||
        invItem.itemId === 'wiki_31087' ||
        invItem.itemId === 'wiki_31088' ||
        invItem.itemId === 'wiki_31089'
      ) {
        const roll = Math.random();
        if (roll < 0.25) {
          const billa =
            invItem.itemId === 'wiki_40741' || invItem.itemId === 'wiki_31089'
              ? 3500 + Math.floor(Math.random() * 2500)
              : 750 + Math.floor(Math.random() * 900);
          player.gold += billa;
          invItem.quantity -= 1;
          if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
          persistPlayer(player, true);
          sendTo(ws, { type: 'notice', text: `เปิด ${def.name} พบเงินบิลล่า +${billa.toLocaleString()} G!`, tone: 'success' });
          return;
        }
        const treasurePool =
          invItem.itemId === 'wiki_40741' || invItem.itemId === 'wiki_31089' || invItem.itemId === 'wiki_20095'
            ? ['amber_insurance', 'wiki_10992', 'wiki_10993', 'wiki_10994', 'wiki_2362', 'wiki_2456']
            : ['pot_hp_med', 'stone_upgrade', 'wiki_2210', 'wiki_10987', 'wiki_2456', 'amber_insurance'];
        const rewardId =
          roll > 0.85
            ? getRandomWikiEquipIdsInRange(Math.max(15, player.level - 10), Math.min(99, player.level + 10), 1)[0] ?? treasurePool[0]
            : treasurePool[Math.floor(Math.random() * treasurePool.length)];
        if (!addItemToInventory(player, rewardId, 1, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        const rewardName = getItemDef(rewardId)?.name ?? rewardId;
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 75, color: '#fbbf24' });
        sendTo(ws, { type: 'notice', text: `เปิด ${def.name} ได้รับ: ${rewardName}!`, tone: 'success' });
        return;
      }

      if (invItem.itemId === 'wiki_2100' || invItem.itemId === 'wiki_2510') {
        const isGoldRare = invItem.itemId === 'wiki_2510';
        const weaponPool = isGoldRare
          ? getRandomWikiWeaponIdsInRange(60, 99)
          : getRandomWikiWeaponIdsInRange(35, 48, (wDef) => canEquipItemForJob(wDef, player.classId, player.rebirthCount ?? 0));
        const rewardId = weaponPool[Math.floor(Math.random() * weaponPool.length)] ?? 'wp_asura_blade';
        const bonusPlus = isGoldRare ? 3 + Math.floor(Math.random() * 3) : 1;
        if (!addItemToInventory(player, rewardId, 1, bonusPlus)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        const rewardName = getItemDef(rewardId)?.name ?? rewardId;
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 75, color: '#fbbf24' });
        sendTo(ws, { type: 'notice', text: `เปิด ${def.name} ได้รับ: ${rewardName} +${bonusPlus}!`, tone: 'success' });
        return;
      }

      if (def.isMysteryBox) {
        const picks =
          def.id === 'rebirth_set_box'
            ? getRandomRebirthGearIds(player.rebirthCount || 1, 1)
            : getRandomWikiEquipIdsInRange(def.boxMinLevel ?? 1, def.boxMaxLevel ?? 99, 1);
        const rewardId = picks[0] ?? 'wiki_2362';
        if (!addItemToInventory(player, rewardId, 1, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนเปิดกล่อง', tone: 'warning' });
          return;
        }
        if (def.id === 'rebirth_set_box') {
          addItemToInventory(player, 'pot_hp_med', 5, 0);
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
        const rewardName = getItemDef(rewardId)?.name ?? rewardId;
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 75, color: '#fbbf24' });
        sendTo(ws, { type: 'notice', text: `เปิด ${def.name} ได้รับ: ${rewardName}!`, tone: 'success' });
        return;
      }

      if (def.category === 'consumable') {
        const expBonusByItem: Record<string, number> = {
          wiki_1114: 1800,
          wiki_1128: 4500,
          wiki_1219: 1500,
          wiki_1220: 3200,
        };
        const isFullRestore = invItem.itemId === 'wiki_1004' || invItem.itemId === 'wiki_1109' || invItem.itemId === 'wiki_1003';
        const isLipo = /^ลิโปรส\s+/i.test(def.name);
        const soulBuffDurationMs =
          invItem.itemId === 'wiki_1128' || invItem.itemId === 'wiki_2463'
            ? 10 * 60_000
            : invItem.itemId === 'wiki_1332'
              ? 8 * 60_000
              : isLipo
                ? 5 * 60_000
                : invItem.itemId === 'wiki_1114' ||
                    invItem.itemId === 'wiki_1220' ||
                    invItem.itemId === 'wiki_1060' ||
                    invItem.itemId === 'wiki_2054' ||
                    invItem.itemId === 'wiki_2055' ||
                    invItem.itemId === 'wiki_1004'
                  ? 4 * 60_000
                  : def.buffDurationMs;

        if (isFullRestore) {
          player.hp = player.maxHp;
          player.mp = player.maxMp;
          addFloatingText(player.mapId, { x: player.x, y: player.y - 34, text: 'FULL RECOVER!', tone: 'heal' });
        } else {
          if (def.hpRestore) {
            player.hp = Math.min(player.maxHp, player.hp + def.hpRestore);
            addFloatingText(player.mapId, {
              x: player.x,
              y: player.y - 34,
              text: `+${def.hpRestore} HP`,
              tone: 'heal',
            });
          }
          if (def.mpRestore) {
            player.mp = Math.min(player.maxMp, player.mp + def.mpRestore);
            addFloatingText(player.mapId, {
              x: player.x,
              y: player.y - 34,
              text: `+${def.mpRestore} MP`,
              tone: 'magic',
            });
          }
        }
        const bonusExp = expBonusByItem[invItem.itemId];
        if (bonusExp) {
          const lvResult = applyExpAndLevelUp(player, bonusExp);
          addFloatingText(player.mapId, {
            x: player.x,
            y: player.y - 50,
            text: `+${bonusExp.toLocaleString()} EXP`,
            tone: 'exp',
          });
          if (lvResult.leveledUp) {
            addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 90, color: '#fbbf24' });
            sendTo(ws, { type: 'notice', text: `เลเวลอัป! เป็น Lv.${player.level} แล้ว`, tone: 'success' });
          }
        }
        if (soulBuffDurationMs) {
          player.buffUntil = Math.max(player.buffUntil, now + soulBuffDurationMs);
          if (!player.activeBuffProfile) player.activeBuffProfile = 'rally';
          refreshPlayerVitals(player);
          addEffect(player.mapId, { kind: 'buff', vfxStyle: 'buff_rally', asuraEffectName: 'zest_power', x: player.x, y: player.y, radius: 68, color: '#fbbf24' });
          if (isLipo) {
            sendTo(ws, {
              type: 'notice',
              text: `ดื่ม ${def.name} สำเร็จ! รับบัฟเสริมค่าพลัง 5 นาที`,
              tone: 'success',
            });
          }
        }
        invItem.quantity -= 1;
        if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
      }
      break;
    }

    case 'equip_item': {
      const idx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
      if (idx === -1) return;
      const invItem = player.inventory[idx];
      const def = getItemDef(invItem.itemId);
      if (!def || !def.equipSlot) return;

      const rebCount = player.rebirthCount ?? 0;
      if (def.requiredRebirth && rebCount < def.requiredRebirth) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องจุติตัวละครอย่างน้อย ${def.requiredRebirth} รอบก่อนจึงจะสวมใส่ ${def.name} ได้`,
          tone: 'warning',
        });
        return;
      }

      if (def.minLevel && player.level < def.minLevel) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องมีเลเวลอย่างน้อย Lv.${def.minLevel} ก่อนจึงจะสวมใส่ ${def.name} ได้`,
          tone: 'warning',
        });
        return;
      }

      if (!canEquipItemForJob(def, player.classId, rebCount, player.level)) {
        sendTo(ws, {
          type: 'notice',
          text: `อาชีพ ${CLASSES[player.classId].name} ไม่สามารถสวมใส่ ${def.name} ได้`,
          tone: 'warning',
        });
        return;
      }

      let slot: EquipSlot = def.equipSlot;
      if (def.equipSlot === 'accessory') {
        if (msg.targetSlot === 'accessory2') slot = 'accessory2';
        else if (msg.targetSlot === 'accessory') slot = 'accessory';
        else if (!player.equipped.accessory) slot = 'accessory';
        else if (!player.equipped.accessory2) slot = 'accessory2';
        else slot = 'accessory';
      }

      const conflictSlot = getWeaponTwoHandedConflict(player.equipped, def);
      const conflictItem = conflictSlot ? player.equipped[conflictSlot] ?? null : null;
      const prev = player.equipped[slot] ?? null;

      // Ammo stack swap / merge cleanly
      if (slot === 'ammo') {
        if (prev && prev.itemId === invItem.itemId) {
          prev.quantity += invItem.quantity;
          player.inventory.splice(idx, 1);
        } else {
          player.equipped.ammo = { ...invItem };
          player.inventory.splice(idx, 1);
          if (prev && prev.quantity > 0) {
            addItemToInventory(player, prev.itemId, prev.quantity, 0);
          }
        }
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `สวมใส่ ${def.name} (×${player.equipped.ammo?.quantity ?? invItem.quantity}) แล้ว`,
          tone: 'success',
        });
        break;
      }

      const returnedItemsCount = (prev ? 1 : 0) + (conflictItem ? 1 : 0);
      if (player.inventory.length - 1 + returnedItemsCount > 80) {
        sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนสวมใส่อุปกรณ์นี้', tone: 'warning' });
        return;
      }

      player.equipped[slot] = { ...invItem, quantity: 1 };
      player.inventory.splice(idx, 1);
      if (prev) {
        player.inventory.push(prev);
      }
      let conflictMsg = '';
      if (conflictSlot && conflictItem) {
        player.equipped[conflictSlot] = null;
        player.inventory.push(conflictItem);
        const cName = getItemDef(conflictItem.itemId)?.name ?? 'อุปกรณ์';
        conflictMsg = ` (ปลด ${cName} อัตโนมัติเนื่องจากอาวุธ 2 มือ)`;
      }
      refreshPlayerVitals(player);
      sendTo(ws, { type: 'notice', text: `สวมใส่ ${def.name} แล้ว${conflictMsg}`, tone: 'success' });
      break;
    }

    case 'unequip_item': {
      if (!ALL_EQUIP_SLOTS.includes(msg.slot)) return;
      const eqItem = player.equipped[msg.slot];
      if (!eqItem) return;
      const def = getItemDef(eqItem.itemId);
      if (msg.slot === 'ammo') {
        if (!canAddItemsToInventory(player, [{ itemId: eqItem.itemId, qty: eqItem.quantity }])) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนถอดกระสุน', tone: 'warning' });
          return;
        }
        player.equipped.ammo = null;
        addItemToInventory(player, eqItem.itemId, eqItem.quantity, 0);
      } else {
        if (player.inventory.length >= 80) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนถอดอุปกรณ์', tone: 'warning' });
          return;
        }
        player.equipped[msg.slot] = null;
        player.inventory.push(eqItem);
      }
      refreshPlayerVitals(player);
      sendTo(ws, { type: 'notice', text: `ถอด ${def?.name ?? 'อุปกรณ์'} เข้ากระเป๋าแล้ว`, tone: 'info' });
      break;
    }

    case 'buy_item': {
      const def = getItemDef(msg.itemId);
      if (!def) return;
      if (!ALL_NPC_SHOP_ITEM_IDS.has(def.id) && !SHOP_ITEM_IDS.includes(def.id)) {
        sendTo(ws, { type: 'notice', text: 'ไอเทมนี้ไม่ได้วางจำหน่ายในร้านค้า NPC (ต้องดรอปจากบอส กล่องสุ่ม หรือแลกแต้มโซล)', tone: 'warning' });
        return;
      }
      const stackable = isStackableCategory(def.category);
      const qty = stackable ? Math.max(1, Math.min(200, Math.floor(msg.quantity ?? 1))) : 1;
      const totalPrice = def.buyPrice * qty;
      if (player.gold < totalPrice) {
        sendTo(ws, { type: 'notice', text: `เหรียญทองไม่เพียงพอ (ต้องการ ${totalPrice.toLocaleString()} G)`, tone: 'warning' });
        return;
      }
      if (wouldExceedMaxWeight(player, [{ itemId: def.id, qty }])) {
        sendTo(ws, { type: 'notice', text: 'น้ำหนักกระเป๋าเกิน 100%! ไม่สามารถซื้อไอเทมเพิ่มได้', tone: 'warning' });
        return;
      }
      const added = addItemToInventory(player, def.id, qty, 0);
      if (!added) {
        sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็มแล้ว', tone: 'warning' });
        return;
      }
      player.gold -= totalPrice;
      sendTo(ws, {
        type: 'notice',
        text: `ซื้อ ${def.name}${qty > 1 ? ` ×${qty}` : ''} สำเร็จ (-${totalPrice.toLocaleString()} G)`,
        tone: 'success',
      });
      break;
    }

    case 'sell_item': {
      const idx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
      if (idx === -1) return;
      const invItem = player.inventory[idx];
      const def = getItemDef(invItem.itemId);
      if (!def) return;

      let price = def.sellPrice;
      let bonusTag = '';
      if (msg.npcId) {
        const npc = NPCS.find((n) => n.id === msg.npcId && n.mapId === player.mapId);
        if (npc) {
          const spec = resolveNpcProfile(npc);
          if (spec.junkSellBonusPct && spec.junkSellBonusPct > 0) {
            price = Math.max(1, Math.round(def.sellPrice * (1 + spec.junkSellBonusPct / 100)));
            bonusTag = ` (โบนัส +${spec.junkSellBonusPct}%)`;
          }
        }
      }

      player.gold += price;
      invItem.quantity -= 1;
      if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
      sendTo(ws, { type: 'notice', text: `ขาย ${def.name} ได้รับ +${price} G${bonusTag}`, tone: 'success' });
      break;
    }

    case 'upgrade_equip': {
      if (!UPGRADEABLE_EQUIP_SLOTS.includes(msg.slot)) {
        sendTo(ws, { type: 'notice', text: 'ช่องกระสุน/ลูกธนูไม่สามารถตีบวกได้', tone: 'warning' });
        return;
      }
      const targetItem = player.equipped[msg.slot];
      if (!targetItem) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่ได้สวมใส่อุปกรณ์ในช่องนี้', tone: 'warning' });
        return;
      }

      const stone =
        DEBIUM_COLOR_STONES.find(
          (s) => s.itemId === msg.debiumItemId || (s.altWikiId && `wiki_${s.altWikiId}` === msg.debiumItemId),
        ) ?? DEBIUM_COLOR_STONES[0];

      // If already +16, allow changing Debium weapon aura color directly with 1 stone + 100 G
      if (targetItem.plusLevel >= 16) {
        if (stone.colorId === targetItem.debiumColor) {
          sendTo(ws, { type: 'notice', text: 'อุปกรณ์นี้ตีบวกถึงระดับสูงสุด (+16 เทพ) แล้ว', tone: 'info' });
          return;
        }
        if (countDebiumStone(player, stone.itemId) < 1) {
          sendTo(ws, { type: 'notice', text: `ต้องใช้ ${stone.name} ×1 เพื่อเปลี่ยนสีออร่า`, tone: 'warning' });
          return;
        }
        if (player.gold < 100) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 100 G', tone: 'warning' });
          return;
        }
        player.gold -= 100;
        consumeDebiumStone(player, stone.itemId, 1);
        targetItem.debiumColor = stone.colorId;
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'upgrade_result',
          success: true,
          slot: msg.slot,
          newPlus: targetItem.plusLevel,
          message: `ย้อมออร่าด้วย ${stone.name} สำเร็จ!`,
        });
        return;
      }

      const cost = getDebiumUpgradeCost(targetItem.plusLevel);
      const totalStones = countDebiumStone(player, stone.itemId);
      if (totalStones < cost.stones) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องใช้ ${stone.name} ${cost.stones} ก้อน (มี ${totalStones} ก้อน)`,
          tone: 'warning',
        });
        return;
      }
      if (player.gold < cost.gold) {
        sendTo(ws, { type: 'notice', text: `ต้องใช้ทอง ${cost.gold} G สำหรับการตีบวก`, tone: 'warning' });
        return;
      }

      const chanceScroll = msg.chanceItemId
        ? MODIFY_CHANCE_SCROLLS.find((c) => c.itemId === msg.chanceItemId)
        : undefined;
      if (chanceScroll && countInventoryItem(player, chanceScroll.itemId) < 1) {
        sendTo(ws, { type: 'notice', text: `ไม่มี ${chanceScroll.name} ในกระเป๋า`, tone: 'warning' });
        return;
      }

      const reqProtectId = msg.protectItemId ?? (msg.useAmber ? 'amber_insurance' : undefined);
      const protectDef = reqProtectId
        ? MODIFY_PROTECT_ITEMS.find((p) => p.itemId === reqProtectId)
        : undefined;
      const protectQty = protectDef
        ? protectDef.usesTierAmberCount
          ? getDebiumAmberCount(targetItem.plusLevel)
          : 1
        : 0;
      if (protectDef && protectQty > 0 && countInventoryItem(player, protectDef.itemId) < protectQty) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องใช้ ${protectDef.name} ${protectQty} ชิ้น (มี ${countInventoryItem(player, protectDef.itemId)})`,
          tone: 'warning',
        });
        return;
      }

      player.gold -= cost.gold;
      consumeDebiumStone(player, stone.itemId, cost.stones);
      if (chanceScroll) consumeInventoryItem(player, chanceScroll.itemId, 1);
      if (protectDef && protectQty > 0) consumeInventoryItem(player, protectDef.itemId, protectQty);

      const res = attemptUpgrade(
        targetItem.plusLevel,
        Math.random,
        false,
        chanceScroll?.bonusPct ?? 0,
        protectDef?.saveRatePct ?? 0,
      );
      targetItem.plusLevel = res.newPlus;
      if (res.success || !targetItem.debiumColor) {
        if (res.success) targetItem.debiumColor = stone.colorId;
      }
      const actUpg = getPlayerActivity(player, now);
      actUpg.dailyEnhances += 1;
      actUpg.totalEnhances += 1;
      refreshPlayerVitals(player);

      const itemName = getItemDef(targetItem.itemId)?.name ?? 'อุปกรณ์';
      const rankLabel = res.newPlus > 0 ? ` (${getDebiumRankName(res.newPlus)})` : '';
      const resultMsg = res.success
        ? `ตีบวกสำเร็จด้วย ${stone.name}! ${itemName} เลื่อนเป็น +${res.newPlus}${rankLabel}`
        : res.savedByProtect
          ? `ตีบวกล้มเหลว! ${protectDef?.name ?? 'ตัวประกัน'} ช่วยปกป้อง ${itemName} คงอยู่ที่ +${res.newPlus}${rankLabel}`
          : `ตีบวกล้มเหลว! ${itemName} ลดระดับเป็น +${res.newPlus}${rankLabel}`;

      sendTo(ws, {
        type: 'upgrade_result',
        success: res.success,
        slot: msg.slot,
        newPlus: res.newPlus,
        message: resultMsg,
      });
      break;
    }

    case 'enhance_slot': {
      if (!UPGRADEABLE_EQUIP_SLOTS.includes(msg.slot)) {
        sendTo(ws, { type: 'notice', text: 'ช่องกระสุน/ลูกธนูไม่สามารถยกระดับได้', tone: 'warning' });
        return;
      }
      const targetItem = player.equipped[msg.slot];
      if (!targetItem) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่ได้สวมใส่อุปกรณ์ในช่องนี้', tone: 'warning' });
        return;
      }
      const tier = Math.max(0, Math.min(4, targetItem.enhanceTier ?? 0));
      const step = Math.max(0, Math.min(9, targetItem.enhanceStep ?? 0));
      if (tier >= 4 && step >= 9) {
        sendTo(ws, { type: 'notice', text: 'ยกระดับถึงระดับสูงสุด (ระดับ 4 ขั้น 9) แล้ว', tone: 'info' });
        return;
      }
      const rule = ENHANCE_TIER_RULES[tier];
      const isPromote = step >= 9;
      const matId = isPromote ? rule.promoteMaterialId : rule.stepMaterialId;
      const matQty = isPromote ? rule.promoteMaterialQty : rule.stepMaterialQty;
      const fee = isPromote ? rule.promoteFee : rule.stepFee;
      const matName = getItemDef(matId)?.name ?? matId;

      if (countInventoryItem(player, matId) < matQty) {
        sendTo(ws, { type: 'notice', text: `ต้องใช้ ${matName} ×${matQty} สำหรับยกระดับ`, tone: 'warning' });
        return;
      }
      if (player.gold < fee) {
        sendTo(ws, { type: 'notice', text: `ต้องใช้ทอง ${fee} G`, tone: 'warning' });
        return;
      }
      player.gold -= fee;
      consumeInventoryItem(player, matId, matQty);
      const res = attemptGearEnhance(tier, step);
      targetItem.enhanceTier = res.newTier;
      targetItem.enhanceStep = res.newStep;
      const actEnh = getPlayerActivity(player, now);
      actEnh.dailyEnhances += 1;
      actEnh.totalEnhances += 1;
      refreshPlayerVitals(player);

      sendTo(ws, {
        type: 'notice',
        text: res.success
          ? res.promoted
            ? `เลื่อนขั้นสำเร็จ! อุปกรณ์ขึ้นสู่ระดับ ${res.newTier} ขั้น 0`
            : `ยกระดับสำเร็จ! ระดับ ${res.newTier} ขั้น ${res.newStep}`
          : `ยกระดับไม่สำเร็จ (คงอยู่ที่ระดับ ${res.newTier} ขั้น ${res.newStep})`,
        tone: res.success ? 'success' : 'warning',
      });
      break;
    }

    case 'fuse_slot': {
      if (!UPGRADEABLE_EQUIP_SLOTS.includes(msg.slot)) {
        sendTo(ws, { type: 'notice', text: 'ช่องกระสุน/ลูกธนูไม่สามารถฟิวชันได้', tone: 'warning' });
        return;
      }
      const targetItem = player.equipped[msg.slot];
      if (!targetItem) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่ได้สวมใส่อุปกรณ์ในช่องนี้', tone: 'warning' });
        return;
      }
      const action = msg.action ?? 'fuse';

      if (action === 'fuse') {
        const etherId = countInventoryItem(player, 'wiki_2456') > 0 ? 'wiki_2456' : 'wiki_10996';
        if (countInventoryItem(player, etherId) < 1) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้อีเทอร์ลึกลับ หรือ วิญญาณแห่งฟิวชัน อย่างน้อย 1 ชิ้น', tone: 'warning' });
          return;
        }
        if (player.gold < 200) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 200 G สำหรับฟิวชัน', tone: 'warning' });
          return;
        }
        player.gold -= 200;
        consumeInventoryItem(player, etherId, 1);
        targetItem.fusionOptions = rollFusionOptions();
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `ฟิวชันสำเร็จ! สุ่มออปชันใหม่ ${targetItem.fusionOptions.map((o) => `${o.label}+${o.value}`).join(', ')}`,
          tone: 'success',
        });
      } else if (action === 'change') {
        const currentOpts = targetItem.fusionOptions ?? [];
        if (currentOpts.length === 0) {
          sendTo(ws, { type: 'notice', text: 'อุปกรณ์นี้ยังไม่มีพลังฟิวชัน กรุณาฟิวชันก่อนปรับพลัง', tone: 'warning' });
          return;
        }
        const validLocked = [...new Set(msg.lockedIndices ?? [])].filter(
          (i) => Number.isInteger(i) && i >= 0 && i < currentOpts.length,
        );
        if (validLocked.length >= currentOpts.length) {
          sendTo(ws, { type: 'notice', text: 'กรุณาเหลืออย่างน้อย 1 แถวที่ไม่ได้ล็อกเพื่อสุ่มเปลี่ยนพลัง', tone: 'warning' });
          return;
        }
        const etherId = countInventoryItem(player, 'wiki_2456') > 0 ? 'wiki_2456' : 'wiki_10996';
        if (countInventoryItem(player, etherId) < 1) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้อีเทอร์ลึกลับ ×1 สำหรับปรับพลังฟิวชัน', tone: 'warning' });
          return;
        }
        const lockCost = validLocked.length;
        const preserveCount = countInventoryItem(player, 'wiki_10991') + countInventoryItem(player, 'amber_insurance');
        if (lockCost > 0 && preserveCount < lockCost) {
          sendTo(ws, {
            type: 'notice',
            text: `ล็อก ${lockCost} แถวต้องใช้วิญญาณแห่งการคงรูป หรือ อำพันลึกลับ รวม ${lockCost} ชิ้น`,
            tone: 'warning',
          });
          return;
        }
        if (player.gold < 200) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 200 G', tone: 'warning' });
          return;
        }
        player.gold -= 200;
        consumeInventoryItem(player, etherId, 1);
        if (lockCost > 0) {
          const takeKeep = Math.min(lockCost, countInventoryItem(player, 'wiki_10991'));
          if (takeKeep > 0) consumeInventoryItem(player, 'wiki_10991', takeKeep);
          const takeAmb = lockCost - takeKeep;
          if (takeAmb > 0) consumeInventoryItem(player, 'amber_insurance', takeAmb);
        }
        targetItem.fusionOptions = changeFusionOptions(currentOpts, validLocked);
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `ปรับพลังฟิวชันสำเร็จ! (${targetItem.fusionOptions.map((o) => `${o.label}+${o.value}`).join(', ')})`,
          tone: 'success',
        });
      } else if (action === 'value') {
        const currentOpts = targetItem.fusionOptions ?? [];
        if (currentOpts.length === 0) {
          sendTo(ws, { type: 'notice', text: 'อุปกรณ์นี้ยังไม่มีพลังฟิวชันให้เสริมค่า', tone: 'warning' });
          return;
        }
        if (countInventoryItem(player, 'wiki_10940') < 1) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ ดีเบียมทองคำขาว ×1 สำหรับเสริมค่าพลังฟิวชัน', tone: 'warning' });
          return;
        }
        if (msg.useAmber && countInventoryItem(player, 'amber_insurance') < 1) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้อำพันลึกลับ ×1 สำหรับประกันค่าฟิวชัน', tone: 'warning' });
          return;
        }
        if (player.gold < 300) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 300 G', tone: 'warning' });
          return;
        }
        player.gold -= 300;
        consumeInventoryItem(player, 'wiki_10940', 1);
        if (msg.useAmber) consumeInventoryItem(player, 'amber_insurance', 1);
        const res = upgradeFusionValues(currentOpts, Boolean(msg.useAmber));
        targetItem.fusionOptions = res.options.length > 0 ? res.options : undefined;
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: res.success
            ? `เสริมค่าฟิวชันสำเร็จ! พลังเพิ่มขึ้น (${res.options.map((o) => `${o.label}+${o.value}`).join(', ')})`
            : res.cleared
              ? 'เสริมค่าฟิวชันพลาด! พลังฟิวชันบนอุปกรณ์สูญหาย'
              : 'เสริมค่าฟิวชันไม่สำเร็จ (อำพันลึกลับรักษาพลังเดิมไว้แล้ว)',
          tone: res.success ? 'success' : 'warning',
        });
      } else if (action === 'extract') {
        const currentOpts = targetItem.fusionOptions ?? [];
        if (currentOpts.length === 0) {
          sendTo(ws, { type: 'notice', text: 'อุปกรณ์นี้ไม่มีพลังฟิวชันให้ถอดสกัด', tone: 'warning' });
          return;
        }
        const needSpirits = currentOpts.length;
        if (countInventoryItem(player, 'wiki_10996') < needSpirits) {
          sendTo(ws, {
            type: 'notice',
            text: `ต้องใช้วิญญาณแห่งฟิวชัน ×${needSpirits} สำหรับถอดพลังฟิวชัน`,
            tone: 'warning',
          });
          return;
        }
        if (player.gold < 250) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 250 G', tone: 'warning' });
          return;
        }
        player.gold -= 250;
        consumeInventoryItem(player, 'wiki_10996', needSpirits);
        player.extractedFusionOptions = currentOpts.map((o) => ({ ...o }));
        targetItem.fusionOptions = undefined;
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `ถอดสกัดวิญญาณฟิวชัน ${needSpirits} แถวเก็บไว้เรียบร้อยแล้ว! สามารถนำไปประทับใส่อุปกรณ์ชิ้นอื่นได้`,
          tone: 'success',
        });
      } else if (action === 'imprint') {
        const stored = player.extractedFusionOptions ?? [];
        if (stored.length === 0) {
          sendTo(ws, { type: 'notice', text: 'ยังไม่มีพลังฟิวชันที่ถอดเก็บไว้', tone: 'warning' });
          return;
        }
        if (countInventoryItem(player, 'wiki_2456') < 1) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้อีเทอร์ลึกลับ ×1 เพื่อประทับพลังฟิวชัน', tone: 'warning' });
          return;
        }
        if (player.gold < 250) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 250 G', tone: 'warning' });
          return;
        }
        player.gold -= 250;
        consumeInventoryItem(player, 'wiki_2456', 1);
        targetItem.fusionOptions = stored.map((o) => ({ ...o }));
        player.extractedFusionOptions = undefined;
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `ประทับพลังฟิวชันที่สกัดไว้ลงในอุปกรณ์สำเร็จ!`,
          tone: 'success',
        });
      }
      break;
    }

    case 'reset_slot': {
      if (!UPGRADEABLE_EQUIP_SLOTS.includes(msg.slot)) {
        sendTo(ws, { type: 'notice', text: 'ช่องกระสุน/ลูกธนูไม่สามารถลบล้างได้', tone: 'warning' });
        return;
      }
      const targetItem = player.equipped[msg.slot];
      if (!targetItem) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่ได้สวมใส่อุปกรณ์ในช่องนี้', tone: 'warning' });
        return;
      }
      if (player.gold < 300) {
        sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 300 G สำหรับลบล้างคุณสมบัติ', tone: 'warning' });
        return;
      }
      if (msg.target === 'enhance') {
        if ((targetItem.enhanceTier ?? 0) === 0 && (targetItem.enhanceStep ?? 0) === 0) {
          sendTo(ws, { type: 'notice', text: 'อุปกรณ์นี้ยังไม่ได้ยกระดับ', tone: 'info' });
          return;
        }
        player.gold -= 300;
        targetItem.enhanceTier = 0;
        targetItem.enhanceStep = 0;
        refreshPlayerVitals(player);
        sendTo(ws, { type: 'notice', text: 'ลบล้างค่ายกระดับ (Level/Tier) เรียบร้อยแล้ว', tone: 'success' });
      } else if (msg.target === 'refine') {
        if ((targetItem.plusLevel ?? 0) === 0 && !targetItem.debiumColor) {
          sendTo(ws, { type: 'notice', text: 'อุปกรณ์นี้ยังไม่ได้ตีบวกดีเบียม', tone: 'info' });
          return;
        }
        player.gold -= 300;
        targetItem.plusLevel = 0;
        targetItem.debiumColor = undefined;
        refreshPlayerVitals(player);
        sendTo(ws, { type: 'notice', text: 'ลบล้างค่าตีบวกและสีดีเบียมเรียบร้อยแล้ว', tone: 'success' });
      } else if (msg.target === 'fusion') {
        if (!targetItem.fusionOptions || targetItem.fusionOptions.length === 0) {
          sendTo(ws, { type: 'notice', text: 'อุปกรณ์นี้ยังไม่มีค่าฟิวชัน', tone: 'info' });
          return;
        }
        player.gold -= 300;
        targetItem.fusionOptions = undefined;
        refreshPlayerVitals(player);
        sendTo(ws, { type: 'notice', text: 'ลบล้างค่าพลังฟิวชันเรียบร้อยแล้ว', tone: 'success' });
      }
      break;
    }

    case 'powder_snack': {
      const idx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
      if (idx === -1) return;
      const invItem = player.inventory[idx];
      const conv = getPowderForSnackItemId(invItem.itemId);
      if (!conv) {
        sendTo(ws, { type: 'notice', text: 'ไอเทมนี้ไม่ใช่ขนมตะโก้จำแลงคู่หูที่ย่อยเป็นผงตะโก้ได้', tone: 'warning' });
        return;
      }
      const count = Math.max(1, Math.min(invItem.quantity, Math.floor(msg.count ?? 1)));
      if (!addItemToInventory(player, conv.powderItemId, count * conv.qty, 0)) {
        sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนย่อยผงตะโก้', tone: 'warning' });
        return;
      }
      invItem.quantity -= count;
      if (invItem.quantity <= 0) player.inventory.splice(idx, 1);
      const snackName = getItemDef(invItem.itemId)?.name ?? 'ขนมตะโก้';
      const powderName = getItemDef(conv.powderItemId)?.name ?? `ผงตะโก้เกรด ${conv.grade}`;
      sendTo(ws, {
        type: 'notice',
        text: `ย่อย ${snackName} ×${count} ได้รับ ${powderName} ×${count * conv.qty}!`,
        tone: 'success',
      });
      break;
    }

    case 'rebirth_slot': {
      if (!UPGRADEABLE_EQUIP_SLOTS.includes(msg.slot)) {
        sendTo(ws, { type: 'notice', text: 'ช่องกระสุน/ลูกธนูไม่สามารถจุติอุปกรณ์ได้', tone: 'warning' });
        return;
      }
      const targetItem = player.equipped[msg.slot];
      if (!targetItem) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่ได้สวมใส่อุปกรณ์ในช่องนี้', tone: 'warning' });
        return;
      }
      const currentRb = Math.max(0, targetItem.rebirthLevel ?? 0);
      if (currentRb >= 6) {
        sendTo(ws, { type: 'notice', text: 'อุปกรณ์นี้จุติถึงระดับสูงสุด (6 ดาว) แล้ว', tone: 'info' });
        return;
      }
      const tablet = REBIRTH_TABLET_RULES.find((t) => t.itemId === msg.tabletItemId);
      if (!tablet) return;
      if (countInventoryItem(player, tablet.itemId) < 1) {
        sendTo(ws, { type: 'notice', text: `ไม่มี ${tablet.name} ในกระเป๋า`, tone: 'warning' });
        return;
      }
      if ((tablet.ratesPct[currentRb] ?? 0) <= 0) {
        sendTo(ws, { type: 'notice', text: `${tablet.name} ใช้ไม่ได้กับอุปกรณ์จุติ ${currentRb} ดาว`, tone: 'warning' });
        return;
      }
      if (player.gold < 300) {
        sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 300 G สำหรับจุติอุปกรณ์', tone: 'warning' });
        return;
      }

      player.gold -= 300;
      consumeInventoryItem(player, tablet.itemId, 1);
      const res = attemptGearRebirth(currentRb, tablet.itemId);
      targetItem.rebirthLevel = res.newRebirth;
      refreshPlayerVitals(player);
      sendTo(ws, {
        type: 'notice',
        text: res.success
          ? `จุติอุปกรณ์สำเร็จ! ขึ้นสู่ จุติ ${res.newRebirth} ดาว (+${res.newRebirth * 15}% พลังพื้นฐาน)`
          : `จุติอุปกรณ์ไม่สำเร็จ (${res.ratePct}%) — อุปกรณ์ไม่เสียหาย`,
        tone: res.success ? 'success' : 'warning',
      });
      break;
    }

    case 'gem_slot': {
      if (!UPGRADEABLE_EQUIP_SLOTS.includes(msg.slot)) {
        sendTo(ws, { type: 'notice', text: 'ช่องกระสุน/ลูกธนูไม่สามารถฝังมณีได้', tone: 'warning' });
        return;
      }
      const targetItem = player.equipped[msg.slot];
      if (!targetItem) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่ได้สวมใส่อุปกรณ์ในช่องนี้', tone: 'warning' });
        return;
      }

      if (msg.action === 'drill') {
        if (countInventoryItem(player, 'wiki_10987') < 1) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ มณีวิญญาณ ×1 เพื่อเจาะช่องใส่มณี', tone: 'warning' });
          return;
        }
        if (player.gold < 250) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 250 G', tone: 'warning' });
          return;
        }
        player.gold -= 250;
        consumeInventoryItem(player, 'wiki_10987', 1);
        targetItem.gemSlotType = msg.gemType ?? 'attack';
        targetItem.gemSlotLevel = Math.max(1, targetItem.gemSlotLevel ?? 1);
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `เจาะช่องมณีสาย ${targetItem.gemSlotType} (R${targetItem.gemSlotLevel}) สำเร็จ!`,
          tone: 'success',
        });
      } else if (msg.action === 'upgrade_slot') {
        const curLv = targetItem.gemSlotLevel ?? 0;
        if (!targetItem.gemSlotType || curLv <= 0) {
          sendTo(ws, { type: 'notice', text: 'กรุณาเจาะช่องมณีก่อนยกระดับช่อง', tone: 'warning' });
          return;
        }
        if (curLv >= 3) {
          sendTo(ws, { type: 'notice', text: 'ช่องมณีถึงระดับสูงสุด (R3) แล้ว', tone: 'info' });
          return;
        }
        if (countInventoryItem(player, 'wiki_10987') < 2) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ มณีวิญญาณ ×2 เพื่ออัปเกรดช่อง', tone: 'warning' });
          return;
        }
        if (player.gold < 500) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 500 G', tone: 'warning' });
          return;
        }
        player.gold -= 500;
        consumeInventoryItem(player, 'wiki_10987', 2);
        targetItem.gemSlotLevel = curLv + 1;
        refreshPlayerVitals(player);
        sendTo(ws, { type: 'notice', text: `อัปเกรดช่องมณีเป็น R${targetItem.gemSlotLevel} สำเร็จ!`, tone: 'success' });
      } else if (msg.action === 'socket') {
        const gType = msg.gemType ?? targetItem.gemSlotType ?? 'attack';
        const candidates = SOUL_GEM_OPTIONS.filter((o) => o.type === gType);
        const opt = candidates[msg.gemStatIndex ?? 0] ?? candidates[0];
        if (!opt) return;
        if (!targetItem.gemSlotType) {
          sendTo(ws, { type: 'notice', text: 'กรุณาเจาะช่องมณีก่อนฝังมณี', tone: 'warning' });
          return;
        }
        if (targetItem.gemSlotType !== opt.type) {
          sendTo(ws, { type: 'notice', text: `ช่องมณีนี้รองรับเฉพาะสาย ${targetItem.gemSlotType}`, tone: 'warning' });
          return;
        }
        if (countInventoryItem(player, opt.gemItemId) < 1) {
          const gName = getItemDef(opt.gemItemId)?.name ?? opt.name;
          sendTo(ws, { type: 'notice', text: `ต้องใช้ ${gName} ×1 ในกระเป๋า`, tone: 'warning' });
          return;
        }
        const rank = (msg.rank ?? targetItem.gemSlotLevel ?? 1) as 1 | 2 | 3;
        consumeInventoryItem(player, opt.gemItemId, 1);
        targetItem.socketedGem = {
          type: opt.type,
          rank,
          stat: opt.stat,
          label: opt.label,
          value: opt.valuesByRank[rank - 1] ?? opt.valuesByRank[0],
        };
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `ฝัง ${opt.name} R${rank} (+${targetItem.socketedGem.value} ${opt.label}) สำเร็จ!`,
          tone: 'success',
        });
      } else if (msg.action === 'rank_up') {
        const gem = targetItem.socketedGem;
        if (!gem) {
          sendTo(ws, { type: 'notice', text: 'ยังไม่มีมณีที่ฝังอยู่ในช่องนี้', tone: 'warning' });
          return;
        }
        if (gem.rank >= 3) {
          sendTo(ws, { type: 'notice', text: 'มณีวิญญาณอยู่ที่ระดับสูงสุด R3 แล้ว', tone: 'info' });
          return;
        }
        const nextRank = (gem.rank + 1) as 2 | 3;
        if ((targetItem.gemSlotLevel ?? 1) < nextRank) {
          sendTo(ws, { type: 'notice', text: `กรุณาอัปเกรดช่องมณีเป็น R${nextRank} ก่อนเลื่อนขั้นมณี`, tone: 'warning' });
          return;
        }
        const mainNeed = GEM_MODIFY_COSTS.RANK_MAIN_BY_RANK[gem.rank];
        const spiritNeed = GEM_MODIFY_COSTS.RANK_SPIRIT_BY_RANK[gem.rank];
        if (countInventoryItem(player, 'wiki_10988') < mainNeed || countInventoryItem(player, 'wiki_10987') < spiritNeed) {
          sendTo(ws, {
            type: 'notice',
            text: `ต้องใช้วิญญาณแห่งการเลื่อนระดับ ×${mainNeed} และ มณีวิญญาณ ×${spiritNeed}`,
            tone: 'warning',
          });
          return;
        }
        if (player.gold < 400) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 400 G', tone: 'warning' });
          return;
        }
        player.gold -= 400;
        consumeInventoryItem(player, 'wiki_10988', mainNeed);
        consumeInventoryItem(player, 'wiki_10987', spiritNeed);
        const opt = SOUL_GEM_OPTIONS.find((o) => o.type === gem.type && o.stat === gem.stat);
        gem.rank = nextRank;
        gem.value = opt ? opt.valuesByRank[nextRank - 1] : Math.round(gem.value * 1.28);
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `เลื่อนขั้นมณีสำเร็จ! ${gem.label} R${gem.rank} (+${gem.value})`,
          tone: 'success',
        });
      } else if (msg.action === 'chaos') {
        const gem = targetItem.socketedGem;
        if (!gem) {
          sendTo(ws, { type: 'notice', text: 'ยังไม่มีมณีที่ฝังอยู่ในช่องนี้', tone: 'warning' });
          return;
        }
        const idx = gem.rank - 1;
        const mainNeed = GEM_MODIFY_COSTS.CHAOS_MAIN_BY_RANK[idx];
        const spiritNeed = GEM_MODIFY_COSTS.CHAOS_SPIRIT_BY_RANK[idx];
        if (countInventoryItem(player, 'wiki_10989') < mainNeed || countInventoryItem(player, 'wiki_10987') < spiritNeed) {
          sendTo(ws, {
            type: 'notice',
            text: `ต้องใช้วิญญาณแห่งการเปลี่ยนแปลง ×${mainNeed} และ มณีวิญญาณ ×${spiritNeed}`,
            tone: 'warning',
          });
          return;
        }
        if (player.gold < 300) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 300 G', tone: 'warning' });
          return;
        }
        const pool = SOUL_GEM_OPTIONS.filter((o) => o.type === gem.type && o.stat !== gem.stat);
        const nextOpt = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : SOUL_GEM_OPTIONS.find((o) => o.type === gem.type);
        if (!nextOpt) return;
        player.gold -= 300;
        consumeInventoryItem(player, 'wiki_10989', mainNeed);
        consumeInventoryItem(player, 'wiki_10987', spiritNeed);
        const [minV, maxV] = nextOpt.minMaxByRank[idx];
        gem.stat = nextOpt.stat;
        gem.label = nextOpt.label;
        gem.value = minV + Math.floor(Math.random() * (maxV - minV + 1));
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `เปลี่ยนชนิดมณีสำเร็จ! กลายเป็น ${gem.label} R${gem.rank} (+${gem.value})`,
          tone: 'success',
        });
      } else if (msg.action === 'alteration') {
        const gem = targetItem.socketedGem;
        if (!gem) {
          sendTo(ws, { type: 'notice', text: 'ยังไม่มีมณีที่ฝังอยู่ในช่องนี้', tone: 'warning' });
          return;
        }
        const idx = gem.rank - 1;
        const mainNeed = GEM_MODIFY_COSTS.ALTERATION_MAIN_BY_RANK[idx];
        const spiritNeed = GEM_MODIFY_COSTS.ALTERATION_SPIRIT_BY_RANK[idx];
        if (countInventoryItem(player, 'wiki_10990') < mainNeed || countInventoryItem(player, 'wiki_10987') < spiritNeed) {
          sendTo(ws, {
            type: 'notice',
            text: `ต้องใช้วิญญาณแห่งการผันแปร ×${mainNeed} และ มณีวิญญาณ ×${spiritNeed}`,
            tone: 'warning',
          });
          return;
        }
        if (player.gold < 250) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 250 G', tone: 'warning' });
          return;
        }
        const opt = SOUL_GEM_OPTIONS.find((o) => o.type === gem.type && o.stat === gem.stat);
        if (!opt) return;
        player.gold -= 250;
        consumeInventoryItem(player, 'wiki_10990', mainNeed);
        consumeInventoryItem(player, 'wiki_10987', spiritNeed);
        const [minV, maxV] = opt.minMaxByRank[idx];
        gem.value = minV + Math.floor(Math.random() * (maxV - minV + 1));
        refreshPlayerVitals(player);
        sendTo(ws, {
          type: 'notice',
          text: `สุ่มค่าพลังมณีใหม่! ${gem.label} R${gem.rank} = +${gem.value} (ช่วง ${minV}..${maxV})`,
          tone: 'success',
        });
      } else if (msg.action === 'remove') {
        const gem = targetItem.socketedGem;
        if (!gem) {
          sendTo(ws, { type: 'notice', text: 'ยังไม่มีมณีที่ฝังอยู่ในช่องนี้', tone: 'warning' });
          return;
        }
        const idx = gem.rank - 1;
        const mainNeed = GEM_MODIFY_COSTS.REMOVE_MAIN_BY_RANK[idx];
        const spiritNeed = GEM_MODIFY_COSTS.REMOVE_SPIRIT_BY_RANK[idx];
        if (countInventoryItem(player, 'wiki_10991') < mainNeed || countInventoryItem(player, 'wiki_10987') < spiritNeed) {
          sendTo(ws, {
            type: 'notice',
            text: `ต้องใช้วิญญาณแห่งการคงรูป ×${mainNeed} และ มณีวิญญาณ ×${spiritNeed}`,
            tone: 'warning',
          });
          return;
        }
        if (player.gold < 250) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 250 G', tone: 'warning' });
          return;
        }
        const opt = SOUL_GEM_OPTIONS.find((o) => o.type === gem.type);
        const returnId = opt?.gemItemId ?? 'wiki_10992';
        if (!addItemToInventory(player, returnId, 1, 0)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนถอดมณี', tone: 'warning' });
          return;
        }
        player.gold -= 250;
        consumeInventoryItem(player, 'wiki_10991', mainNeed);
        consumeInventoryItem(player, 'wiki_10987', spiritNeed);
        targetItem.socketedGem = null;
        refreshPlayerVitals(player);
        const gName = getItemDef(returnId)?.name ?? 'มณีวิญญาณ';
        sendTo(ws, {
          type: 'notice',
          text: `ถอดมณีวิญญาณสำเร็จ! ได้รับ ${gName} ×1 คืนเข้ากระเป๋า`,
          tone: 'success',
        });
      }
      break;
    }

    case 'evolve_mount': {
      if (!player.fashion.mountId) {
        sendTo(ws, { type: 'notice', text: 'กรุณาสวมใส่สัตว์ขี่ในห้องลองชุดก่อนพัฒนาร่าง', tone: 'warning' });
        return;
      }
      const curRank = player.mountRank ?? 0;
      const nextTier = MOUNT_EVOLUTION_TIERS.find((t) => t.fromRank === curRank);
      if (!nextTier) {
        sendTo(ws, { type: 'notice', text: 'สัตว์ขี่พัฒนาร่างถึงขั้นสูงสุด (ร่าง 4) แล้ว', tone: 'info' });
        return;
      }
      if (
        countInventoryItem(player, 'wiki_10941') < nextTier.powderB ||
        countInventoryItem(player, 'wiki_10942') < nextTier.powderA ||
        countInventoryItem(player, 'wiki_10943') < nextTier.powderS
      ) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องใช้ผงตะโก้ B×${nextTier.powderB} A×${nextTier.powderA} S×${nextTier.powderS}`,
          tone: 'warning',
        });
        return;
      }
      consumeInventoryItem(player, 'wiki_10941', nextTier.powderB);
      consumeInventoryItem(player, 'wiki_10942', nextTier.powderA);
      consumeInventoryItem(player, 'wiki_10943', nextTier.powderS);
      player.mountRank = nextTier.toRank;
      refreshPlayerVitals(player);
      addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 85, color: '#ec4899' });
      sendTo(ws, {
        type: 'notice',
        text: `พัฒนาร่างสัตว์ขี่เป็น ${nextTier.label}! (+${nextTier.speedBonus} ความเร็ว, +${nextTier.statBonusPct}% พลัง)`,
        tone: 'success',
      });
      break;
    }

    case 'adopt_pet': {
      const pet = ASURA_PETS.find((p) => p.id === msg.petId);
      if (!pet) return;
      const itemId = `wiki_${pet.id}`;
      if (countInventoryItem(player, itemId) > 0) {
        consumeInventoryItem(player, itemId, 1);
      } else if (pet.id === 40023 && player.gold >= 1500) {
        player.gold -= 1500;
      } else {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องมี ${pet.name} ในกระเป๋า หรือแลกได้ที่เมนูแลกของ (สำหรับ ${ASURA_PETS[0].name} รับเลี้ยงได้ที่ 1,500 G)`,
          tone: 'warning',
        });
        return;
      }
      player.activePet = {
        petId: pet.id,
        name: pet.name,
        line: pet.line,
        imgUrl: pet.imgUrl,
        level: 1,
        exp: 0,
        hunger: 100,
        skills: [],
        controlMode: 'assist',
        isRental: false,
      };
      refreshPlayerVitals(player);
      addEffect(player.mapId, { kind: 'buff', asuraEffectName: 'cast_buff', x: player.x, y: player.y, radius: 72, color: '#f472b6' });
      sendTo(ws, { type: 'notice', text: `รับเลี้ยงและเรียกคู่หู ${pet.name} สำเร็จ!`, tone: 'success' });
      break;
    }

    case 'rent_pet': {
      const rIdx = ASURA_RENTAL_PETS.findIndex((r) => r.id === msg.rentalId);
      const rental = rIdx >= 0 ? ASURA_RENTAL_PETS[rIdx] : undefined;
      if (!rental) return;
      const tier = rental.tiers.find((t) => t.level === msg.levelTier);
      if (!tier) return;
      if (player.gold < tier.goldCost) {
        sendTo(ws, {
          type: 'notice',
          text: `ต้องใช้ ${tier.goldCost.toLocaleString()} G สำหรับเช่า ${rental.name} Lv.${tier.level}`,
          tone: 'warning',
        });
        return;
      }
      player.gold -= tier.goldCost;
      player.activePet = {
        petId: 90001 + rIdx,
        name: rental.name,
        line: rental.roleSummary,
        imgUrl: rental.imgUrl,
        level: tier.level,
        exp: 0,
        hunger: 100,
        skills: [],
        controlMode: 'assist',
        isRental: true,
        rentalId: rental.id,
      };
      const rolled = ensurePetSkillsForLevel(player.activePet);
      refreshPlayerVitals(player);
      addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 80, color: '#f472b6' });
      const skillNames = rolled.map((sid) => getPetSkillDef(sid)?.name ?? `#${sid}`).join(', ');
      sendTo(ws, {
        type: 'notice',
        text: skillNames
          ? `เช่า ${rental.name} Lv.${tier.level} สำเร็จ! สุ่มได้ทักษะ: ${skillNames}`
          : `เช่า ${rental.name} Lv.${tier.level} สำเร็จ!`,
        tone: 'success',
      });
      break;
    }

    case 'feed_pet': {
      if (!player.activePet) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่มีคู่หูที่เรียกใช้อยู่', tone: 'warning' });
        return;
      }
      let expGain = 55;
      let foodLabel = 'อาหารคู่หู (100G)';
      if (msg.foodItemId) {
        if (countInventoryItem(player, msg.foodItemId) <= 0) {
          sendTo(ws, { type: 'notice', text: 'ไม่มีอาหารชิ้นนี้ในกระเป๋า', tone: 'warning' });
          return;
        }
        const fDef = getItemDef(msg.foodItemId);
        consumeInventoryItem(player, msg.foodItemId, 1);
        const petDef = ASURA_PETS.find((p) => p.id === player.activePet!.petId);
        const isFavorite = Boolean(petDef?.foods.some((f) => f.itemId === msg.foodItemId));
        expGain = isFavorite ? 220 : 95;
        foodLabel = `${fDef?.name ?? msg.foodItemId}${isFavorite ? ' (อาหารโปรด!)' : ''}`;
      } else {
        if (player.gold < 100) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้ทอง 100 G สำหรับซื้ออาหารคู่หู', tone: 'warning' });
          return;
        }
        player.gold -= 100;
      }
      player.activePet.hunger = 100;
      const res = applyPetExp(player.activePet, expGain);
      refreshPlayerVitals(player);
      const newSkillsText =
        res.newlyLearnedSkills.length > 0
          ? ` · ปลดล็อกสกิลใหม่: ${res.newlyLearnedSkills.map((sid) => getPetSkillDef(sid)?.name ?? `#${sid}`).join(', ')}`
          : '';
      sendTo(ws, {
        type: 'notice',
        text: res.leveledUp
          ? `ป้อน ${foodLabel} ให้ ${player.activePet.name} (+${expGain} EXP)! เลื่อนเป็น Lv.${res.newLevel}!${newSkillsText}`
          : `ป้อน ${foodLabel} ให้ ${player.activePet.name} สำเร็จ (+${expGain} Pet EXP, ความอิ่ม 100%)${newSkillsText}`,
        tone: 'success',
      });
      break;
    }

    case 'toggle_pet_control': {
      if (!player.activePet) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่มีคู่หูที่เรียกใช้อยู่', tone: 'warning' });
        return;
      }
      const nextMode = player.activePet.controlMode === 'passive' ? 'assist' : 'passive';
      player.activePet.controlMode = nextMode;
      sendTo(ws, {
        type: 'notice',
        text:
          nextMode === 'assist'
            ? `สั่ง ${player.activePet.name}: โหมดช่วยโจมตี (โจมตีและร่ายสกิลสนับสนุนอัตโนมัติ)`
            : `สั่ง ${player.activePet.name}: โหมดสนับสนุนอย่างเดียว (หยุดโจมตีศัตรู)`,
        tone: 'info',
      });
      break;
    }

    case 'reroll_pet_skills': {
      if (!player.activePet) {
        sendTo(ws, { type: 'notice', text: 'ยังไม่มีคู่หูที่เรียกใช้อยู่', tone: 'warning' });
        return;
      }
      const unlocked = getPetUnlockedSlotCount(player.activePet.level);
      if (unlocked <= 0) {
        sendTo(ws, { type: 'notice', text: 'ต้องเก็บเลเวลคู่หูถึง Lv.21 ก่อนจึงจะสุ่มทักษะได้', tone: 'warning' });
        return;
      }
      if (!Array.isArray(player.activePet.skills)) {
        player.activePet.skills = [];
        ensurePetSkillsForLevel(player.activePet);
      }
      const targetSlot =
        typeof msg.slotIndex === 'number' && msg.slotIndex >= 0 && msg.slotIndex < unlocked
          ? msg.slotIndex
          : null;
      const cost = targetSlot != null ? 500 : 500 * unlocked;
      if (player.gold < cost) {
        sendTo(ws, { type: 'notice', text: `ต้องใช้ ${cost.toLocaleString()} G สำหรับรีสุ่มทักษะคู่หู`, tone: 'warning' });
        return;
      }
      player.gold -= cost;
      if (targetSlot != null) {
        const others = player.activePet.skills.filter((_, idx) => idx !== targetSlot);
        player.activePet.skills[targetSlot] = rollRandomDistinctPetSkill(others);
      } else {
        player.activePet.skills = [];
        ensurePetSkillsForLevel(player.activePet);
      }
      refreshPlayerVitals(player);
      addEffect(player.mapId, { kind: 'buff', asuraEffectName: 'cast_buff', x: player.x, y: player.y, radius: 70, color: '#c084fc' });
      const rolledNames = player.activePet.skills
        .slice(0, unlocked)
        .map((sid) => getPetSkillDef(sid)?.name ?? `#${sid}`)
        .join(' · ');
      sendTo(ws, {
        type: 'notice',
        text: `สุ่มทักษะคู่หูใหม่สำเร็จ: ${rolledNames}`,
        tone: 'success',
      });
      break;
    }

    case 'exchange_item': {
      const offer = ASURA_EXCHANGE_OFFERS.find((o) => o.id === msg.offerId);
      if (!offer) return;
      if (countInventoryItem(player, offer.costItemId) < offer.costQty) {
        const costName = getItemDef(offer.costItemId)?.name ?? offer.costItemId;
        sendTo(ws, {
          type: 'notice',
          text: `ต้องใช้ ${costName} ×${offer.costQty}`,
          tone: 'warning',
        });
        return;
      }
      if (!addItemToInventory(player, offer.rewardItemId, offer.rewardQty, 0)) {
        sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็มแล้ว!', tone: 'warning' });
        return;
      }
      consumeInventoryItem(player, offer.costItemId, offer.costQty);
      const rewardName = getItemDef(offer.rewardItemId)?.name ?? offer.rewardItemId;
      sendTo(ws, {
        type: 'notice',
        text: `แลกเปลี่ยนสำเร็จ! ได้รับ ${rewardName} ×${offer.rewardQty}`,
        tone: 'success',
      });
      break;
    }

    case 'character_rebirth': {
      if (!msg.quizPassed) {
        sendTo(ws, {
          type: 'notice',
          text: 'ต้องผ่านบททดสอบห้องปริศนาของเงาปริศนาก่อนประกอบพิธีจุติ',
          tone: 'warning',
        });
        return;
      }
      const mode = msg.mode === 'billa' ? 'billa' : 'quest';
      const rebRes = executeCharacterRebirth(player, mode);
      if (!rebRes.ok) {
        sendTo(ws, {
          type: 'notice',
          text: rebRes.reason ?? 'ยังไม่ผ่านเงื่อนไขการจุติตัวละคร',
          tone: 'warning',
        });
        return;
      }
      const tierInfo = CHARACTER_REBIRTH_TIERS[rebRes.newRebirth - 1];
      const isFinalRed = tierInfo?.auraColor === 'red';
      addItemToInventory(player, 'rebirth_set_box', 1, 0);
      addEffect(player.mapId, {
        kind: 'level_up',
        asuraEffectName: 'cleric_m_god_decree',
        x: player.x,
        y: player.y,
        radius: 120,
        color: isFinalRed ? '#ef4444' : '#38bdf8',
      });
      sendTo(ws, {
        type: 'notice',
        text: `ทำพิธีจุติรอบที่ ${rebRes.newRebirth} สำเร็จ! รับ +${rebRes.bonusPointsAdded} แต้มถาวร (รวม +${rebRes.totalBonusPoints}) และกล่องชุดเซ็ตจุติ!`,
        tone: 'success',
      });
      broadcastChat({
        id: nextUid('chat'),
        channel: 'world',
        sender: 'พิธีจุติ',
        text: `[REBIRTH ★${rebRes.newRebirth}] ${player.name} ก้าวข้ามขีดจำกัด Lv.99 จุติรอบที่ ${rebRes.newRebirth} สำเร็จ! (${tierInfo?.auraLabel ?? ''})`,
        timestamp: now,
      });
      break;
    }

    case 'quest_accept': {
      const qDef = QUESTS.find((q) => q.id === msg.questId);
      if (!qDef) return;
      if (player.level < qDef.minLevel) {
        sendTo(ws, { type: 'notice', text: `ต้องมีเลเวลอย่างน้อย Lv.${qDef.minLevel}`, tone: 'warning' });
        return;
      }
      const exists = player.quests.find((q) => q.questId === qDef.id);
      if (exists) return;
      player.quests.push({ questId: qDef.id, kills: 0, status: 'active' });
      sendTo(ws, { type: 'notice', text: `รับภารกิจ "${qDef.title}" แล้ว`, tone: 'success' });
      break;
    }

    case 'quest_claim': {
      const qp = player.quests.find((q) => q.questId === msg.questId && q.status === 'completed');
      const qDef = QUESTS.find((q) => q.id === msg.questId);
      if (!qp || !qDef) return;

      qp.status = 'claimed';
      player.gold += qDef.rewardGold;
      const lvlRes = applyExpAndLevelUp(player, qDef.rewardExp);
      if (qDef.rewardItemId) {
        addItemToInventory(player, qDef.rewardItemId, 1, 0);
      }
      if (lvlRes.leveledUp) {
        addEffect(player.mapId, {
          kind: 'level_up',
          asuraEffectName: 'cleric_m_god_decree',
          x: player.x,
          y: player.y,
          radius: 75,
          color: '#fbbf24',
        });
      }
      sendTo(ws, {
        type: 'notice',
        text: `ส่งเควสสำเร็จ! ได้รับ ${qDef.rewardExp} EXP และ ${qDef.rewardGold} G`,
        tone: 'success',
      });
      break;
    }

    case 'heal_fountain': {
      const nearHealer = NPCS.some(
        (n) => {
          if (n.mapId !== player.mapId || Math.hypot(n.x - player.x, n.y - player.y) > 240) return false;
          if (n.role === 'healer') return true;
          const k = resolveNpcProfile(n).kind;
          return k === 'quest_monk' || k === 'quest_clergy';
        },
      );
      if (!MAPS[player.mapId]?.isSafeZone && !nearHealer) return;
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      addEffect(player.mapId, {
        kind: 'heal',
        vfxStyle: 'heal_light',
        asuraEffectName: 'heal',
        x: player.x,
        y: player.y,
        radius: 75,
        color: '#60a5fa',
      });
      sendTo(ws, { type: 'notice', text: 'ฟื้นฟู HP และ MP เต็มเปี่ยมแล้ว!', tone: 'success' });
      break;
    }

    case 'npc_action': {
      const npc = NPCS.find((n) => n.id === msg.npcId && n.mapId === player.mapId);
      if (!npc || Math.hypot(npc.x - player.x, npc.y - player.y) > 280) {
        sendTo(ws, { type: 'notice', text: 'กรุณาเดินเข้าไปใกล้ NPC ก่อนทำรายการ', tone: 'warning' });
        return;
      }
      const spec = resolveNpcProfile(npc);

      if (msg.action === 'buffy_buff') {
        if (spec.kind !== 'buffy') return;
        const fee = player.level <= BUFFY_FREE_MAX_LEVEL ? 0 : BUFFY_HIGH_LEVEL_FEE_GOLD;
        if (fee > 0 && player.gold < fee) {
          sendTo(ws, {
            type: 'notice',
            text: `ผู้เล่น Lv.${player.level} ขึ้นไปมีค่าธรรมเนียมบัฟฟี่ ${fee} G (ฟรีสำหรับ Lv.<=${BUFFY_FREE_MAX_LEVEL})`,
            tone: 'warning',
          });
          return;
        }
        if (fee > 0) player.gold -= fee;
        const blessing = BUFFY_BLESSINGS.find((b) => b.id === msg.param) ?? BUFFY_BLESSINGS[0];
        const now = Date.now();
        player.buffUntil = now + 300_000;
        player.activeBuffProfile = blessing.buffProfile;
        refreshPlayerVitals(player);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        addEffect(player.mapId, {
          kind: 'buff',
          vfxStyle: 'buff_holy',
          asuraEffectName: 'paladin_a_lusis_blessing',
          x: player.x,
          y: player.y,
          radius: 80,
          color: '#fbbf24',
        });
        sendTo(ws, {
          type: 'notice',
          text: `${npc.name} มอบ "${blessing.name}" และฟื้นพลังเต็ม 100%!${fee > 0 ? ` (-${fee} G)` : ' (ฟรี!)'}`,
          tone: 'success',
        });
      } else if (msg.action === 'buffy_autoloot') {
        if (spec.kind !== 'buffy') return;
        const fee = player.level <= BUFFY_FREE_MAX_LEVEL ? 0 : BUFFY_HIGH_LEVEL_FEE_GOLD;
        if (fee > 0 && player.gold < fee) {
          sendTo(ws, {
            type: 'notice',
            text: `ผู้เล่น Lv.${player.level} ขึ้นไปมีค่าธรรมเนียม "หนูขี้เกียจเก็บของ" ${fee} G`,
            tone: 'warning',
          });
          return;
        }
        if (fee > 0) player.gold -= fee;
        const now = Date.now();
        player.autoLootUntil = now + BUFFY_AUTOLOOT_BLESSING.durationMs;
        autoCollectDropsForPlayer(player, 240);
        addEffect(player.mapId, {
          kind: 'buff',
          vfxStyle: 'buff_holy',
          asuraEffectName: 'cast_buff',
          x: player.x,
          y: player.y,
          radius: 75,
          color: '#34d399',
        });
        sendTo(ws, {
          type: 'notice',
          text: `${npc.name} เปิดใช้ "หนูขี้เกียจเก็บของ" ให้นาน 5 นาที! ไอเทมและทองที่ดรอปจะเด้งเข้าตัวอัตโนมัติ`,
          tone: 'success',
        });
      } else if (msg.action === 'bind_respawn') {
        if (!spec.canBindRespawn) return;
        player.respawnMapId = player.mapId;
        refreshPlayerVitals(player);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        addEffect(player.mapId, {
          kind: 'heal',
          vfxStyle: 'heal_light',
          asuraEffectName: 'heal',
          x: player.x,
          y: player.y,
          radius: 75,
          color: '#38bdf8',
        });
        sendTo(ws, {
          type: 'notice',
          text: `บันทึกจุดเกิดใหม่ที่ "${MAPS[player.mapId]?.name ?? player.mapId}" เรียบร้อยแล้ว`,
          tone: 'success',
        });
      } else if (msg.action === 'clergy_cleanse') {
        if (spec.kind !== 'quest_clergy' && spec.kind !== 'quest_monk' && spec.kind !== 'healer_clinic') return;
        const now = Date.now();
        player.respawnMapId = player.mapId;
        player.buffUntil = Math.max(player.buffUntil, now + 180_000);
        if (!player.activeBuffProfile) player.activeBuffProfile = 'holy_ward';
        refreshPlayerVitals(player);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        addEffect(player.mapId, {
          kind: 'heal',
          vfxStyle: 'heal_light',
          asuraEffectName: 'cleric_m_god_decree',
          x: player.x,
          y: player.y,
          radius: 85,
          color: '#fde047',
        });
        sendTo(ws, {
          type: 'notice',
          text: `${npc.name} สวดมนต์ชำระล้างคำสาป ฟื้นฟู HP/MP 100% มอบพรคุ้มภัย และบันทึกจุดเกิดที่นี่แล้ว!`,
          tone: 'success',
        });
      } else if (msg.action === 'sell_all_materials') {
        if (!spec.allowBulkMaterialSell) return;
        const keepIds = new Set([
          'stone_upgrade',
          'amber_insurance',
          'mat_crystal',
          'wiki_10214',
          'wiki_2281',
          'wiki_2210',
          'wiki_2362',
          'wiki_2456',
          'wiki_10996',
          'wiki_10987',
          'wiki_10991',
          'wiki_10992',
          'wiki_10993',
          'wiki_10994',
          'wiki_10995',
          'wiki_10941',
          'wiki_10942',
          'wiki_10943',
          'wiki_3900',
          'wiki_3901',
          'wiki_6090',
          'wiki_6193',
          'wiki_3823',
          'wiki_10020',
        ]);
        let totalGold = 0;
        let soldQty = 0;
        const bonusMult = 1 + (spec.junkSellBonusPct ?? 0) / 100;
        const remaining: typeof player.inventory = [];
        for (const inv of player.inventory) {
          const def = getItemDef(inv.itemId);
          if (def && def.category === 'material' && !keepIds.has(inv.itemId)) {
            const unitPrice = Math.max(1, Math.round(def.sellPrice * bonusMult));
            totalGold += unitPrice * inv.quantity;
            soldQty += inv.quantity;
          } else {
            remaining.push(inv);
          }
        }
        if (soldQty === 0) {
          sendTo(ws, { type: 'notice', text: 'ไม่มีวัตถุดิบ/ของดรอปทั่วไปให้ขาย (ระบบสงวนดีเบียม อำพัน มณี ผงตะโก้ และอุปกรณ์การงานไว้ให้)', tone: 'info' });
          return;
        }
        player.inventory = remaining;
        player.gold += totalGold;
        sendTo(ws, {
          type: 'notice',
          text: `${npc.name} รับซื้อของเก่า ${soldQty} ชิ้น ได้รับ +${totalGold.toLocaleString()} G (โบนัส +${spec.junkSellBonusPct ?? 0}%)`,
          tone: 'success',
        });
      } else if (msg.action === 'fortune_element') {
        if (spec.kind !== 'quest_fortune') return;
        const elementalPool = ELEMENT_OPTIONS.filter((e): e is Exclude<typeof ELEMENT_OPTIONS[number], 'ปกติ'> => e !== 'ปกติ');
        const chosen =
          msg.param && msg.param !== 'ปกติ' && ELEMENT_OPTIONS.includes(msg.param as typeof ELEMENT_OPTIONS[number])
            ? (msg.param as typeof ELEMENT_OPTIONS[number])
            : elementalPool[Math.floor(Math.random() * elementalPool.length)];
        player.activeElement = chosen;
        addEffect(player.mapId, {
          kind: 'buff',
          vfxStyle: 'buff_magic_shield',
          asuraEffectName: 'wizard_t_magic_shield',
          x: player.x,
          y: player.y,
          radius: 75,
          color: '#c084fc',
        });
        sendTo(ws, {
          type: 'notice',
          text: `${npc.name} ทำนายดวงชะตาและเคลือบพลัง "${chosen}" ให้อาวุธของคุณแล้ว!`,
          tone: 'success',
        });
      } else if (msg.action === 'lulu_horoscope') {
        if (spec.kind !== 'quest_fortune') return;
        const now = Date.now();
        const roll = Math.random();
        const tier: 'great' | 'good' | 'steady' = roll < 0.3 ? 'great' : roll < 0.72 ? 'good' : 'steady';
        player.fortuneLuckTier = tier;
        player.fortuneLuckUntil = now + 600_000;
        const label =
          tier === 'great'
            ? 'มหาโชคแห่งดวงดาว (EXP +15% · Drop +20% นาน 10 นาที)'
            : tier === 'good'
              ? 'ดวงรุ่งเรือง (EXP +5% · Drop +10% นาน 10 นาที)'
              : 'ดวงมั่นคง (Drop +5% นาน 10 นาที)';
        addEffect(player.mapId, {
          kind: 'buff',
          vfxStyle: 'buff_magic_shield',
          asuraEffectName: 'cleric_m_god_decree',
          x: player.x,
          y: player.y,
          radius: 80,
          color: '#e879f9',
        });
        sendTo(ws, {
          type: 'notice',
          text: `${npc.name} เปิดไพ่ทำนาย: คุณได้รับ "${label}"!`,
          tone: 'success',
        });
      } else if (msg.action === 'gordon_lockpick') {
        if (spec.kind !== 'quest_gordon') return;
        if (player.gold < GORDON_LOCKPICK_FEE_GOLD) {
          sendTo(ws, {
            type: 'notice',
            text: `เงินบิลล่าไม่พอสำหรับจ้างกอร์ดอนงัดกล่อง (ต้องใช้ ${GORDON_LOCKPICK_FEE_GOLD} G)`,
            tone: 'warning',
          });
          return;
        }
        if (player.inventory.length >= 80) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างอย่างน้อย 1 ช่องก่อนงัดหีบ', tone: 'warning' });
          return;
        }
        player.gold -= GORDON_LOCKPICK_FEE_GOLD;
        const roll = Math.random();
        let rewardText = '';
        if (roll < 0.1) {
          addItemToInventory(player, 'amber_insurance', 1, 0);
          rewardText = 'อำพันลึกลับ x1';
        } else if (roll < 0.28) {
          addItemToInventory(player, 'stone_upgrade', 2, 0);
          rewardText = 'หินดีเบียมสีแดง x2';
        } else if (roll < 0.45) {
          const gemId = getItemDef('wiki_10996') ? 'wiki_10996' : 'wiki_2362';
          addItemToInventory(player, gemId, 1, 0);
          rewardText = `${getItemDef(gemId)?.name ?? 'ผลึกมณีวิญญาณ'} x1`;
        } else if (roll < 0.68) {
          const eqPool = getRandomWikiEquipIdsInRange(Math.max(10, player.level - 5), Math.min(85, player.level + 15));
          const picked = eqPool[Math.floor(Math.random() * eqPool.length)] ?? 'wiki_42005';
          addItemToInventory(player, picked, 1, Math.random() < 0.3 ? 3 : 0);
          rewardText = `${getItemDef(picked)?.name ?? 'อุปกรณ์ตลาด'} x1`;
        } else {
          const bonusGold = 450 + Math.floor(Math.random() * 450);
          player.gold += bonusGold;
          addItemToInventory(player, 'pot_hp_med', 3, 0);
          rewardText = `ถุงเงิน ${bonusGold} G + เรดโพชั่นกลาง x3`;
        }
        persistPlayer(player, true);
        addEffect(player.mapId, {
          kind: 'buff',
          vfxStyle: 'slash',
          asuraEffectName: 'cast_buff',
          x: player.x,
          y: player.y,
          radius: 75,
          color: '#f59e0b',
        });
        sendTo(ws, {
          type: 'notice',
          text: `กอร์ดอนงัดแม่กุญแจสำเร็จ! เปิดกล่องพบ "${rewardText}"!`,
          tone: 'success',
        });
      } else if (msg.action === 'marvel_buff') {
        if (spec.kind !== 'exchange_marvel') return;
        const picked = MARVEL_BLESSINGS.find((m) => m.id === msg.param) ?? MARVEL_BLESSINGS[0];
        const prestige = player.mentorPrestige ?? 0;
        let usedPrestige = false;
        if (prestige >= picked.prestigeCost) {
          player.mentorPrestige = prestige - picked.prestigeCost;
          usedPrestige = true;
        } else if (player.gold >= picked.goldFallback) {
          player.gold -= picked.goldFallback;
        } else {
          sendTo(ws, {
            type: 'notice',
            text: `ต้องใช้ค่าบารมี ${picked.prestigeCost} แต้ม หรือเงิน ${picked.goldFallback} G (มีบารมี ${prestige})`,
            tone: 'warning',
          });
          return;
        }
        const now = Date.now();
        player.marvelBuffKind = picked.id;
        player.marvelBuffUntil = now + picked.durationMs;
        addEffect(player.mapId, {
          kind: 'buff',
          vfxStyle: 'buff_rally',
          asuraEffectName: 'cleric_m_god_decree',
          x: player.x,
          y: player.y,
          radius: 85,
          color: '#38bdf8',
        });
        sendTo(ws, {
          type: 'notice',
          text: `มาเวลล์มอบ "${picked.name}" สำเร็จ! (${usedPrestige ? `ใช้บารมี ${picked.prestigeCost} แต้ม` : `ชำระ ${picked.goldFallback} G`})`,
          tone: 'success',
        });
      } else if (msg.action === 'parvel_blessing') {
        if (spec.kind !== 'exchange_parvel') return;
        const fame = player.mentorFame ?? 0;
        const now = Date.now();
        if (fame >= 5) {
          if (player.inventory.length >= 79) {
            sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนแลกค่าชื่อเสียง', tone: 'warning' });
            return;
          }
          player.mentorFame = fame - 5;
          addItemToInventory(player, 'stone_upgrade', 1, 0);
          addItemToInventory(player, 'pot_hp_med', 3, 0);
          player.buffUntil = Math.max(player.buffUntil, now + 300_000);
          player.activeBuffProfile = 'rally';
          refreshPlayerVitals(player);
          sendTo(ws, {
            type: 'notice',
            text: `พาเวลล์แลก 5 ค่าชื่อเสียงเป็น ดีเบียมสีแดง x1 + เรดโพชั่นกลาง x3 + พรปลุกใจ!`,
            tone: 'success',
          });
        } else {
          player.buffUntil = Math.max(player.buffUntil, now + 240_000);
          player.activeBuffProfile = 'rally';
          refreshPlayerVitals(player);
          player.hp = player.maxHp;
          player.mp = player.maxMp;
          sendTo(ws, {
            type: 'notice',
            text: `พาเวลล์มอบพรแห่งพี่เลี้ยง-ศิษย์ และฟื้นพลังเต็ม 100%! (จับตี้กับคาเดท Lv.<=21 เพื่อสะสมค่าชื่อเสียง)`,
            tone: 'success',
          });
        }
        addEffect(player.mapId, {
          kind: 'buff',
          vfxStyle: 'buff_holy',
          asuraEffectName: 'paladin_a_lusis_blessing',
          x: player.x,
          y: player.y,
          radius: 80,
          color: '#fbbf24',
        });
      } else if (msg.action === 'house_blessing') {
        if (!spec.allowHouseBlessing) return;
        const now = Date.now();
        player.houseBuffUntil = now + 600_000;
        player.respawnMapId = player.mapId;
        refreshPlayerVitals(player);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        addEffect(player.mapId, {
          kind: 'heal',
          vfxStyle: 'heal_light',
          asuraEffectName: 'heal',
          x: player.x,
          y: player.y,
          radius: 80,
          color: '#34d399',
        });
        sendTo(ws, {
          type: 'notice',
          text: `${npc.name} มอบ "พรแห่งบ้านต่างมิติ" (EXP +10%, Regen +15/s นาน 10 นาที) และบันทึกจุดเกิดเรียบร้อย!`,
          tone: 'success',
        });
      } else if (msg.action === 'rebirth_quiz') {
        if (spec.kind !== 'rebirth_ritual') return;
        let answers: number[] = [];
        try {
          if (msg.param) answers = JSON.parse(msg.param);
        } catch {
          answers = [];
        }
        const isAllCorrect =
          Array.isArray(answers) &&
          answers.length === REBIRTH_SHADOW_QUIZ.length &&
          REBIRTH_SHADOW_QUIZ.every((q, idx) => answers[idx] === q.correctIndex);
        if (!isAllCorrect) {
          sendTo(ws, {
            type: 'notice',
            text: 'คำตอบในห้องปริศนายังไม่ครบถ้วนหรือมีข้อผิด กรุณาตรวจสอบคำปฏิญาณทั้ง 10 ข้อ',
            tone: 'warning',
          });
          return;
        }
        player.rebirthQuizPassed = true;
        persistPlayer(player, true);
        addEffect(player.mapId, {
          kind: 'level_up',
          asuraEffectName: 'cleric_m_god_decree',
          x: player.x,
          y: player.y,
          radius: 90,
          color: '#c084fc',
        });
        sendTo(ws, {
          type: 'notice',
          text: 'เงาปริศนายอมรับคำปฏิญาณทั้ง 10 ข้อแล้ว! คุณผ่านบททดสอบห้องปริศนาแห่งการจุติ!',
          tone: 'success',
        });
      } else if (msg.action === 'gift_wrap') {
        if (!spec.allowGiftWrap) return;
        const targetUid = typeof msg.param === 'string' ? msg.param : '';
        const targetIdx = player.inventory.findIndex((it) => it.uid === targetUid);
        if (targetIdx === -1) {
          sendTo(ws, { type: 'notice', text: 'ไม่พบไอเทมที่ต้องการห่อของขวัญในกระเป๋า', tone: 'warning' });
          return;
        }
        const srcItem = player.inventory[targetIdx];
        if (srcItem.wrappedItem) {
          sendTo(ws, { type: 'notice', text: 'ไอเทมนี้ถูกห่อเป็นกล่องของขวัญอยู่แล้ว', tone: 'warning' });
          return;
        }
        const srcDef = getItemDef(srcItem.itemId);
        if (!srcDef) {
          sendTo(ws, { type: 'notice', text: 'ไม่พบข้อมูลไอเทมนี้', tone: 'warning' });
          return;
        }
        if (player.gold < GIFT_WRAP_FEE_GOLD) {
          sendTo(ws, {
            type: 'notice',
            text: `เงินบิลล่าไม่พอสำหรับค่าห่อของขวัญ (ต้องใช้ ${GIFT_WRAP_FEE_GOLD.toLocaleString()} G)`,
            tone: 'warning',
          });
          return;
        }
        if (srcItem.quantity > 1 && player.inventory.length >= 80) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างอย่างน้อย 1 ช่องก่อนห่อของขวัญ', tone: 'warning' });
          return;
        }
        const cleanMsg = typeof msg.message === 'string' ? msg.message.trim().slice(0, 60) : '';
        const wrappedPayload = {
          itemId: srcItem.itemId,
          plusLevel: srcItem.plusLevel ?? 0,
          ...(srcItem.debiumColor ? { debiumColor: srcItem.debiumColor } : {}),
          ...(srcItem.enhanceTier ? { enhanceTier: srcItem.enhanceTier } : {}),
          ...(srcItem.enhanceStep ? { enhanceStep: srcItem.enhanceStep } : {}),
          ...(srcItem.rebirthLevel ? { rebirthLevel: srcItem.rebirthLevel } : {}),
          ...(srcItem.fusionOptions?.length ? { fusionOptions: srcItem.fusionOptions } : {}),
          ...(srcItem.gemSlotType ? { gemSlotType: srcItem.gemSlotType } : {}),
          ...(srcItem.gemSlotLevel ? { gemSlotLevel: srcItem.gemSlotLevel } : {}),
          ...(srcItem.socketedGem ? { socketedGem: srcItem.socketedGem } : {}),
          wrappedBy: player.name,
          ...(cleanMsg ? { message: cleanMsg } : {}),
        };
        player.gold -= GIFT_WRAP_FEE_GOLD;
        srcItem.quantity -= 1;
        if (srcItem.quantity <= 0) {
          player.inventory.splice(targetIdx, 1);
        }
        player.inventory.push({
          uid: nextUid('inv'),
          itemId: GIFT_WRAP_BOX_ITEM_ID,
          quantity: 1,
          plusLevel: 0,
          wrappedItem: wrappedPayload,
        });
        persistPlayer(player, true);
        addEffect(player.mapId, {
          kind: 'buff',
          vfxStyle: 'buff_holy',
          asuraEffectName: 'cast_buff',
          x: player.x,
          y: player.y,
          radius: 75,
          color: '#f472b6',
        });
        sendTo(ws, {
          type: 'notice',
          text: `${npc.name} ห่อ "${srcDef.name}${srcItem.plusLevel > 0 ? ` +${srcItem.plusLevel}` : ''}" เป็นกล่องของขวัญเรียบร้อยแล้ว (ค่าบริการ ${GIFT_WRAP_FEE_GOLD} G)!`,
          tone: 'success',
        });
      }
      break;
    }

    case 'portal_enter': {
      const currentMap = MAPS[player.mapId];
      const portal = currentMap.portals.find((p) => p.id === msg.portalId);
      if (!portal) return;
      if (Math.hypot(player.x - portal.x, player.y - portal.y) > portal.radius + 145) {
        sendTo(ws, { type: 'notice', text: 'กรุณาเดินเข้าไปใกล้จุดวาร์ปอีกนิดแล้วลองใหม่', tone: 'warning' });
        return;
      }

      const destMap = MAPS[portal.targetMap];
      if (!destMap) {
        sendTo(ws, { type: 'notice', text: 'ไม่พบแผนที่ปลายทางของจุดวาร์ปนี้', tone: 'warning' });
        return;
      }
      removePlayerFromDungeonRun(player.id);
      player.mapId = portal.targetMap;
      activateServerMapCollision(portal.targetMap);
      let pos = resolveMapPosition(portal.targetMap, portal.targetX, portal.targetY, 18);
      const tooClosePortal = destMap.portals.find(
        (dp) => Math.hypot(pos.x - dp.x, pos.y - dp.y) < dp.radius * 0.95,
      );
      if (tooClosePortal) {
        const dx = destMap.width / 2 - tooClosePortal.x;
        const dy = destMap.height / 2 - tooClosePortal.y;
        const len = Math.hypot(dx, dy) || 1;
        const nudged = resolveMapPosition(
          portal.targetMap,
          Math.round(tooClosePortal.x + (dx / len) * (tooClosePortal.radius + 76)),
          Math.round(tooClosePortal.y + (dy / len) * (tooClosePortal.radius + 76)),
          18,
        );
        if (Math.hypot(nudged.x - tooClosePortal.x, nudged.y - tooClosePortal.y) > Math.hypot(pos.x - tooClosePortal.x, pos.y - tooClosePortal.y)) {
          pos = nudged;
        }
      }
      player.x = pos.x;
      player.y = pos.y;
      player.isMoving = false;
      session.lastWarpAt = now;
      sendTo(ws, { type: 'notice', text: `เดินทางเข้าสู่ ${destMap.name}`, tone: 'info' });
      break;
    }

    case 'warp_map': {
      const targetMapDef = MAPS[msg.mapId];
      if (!targetMapDef) {
        sendTo(ws, { type: 'notice', text: 'ไม่พบแผนที่ปลายทางที่เลือก', tone: 'warning' });
        return;
      }
      removePlayerFromDungeonRun(player.id);
      player.mapId = msg.mapId;
      activateServerMapCollision(msg.mapId);
      const pos = resolveMapPosition(msg.mapId, targetMapDef.spawnX, targetMapDef.spawnY, 18);
      player.x = pos.x;
      player.y = pos.y;
      player.isMoving = false;
      session.lastWarpAt = now;
      sendTo(ws, { type: 'notice', text: `วาร์ปเข้าสู่ ${targetMapDef.name} แล้ว`, tone: 'success' });
      break;
    }

    case 'set_element': {
      if (!ELEMENT_OPTIONS.includes(msg.element)) return;
      player.activeElement = msg.element;
      sendTo(ws, { type: 'notice', text: `เคลือบธาตุอาวุธเป็น "${msg.element}" แล้ว`, tone: 'info' });
      break;
    }

    case 'advance_job': {
      const check = canAdvanceJob(player, msg.targetJobId);
      if (!check.ok) {
        sendTo(ws, { type: 'notice', text: check.reason ?? 'ไม่สามารถเปลี่ยนอาชีพได้', tone: 'warning' });
        return;
      }
      const nextJob = JOBS[msg.targetJobId];
      const wasUnlocked = player.unlockedJobs.includes(msg.targetJobId);
      player.classId = msg.targetJobId;
      if (!wasUnlocked) {
        player.unlockedJobs.push(msg.targetJobId);
        // Grant the job's recommended weapon into inventory if not already held
        if (nextJob.starterWeaponId && getItemDef(nextJob.starterWeaponId)) {
          const alreadyHas =
            player.equipped.weapon?.itemId === nextJob.starterWeaponId ||
            player.inventory.some((it) => it.itemId === nextJob.starterWeaponId);
          if (!alreadyHas) {
            addItemToInventory(player, nextJob.starterWeaponId, 1, 0);
          }
          const reqAmmo = getRequiredAmmoKind(nextJob.starterWeaponId);
          if (reqAmmo) {
            const starterAmmoByKind: Record<string, string> = {
              arrow: 'wiki_50590',
              bolt: 'wiki_50594',
              pistol_bullet: 'wiki_50992',
              rifle_bullet: 'wiki_50990',
              shuriken: 'wiki_29005',
            };
            const ammoId = starterAmmoByKind[reqAmmo];
            const hasMatchingEquipped =
              player.equipped.ammo &&
              player.equipped.ammo.quantity > 0 &&
              getItemDef(player.equipped.ammo.itemId)?.ammoKind === reqAmmo;
            const hasMatchingBag = player.inventory.some(
              (it) => getItemDef(it.itemId)?.ammoKind === reqAmmo && it.quantity > 0,
            );
            if (ammoId && getItemDef(ammoId) && !hasMatchingEquipped && !hasMatchingBag) {
              if (!player.equipped.ammo) {
                player.equipped.ammo = { uid: nextUid('eq'), itemId: ammoId, quantity: 200, plusLevel: 0 };
              } else {
                addItemToInventory(player, ammoId, 200, 0);
              }
            }
          }
        }
      }
      // Refresh hotbar pages if slots held another job's skills
      player.hotbarBindings = createDefaultHotbar(nextJob.id);
      player.hotbarBindingsPage2 = createDefaultHotbarPage2(nextJob.id);
      if (player.c3UnlockedJobs?.includes(nextJob.id)) {
        if (!player.skillLevels) player.skillLevels = {};
        const c3Skills = getJobActiveSkills(nextJob.id).filter((s) => s.isC3);
        let p2Idx = 2;
        for (const c3Sk of c3Skills) {
          if ((player.skillLevels[c3Sk.id] ?? 0) < 1) player.skillLevels[c3Sk.id] = 1;
          while (p2Idx < 5 && player.hotbarBindingsPage2[p2Idx]?.kind === 'skill' && !c3Skills.some((x) => x.id === player.hotbarBindingsPage2![p2Idx]?.refId)) {
            p2Idx += 1;
          }
          if (p2Idx < 5) {
            player.hotbarBindingsPage2[p2Idx] = { kind: 'skill', refId: c3Sk.id };
            p2Idx += 1;
          }
        }
      }
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 85, color: nextJob.accentColor });
      sendTo(ws, {
        type: 'notice',
        text: `เปลี่ยนอาชีพเป็น ${nextJob.name} (${nextJob.tier}) สำเร็จ!`,
        tone: 'success',
      });
      broadcastChat({
        id: nextUid('chat'),
        channel: 'system',
        sender: 'ระบบ',
        text: `${player.name} เปลี่ยนอาชีพเป็น ${nextJob.name} (${nextJob.tier})!`,
        timestamp: now,
      });
      break;
    }

    case 'awaken_c3': {
      const check = canAwakenC3(player, msg.jobId);
      if (!check.ok) {
        sendTo(ws, { type: 'notice', text: check.reason ?? 'ไม่สามารถปลุกพลังคลาส 3 ได้', tone: 'warning' });
        return;
      }
      const cfg = C3_JOB_CONFIGS[msg.jobId]!;
      const job = JOBS[msg.jobId];
      player.gold -= C3_AWAKEN_COST_GOLD;
      if (!player.c3UnlockedJobs) player.c3UnlockedJobs = [];
      player.c3UnlockedJobs.push(msg.jobId);
      if (!player.c3DyeByJob) player.c3DyeByJob = {};
      if (player.c3DyeByJob[msg.jobId] == null) {
        player.c3DyeByJob[msg.jobId] = cfg.dyeOptions[1]?.row ?? 0;
      }
      player.skillPoints = (player.skillPoints ?? 0) + 2;
      if (!player.skillLevels) player.skillLevels = {};
      const c3Skills = getJobActiveSkills(msg.jobId).filter((s) => s.isC3);
      for (const sk of c3Skills) {
        if ((player.skillLevels[sk.id] ?? 0) < 1) {
          player.skillLevels[sk.id] = 1;
        }
      }
      if (!Array.isArray(player.hotbarBindingsPage2) || player.hotbarBindingsPage2.length !== 8) {
        player.hotbarBindingsPage2 = createDefaultHotbarPage2(player.classId);
      }
      if (player.classId === msg.jobId) {
        let bindIdx = 2;
        for (const sk of c3Skills) {
          if (bindIdx < 5) {
            player.hotbarBindingsPage2[bindIdx] = { kind: 'skill', refId: sk.id };
            bindIdx += 1;
          }
        }
      }
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      persistPlayer(player, false);
      addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 110, color: '#fbbf24' });
      sendTo(ws, {
        type: 'notice',
        text: `ปลุกพลัง "${cfg.c3Title}" สำเร็จ! รับ 3 สกิลคลาส 3, สีชุด C3 ใหม่ และ +2 SP!`,
        tone: 'success',
      });
      broadcastChat({
        id: nextUid('chat'),
        channel: 'system',
        sender: 'ระบบ',
        text: `${player.name} บรรลุขีดสุด "${cfg.c3Title}" (${job.name} Class 3 Awakening)!`,
        timestamp: now,
      });
      break;
    }

    case 'set_c3_dye': {
      const cfg = C3_JOB_CONFIGS[msg.jobId];
      if (!cfg) return;
      if (!player.c3UnlockedJobs?.includes(msg.jobId)) {
        sendTo(ws, { type: 'notice', text: 'ต้องปลุกพลังคลาส 3 ของอาชีพนี้ก่อนจึงจะเปลี่ยนสีย้อมชุด C3 ได้', tone: 'warning' });
        return;
      }
      const chosen = cfg.dyeOptions.find((o) => o.row === msg.dyeRow);
      if (!chosen) return;
      if (!player.c3DyeByJob) player.c3DyeByJob = {};
      player.c3DyeByJob[msg.jobId] = chosen.row;
      persistPlayer(player, false);
      sendTo(ws, { type: 'notice', text: `เปลี่ยนสีชุดคลาส 3 เป็น "${chosen.label}" แล้ว`, tone: 'success' });
      break;
    }

    case 'draw_spirit': {
      const check = canDrawSpirit(player, msg.jobId);
      if (!check.ok) {
        sendTo(ws, { type: 'notice', text: check.reason ?? 'ไม่สามารถดึงดวงจิตได้', tone: 'warning' });
        return;
      }
      const job = JOBS[msg.jobId];
      player.collectedSpirits.push(msg.jobId);
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      addEffect(player.mapId, { kind: 'buff', asuraEffectName: 'asura_spirit', x: player.x, y: player.y, radius: 90, color: '#fde047' });
      sendTo(ws, {
        type: 'notice',
        text: `ดึง ${job.spiritName} สำเร็จ! โบนัสดวงจิตถาวรเพิ่มขึ้นแล้ว`,
        tone: 'success',
      });
      break;
    }

    case 'trial_boost': {
      if (player.level < 45) {
        const levels = 45 - player.level;
        player.level = 45;
        player.exp = 0;
        player.expToNext = expRequiredForLevel(45);
        player.statPoints += levels * 5;
        player.skillPoints = (player.skillPoints ?? 0) + levels;
      }
      player.gold = Math.max(player.gold, 50000);
      addItemToInventory(player, 'stone_upgrade', 20, 0);
      addItemToInventory(player, 'amber_insurance', 15, 0);
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 90, color: '#a855f7' });
      sendTo(ws, {
        type: 'notice',
        text: 'เปิดพลังทดสอบ Lv.45 พร้อมทอง 50,000 G ดีเบียมสีแดง และอำพันลึกลับสำหรับลองทุกสายอาชีพและล่าบอสแล้ว!',
        tone: 'success',
      });
      break;
    }

    case 'trial_boost_c3': {
      if (player.level < 70) {
        const levels = 70 - player.level;
        player.level = 70;
        player.exp = 0;
        player.expToNext = expRequiredForLevel(70);
        player.statPoints += levels * 5;
        player.skillPoints = (player.skillPoints ?? 0) + levels;
      }
      player.gold = Math.max(player.gold, 150000);
      refreshPlayerVitals(player);
      player.hp = player.maxHp;
      player.mp = player.maxMp;
      addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 100, color: '#fbbf24' });
      sendTo(ws, {
        type: 'notice',
        text: 'เปิดพลังทดสอบ Lv.70 พร้อมทอง 150,000 G สำหรับปลุกพลัง คลาส 3 (Awakening) และอัปสกิลเรียบร้อย!',
        tone: 'success',
      });
      break;
    }

    case 'equip_fashion': {
      const f = msg.fashion;
      if (f.gender === 'm' || f.gender === 'f') player.fashion.gender = f.gender;
      if (typeof f.hairStyle === 'number' && f.hairStyle >= 0 && f.hairStyle <= 35) {
        player.fashion.hairStyle = Math.floor(f.hairStyle);
      }
      if (typeof f.hairColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(f.hairColor)) {
        player.fashion.hairColor = f.hairColor;
      }
      const tryEquipCat = (cat: 'costume' | 'helmet' | 'mask' | 'wing' | 'mount' | 'aura', val: number | string | null | undefined) => {
        if (val === undefined) return;
        if (val === null) {
          if (cat === 'costume') player.fashion.costumeId = null;
          else if (cat === 'helmet') player.fashion.helmetId = null;
          else if (cat === 'mask') player.fashion.maskId = null;
          else if (cat === 'wing') player.fashion.wingId = null;
          else if (cat === 'mount') player.fashion.mountId = null;
          else if (cat === 'aura') player.fashion.auraId = null;
          return;
        }
        const def = getFashionItem(cat, val);
        if (!def) return;
        const key = `${cat}:${def.id}`;
        if (def.price > 0 && !player.ownedFashionKeys.includes(key)) {
          sendTo(ws, { type: 'notice', text: `ต้องปลดล็อก ${def.name} ก่อนสวมใส่`, tone: 'warning' });
          return;
        }
        if (cat === 'costume') player.fashion.costumeId = Number(def.id);
        else if (cat === 'helmet') player.fashion.helmetId = Number(def.id);
        else if (cat === 'mask') player.fashion.maskId = Number(def.id);
        else if (cat === 'wing') player.fashion.wingId = Number(def.id);
        else if (cat === 'mount') player.fashion.mountId = Number(def.id);
        else if (cat === 'aura') player.fashion.auraId = String(def.id);
      };
      tryEquipCat('costume', f.costumeId);
      tryEquipCat('helmet', f.helmetId);
      tryEquipCat('mask', f.maskId);
      tryEquipCat('wing', f.wingId);
      tryEquipCat('mount', f.mountId);
      tryEquipCat('aura', f.auraId);
      refreshPlayerVitals(player);
      break;
    }

    case 'buy_fashion': {
      const def = getFashionItem(msg.category, msg.itemId);
      if (!def) return;
      const key = `${msg.category}:${def.id}`;
      if (!player.ownedFashionKeys.includes(key)) {
        if (player.gold < def.price) {
          sendTo(ws, { type: 'notice', text: `ทองไม่พอสำหรับซื้อ ${def.name} (${def.price} G)`, tone: 'warning' });
          return;
        }
        player.gold -= def.price;
        player.ownedFashionKeys.push(key);
      }
      if (msg.equipNow !== false) {
        if (msg.category === 'costume') player.fashion.costumeId = Number(def.id);
        else if (msg.category === 'helmet') player.fashion.helmetId = Number(def.id);
        else if (msg.category === 'mask') player.fashion.maskId = Number(def.id);
        else if (msg.category === 'wing') player.fashion.wingId = Number(def.id);
        else if (msg.category === 'mount') player.fashion.mountId = Number(def.id);
        else if (msg.category === 'aura') player.fashion.auraId = String(def.id);
        refreshPlayerVitals(player);
      }
      sendTo(ws, {
        type: 'notice',
        text: def.price > 0 ? `ซื้อและสวมใส่ ${def.name} สำเร็จ!` : `สวมใส่ ${def.name} แล้ว`,
        tone: 'success',
      });
      break;
    }

    case 'upgrade_skill': {
      const check = canUpgradeSkill(player, msg.skillId);
      if (!check.ok || !check.nextLevel) {
        sendTo(ws, { type: 'notice', text: check.reason ?? 'ไม่สามารถอัปเกรดสกิลนี้ได้', tone: 'warning' });
        return;
      }
      if (!player.skillLevels) player.skillLevels = {};
      player.skillLevels[msg.skillId] = check.nextLevel;
      player.skillPoints = (player.skillPoints ?? 0) - 1;
      refreshPlayerVitals(player);
      const skillName =
        findJobSkillById(player.classId, msg.skillId)?.name ??
        getJobPassiveSkills(player.classId).find((p) => p.id === msg.skillId)?.name ??
        msg.skillId;
      persistPlayer(player, false);
      sendTo(ws, {
        type: 'notice',
        text: `อัปเกรดสกิล ${skillName} เป็น Lv.${check.nextLevel} สำเร็จ!`,
        tone: 'success',
      });
      break;
    }

    case 'set_hotbar': {
      const idx = Math.floor(msg.slotIndex);
      if (idx < 0 || idx >= 8) return;
      if (msg.page === 2) {
        if (!Array.isArray(player.hotbarBindingsPage2) || player.hotbarBindingsPage2.length !== 8) {
          player.hotbarBindingsPage2 = createDefaultHotbarPage2(player.classId);
        }
        player.hotbarBindingsPage2[idx] = msg.entry ?? null;
      } else {
        if (!Array.isArray(player.hotbarBindings) || player.hotbarBindings.length !== 8) {
          player.hotbarBindings = createDefaultHotbar(player.classId);
        }
        player.hotbarBindings[idx] = msg.entry ?? null;
      }
      persistPlayer(player, false);
      break;
    }

    case 'set_title': {
      const title = String(msg.title || '').trim().slice(0, 40);
      if (!title) return;
      if (!player.unlockedTitles) {
        player.unlockedTitles = [...PLAYER_TITLE_LIST.slice(0, 2)];
      }
      if (!player.unlockedTitles.includes(title) && !PLAYER_TITLE_LIST.includes(title)) return;
      if (!player.unlockedTitles.includes(title)) player.unlockedTitles.push(title);
      player.title = title;
      persistPlayer(player, false);
      sendTo(ws, { type: 'notice', text: `เปลี่ยนฉายาเป็น "${title}" แล้ว`, tone: 'success' });
      break;
    }

    case 'save_character': {
      const saved = persistPlayer(player, true);
      sendTo(ws, {
        type: 'saved_ack',
        characterId: saved.characterId ?? player.id,
        savedAt: saved.updatedAt ?? now,
      });
      sendTo(ws, { type: 'notice', text: 'บันทึกข้อมูลตัวละครลงเซิร์ฟเวอร์สำเร็จ!', tone: 'success' });
      break;
    }

    case 'storage_action': {
      const accountKey = player.accountKey || 'default';
      const vault = serverDb.getStorage(accountKey);
      if (msg.action === 'deposit_gold') {
        const amt = Math.max(0, Math.floor(msg.goldAmount || 0));
        if (amt <= 0 || player.gold < amt) {
          sendTo(ws, { type: 'notice', text: 'เงินบิลล่าไม่พอฝากคลัง', tone: 'warning' });
          return;
        }
        player.gold -= amt;
        vault.gold += amt;
        serverDb.setStorage(accountKey, vault, true);
        refreshSessionStorageCache(accountKey);
        persistPlayer(player, true);
        sendTo(ws, { type: 'notice', text: `ฝากเงินเข้าคลัง ${amt.toLocaleString()} G สำเร็จ`, tone: 'success' });
      } else if (msg.action === 'withdraw_gold') {
        const amt = Math.max(0, Math.floor(msg.goldAmount || 0));
        if (amt <= 0 || vault.gold < amt) {
          sendTo(ws, { type: 'notice', text: 'เงินในคลังไม่พอถอน', tone: 'warning' });
          return;
        }
        vault.gold -= amt;
        player.gold += amt;
        serverDb.setStorage(accountKey, vault, true);
        refreshSessionStorageCache(accountKey);
        persistPlayer(player, true);
        sendTo(ws, { type: 'notice', text: `ถอนเงินจากคลัง ${amt.toLocaleString()} G สำเร็จ`, tone: 'success' });
      } else if (msg.action === 'deposit_item') {
        const idx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
        if (idx === -1) return;
        const item = player.inventory[idx];
        const def = getItemDef(item.itemId);
        const stackable = Boolean(def && isStackableCategory(def.category) && !item.wrappedItem);
        const existing = stackable ? vault.items.find((it) => it.itemId === item.itemId && !it.wrappedItem) : undefined;
        if (existing) {
          existing.quantity += item.quantity;
        } else {
          if (vault.items.length >= 120) {
            sendTo(ws, { type: 'notice', text: 'คลังเก็บของเต็มแล้ว (120 ช่อง)', tone: 'warning' });
            return;
          }
          vault.items.push({ ...item });
        }
        player.inventory.splice(idx, 1);
        serverDb.setStorage(accountKey, vault, true);
        refreshSessionStorageCache(accountKey);
        persistPlayer(player, true);
        sendTo(ws, { type: 'notice', text: `ฝาก ${def?.name ?? item.itemId} เข้าคลังสำเร็จ`, tone: 'success' });
      } else if (msg.action === 'withdraw_item') {
        const idx = vault.items.findIndex((it) => it.uid === msg.itemUid);
        if (idx === -1) return;
        const vItem = vault.items[idx];
        const def = getItemDef(vItem.itemId);
        if (wouldExceedMaxWeight(player, [{ itemId: vItem.itemId, qty: vItem.quantity }])) {
          sendTo(ws, { type: 'notice', text: 'น้ำหนักกระเป๋าเกิน 100%! ไม่สามารถถอนไอเทมออกจากคลังได้', tone: 'warning' });
          return;
        }
        const stackable = Boolean(def && isStackableCategory(def.category) && !vItem.wrappedItem);
        const existingInv = stackable ? player.inventory.find((it) => it.itemId === vItem.itemId && !it.wrappedItem) : undefined;
        if (existingInv) {
          existingInv.quantity += vItem.quantity;
        } else {
          if (player.inventory.length >= 80) {
            sendTo(ws, { type: 'notice', text: 'กระเป๋าตัวละครเต็มแล้ว (80 ช่อง)', tone: 'warning' });
            return;
          }
          player.inventory.push({ ...vItem, uid: nextUid('inv') });
        }
        vault.items.splice(idx, 1);
        serverDb.setStorage(accountKey, vault, true);
        refreshSessionStorageCache(accountKey);
        persistPlayer(player, true);
        sendTo(ws, { type: 'notice', text: `ถอน ${def?.name ?? vItem.itemId} ออกจากคลังสำเร็จ`, tone: 'success' });
      }
      break;
    }

    case 'gacha_roll': {
      const banner = GACHA_BANNERS[msg.bannerId];
      if (!banner) return;
      const count: 1 | 5 = msg.count === 5 ? 5 : 1;
      const cost = count === 5 ? banner.costFive : banner.costOne;
      if (banner.currency === 'gold') {
        if (player.gold < cost) {
          sendTo(ws, { type: 'notice', text: `เงินบิลล่าไม่พอสุ่มกาชา (ต้องการ ${cost.toLocaleString()} G)`, tone: 'warning' });
          return;
        }
      } else {
        if ((player.cashGems ?? 0) < cost) {
          sendTo(ws, { type: 'notice', text: `เพชรอสุรินทร์ไม่พอสุ่มกาชา (ต้องการ ${cost} เพชร)`, tone: 'warning' });
          return;
        }
      }
      if (player.inventory.length > 80 - count) {
        sendTo(ws, { type: 'notice', text: `กรุณาเคลียร์ช่องกระเป๋าอย่างน้อย ${count} ช่องก่อนสุ่มกาชา`, tone: 'warning' });
        return;
      }

      if (banner.currency === 'gold') player.gold -= cost;
      else player.cashGems = (player.cashGems ?? 0) - cost;

      const totalWeight = banner.pool.reduce((sum, e) => sum + e.weight, 0);
      const results: GachaRewardResult[] = [];
      for (let i = 0; i < count; i += 1) {
        let roll = Math.random() * totalWeight;
        let picked = banner.pool[0];
        for (const entry of banner.pool) {
          roll -= entry.weight;
          if (roll <= 0) {
            picked = entry;
            break;
          }
        }
        addItemToInventory(player, picked.itemId, picked.qty, 0);
        const def = getItemDef(picked.itemId);
        results.push({
          itemId: picked.itemId,
          itemName: def?.name ?? picked.itemId,
          rarity: picked.rarity,
          quantity: picked.qty,
        });
      }

      addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 95, color: '#f59e0b' });
      persistPlayer(player, true);
      sendTo(ws, { type: 'gacha_result', bannerId: msg.bannerId, results });
      const best = results.find((r) => r.rarity === 'legend') ?? results[0];
      if (best?.rarity === 'legend') {
        broadcastChat({
          id: nextUid('chat'),
          channel: 'world',
          sender: 'กาชาปองตำนาน',
          text: `[GACHA ★] ${player.name} สุ่มได้รับไอเทมระดับตำนาน "${best.itemName}" ×${best.quantity}!`,
          timestamp: now,
        });
      }
      break;
    }

    case 'buy_premium': {
      const offer = PREMIUM_SHOP_ITEMS.find((o) => o.id === msg.offerId);
      if (!offer) return;
      const buyQty = Math.max(1, Math.min(20, Math.floor(Number(msg.quantity) || 1)));
      const totalPrice = offer.price * buyQty;
      if (offer.currency === 'gold') {
        if (player.gold < totalPrice) {
          sendTo(ws, { type: 'notice', text: `เงินบิลล่าไม่พอ (ต้องการ ${totalPrice.toLocaleString()} G)`, tone: 'warning' });
          return;
        }
        player.gold -= totalPrice;
      } else {
        if ((player.cashGems ?? 0) < totalPrice) {
          sendTo(ws, { type: 'notice', text: `โซลอสุราไม่พอ (ต้องการ ${totalPrice.toLocaleString()} โซล)`, tone: 'warning' });
          return;
        }
        player.cashGems = (player.cashGems ?? 0) - totalPrice;
      }

      const itemDef = offer.itemId !== '__gems_100__' ? getItemDef(offer.itemId) : undefined;
      if (offer.itemId === '__gems_100__') {
        player.cashGems = (player.cashGems ?? 0) + offer.qty * buyQty;
      } else if (msg.useNow && itemDef?.fashionCategory && itemDef.fashionId !== undefined) {
        const fKey = `${itemDef.fashionCategory}:${itemDef.fashionId}`;
        if (!player.ownedFashionKeys.includes(fKey)) {
          player.ownedFashionKeys.push(fKey);
        }
        const catDef = getFashionItem(itemDef.fashionCategory, itemDef.fashionId);
        if (catDef) {
          if (itemDef.fashionCategory === 'costume') player.fashion.costumeId = Number(catDef.id);
          else if (itemDef.fashionCategory === 'helmet') player.fashion.helmetId = Number(catDef.id);
          else if (itemDef.fashionCategory === 'mask') player.fashion.maskId = Number(catDef.id);
          else if (itemDef.fashionCategory === 'wing') player.fashion.wingId = Number(catDef.id);
          else if (itemDef.fashionCategory === 'mount') {
            player.fashion.mountId = Number(catDef.id);
            player.mountRank = Math.max(1, player.mountRank ?? 0);
          }
        }
        if (buyQty > 1) {
          addItemToInventory(player, offer.itemId, offer.qty * (buyQty - 1), 0);
        }
        refreshPlayerVitals(player);
      } else {
        if (!addItemToInventory(player, offer.itemId, offer.qty * buyQty, 0)) {
          if (offer.currency === 'gold') player.gold += totalPrice;
          else player.cashGems = (player.cashGems ?? 0) + totalPrice;
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องว่างก่อนซื้อ', tone: 'warning' });
          return;
        }
      }
      persistPlayer(player, true);
      sendTo(ws, {
        type: 'notice',
        text: `ซื้อ "${offer.title}"${buyQty > 1 ? ` ×${buyQty}` : ''}${msg.useNow && itemDef?.fashionCategory ? ' และสวมใส่ทันที' : ''} สำเร็จ!`,
        tone: 'success',
      });
      break;
    }

    case 'party_action': {
      if (msg.action === 'create') {
        if (player.partyId && parties.has(player.partyId)) {
          sendTo(ws, { type: 'notice', text: 'คุณอยู่ในปาร์ตี้อยู่แล้ว', tone: 'info' });
          return;
        }
        const partyId = nextUid('pty');
        parties.set(partyId, { id: partyId, leaderId: player.id, memberIds: [player.id] });
        player.partyId = partyId;
        sendTo(ws, { type: 'notice', text: 'สร้างปาร์ตี้สำเร็จ! (+EXP สูงสุด +80% เมื่ออยู่แผนที่เดียวกัน)', tone: 'success' });
      } else if (msg.action === 'invite') {
        if (!msg.targetPlayerId || msg.targetPlayerId === player.id) return;
        const targetSess = findSessionByPlayerId(msg.targetPlayerId);
        if (!targetSess?.player) {
          sendTo(ws, { type: 'notice', text: 'ไม่พบผู้เล่นออนไลน์เป้าหมาย', tone: 'warning' });
          return;
        }
        if (targetSess.player.partyId && parties.has(targetSess.player.partyId)) {
          sendTo(ws, { type: 'notice', text: `${targetSess.player.name} อยู่ในปาร์ตี้อื่นแล้ว`, tone: 'warning' });
          return;
        }
        let party = player.partyId ? parties.get(player.partyId) : undefined;
        if (!party) {
          const partyId = nextUid('pty');
          party = { id: partyId, leaderId: player.id, memberIds: [player.id] };
          parties.set(partyId, party);
          player.partyId = partyId;
        }
        if (party.leaderId !== player.id) {
          sendTo(ws, { type: 'notice', text: 'เฉพาะหัวหน้าปาร์ตี้เท่านั้นที่เชิญได้', tone: 'warning' });
          return;
        }
        if (party.memberIds.length >= 5) {
          sendTo(ws, { type: 'notice', text: 'ปาร์ตี้เต็มแล้ว (สูงสุด 5 คน)', tone: 'warning' });
          return;
        }
        pendingPartyInvites.set(targetSess.player.id, {
          partyId: party.id,
          inviterId: player.id,
          inviterName: player.name,
          expiresAt: now + 45000,
        });
        sendTo(targetSess.ws, {
          type: 'party_invite',
          partyId: party.id,
          inviterId: player.id,
          inviterName: player.name,
        });
        sendTo(ws, { type: 'notice', text: `ส่งคำเชิญปาร์ตี้ไปยัง ${targetSess.player.name} แล้ว`, tone: 'info' });
      } else if (msg.action === 'accept') {
        const inv = pendingPartyInvites.get(player.id);
        pendingPartyInvites.delete(player.id);
        if (!inv || inv.expiresAt < now) {
          sendTo(ws, { type: 'notice', text: 'คำเชิญปาร์ตี้หมดอายุแล้ว', tone: 'warning' });
          return;
        }
        const party = parties.get(inv.partyId);
        if (!party || party.memberIds.length >= 5) {
          sendTo(ws, { type: 'notice', text: 'ปาร์ตี้เต็มหรือไม่พบปาร์ตี้แล้ว', tone: 'warning' });
          return;
        }
        removePlayerFromParty(player);
        party.memberIds.push(player.id);
        player.partyId = party.id;
        sendTo(ws, { type: 'notice', text: `เข้าร่วมปาร์ตี้ของ ${inv.inviterName} แล้ว!`, tone: 'success' });
      } else if (msg.action === 'decline') {
        pendingPartyInvites.delete(player.id);
      } else if (msg.action === 'leave') {
        removePlayerFromParty(player);
        sendTo(ws, { type: 'notice', text: 'ออกจากปาร์ตี้แล้ว', tone: 'info' });
      } else if (msg.action === 'kick') {
        const party = player.partyId ? parties.get(player.partyId) : undefined;
        if (!party || party.leaderId !== player.id || !msg.targetPlayerId || msg.targetPlayerId === player.id) return;
        const targetSess = findSessionByPlayerId(msg.targetPlayerId);
        if (targetSess?.player) {
          targetSess.player.partyId = null;
          sendTo(targetSess.ws, { type: 'notice', text: 'คุณถูกเชิญออกจากปาร์ตี้', tone: 'warning' });
        }
        party.memberIds = party.memberIds.filter((id) => id !== msg.targetPlayerId);
      }
      break;
    }

    case 'guild_action': {
      if (msg.action === 'create') {
        if (player.guildId && guilds.has(player.guildId)) {
          sendTo(ws, { type: 'notice', text: 'คุณสังกัดกิลด์อยู่แล้ว', tone: 'warning' });
          return;
        }
        const gName = String(msg.name || '').trim().slice(0, 20);
        const gTag = String(msg.tag || '').trim().toUpperCase().slice(0, 5) || 'ASR';
        if (gName.length < 2) {
          sendTo(ws, { type: 'notice', text: 'กรุณาตั้งชื่อกิลด์อย่างน้อย 2 ตัวอักษร', tone: 'warning' });
          return;
        }
        if (player.gold < 5000) {
          sendTo(ws, { type: 'notice', text: 'ต้องใช้เงินบิลล่า 5,000 G เพื่อจัดตั้งกิลด์', tone: 'warning' });
          return;
        }
        player.gold -= 5000;
        const guildId = nextUid('gld');
        const newGuild: GuildInfo = {
          id: guildId,
          name: gName,
          tag: gTag,
          leaderId: player.id,
          leaderName: player.name,
          level: 1,
          treasuryGold: 0,
          notice: `ยินดีต้อนรับสู่กิลด์ ${gName}!`,
          members: [
            {
              id: player.id,
              name: player.name,
              classId: player.classId,
              level: player.level,
              role: 'leader',
              online: true,
              mapId: player.mapId,
            },
          ],
        };
        guilds.set(guildId, newGuild);
        player.guildId = guildId;
        player.guildName = gName;
        serverDb.saveGuild(newGuild, true);
        persistPlayer(player, true);
        sendTo(ws, { type: 'notice', text: `จัดตั้งกิลด์ [${gTag}] ${gName} สำเร็จ!`, tone: 'success' });
      } else if (msg.action === 'invite') {
        const g = player.guildId ? guilds.get(player.guildId) : undefined;
        if (!g || g.leaderName !== player.name) {
          sendTo(ws, { type: 'notice', text: 'เฉพาะหัวหน้ากิลด์เท่านั้นที่เชิญสมาชิกได้', tone: 'warning' });
          return;
        }
        const targetSess = msg.targetPlayerId ? findSessionByPlayerId(msg.targetPlayerId) : undefined;
        if (!targetSess?.player) {
          sendTo(ws, { type: 'notice', text: 'ไม่พบผู้เล่นเป้าหมาย', tone: 'warning' });
          return;
        }
        if (targetSess.player.guildId) {
          sendTo(ws, { type: 'notice', text: `${targetSess.player.name} มีกิลด์อยู่แล้ว`, tone: 'warning' });
          return;
        }
        pendingGuildInvites.set(targetSess.player.id, {
          guildId: g.id,
          guildName: g.name,
          inviterName: player.name,
          expiresAt: now + 60000,
        });
        sendTo(targetSess.ws, {
          type: 'guild_invite',
          guildId: g.id,
          guildName: g.name,
          inviterName: player.name,
        });
        sendTo(ws, { type: 'notice', text: `ส่งคำเชิญเข้ากิลด์ให้ ${targetSess.player.name} แล้ว`, tone: 'info' });
      } else if (msg.action === 'accept') {
        const inv = pendingGuildInvites.get(player.id);
        pendingGuildInvites.delete(player.id);
        if (!inv || inv.expiresAt < now) {
          sendTo(ws, { type: 'notice', text: 'คำเชิญกิลด์หมดอายุแล้ว', tone: 'warning' });
          return;
        }
        const g = guilds.get(inv.guildId);
        if (!g) return;
        if (!g.members.some((m) => m.name === player.name)) {
          g.members.push({
            id: player.id,
            name: player.name,
            classId: player.classId,
            level: player.level,
            role: 'member',
            online: true,
            mapId: player.mapId,
          });
        }
        player.guildId = g.id;
        player.guildName = g.name;
        serverDb.saveGuild(g, true);
        persistPlayer(player, true);
        sendTo(ws, { type: 'notice', text: `เข้าร่วมกิลด์ ${g.name} เรียบร้อยแล้ว!`, tone: 'success' });
      } else if (msg.action === 'decline') {
        pendingGuildInvites.delete(player.id);
      } else if (msg.action === 'leave') {
        const g = player.guildId ? guilds.get(player.guildId) : undefined;
        player.guildId = null;
        player.guildName = null;
        if (g) {
          g.members = g.members.filter((m) => m.name !== player.name && m.id !== player.id);
          if (g.members.length === 0) {
            guilds.delete(g.id);
            serverDb.deleteGuild(g.id, true);
          } else {
            if (g.leaderName === player.name) {
              g.leaderId = g.members[0].id;
              g.leaderName = g.members[0].name;
              g.members[0].role = 'leader';
            }
            serverDb.saveGuild(g, true);
          }
        }
        persistPlayer(player, true);
        sendTo(ws, { type: 'notice', text: 'ออกจากกิลด์แล้ว', tone: 'info' });
      } else if (msg.action === 'deposit_gold') {
        const g = player.guildId ? guilds.get(player.guildId) : undefined;
        const amt = Math.max(0, Math.floor(msg.goldAmount || 0));
        if (!g || amt <= 0 || player.gold < amt) return;
        player.gold -= amt;
        g.treasuryGold += amt;
        g.level = Math.min(10, 1 + Math.floor(g.treasuryGold / 10000));
        serverDb.saveGuild(g, true);
        persistPlayer(player, false);
        sendTo(ws, { type: 'notice', text: `บริจาคเงินเข้าคลังกิลด์ ${amt.toLocaleString()} G (กิลด์ Lv.${g.level})`, tone: 'success' });
      } else if (msg.action === 'set_notice') {
        const g = player.guildId ? guilds.get(player.guildId) : undefined;
        if (!g || g.leaderName !== player.name) return;
        g.notice = String(msg.notice || '').trim().slice(0, 120);
        serverDb.saveGuild(g, true);
        sendTo(ws, { type: 'notice', text: 'อัปเดตประกาศกิลด์แล้ว', tone: 'success' });
      }
      break;
    }

    case 'trade_action': {
      if (msg.action === 'request') {
        if (!msg.targetPlayerId || msg.targetPlayerId === player.id) return;
        if (activeTradeByPlayer.has(player.id)) {
          sendTo(ws, { type: 'notice', text: 'คุณกำลังอยู่ในหน้าต่างแลกเปลี่ยนอยู่แล้ว', tone: 'warning' });
          return;
        }
        const targetSess = findSessionByPlayerId(msg.targetPlayerId);
        if (!targetSess?.player || activeTradeByPlayer.has(targetSess.player.id)) {
          sendTo(ws, { type: 'notice', text: 'ผู้เล่นเป้าหมายไม่ว่างแลกเปลี่ยนในขณะนี้', tone: 'warning' });
          return;
        }
        pendingTradeRequests.set(targetSess.player.id, {
          fromPlayerId: player.id,
          fromPlayerName: player.name,
          expiresAt: now + 35000,
        });
        sendTo(targetSess.ws, {
          type: 'trade_invite',
          fromPlayerId: player.id,
          fromPlayerName: player.name,
        });
        sendTo(ws, { type: 'notice', text: `ส่งคำขอแลกเปลี่ยนไปยัง ${targetSess.player.name} แล้ว`, tone: 'info' });
      } else if (msg.action === 'accept') {
        const req = pendingTradeRequests.get(player.id);
        pendingTradeRequests.delete(player.id);
        if (!req || req.expiresAt < now) {
          sendTo(ws, { type: 'notice', text: 'คำขอแลกเปลี่ยนหมดอายุแล้ว', tone: 'warning' });
          return;
        }
        const partnerSess = findSessionByPlayerId(req.fromPlayerId);
        if (!partnerSess?.player || activeTradeByPlayer.has(req.fromPlayerId) || activeTradeByPlayer.has(player.id)) {
          sendTo(ws, { type: 'notice', text: 'ไม่สามารถเริ่มการแลกเปลี่ยนได้', tone: 'warning' });
          return;
        }
        const tradeId = nextUid('trd');
        trades.set(tradeId, {
          id: tradeId,
          playerA: req.fromPlayerId,
          playerB: player.id,
          offers: {
            [req.fromPlayerId]: { gold: 0, items: [], locked: false, confirmed: false },
            [player.id]: { gold: 0, items: [], locked: false, confirmed: false },
          },
        });
        activeTradeByPlayer.set(req.fromPlayerId, tradeId);
        activeTradeByPlayer.set(player.id, tradeId);
        sendTo(ws, { type: 'notice', text: `เปิดหน้าต่างแลกเปลี่ยนกับ ${req.fromPlayerName} แล้ว`, tone: 'success' });
        sendTo(partnerSess.ws, { type: 'notice', text: `${player.name} ตอบรับการแลกเปลี่ยนแล้ว`, tone: 'success' });
      } else if (msg.action === 'decline') {
        pendingTradeRequests.delete(player.id);
      } else if (msg.action === 'cancel') {
        cancelTradeForPlayer(player.id, `${player.name} ยกเลิกการแลกเปลี่ยน`);
      } else {
        const tradeId = activeTradeByPlayer.get(player.id);
        const t = tradeId ? trades.get(tradeId) : undefined;
        if (!t) return;
        const selfOffer = t.offers[player.id];
        const partnerId = t.playerA === player.id ? t.playerB : t.playerA;
        const partnerOffer = t.offers[partnerId];
        if (!selfOffer || !partnerOffer) return;

        if (msg.action === 'add_item' && !selfOffer.locked) {
          const item = player.inventory.find((it) => it.uid === msg.itemUid);
          if (!item || selfOffer.items.some((x) => x.uid === item.uid) || selfOffer.items.length >= 8) return;
          selfOffer.items.push({ ...item });
          partnerOffer.locked = false;
          partnerOffer.confirmed = false;
        } else if (msg.action === 'remove_item' && !selfOffer.locked) {
          selfOffer.items = selfOffer.items.filter((x) => x.uid !== msg.itemUid);
          partnerOffer.locked = false;
          partnerOffer.confirmed = false;
        } else if (msg.action === 'set_gold' && !selfOffer.locked) {
          const amt = Math.max(0, Math.min(player.gold, Math.floor(msg.goldAmount || 0)));
          selfOffer.gold = amt;
          partnerOffer.locked = false;
          partnerOffer.confirmed = false;
        } else if (msg.action === 'lock') {
          selfOffer.locked = !selfOffer.locked;
          if (!selfOffer.locked) selfOffer.confirmed = false;
        } else if (msg.action === 'confirm') {
          if (!selfOffer.locked || !partnerOffer.locked) {
            sendTo(ws, { type: 'notice', text: 'กรุณากด "ล็อกข้อเสนอ" ทั้งสองฝ่ายก่อนยืนยันแลกเปลี่ยน', tone: 'warning' });
            return;
          }
          selfOffer.confirmed = true;
          if (partnerOffer.confirmed) {
            const partnerSess = findSessionByPlayerId(partnerId);
            const partner = partnerSess?.player;
            if (!partner) {
              cancelTradeForPlayer(player.id, 'คู่แลกเปลี่ยนออฟไลน์');
              return;
            }
            const selfValid =
              player.gold >= selfOffer.gold &&
              selfOffer.items.every((it) => player.inventory.some((inv) => inv.uid === it.uid && inv.quantity >= it.quantity));
            const partnerValid =
              partner.gold >= partnerOffer.gold &&
              partnerOffer.items.every((it) => partner.inventory.some((inv) => inv.uid === it.uid && inv.quantity >= it.quantity));
            if (!selfValid || !partnerValid) {
              cancelTradeForPlayer(player.id, 'ไอเทมหรือเงินไม่เพียงพอ การแลกเปลี่ยนถูกยกเลิก');
              return;
            }
            // Atomic swap
            player.gold = player.gold - selfOffer.gold + partnerOffer.gold;
            partner.gold = partner.gold - partnerOffer.gold + selfOffer.gold;
            for (const it of selfOffer.items) {
              const iIdx = player.inventory.findIndex((inv) => inv.uid === it.uid);
              if (iIdx >= 0) player.inventory.splice(iIdx, 1);
            }
            for (const it of partnerOffer.items) {
              const iIdx = partner.inventory.findIndex((inv) => inv.uid === it.uid);
              if (iIdx >= 0) partner.inventory.splice(iIdx, 1);
            }
            for (const it of partnerOffer.items) {
              player.inventory.push({ ...it, uid: nextUid('inv') });
            }
            for (const it of selfOffer.items) {
              partner.inventory.push({ ...it, uid: nextUid('inv') });
            }
            activeTradeByPlayer.delete(player.id);
            activeTradeByPlayer.delete(partner.id);
            trades.delete(t.id);
            persistPlayer(player, true);
            persistPlayer(partner, true);
            sendTo(ws, { type: 'notice', text: `แลกเปลี่ยนกับ ${partner.name} สำเร็จ!`, tone: 'success' });
            sendTo(partnerSess.ws, { type: 'notice', text: `แลกเปลี่ยนกับ ${player.name} สำเร็จ!`, tone: 'success' });
          }
        }
      }
      break;
    }

    case 'gm_command': {
      handleGmCommand(ws, player, msg.command, now);
      break;
    }

    case 'emote': {
      const id = Math.max(0, Math.floor(Number(msg.id) || 0));
      const kind = msg.kind === 'sticker' ? 'sticker' : 'emotion';
      player.activeEmote = { kind, id, expiresAt: now + 3800 };
      break;
    }

    case 'chat': {
      const clean = msg.text.trim().slice(0, 140);
      if (!clean) return;
      if (verifyGmUnlockCommand(clean)) {
        player.isGm = true;
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: 'เปิดสิทธิ์ผู้ดูแลระบบ [GM] เรียบร้อยแล้ว! (พิมพ์ /gm off เพื่อปิดโหมด GM)',
          tone: 'success',
        });
        return;
      }
      if (clean === '/gm' || clean.startsWith('/gm ')) {
        handleGmCommand(ws, player, clean.slice(3), now);
        return;
      }
      if (player.mutedUntil && player.mutedUntil > now) {
        const remMin = Math.max(1, Math.ceil((player.mutedUntil - now) / 60_000));
        sendTo(ws, {
          type: 'notice',
          text: `คุณถูกปิดแชทโดย GM (เหลือเวลาอีกประมาณ ${remMin} นาที)`,
          tone: 'warning',
        });
        return;
      }
      const chatMsg: ChatMessage = {
        id: nextUid('chat'),
        channel: msg.channel,
        sender: `${player.isGm ? '[GM] ' : ''}${player.name} (Lv.${player.level})`,
        text: clean,
        timestamp: now,
      };
      if (msg.channel === 'party') {
        if (!player.partyId) {
          sendTo(ws, { type: 'notice', text: 'คุณยังไม่ได้อยู่ในปาร์ตี้', tone: 'warning' });
          return;
        }
        broadcastChat(chatMsg, { partyId: player.partyId });
      } else if (msg.channel === 'guild') {
        if (!player.guildId) {
          sendTo(ws, { type: 'notice', text: 'คุณยังไม่ได้อยู่ในกิลด์', tone: 'warning' });
          return;
        }
        broadcastChat(chatMsg, { guildId: player.guildId });
      } else if (msg.channel === 'map') {
        broadcastChat(chatMsg, { mapId: player.mapId });
      } else {
        broadcastChat(chatMsg);
      }
      break;
    }

    case 'tower_action': {
      if (msg.action === 'enter') {
        const act = getPlayerActivity(player, now);
        const targetFloor = Math.max(1, Math.min(ASURA_TOWER_FLOORS.length, Math.floor(msg.floor || act.highestTowerFloor + 1)));
        startTowerRunForPlayer(ws, player, targetFloor, now);
      } else if (msg.action === 'next_floor') {
        const currentRun = towerRunsByPlayerId.get(player.id);
        const nextFloor = currentRun ? currentRun.floor + 1 : getPlayerActivity(player, now).highestTowerFloor + 1;
        if (nextFloor > ASURA_TOWER_FLOORS.length) {
          sendTo(ws, { type: 'notice', text: 'คุณพิชิตหอคอยอสุราครบทั้ง 30 ชั้นแล้ว!', tone: 'success' });
          return;
        }
        startTowerRunForPlayer(ws, player, nextFloor, now);
      } else if (msg.action === 'leave') {
        cleanupTowerRunForPlayer(player.id);
        player.mapId = 'town';
        activateServerMapCollision('town');
        const pos = resolveMapPosition('town', MAPS.town.spawnX, MAPS.town.spawnY, 18);
        player.x = pos.x;
        player.y = pos.y;
        player.isMoving = false;
        sendTo(ws, { type: 'notice', text: 'ออกจากหอคอยอสุรากลับสู่เมืองแล้ว', tone: 'info' });
      }
      break;
    }

    case 'dungeon_action': {
      if (msg.action === 'enter') {
        if (!msg.dungeonId) return;
        startDungeonRunForPlayer(ws, player, msg.dungeonId, now);
      } else if (msg.action === 'next_stage') {
        const instId = dungeonInstanceByPlayerId.get(player.id);
        const run = instId ? dungeonRunsById.get(instId) : undefined;
        if (!run || run.status !== 'stage_cleared') {
          sendTo(ws, { type: 'notice', text: 'ต้องกำจัดมอนสเตอร์ในชั้นปัจจุบันให้หมดก่อนไปด่านถัดไป', tone: 'warning' });
          return;
        }
        const dungeonDef = getDungeonDef(run.dungeonId);
        if (!dungeonDef || run.stage >= dungeonDef.stages.length) return;
        const nextStageIdx = run.stage; // 1-based current stage -> index of next stage
        spawnDungeonStageMobs(run, dungeonDef, nextStageIdx, now);
        for (const pid of run.memberPlayerIds) {
          const ms = findSessionByPlayerId(pid);
          if (ms?.player) {
            ms.player.hp = ms.player.maxHp;
            ms.player.mp = ms.player.maxMp;
            sendTo(ms.ws, {
              type: 'notice',
              text: `เข้าสู่ ${run.stageTitle}! ${run.isBossStage ? 'ระวังวงเตือนสกิลบอส!' : ''}`,
              tone: run.isBossStage ? 'warning' : 'info',
            });
          }
        }
      } else if (msg.action === 'leave') {
        removePlayerFromDungeonRun(player.id);
        player.ailmentDebuff = null;
        player.mapId = 'town';
        activateServerMapCollision('town');
        const pos = resolveMapPosition('town', MAPS.town.spawnX, MAPS.town.spawnY, 18);
        player.x = pos.x;
        player.y = pos.y;
        player.isMoving = false;
        refreshPlayerVitals(player);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        sendTo(ws, { type: 'notice', text: 'ออกจากดันเจี้ยนอสุรากลับสู่เมืองแล้ว', tone: 'info' });
      }
      break;
    }

    case 'pvp_action': {
      if (msg.action === 'challenge') {
        if (!msg.targetPlayerId || msg.targetPlayerId === player.id) return;
        if (player.activeDuelId) {
          sendTo(ws, { type: 'notice', text: 'คุณกำลังประลองอยู่แล้ว', tone: 'warning' });
          return;
        }
        const targetSess = findSessionByPlayerId(msg.targetPlayerId);
        if (!targetSess?.player || targetSess.player.activeDuelId) {
          sendTo(ws, { type: 'notice', text: 'คู่แข่งไม่ว่างประลองในขณะนี้', tone: 'warning' });
          return;
        }
        if (targetSess.player.mapId !== player.mapId) {
          sendTo(ws, { type: 'notice', text: 'ต้องอยู่ในแผนที่เดียวกันเพื่อท้าประลอง 1v1', tone: 'warning' });
          return;
        }
        pendingPvpInvites.set(targetSess.player.id, {
          fromPlayerId: player.id,
          fromPlayerName: player.name,
          expiresAt: now + 35000,
        });
        sendTo(targetSess.ws, {
          type: 'pvp_invite',
          fromPlayerId: player.id,
          fromPlayerName: player.name,
          fromLevel: player.level,
          fromClassId: player.classId,
        });
        sendTo(ws, { type: 'notice', text: `ส่งคำท้าประลอง PvP ให้ ${targetSess.player.name} แล้ว`, tone: 'info' });
      } else if (msg.action === 'accept') {
        const inv = pendingPvpInvites.get(player.id);
        pendingPvpInvites.delete(player.id);
        if (!inv || inv.expiresAt < now) {
          sendTo(ws, { type: 'notice', text: 'คำท้าประลองหมดอายุแล้ว', tone: 'warning' });
          return;
        }
        const challengerSess = findSessionByPlayerId(inv.fromPlayerId);
        const challenger = challengerSess?.player;
        if (!challenger || challenger.activeDuelId || player.activeDuelId || challenger.mapId !== player.mapId) {
          sendTo(ws, { type: 'notice', text: 'ไม่สามารถเริ่มการประลองได้', tone: 'warning' });
          return;
        }
        const duelId = nextUid('duel');
        duelsById.set(duelId, {
          id: duelId,
          playerA: challenger.id,
          playerB: player.id,
          mapId: player.mapId,
          startedAt: now,
          countdownUntil: now + 3000,
          expiresAt: now + 93000,
        });
        challenger.activeDuelId = duelId;
        player.activeDuelId = duelId;
        challenger.hp = challenger.maxHp;
        player.hp = player.maxHp;
        sendTo(ws, { type: 'notice', text: `เริ่มประลอง 1v1 กับ ${challenger.name} ใน 3 วินาที!`, tone: 'success' });
        sendTo(challengerSess.ws, { type: 'notice', text: `${player.name} ตอบรับคำท้า! เริ่มประลองใน 3 วินาที!`, tone: 'success' });
      } else if (msg.action === 'decline') {
        pendingPvpInvites.delete(player.id);
      } else if (msg.action === 'forfeit') {
        if (!player.activeDuelId) return;
        const duel = duelsById.get(player.activeDuelId);
        if (!duel) {
          player.activeDuelId = null;
          return;
        }
        const oppId = duel.playerA === player.id ? duel.playerB : duel.playerA;
        const opp = findSessionByPlayerId(oppId)?.player;
        if (opp) {
          endDuelWithWinner(duel, opp, player, 'ยอมแพ้', now);
        } else {
          duelsById.delete(duel.id);
          player.activeDuelId = null;
        }
      }
      break;
    }

    case 'siege_action': {
      if (msg.action === 'enter') {
        const sMap = MAPS.guild_siege;
        player.mapId = 'guild_siege';
        activateServerMapCollision('guild_siege');
        const pos = resolveMapPosition('guild_siege', sMap.spawnX, sMap.spawnY, 18);
        player.x = pos.x;
        player.y = pos.y;
        player.isMoving = false;
        sendTo(ws, {
          type: 'notice',
          text: `เข้าสู่สมรภูมิชิงปราสาทกิลด์! ${player.guildId ? 'โจมตีผลึกศิลาตรงกลางเพื่อยึดครอง!' : 'ต้องมีกิลด์เพื่อยึดครองปราสาท'}`,
          tone: 'info',
        });
      } else if (msg.action === 'leave') {
        player.mapId = 'town';
        activateServerMapCollision('town');
        const pos = resolveMapPosition('town', MAPS.town.spawnX, MAPS.town.spawnY, 18);
        player.x = pos.x;
        player.y = pos.y;
        player.isMoving = false;
        sendTo(ws, { type: 'notice', text: 'ออกจากสมรภูมิกลับสู่เมืองแล้ว', tone: 'info' });
      } else if (msg.action === 'claim_tribute') {
        if (!player.guildId || player.guildId !== siegeRuntime.ownerGuildId) {
          sendTo(ws, { type: 'notice', text: 'เฉพาะกิลด์ที่ครองปราสาทเท่านั้นที่รับภาษีปราสาทได้', tone: 'warning' });
          return;
        }
        const today = getTodayDateKey(now);
        const claimKey = `${player.characterId || player.id}:${today}`;
        if (siegeRuntime.lastTributeClaimByGuild[claimKey]) {
          sendTo(ws, { type: 'notice', text: 'คุณรับภาษีปราสาทประจำวันนี้ไปแล้ว', tone: 'info' });
          return;
        }
        siegeRuntime.lastTributeClaimByGuild[claimKey] = now;
        serverDb.saveSiegeState(
          {
            ownerGuildId: siegeRuntime.ownerGuildId,
            ownerGuildName: siegeRuntime.ownerGuildName,
            ownerGuildTag: siegeRuntime.ownerGuildTag,
            capturedAt: siegeRuntime.capturedAt,
            totalCaptures: siegeRuntime.totalCaptures,
            guildCapturesById: siegeRuntime.guildCapturesById,
            lastTributeClaimByGuild: siegeRuntime.lastTributeClaimByGuild,
          },
          true,
        );
        player.gold += 1500;
        player.cashGems = (player.cashGems ?? 0) + 15;
        persistPlayer(player, false);
        sendTo(ws, { type: 'notice', text: 'รับภาษีปราสาทประจำวัน +1,500 G และ +15 โซล!', tone: 'success' });
      }
      break;
    }

    case 'market_action': {
      if (msg.action === 'list') {
        const idx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
        if (idx === -1) {
          sendTo(ws, { type: 'notice', text: 'ไม่พบไอเทมในกระเป๋า', tone: 'warning' });
          return;
        }
        const inv = player.inventory[idx];
        const def = getItemDef(inv.itemId);
        if (!def) return;
        const priceGold = Math.floor(Number(msg.priceGold || 0));
        if (!Number.isFinite(priceGold) || priceGold < MARKET_MIN_PRICE || priceGold > MARKET_MAX_PRICE) {
          sendTo(ws, { type: 'notice', text: `กรุณากำหนดราคาขายระหว่าง ${MARKET_MIN_PRICE} - ${MARKET_MAX_PRICE.toLocaleString()} G`, tone: 'warning' });
          return;
        }
        const myListings = serverDb
          .getMarketListings()
          .filter((l) => l.sellerAccountKey === (player.accountKey || 'default'));
        if (myListings.length >= MARKET_MAX_LISTINGS_PER_ACCOUNT) {
          sendTo(ws, { type: 'notice', text: `ลงขายในตลาดกลางได้สูงสุด ${MARKET_MAX_LISTINGS_PER_ACCOUNT} รายการต่อบัญชี`, tone: 'warning' });
          return;
        }
        const qty = Math.max(1, Math.min(inv.quantity, Math.floor(Number(msg.quantity || inv.quantity))));
        const listedItem: InventoryItem = {
          ...JSON.parse(JSON.stringify(inv)),
          uid: nextUid('mktitm'),
          quantity: qty,
        };
        if (qty >= inv.quantity) {
          player.inventory.splice(idx, 1);
        } else {
          inv.quantity -= qty;
        }
        const listing: MarketListing = {
          id: nextUid('mkt'),
          sellerAccountKey: player.accountKey || 'default',
          sellerCharacterId: player.characterId || player.id,
          sellerName: player.name,
          item: listedItem,
          itemName: def.name,
          category: def.category,
          plusLevel: listedItem.plusLevel ?? 0,
          priceGold,
          listedAt: now,
          expiresAt: now + MARKET_LISTING_DURATION_MS,
        };
        serverDb.saveMarketListing(listing, true);
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: `ลงขาย ${def.name}${listedItem.plusLevel > 0 ? ` +${listedItem.plusLevel}` : ''} ×${qty} ราคา ${priceGold.toLocaleString()} G ในตลาดกลางแล้ว`,
          tone: 'success',
        });
      } else if (msg.action === 'buy') {
        const listing = msg.listingId
          ? serverDb.getMarketListings().find((l) => l.id === msg.listingId)
          : undefined;
        if (!listing) {
          sendTo(ws, { type: 'notice', text: 'รายการสินค้านี้ถูกซื้อหรือยกเลิกไปแล้ว', tone: 'warning' });
          return;
        }
        if (listing.sellerCharacterId === (player.characterId || player.id)) {
          sendTo(ws, { type: 'notice', text: 'ไม่สามารถซื้อไอเทมของตัวเองได้ กรุณากดยกเลิกขายแทน', tone: 'warning' });
          return;
        }
        if (player.gold < listing.priceGold) {
          sendTo(ws, { type: 'notice', text: `เงินบิลล่าไม่พอ (ต้องการ ${listing.priceGold.toLocaleString()} G)`, tone: 'warning' });
          return;
        }
        const removed = serverDb.deleteMarketListing(listing.id, true);
        if (!removed) return;

        player.gold -= removed.priceGold;
        const buyerAct = getPlayerActivity(player, now);
        buyerAct.dailyMarketTrades += 1;

        const boughtItem: InventoryItem = { ...removed.item, uid: nextUid('inv') };
        const def = getItemDef(boughtItem.itemId);
        const canStack =
          def &&
          isStackableCategory(def.category) &&
          !boughtItem.wrappedItem &&
          !boughtItem.debiumColor;
        let deliveredToBag = false;
        if (canStack) {
          const existing = player.inventory.find((it) => it.itemId === boughtItem.itemId && !it.wrappedItem);
          if (existing) {
            existing.quantity += boughtItem.quantity;
            deliveredToBag = true;
          }
        }
        if (!deliveredToBag && player.inventory.length < 80) {
          player.inventory.push(boughtItem);
          deliveredToBag = true;
        }
        if (!deliveredToBag) {
          deliverMailToCharacter(player.characterId || player.id, player.name, {
            fromName: 'ตลาดกลางอสุรา',
            subject: `สินค้าที่ซื้อ: ${removed.itemName}`,
            body: `กระเป๋าเต็ม จึงจัดส่ง ${removed.itemName} ×${boughtItem.quantity} เข้าตู้จดหมายแทน`,
            attachments: { items: [boughtItem] },
            kind: 'market',
          });
        }

        // Pay seller proceeds (minus 5% tax) via Mailbox so offline sellers get paid reliably
        const sellerProceeds = Math.max(1, Math.floor(removed.priceGold * (1 - MARKET_TAX_RATE)));
        deliverMailToCharacter(removed.sellerCharacterId, removed.sellerName, {
          fromName: 'ตลาดกลางอสุรา',
          subject: `ขาย ${removed.itemName} สำเร็จ!`,
          body: `${player.name} ซื้อ ${removed.itemName} ×${removed.item.quantity} ในราคา ${removed.priceGold.toLocaleString()} G (หักภาษี 5% คงเหลือ ${sellerProceeds.toLocaleString()} G)`,
          attachments: { gold: sellerProceeds },
          kind: 'market',
        });

        // Update seller sales stats if online or persisted
        const sellerOnline = Array.from(sessions.values()).find(
          (s) => s.player && (s.player.characterId || s.player.id) === removed.sellerCharacterId,
        );
        if (sellerOnline?.player) {
          const sAct = getPlayerActivity(sellerOnline.player, now);
          sAct.totalMarketSales += 1;
          sAct.dailyMarketTrades += 1;
          sendTo(sellerOnline.ws, {
            type: 'notice',
            text: `ตลาดกลาง: ขาย ${removed.itemName} ให้ ${player.name} สำเร็จ! รับเงิน ${sellerProceeds.toLocaleString()} G ในตู้จดหมาย`,
            tone: 'success',
          });
        } else {
          const offlineSeller = serverDb.getCharacter(removed.sellerCharacterId);
          if (offlineSeller) {
            offlineSeller.activityStats = ensureFreshDailyActivityStats(offlineSeller.activityStats, now);
            offlineSeller.activityStats.totalMarketSales += 1;
            serverDb.saveCharacter(offlineSeller, true);
          }
        }

        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: deliveredToBag
            ? `ซื้อ ${removed.itemName} ×${boughtItem.quantity} สำเร็จ!`
            : `ซื้อ ${removed.itemName} สำเร็จ! (กระเป๋าเต็ม ส่งเข้าตู้จดหมายแล้ว)`,
          tone: 'success',
        });
      } else if (msg.action === 'cancel') {
        const listing = msg.listingId
          ? serverDb.getMarketListings().find((l) => l.id === msg.listingId)
          : undefined;
        if (!listing) return;
        const isOwner =
          listing.sellerCharacterId === (player.characterId || player.id) ||
          listing.sellerAccountKey === (player.accountKey || 'default');
        if (!isOwner) return;
        const removed = serverDb.deleteMarketListing(listing.id, true);
        if (!removed) return;
        const retItem: InventoryItem = { ...removed.item, uid: nextUid('inv') };
        if (player.inventory.length < 80) {
          player.inventory.push(retItem);
          sendTo(ws, { type: 'notice', text: `ยกเลิกขายและคืน ${removed.itemName} เข้ากระเป๋าแล้ว`, tone: 'info' });
        } else {
          deliverMailToCharacter(player.characterId || player.id, player.name, {
            fromName: 'ตลาดกลางอสุรา',
            subject: `คืนสินค้าที่ยกเลิก: ${removed.itemName}`,
            body: 'กระเป๋าเต็มจึงส่งคืนสินค้าเข้าตู้จดหมาย',
            attachments: { items: [retItem] },
            kind: 'market',
          });
          sendTo(ws, { type: 'notice', text: `ยกเลิกขายและส่งคืน ${removed.itemName} เข้าจดหมายแล้ว`, tone: 'info' });
        }
        persistPlayer(player, true);
      }
      break;
    }

    case 'mail_action': {
      const charId = player.characterId || player.id;
      const mails = serverDb.getMailbox(charId);

      const tryClaimMail = (mail: MailMessage): boolean => {
        if (mail.claimed) return false;
        const items = mail.attachments.items ?? [];
        if (items.length > 0 && player.inventory.length + items.length > 80) {
          return false;
        }
        if (mail.attachments.gold && mail.attachments.gold > 0) {
          player.gold += Math.floor(mail.attachments.gold);
        }
        if (mail.attachments.cashGems && mail.attachments.cashGems > 0) {
          player.cashGems = (player.cashGems ?? 0) + Math.floor(mail.attachments.cashGems);
        }
        for (const it of items) {
          const def = getItemDef(it.itemId);
          const canStack =
            def &&
            (def.category === 'consumable' || def.category === 'material' || def.category === 'scroll') &&
            !it.wrappedItem &&
            !it.debiumColor;
          if (canStack) {
            const ex = player.inventory.find((x) => x.itemId === it.itemId && !x.wrappedItem);
            if (ex) {
              ex.quantity += it.quantity;
              continue;
            }
          }
          player.inventory.push({ ...it, uid: nextUid('inv') });
        }
        mail.claimed = true;
        mail.read = true;
        return true;
      };

      if (msg.action === 'claim') {
        const target = mails.find((m) => m.id === msg.mailId);
        if (!target) return;
        if (target.claimed) {
          target.read = true;
          serverDb.setMailbox(charId, mails, true);
          return;
        }
        if (!tryClaimMail(target)) {
          sendTo(ws, { type: 'notice', text: 'ช่องกระเป๋าไม่พอรับไอเทมในจดหมายนี้', tone: 'warning' });
          return;
        }
        serverDb.setMailbox(charId, mails, true);
        persistPlayer(player, true);
        sendTo(ws, { type: 'notice', text: `รับพัสดุจาก "${target.subject}" สำเร็จ!`, tone: 'success' });
      } else if (msg.action === 'claim_all') {
        let claimedCount = 0;
        let blocked = false;
        for (const m of mails) {
          if (m.claimed) {
            m.read = true;
            continue;
          }
          if (tryClaimMail(m)) {
            claimedCount += 1;
          } else {
            blocked = true;
          }
        }
        serverDb.setMailbox(charId, mails, true);
        if (claimedCount > 0) persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text:
            claimedCount > 0
              ? `รับจดหมายทั้งหมด ${claimedCount} ฉบับสำเร็จ!${blocked ? ' (บางฉบับค้างรับเพราะกระเป๋าเต็ม)' : ''}`
              : blocked
                ? 'กระเป๋าเต็มไม่สามารถรับไอเทมจากจดหมายได้'
                : 'ไม่มีจดหมายที่รอรับ',
          tone: claimedCount > 0 ? 'success' : 'info',
        });
      } else if (msg.action === 'mark_read') {
        for (const m of mails) m.read = true;
        serverDb.setMailbox(charId, mails, true);
      } else if (msg.action === 'delete') {
        const next = mails.filter((m) => m.id !== msg.mailId);
        serverDb.setMailbox(charId, next, true);
      } else if (msg.action === 'send') {
        const toName = String(msg.toName || '').trim();
        const subject = String(msg.subject || 'พัสดุจากผู้เล่น').trim().slice(0, 50) || 'พัสดุจากผู้เล่น';
        const body = String(msg.body || '').trim().slice(0, 200);
        const sendGold = Math.max(0, Math.floor(Number(msg.goldAmount || 0)));
        if (!toName) {
          sendTo(ws, { type: 'notice', text: 'กรุณาระบุชื่อตัวละครผู้รับ', tone: 'warning' });
          return;
        }
        const onlineTargetSess = findOnlineSession(toName);
        const targetChar = onlineTargetSess?.player ?? serverDb.findCharacterByName(toName);
        if (!targetChar) {
          sendTo(ws, { type: 'notice', text: `ไม่พบตัวละครชื่อ "${toName}"`, tone: 'warning' });
          return;
        }
        const targetCharId = targetChar.characterId || targetChar.id;
        if (targetCharId === charId) {
          sendTo(ws, { type: 'notice', text: 'ไม่สามารถส่งจดหมายถึงตัวเองได้', tone: 'warning' });
          return;
        }
        const postage = 20;
        if (player.gold < sendGold + postage) {
          sendTo(ws, { type: 'notice', text: `เงินบิลล่าไม่พอ (ค่าส่ง ${postage} G + เงินแนบ ${sendGold.toLocaleString()} G)`, tone: 'warning' });
          return;
        }
        const attachedItems: InventoryItem[] = [];
        if (msg.itemUid) {
          const iIdx = player.inventory.findIndex((it) => it.uid === msg.itemUid);
          if (iIdx === -1) {
            sendTo(ws, { type: 'notice', text: 'ไม่พบไอเทมที่ต้องการแนบในกระเป๋า', tone: 'warning' });
            return;
          }
          const [removedItem] = player.inventory.splice(iIdx, 1);
          attachedItems.push({ ...removedItem, uid: nextUid('mailitm') });
        }
        player.gold -= sendGold + postage;
        deliverMailToCharacter(targetCharId, targetChar.name, {
          fromName: player.name,
          subject,
          body: body || `ส่งพัสดุจาก ${player.name}`,
          attachments: {
            gold: sendGold > 0 ? sendGold : undefined,
            items: attachedItems.length > 0 ? attachedItems : undefined,
          },
          kind: 'player',
        });
        persistPlayer(player, true);
        if (onlineTargetSess) {
          sendTo(onlineTargetSess.ws, {
            type: 'notice',
            text: `คุณได้รับจดหมายใหม่จาก ${player.name}: "${subject}"`,
            tone: 'info',
          });
        }
        sendTo(ws, { type: 'notice', text: `ส่งจดหมายถึง ${targetChar.name} สำเร็จ! (ค่าส่ง ${postage} G)`, tone: 'success' });
      }
      break;
    }

    case 'claim_mission': {
      const mission = ASURA_MISSIONS.find((m) => m.id === msg.missionId);
      if (!mission) return;
      const act = getPlayerActivity(player, now);
      const claimKey = getMissionClaimStorageKey(mission, now);
      if (act.claimedMissionIds.includes(claimKey)) {
        sendTo(ws, { type: 'notice', text: 'รับรางวัลภารกิจนี้ไปแล้ว', tone: 'info' });
        return;
      }
      const prog = getMissionProgressValue(mission, act, player);
      if (prog < mission.target) {
        sendTo(ws, {
          type: 'notice',
          text: `ความคืบหน้ายังไม่ครบ (${prog}/${mission.target})`,
          tone: 'warning',
        });
        return;
      }
      if (mission.rewardItemId && !canAddItemsToInventory(player, [{ itemId: mission.rewardItemId, qty: mission.rewardItemQty ?? 1 }])) {
        sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องก่อนรับรางวัล', tone: 'warning' });
        return;
      }

      act.claimedMissionIds.push(claimKey);
      player.gold += mission.rewardGold;
      player.cashGems = (player.cashGems ?? 0) + mission.rewardCashGems;
      if (mission.rewardHonor) {
        act.honorPoints += mission.rewardHonor;
      }
      if (mission.rewardExp > 0) {
        applyExpAndLevelUp(player, mission.rewardExp);
      }
      if (mission.rewardItemId) {
        addItemToInventory(player, mission.rewardItemId, mission.rewardItemQty ?? 1, 0);
      }
      persistPlayer(player, true);
      sendTo(ws, {
        type: 'notice',
        text: `รับรางวัล "${mission.title}" สำเร็จ! (+${mission.rewardGold.toLocaleString()} G · +${mission.rewardCashGems} โซล)`,
        tone: 'success',
      });
      break;
    }

    case 'event_action': {
      const evState = ensurePlayerEventState(player, now);
      const today = getTodayDateKey(now);

      if (msg.action === 'activate') {
        const targetEv = msg.eventId ? getAsuraEventById(msg.eventId) : undefined;
        if (!targetEv) {
          sendTo(ws, { type: 'notice', text: 'ไม่พบข้อมูลกิจกรรมหรือเทศกาลที่เลือก', tone: 'warning' });
          return;
        }
        serverEventRuntime.activeEventId = targetEv.id;
        for (const sess of sessions.values()) {
          if (sess.player) refreshPlayerVitals(sess.player);
        }
        broadcastChat({
          id: nextUid('chat'),
          channel: 'system',
          sender: 'ประกาศเทศกาล',
          text: `[กิจกรรมอสุรา] ${player.name} เปิดใช้งาน "${targetEv.name}" — ${targetEv.buffSummary}!`,
          timestamp: now,
        });
        sendTo(ws, { type: 'notice', text: `เปิดใช้งาน "${targetEv.name}" แล้ว!`, tone: 'success' });
        return;
      }

      if (msg.action === 'checkin') {
        const ev = getAsuraEventById(msg.eventId ?? serverEventRuntime.activeEventId);
        if (!ev) return;
        if (evState.dailyCheckinEventIds.includes(ev.id)) {
          sendTo(ws, { type: 'notice', text: `รับของขวัญเช็กอินประจำวัน "${ev.shortName}" ไปแล้ว`, tone: 'info' });
          return;
        }
        const rewardItems = ev.dailyCheckinReward.items.slice();
        if (ev.dailyCheckinReward.coins > 0) {
          rewardItems.push({ itemId: EVENT_CURRENCY_ITEMS.COIN, qty: ev.dailyCheckinReward.coins });
        }
        if (!canAddItemsToInventory(player, rewardItems)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องก่อนรับรางวัลเทศกาล', tone: 'warning' });
          return;
        }
        evState.dailyCheckinEventIds.push(ev.id);
        player.gold += ev.dailyCheckinReward.gold;
        for (const rItem of rewardItems) {
          addItemToInventory(player, rItem.itemId, rItem.qty, 0);
        }
        if (EVENT_TITLES[ev.id]) {
          if (!player.unlockedTitles) player.unlockedTitles = [];
          if (!player.unlockedTitles.includes(EVENT_TITLES[ev.id])) {
            player.unlockedTitles.push(EVENT_TITLES[ev.id]);
          }
        }
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 75, color: '#fbbf24' });
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: `เช็กอิน "${ev.shortName}" สำเร็จ! (+${ev.dailyCheckinReward.gold.toLocaleString()} G · เหรียญกิจกรรม ×${ev.dailyCheckinReward.coins})`,
          tone: 'success',
        });
        return;
      }

      if (msg.action === 'claim_mission') {
        const mission = ASURA_EVENTS.flatMap((e) => e.missions).find((m) => m.id === msg.missionId);
        if (!mission) return;
        const claimKey = `${today}::${mission.id}`;
        if (evState.claimedEventMissionIds.includes(claimKey)) {
          sendTo(ws, { type: 'notice', text: 'รับรางวัลภารกิจกิจกรรมนี้วันนี้ไปแล้ว', tone: 'info' });
          return;
        }
        const playerAct = getPlayerActivity(player, now);
        let progress = 0;
        if (mission.kind === 'event_kills') {
          progress = evState.eventKillsById[mission.eventId] ?? 0;
        } else if (mission.kind === 'total_kills') {
          progress = playerAct.dailyKills;
        } else if (mission.kind === 'boss_kills') {
          progress = playerAct.dailyBossKills;
        } else if (mission.kind === 'matchcard_wins') {
          progress = evState.matchCardWinsTotal;
        } else if (mission.kind === 'daily_checkin') {
          progress = evState.dailyCheckinEventIds.includes(mission.eventId) ? 1 : 0;
        }
        if (progress < mission.target) {
          sendTo(ws, {
            type: 'notice',
            text: `ความคืบหน้ายังไม่ครบ (${progress}/${mission.target})`,
            tone: 'warning',
          });
          return;
        }
        const itemsToGive: Array<{ itemId: string; qty: number }> = [...(mission.rewardItems ?? [])];
        if (mission.rewardCoins > 0) {
          itemsToGive.push({ itemId: EVENT_CURRENCY_ITEMS.COIN, qty: mission.rewardCoins });
        }
        if (mission.rewardTickets && mission.rewardTickets > 0) {
          itemsToGive.push({ itemId: EVENT_CURRENCY_ITEMS.TICKET, qty: mission.rewardTickets });
        }
        if (!canAddItemsToInventory(player, itemsToGive)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องก่อนรับรางวัลภารกิจ', tone: 'warning' });
          return;
        }
        evState.claimedEventMissionIds.push(claimKey);
        player.gold += mission.rewardGold;
        for (const it of itemsToGive) {
          addItemToInventory(player, it.itemId, it.qty, 0);
        }
        const evTitle = EVENT_TITLES[mission.eventId];
        if (evTitle) {
          if (!player.unlockedTitles) player.unlockedTitles = [];
          if (!player.unlockedTitles.includes(evTitle)) {
            player.unlockedTitles.push(evTitle);
          }
        }
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 75, color: '#fbbf24' });
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: `สำเร็จภารกิจ "${mission.title}"! (+${mission.rewardGold.toLocaleString()} G · เหรียญกิจกรรม ×${mission.rewardCoins})`,
          tone: 'success',
        });
        return;
      }

      if (msg.action === 'exchange') {
        const offer = ASURA_EVENT_EXCHANGE_OFFERS.find((o) => o.id === msg.offerId);
        if (!offer) return;
        const coinsHave = countInventoryItem(player, EVENT_CURRENCY_ITEMS.COIN);
        const ticketsHave = countInventoryItem(player, EVENT_CURRENCY_ITEMS.TICKET);
        const orbsHave = countInventoryItem(player, EVENT_CURRENCY_ITEMS.ORB_SHARD);
        const needCoins = offer.costCoins ?? 0;
        const needTickets = offer.costTickets ?? 0;
        const needOrbs = offer.costOrbs ?? 0;
        if (coinsHave < needCoins || ticketsHave < needTickets || orbsHave < needOrbs) {
          sendTo(ws, {
            type: 'notice',
            text: `ไอเทมแลกไม่พอ (ต้องการ เหรียญ ${coinsHave}/${needCoins}${needTickets ? ` · ตั๋ว ${ticketsHave}/${needTickets}` : ''}${needOrbs ? ` · ลูกแก้ว ${orbsHave}/${needOrbs}` : ''})`,
            tone: 'warning',
          });
          return;
        }
        if (offer.rewardFashionKey && player.ownedFashionKeys.includes(offer.rewardFashionKey)) {
          sendTo(ws, { type: 'notice', text: `คุณมีแฟชั่น "${offer.rewardFashionName ?? offer.title}" อยู่ในห้องลองชุดแล้ว`, tone: 'info' });
          return;
        }
        if (offer.rewardItemId && !canAddItemsToInventory(player, [{ itemId: offer.rewardItemId, qty: offer.rewardQty ?? 1 }])) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องก่อนแลกรางวัล', tone: 'warning' });
          return;
        }
        if (
          !consumeInventoryItem(player, EVENT_CURRENCY_ITEMS.COIN, needCoins) ||
          !consumeInventoryItem(player, EVENT_CURRENCY_ITEMS.TICKET, needTickets) ||
          !consumeInventoryItem(player, EVENT_CURRENCY_ITEMS.ORB_SHARD, needOrbs)
        ) {
          sendTo(ws, { type: 'notice', text: 'หักเหรียญกิจกรรมไม่สำเร็จ กรุณาลองใหม่', tone: 'warning' });
          return;
        }
        if (offer.rewardFashionKey) {
          player.ownedFashionKeys.push(offer.rewardFashionKey);
          const [cat, rawId] = offer.rewardFashionKey.split(':');
          const numId = Number(rawId);
          if (cat === 'costume' && Number.isFinite(numId)) player.fashion.costumeId = numId;
          else if (cat === 'helmet' && Number.isFinite(numId)) player.fashion.helmetId = numId;
          else if (cat === 'mask' && Number.isFinite(numId)) player.fashion.maskId = numId;
          else if (cat === 'wing' && Number.isFinite(numId)) player.fashion.wingId = numId;
          else if (cat === 'mount' && Number.isFinite(numId)) {
            player.fashion.mountId = numId;
            player.mountRank = Math.max(1, player.mountRank ?? 0);
          }
          refreshPlayerVitals(player);
        } else if (offer.rewardItemId) {
          addItemToInventory(player, offer.rewardItemId, offer.rewardQty ?? 1, 0);
        }
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 75, color: '#f59e0b' });
        persistPlayer(player, true);
        sendTo(ws, { type: 'notice', text: `แลกรางวัล "${offer.title}" สำเร็จ!`, tone: 'success' });
        return;
      }

      if (msg.action === 'warp_event') {
        const ev = getAsuraEventById(msg.eventId ?? serverEventRuntime.activeEventId);
        if (!ev) return;
        const destMapId = msg.offerId === 'battle' ? ev.battleMapId : ev.hubMapId;
        const destMap = MAPS[destMapId];
        if (!destMap) return;
        if (session.lastWarpAt && now - session.lastWarpAt < 2500) {
          sendTo(ws, { type: 'notice', text: 'กรุณารอสักครู่ก่อนวาร์ปอีกครั้ง', tone: 'info' });
          return;
        }
        removePlayerFromDungeonRun(player.id);
        player.mapId = destMapId;
        activateServerMapCollision(destMapId);
        const pos = resolveMapPosition(destMapId, destMap.spawnX, destMap.spawnY, 18);
        player.x = pos.x;
        player.y = pos.y;
        player.isMoving = false;
        session.lastWarpAt = now;
        addEffect(destMapId, { kind: 'dash', asuraEffectName: 'cast_buff', x: player.x, y: player.y, radius: 75, color: '#38bdf8' });
        sendTo(ws, { type: 'notice', text: `วาร์ปไปยัง ${destMap.name} (${ev.shortName}) แล้ว`, tone: 'success' });
        return;
      }

      if (msg.action === 'spawn_wave') {
        const ev = getAsuraEventById(msg.eventId ?? serverEventRuntime.activeEventId);
        if (!ev) return;
        if (now - serverEventRuntime.lastWaveSpawnAt < 15_000) {
          const waitSec = Math.ceil((15_000 - (now - serverEventRuntime.lastWaveSpawnAt)) / 1000);
          sendTo(ws, { type: 'notice', text: `กรุณารอ ${waitSec} วินาทีก่อนปล่อยเวฟมอนสเตอร์เทศกาลรอบถัดไป`, tone: 'info' });
          return;
        }
        const waveMapId = MAPS[ev.battleMapId] ? ev.battleMapId : 'southern_fort_plain_field02';
        const waveMap = MAPS[waveMapId];
        const aliveOnMap = countAliveEventMobs(waveMapId);
        if (aliveOnMap >= 16) {
          sendTo(ws, { type: 'notice', text: `มอนสเตอร์กิจกรรมใน ${waveMap.name} ยังเหลืออยู่อีก ${aliveOnMap} ตัว!`, tone: 'info' });
          return;
        }
        serverEventRuntime.activeEventId = ev.id;
        serverEventRuntime.activeWaveMapId = waveMapId;
        serverEventRuntime.waveSpawnedAt = now;
        serverEventRuntime.lastWaveSpawnAt = now;

        const mobPool = (ev.waveMonsterIds && ev.waveMonsterIds.length > 0 ? ev.waveMonsterIds : ['wiki_mon_107']).filter((id) =>
          Boolean(MONSTERS[id]),
        );
        const list = monstersByMap[waveMapId] ?? (monstersByMap[waveMapId] = []);
        const anchorX = player.mapId === waveMapId ? player.x : waveMap.spawnX;
        const anchorY = player.mapId === waveMapId ? player.y : waveMap.spawnY;

        let spawned = 0;
        const totalToSpawn = Math.min(8, 16 - aliveOnMap);
        for (let i = 0; i < totalToSpawn; i += 1) {
          const mId = mobPool[i % mobPool.length] ?? 'wiki_mon_107';
          const mDef = MONSTERS[mId];
          if (!mDef) continue;
          const angle = (Math.PI * 2 * i) / Math.max(1, totalToSpawn);
          const dist = 120 + (i % 3) * 75;
          const pos = resolveMapPosition(waveMapId, anchorX + Math.cos(angle) * dist, anchorY + Math.sin(angle) * dist, mDef.radius);
          const uid = nextUid('evmob');
          eventMobUids.add(uid);
          list.push({
            uid,
            monsterId: mDef.id,
            mapId: waveMapId,
            x: pos.x,
            y: pos.y,
            homeX: pos.x,
            homeY: pos.y,
            vx: 0,
            vy: 0,
            hp: mDef.maxHp,
            maxHp: mDef.maxHp,
            alive: true,
            respawnAt: 0,
            targetPlayerId: null,
            aiState: 'idle',
            windupUntil: 0,
            windupX: pos.x,
            windupY: pos.y,
            windupKind: 'melee',
            lastHitAt: 0,
            koAt: 0,
          });
          spawned += 1;
        }
        if (ev.waveBossMonsterId && MONSTERS[ev.waveBossMonsterId]) {
          const bossDef = MONSTERS[ev.waveBossMonsterId];
          const bPos = resolveMapPosition(waveMapId, anchorX + 180, anchorY - 90, bossDef.radius);
          const bUid = nextUid('evboss');
          eventMobUids.add(bUid);
          list.push({
            uid: bUid,
            monsterId: bossDef.id,
            mapId: waveMapId,
            x: bPos.x,
            y: bPos.y,
            homeX: bPos.x,
            homeY: bPos.y,
            vx: 0,
            vy: 0,
            hp: bossDef.maxHp,
            maxHp: bossDef.maxHp,
            alive: true,
            respawnAt: 0,
            targetPlayerId: null,
            aiState: 'idle',
            windupUntil: 0,
            windupX: bPos.x,
            windupY: bPos.y,
            windupKind: 'melee',
            lastHitAt: 0,
            koAt: 0,
          });
          spawned += 1;
        }
        broadcastChat({
          id: nextUid('chat'),
          channel: 'world',
          sender: 'กองทัพเทศกาล',
          text: `[${ev.shortName}] กองทัพมอนสเตอร์เทศกาล (${spawned} ตัว) บุก ${waveMap.name} แล้ว!`,
          timestamp: now,
        });
        sendTo(ws, { type: 'notice', text: `ปล่อยเวฟ ${ev.shortName} จำนวน ${spawned} ตัว ณ ${waveMap.name} สำเร็จ!`, tone: 'success' });
        return;
      }

      if (msg.action === 'matchcard_start') {
        if (evState.matchCardPlaysToday >= 5) {
          sendTo(ws, { type: 'notice', text: 'เล่นเกมจับคู่การ์ดมหัศจรรย์ครบ 5 รอบวันนี้แล้ว (รีเซ็ตวันพรุ่งนี้)', tone: 'warning' });
          return;
        }
        matchCardSessions.set(player.id, { startedAt: now, eventId: msg.eventId ?? 'event_matchcard' });
        return;
      }

      if (msg.action === 'matchcard_complete') {
        const mcSess = matchCardSessions.get(player.id);
        if (!mcSess || now - mcSess.startedAt < 1800) {
          sendTo(ws, { type: 'notice', text: 'กรุณาเริ่มและจับคู่การ์ดให้ครบทุกคู่ก่อนรับรางวัล', tone: 'warning' });
          return;
        }
        if (evState.matchCardPlaysToday >= 5) {
          sendTo(ws, { type: 'notice', text: 'ครบโควตาเกมจับคู่การ์ด 5 รอบวันนี้แล้ว', tone: 'info' });
          return;
        }
        const moves = Math.max(6, Math.min(60, Math.floor(msg.moves ?? 14)));
        const coinReward = moves <= 10 ? 15 : moves <= 14 ? 11 : 8;
        const ticketBonus = moves <= 12 ? 1 : 0;
        const itemsToGive: Array<{ itemId: string; qty: number }> = [{ itemId: EVENT_CURRENCY_ITEMS.COIN, qty: coinReward }];
        if (ticketBonus > 0) {
          itemsToGive.push({ itemId: EVENT_CURRENCY_ITEMS.TICKET, qty: ticketBonus });
        }
        if (!canAddItemsToInventory(player, itemsToGive)) {
          sendTo(ws, { type: 'notice', text: 'กระเป๋าเต็ม กรุณาเคลียร์ช่องก่อนรับรางวัลจับคู่การ์ด', tone: 'warning' });
          return;
        }
        matchCardSessions.delete(player.id);
        evState.matchCardPlaysToday += 1;
        evState.matchCardWinsTotal += 1;
        player.gold += 800 + Math.max(0, 20 - moves) * 60;
        for (const it of itemsToGive) {
          addItemToInventory(player, it.itemId, it.qty, 0);
        }
        if (EVENT_TITLES.event_matchcard) {
          if (!player.unlockedTitles) player.unlockedTitles = [];
          if (!player.unlockedTitles.includes(EVENT_TITLES.event_matchcard)) {
            player.unlockedTitles.push(EVENT_TITLES.event_matchcard);
          }
        }
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: `จับคู่การ์ดสำเร็จ (${moves} ครั้ง)! ได้รับ เหรียญกิจกรรม ×${coinReward}${ticketBonus ? ' + ตั๋วแลกรางวัล ×1' : ''} (${evState.matchCardPlaysToday}/5 วันนี้)`,
          tone: 'success',
        });
        return;
      }

      if (msg.action === 'campfire_rest') {
        evState.campfireBuffUntil = now + 10 * 60_000;
        refreshPlayerVitals(player);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        addEffect(player.mapId, { kind: 'buff', asuraEffectName: 'cast_buff', x: player.x, y: player.y, radius: 85, color: '#fb923c' });
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: 'พักผ่อนรอบแคมป์ไฟอสุรา! ฟื้นฟู HP/MP 100% + EXP +10%, ATK/MATK +5%, ฟื้นฟูเร่งด่วน 10 นาที!',
          tone: 'success',
        });
        return;
      }

      if (msg.action === 'basic_stat_reset') {
        if (evState.lastBasicResetDateKey === today) {
          sendTo(ws, { type: 'notice', text: 'ใช้สิทธิ์รีเซ็ตสเตตัสพื้นฐานฟรีประจำวันนี้ไปแล้ว (รีเซ็ตทุกเที่ยงคืน)', tone: 'info' });
          return;
        }
        const clsStarter = CLASSES[player.classId]?.baseStats ?? CLASSES.cadet.baseStats;
        const statKeys: Array<'str' | 'agi' | 'vit' | 'int' | 'dex' | 'luk'> = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
        let refunded = 0;
        for (const k of statKeys) {
          const cur = player.baseStats[k] ?? 5;
          const baseMin = Math.min(cur, clsStarter[k] ?? 5);
          refunded += Math.max(0, cur - baseMin);
          player.baseStats[k] = baseMin;
        }
        if (refunded <= 0) {
          sendTo(ws, { type: 'notice', text: 'ยังไม่มีแต้มสเตตัสพื้นฐานที่อัปไว้ให้รีเซ็ต', tone: 'info' });
          return;
        }
        evState.lastBasicResetDateKey = today;
        player.statPoints += refunded;
        refreshPlayerVitals(player);
        player.hp = player.maxHp;
        player.mp = player.maxMp;
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 80, color: '#22d3ee' });
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: `รีเซ็ตสเตตัสพื้นฐานฟรีสำเร็จ! คืนแต้มอิสระ ${refunded} แต้ม (รวมมี ${player.statPoints} แต้ม)`,
          tone: 'success',
        });
        return;
      }

      if (msg.action === 'random_ride_roll') {
        const coinCost = 20;
        if (countInventoryItem(player, EVENT_CURRENCY_ITEMS.COIN) < coinCost) {
          sendTo(ws, {
            type: 'notice',
            text: `ต้องใช้ เหรียญกิจกรรม ×${coinCost} เพื่อหมุนสุ่มสัตว์ขี่นำโชค (มี ${countInventoryItem(player, EVENT_CURRENCY_ITEMS.COIN)})`,
            tone: 'warning',
          });
          return;
        }
        if (!consumeInventoryItem(player, EVENT_CURRENCY_ITEMS.COIN, coinCost)) return;
        const totalWeight = RANDOM_RIDE_MOUNT_POOL.reduce((acc, m) => acc + m.weight, 0);
        let roll = Math.random() * totalWeight;
        let picked = RANDOM_RIDE_MOUNT_POOL[0];
        for (const m of RANDOM_RIDE_MOUNT_POOL) {
          roll -= m.weight;
          if (roll <= 0) {
            picked = m;
            break;
          }
        }
        const alreadyOwned = player.ownedFashionKeys.includes(picked.fashionKey);
        if (alreadyOwned) {
          addItemToInventory(player, EVENT_CURRENCY_ITEMS.COIN, 10, 0);
          player.gold += 1800;
          persistPlayer(player, true);
          sendTo(ws, {
            type: 'notice',
            text: `สุ่มสัตว์ขี่ได้ "${picked.name}" (มีอยู่แล้ว) — คืนเหรียญกิจกรรม ×10 + 1,800 G!`,
            tone: 'info',
          });
          return;
        }
        player.ownedFashionKeys.push(picked.fashionKey);
        const mountNumId = Number(picked.fashionKey.split(':')[1]);
        if (Number.isFinite(mountNumId)) {
          player.fashion.mountId = mountNumId;
          player.mountRank = Math.max(1, player.mountRank ?? 0);
        }
        refreshPlayerVitals(player);
        addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 90, color: '#fbbf24' });
        persistPlayer(player, true);
        sendTo(ws, {
          type: 'notice',
          text: `ยินดีด้วย! สุ่มได้สัตว์ขี่เทศกาลถาวร "${picked.name}" และสวมใส่ทันที!`,
          tone: 'success',
        });
        return;
      }
      break;
    }
  }
}

function parseGmArgs(raw: string): string[] {
  const tokens: string[] = [];
  const regex = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(raw.trim())) !== null) {
    tokens.push(match[1] ?? match[2] ?? match[3] ?? '');
  }
  return tokens;
}

function findOnlineSession(query: string): ClientSession | undefined {
  const needle = query.trim().toLowerCase();
  if (!needle) return undefined;
  let partial: ClientSession | undefined;
  for (const s of sessions.values()) {
    if (!s.player) continue;
    const pName = s.player.name.trim().toLowerCase();
    if (s.player.id.toLowerCase() === needle || pName === needle) {
      return s;
    }
    if (!partial && pName.includes(needle)) {
      partial = s;
    }
  }
  return partial;
}

function disconnectSessionAsKicked(targetSess: ClientSession, reason: string, closeCode = 4001) {
  if (!targetSess.player) return;
  cancelTradeForPlayer(targetSess.player.id, `${targetSess.player.name} ถูกตัดการเชื่อมต่อ`);
  removePlayerFromParty(targetSess.player);
  persistPlayer(targetSess.player, true);
  sendTo(targetSess.ws, { type: 'kicked', reason });
  targetSess.player = null;
  setTimeout(() => {
    try {
      if (targetSess.ws.readyState === WebSocket.OPEN) {
        targetSess.ws.close(closeCode, reason.slice(0, 100));
      }
    } catch {
      // ignore close error
    }
  }, 80);
}

const GM_HELP_TEXT =
  'คำสั่ง GM: players | inspect <ชื่อ> | goto <ชื่อ> | summon <ชื่อ> | giveplayer <ชื่อ> <itemId> [qty] | givegold <ชื่อ> <จำนวน> | givegems <ชื่อ> <จำนวน> | healplayer <ชื่อ> | setlv <ชื่อ> <1-99> | mute <ชื่อ> [นาที] | unmute <ชื่อ> | kick <ชื่อ> [เหตุผล] | ban <ชื่อ> [เหตุผล] | unban <ชื่อ/Account> | banlist | level <n> | gold <n> | gems <n> | heal | give <itemId> [qty] | spawn <mobId> [n] | warp <mapId> | announce <ข้อความ> | off';

function handleGmCommand(ws: WebSocket, player: PlayerState, rawCommand: string, now: number) {
  if (!player.isGm) {
    sendTo(ws, { type: 'notice', text: 'ไม่มีสิทธิ์ใช้งานคำสั่ง GM', tone: 'warning' });
    return;
  }
  const parts = parseGmArgs(rawCommand);
  const cmd = (parts[0] || '').toLowerCase();
  if (!cmd || cmd === 'help') {
    sendTo(ws, { type: 'notice', text: GM_HELP_TEXT, tone: 'info' });
    return;
  }

  if (cmd === 'off') {
    player.isGm = false;
    persistPlayer(player, true);
    sendTo(ws, { type: 'notice', text: 'ปิดโหมด GM แล้ว', tone: 'info' });
    return;
  }

  if (cmd === 'players' || cmd === 'list') {
    const online = buildGmPlayersOverview();
    const summary = online
      .slice(0, 18)
      .map((p) => `${p.isGm ? '[GM]' : ''}${p.name} (Lv.${p.level} · ${MAPS[p.mapId]?.name ?? p.mapId})`)
      .join(', ');
    sendTo(ws, {
      type: 'notice',
      text: `[GM] ผู้เล่นออนไลน์ทั้งหมด ${online.length} คน: ${summary}${online.length > 18 ? ' ...' : ''}`,
      tone: 'info',
    });
    return;
  }

  if (cmd === 'inspect') {
    const targetQuery = parts[1] || '';
    if (!targetQuery) {
      sendTo(ws, { type: 'notice', text: 'วิธีใช้: inspect <ชื่อผู้เล่น>', tone: 'warning' });
      return;
    }
    const targetSess = findOnlineSession(targetQuery);
    const target = targetSess?.player ?? serverDb.findCharacterByName(targetQuery);
    if (!target) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่น "${targetQuery}"`, tone: 'warning' });
      return;
    }
    const statusLabel = targetSess?.player ? 'ออนไลน์' : 'ออฟไลน์';
    const muteLabel = target.mutedUntil && target.mutedUntil > now ? ' · [ถูกใบ้]' : '';
    sendTo(ws, {
      type: 'notice',
      text: `[GM Inspect] ${target.name} (${statusLabel}${muteLabel}) · Lv.${target.level} ${CLASSES[target.classId]?.name ?? target.classId} · แมพ ${MAPS[target.mapId]?.name ?? target.mapId} · ทอง ${target.gold.toLocaleString()} G · โซล ${(target.cashGems ?? 0).toLocaleString()} · Acc:${target.accountKey ?? 'default'}`,
      tone: 'info',
    });
    return;
  }

  if (cmd === 'goto') {
    const targetSess = findOnlineSession(parts[1] || '');
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${parts[1] || ''}"`, tone: 'warning' });
      return;
    }
    const tp = targetSess.player;
    player.mapId = tp.mapId;
    activateServerMapCollision(tp.mapId);
    const pos = resolveMapPosition(tp.mapId, tp.x + 28, tp.y + 18, 18);
    player.x = pos.x;
    player.y = pos.y;
    player.isMoving = false;
    persistPlayer(player, false);
    sendTo(ws, {
      type: 'notice',
      text: `[GM] วาร์ปไปหา ${tp.name} ที่ ${MAPS[tp.mapId]?.name ?? tp.mapId} สำเร็จ`,
      tone: 'success',
    });
    return;
  }

  if (cmd === 'summon' || cmd === 'bring') {
    const targetSess = findOnlineSession(parts[1] || '');
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${parts[1] || ''}"`, tone: 'warning' });
      return;
    }
    const tp = targetSess.player;
    if (tp.id === player.id) return;
    tp.mapId = player.mapId;
    activateServerMapCollision(player.mapId);
    const pos = resolveMapPosition(player.mapId, player.x + 28, player.y + 18, 18);
    tp.x = pos.x;
    tp.y = pos.y;
    tp.isMoving = false;
    targetSess.lastWarpAt = now;
    persistPlayer(tp, false);
    sendTo(targetSess.ws, {
      type: 'notice',
      text: `[GM] คุณถูกเชิญตัวมาหา [GM] ${player.name} ที่ ${MAPS[player.mapId]?.name ?? player.mapId}`,
      tone: 'info',
    });
    sendTo(ws, { type: 'notice', text: `[GM] ดึงตัว ${tp.name} มาที่ตำแหน่งของคุณแล้ว`, tone: 'success' });
    return;
  }

  if (cmd === 'giveplayer' || cmd === 'senditem') {
    const targetQuery = parts[1] || '';
    const itemId = parts[2] || 'stone_upgrade';
    const qty = Math.max(1, Math.min(99, Math.floor(Number(parts[3]) || 1)));
    const targetSess = findOnlineSession(targetQuery);
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${targetQuery}"`, tone: 'warning' });
      return;
    }
    if (!addItemToInventory(targetSess.player, itemId, qty, 0)) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบไอเทม ${itemId} หรือกระเป๋าของ ${targetSess.player.name} เต็ม`, tone: 'warning' });
      return;
    }
    const def = getItemDef(itemId);
    persistPlayer(targetSess.player, true);
    sendTo(targetSess.ws, {
      type: 'notice',
      text: `[GM] คุณได้รับไอเทม ${def?.name ?? itemId} ×${qty} จาก GM`,
      tone: 'success',
    });
    sendTo(ws, {
      type: 'notice',
      text: `[GM] มอบไอเทม ${def?.name ?? itemId} ×${qty} ให้ ${targetSess.player.name} สำเร็จ`,
      tone: 'success',
    });
    return;
  }

  if (cmd === 'givegold') {
    const targetQuery = parts[1] || '';
    const amt = Math.max(1, Math.min(100_000_000, Math.floor(Number(parts[2]) || 10000)));
    const targetSess = findOnlineSession(targetQuery);
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${targetQuery}"`, tone: 'warning' });
      return;
    }
    targetSess.player.gold += amt;
    persistPlayer(targetSess.player, true);
    sendTo(targetSess.ws, { type: 'notice', text: `[GM] คุณได้รับเงิน +${amt.toLocaleString()} G จาก GM`, tone: 'success' });
    sendTo(ws, { type: 'notice', text: `[GM] มอบเงิน +${amt.toLocaleString()} G ให้ ${targetSess.player.name} แล้ว`, tone: 'success' });
    return;
  }

  if (cmd === 'givegems') {
    const targetQuery = parts[1] || '';
    const amt = Math.max(1, Math.min(1_000_000, Math.floor(Number(parts[2]) || 500)));
    const targetSess = findOnlineSession(targetQuery);
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${targetQuery}"`, tone: 'warning' });
      return;
    }
    targetSess.player.cashGems = (targetSess.player.cashGems ?? 0) + amt;
    persistPlayer(targetSess.player, true);
    sendTo(targetSess.ws, { type: 'notice', text: `[GM] คุณได้รับโซลอสุรา +${amt.toLocaleString()} โซล จาก GM`, tone: 'success' });
    sendTo(ws, { type: 'notice', text: `[GM] มอบโซลอสุรา +${amt.toLocaleString()} โซล ให้ ${targetSess.player.name} แล้ว`, tone: 'success' });
    return;
  }

  if (cmd === 'healplayer') {
    const targetSess = findOnlineSession(parts[1] || '');
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${parts[1] || ''}"`, tone: 'warning' });
      return;
    }
    const tp = targetSess.player;
    refreshPlayerVitals(tp);
    tp.hp = tp.maxHp;
    tp.mp = tp.maxMp;
    addEffect(tp.mapId, { kind: 'heal', asuraEffectName: 'heal', x: tp.x, y: tp.y, radius: 85, color: '#60a5fa' });
    sendTo(targetSess.ws, { type: 'notice', text: '[GM] GM ฟื้นฟู HP/MP ให้คุณเต็ม 100%!', tone: 'success' });
    sendTo(ws, { type: 'notice', text: `[GM] ฟื้นฟู HP/MP ให้ ${tp.name} แล้ว`, tone: 'success' });
    return;
  }

  if (cmd === 'setlv') {
    const targetQuery = parts[1] || '';
    const lv = Math.max(1, Math.min(99, Math.floor(Number(parts[2]) || 99)));
    const targetSess = findOnlineSession(targetQuery);
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${targetQuery}"`, tone: 'warning' });
      return;
    }
    const tp = targetSess.player;
    const diff = Math.max(0, lv - tp.level);
    tp.level = lv;
    tp.exp = 0;
    tp.expToNext = expRequiredForLevel(lv);
    tp.statPoints += diff * 5;
    tp.skillPoints = (tp.skillPoints ?? 0) + diff;
    refreshPlayerVitals(tp);
    tp.hp = tp.maxHp;
    tp.mp = tp.maxMp;
    persistPlayer(tp, true);
    addEffect(tp.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: tp.x, y: tp.y, radius: 95, color: '#fbbf24' });
    sendTo(targetSess.ws, { type: 'notice', text: `[GM] GM ปรับเลเวลของคุณเป็น Lv.${lv} แล้ว`, tone: 'success' });
    sendTo(ws, { type: 'notice', text: `[GM] ปรับเลเวล ${tp.name} เป็น Lv.${lv} แล้ว`, tone: 'success' });
    return;
  }

  if (cmd === 'mute') {
    const targetQuery = parts[1] || '';
    const mins = Math.max(1, Math.min(1440, Math.floor(Number(parts[2]) || 10)));
    const targetSess = findOnlineSession(targetQuery);
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${targetQuery}"`, tone: 'warning' });
      return;
    }
    if (targetSess.player.id === player.id) {
      sendTo(ws, { type: 'notice', text: '[GM] ไม่สามารถปิดแชทตัวเองได้', tone: 'warning' });
      return;
    }
    targetSess.player.mutedUntil = now + mins * 60_000;
    persistPlayer(targetSess.player, true);
    sendTo(targetSess.ws, {
      type: 'notice',
      text: `[GM] คุณถูกปิดแชทเป็นเวลา ${mins} นาที โดย [GM] ${player.name}`,
      tone: 'warning',
    });
    sendTo(ws, {
      type: 'notice',
      text: `[GM] ปิดแชท ${targetSess.player.name} นาน ${mins} นาทีแล้ว`,
      tone: 'success',
    });
    return;
  }

  if (cmd === 'unmute') {
    const targetSess = findOnlineSession(parts[1] || '');
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${parts[1] || ''}"`, tone: 'warning' });
      return;
    }
    targetSess.player.mutedUntil = 0;
    persistPlayer(targetSess.player, true);
    sendTo(targetSess.ws, { type: 'notice', text: '[GM] GM ปลดการปิดแชทให้คุณแล้ว', tone: 'success' });
    sendTo(ws, { type: 'notice', text: `[GM] ปลดแชทให้ ${targetSess.player.name} แล้ว`, tone: 'success' });
    return;
  }

  if (cmd === 'kick') {
    const targetQuery = parts[1] || '';
    const reason = parts.slice(2).join(' ') || 'ถูก GM เตะออกจากเซิร์ฟเวอร์';
    const targetSess = findOnlineSession(targetQuery);
    if (!targetSess?.player) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบผู้เล่นออนไลน์ "${targetQuery}"`, tone: 'warning' });
      return;
    }
    if (targetSess.player.id === player.id) {
      sendTo(ws, { type: 'notice', text: '[GM] ไม่สามารถเตะตัวเองได้', tone: 'warning' });
      return;
    }
    const targetName = targetSess.player.name;
    disconnectSessionAsKicked(targetSess, reason, 4001);
    broadcastChat({
      id: nextUid('chat'),
      channel: 'system',
      sender: 'ระบบ',
      text: `[GM] ${targetName} ถูกตัดการเชื่อมต่อ (${reason})`,
      timestamp: now,
    });
    sendTo(ws, { type: 'notice', text: `[GM] เตะ ${targetName} ออกจากเซิร์ฟเวอร์แล้ว`, tone: 'success' });
    return;
  }

  if (cmd === 'ban') {
    const targetQuery = parts[1] || '';
    const reason = parts.slice(2).join(' ') || 'ละเมิดกฎเซิร์ฟเวอร์';
    if (!targetQuery) {
      sendTo(ws, { type: 'notice', text: 'วิธีใช้: ban <ชื่อผู้เล่น> [เหตุผล]', tone: 'warning' });
      return;
    }
    const targetSess = findOnlineSession(targetQuery);
    const targetRecord = targetSess?.player ?? serverDb.findCharacterByName(targetQuery);
    if (!targetRecord) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบตัวละคร "${targetQuery}"`, tone: 'warning' });
      return;
    }
    if (targetRecord.id === player.id || (targetRecord.accountKey && targetRecord.accountKey === player.accountKey && targetRecord.isGm)) {
      sendTo(ws, { type: 'notice', text: '[GM] ไม่สามารถแบนตัวเองได้', tone: 'warning' });
      return;
    }
    const banRec = serverDb.banAccount(targetRecord.accountKey || 'default', targetRecord.name, reason, player.name, true);
    for (const s of sessions.values()) {
      if (!s.player) continue;
      const matchesAcc =
        banRec.accountKey && !banRec.accountKey.startsWith('name:') && s.player.accountKey === banRec.accountKey;
      const matchesName = s.player.name.trim().toLowerCase() === banRec.playerName.trim().toLowerCase();
      if (matchesAcc || matchesName) {
        disconnectSessionAsKicked(s, `บัญชีของคุณถูกแบน: ${banRec.reason}`, 4003);
      }
    }
    broadcastChat({
      id: nextUid('chat'),
      channel: 'system',
      sender: 'ระบบ',
      text: `[GM] ${banRec.playerName} ถูกแบนจากเซิร์ฟเวอร์ (${banRec.reason})`,
      timestamp: now,
    });
    sendTo(ws, { type: 'notice', text: `[GM] แบน ${banRec.playerName} (${banRec.accountKey}) ถาวรแล้ว`, tone: 'success' });
    return;
  }

  if (cmd === 'unban') {
    const query = parts.slice(1).join(' ').trim();
    if (!query) {
      sendTo(ws, { type: 'notice', text: 'วิธีใช้: unban <ชื่อผู้เล่น หรือ accountKey>', tone: 'warning' });
      return;
    }
    const removed = serverDb.unbanAccount(query, true);
    if (!removed) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบรายชื่อที่ถูกแบนตรงกับ "${query}"`, tone: 'warning' });
      return;
    }
    sendTo(ws, { type: 'notice', text: `[GM] ปลดแบน ${removed.playerName} (${removed.accountKey}) เรียบร้อยแล้ว`, tone: 'success' });
    return;
  }

  if (cmd === 'banlist') {
    const bans = serverDb.listBans();
    if (bans.length === 0) {
      sendTo(ws, { type: 'notice', text: '[GM] ขณะนี้ไม่มีบัญชีที่ถูกแบน', tone: 'info' });
      return;
    }
    const summary = bans
      .slice(0, 12)
      .map((b) => `${b.playerName} (${b.reason})`)
      .join(' | ');
    sendTo(ws, { type: 'notice', text: `[GM รายชื่อแบน ${bans.length} บัญชี]: ${summary}`, tone: 'info' });
    return;
  }

  if (cmd === 'level' || cmd === 'lv') {
    const lv = Math.max(1, Math.min(99, Math.floor(Number(parts[1]) || 99)));
    const diff = Math.max(0, lv - player.level);
    player.level = lv;
    player.exp = 0;
    player.expToNext = expRequiredForLevel(lv);
    player.statPoints += diff * 5;
    player.skillPoints = (player.skillPoints ?? 0) + diff;
    refreshPlayerVitals(player);
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    addEffect(player.mapId, { kind: 'level_up', asuraEffectName: 'cleric_m_god_decree', x: player.x, y: player.y, radius: 95, color: '#fbbf24' });
    sendTo(ws, { type: 'notice', text: `[GM] ปรับเลเวลเป็น Lv.${lv} แล้ว`, tone: 'success' });
  } else if (cmd === 'gold') {
    const amt = Math.max(0, Math.floor(Number(parts[1]) || 100000));
    player.gold += amt;
    sendTo(ws, { type: 'notice', text: `[GM] เพิ่มเงิน +${amt.toLocaleString()} G`, tone: 'success' });
  } else if (cmd === 'gems') {
    const amt = Math.max(0, Math.floor(Number(parts[1]) || 500));
    player.cashGems = (player.cashGems ?? 0) + amt;
    sendTo(ws, { type: 'notice', text: `[GM] เพิ่มโซลอสุรา +${amt.toLocaleString()} โซล`, tone: 'success' });
  } else if (cmd === 'heal') {
    refreshPlayerVitals(player);
    player.hp = player.maxHp;
    player.mp = player.maxMp;
    addEffect(player.mapId, { kind: 'heal', asuraEffectName: 'heal', x: player.x, y: player.y, radius: 85, color: '#60a5fa' });
    sendTo(ws, { type: 'notice', text: '[GM] ฟื้นฟู HP/MP เต็ม 100%', tone: 'success' });
  } else if (cmd === 'give') {
    const itemId = parts[1] || 'stone_upgrade';
    const qty = Math.max(1, Math.min(99, Math.floor(Number(parts[2]) || 1)));
    if (addItemToInventory(player, itemId, qty, 0)) {
      const def = getItemDef(itemId);
      sendTo(ws, { type: 'notice', text: `[GM] เสกไอเทม ${def?.name ?? itemId} ×${qty} สำเร็จ`, tone: 'success' });
    } else {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบไอเทม ${itemId} หรือกระเป๋าเต็ม`, tone: 'warning' });
    }
  } else if (cmd === 'spawn') {
    const mobId = parts[1] || 'slime';
    const count = Math.max(1, Math.min(10, Math.floor(Number(parts[2]) || 1)));
    const mDef = MONSTERS[mobId];
    if (!mDef) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบมอนสเตอร์รหัส ${mobId}`, tone: 'warning' });
      return;
    }
    for (let i = 0; i < count; i += 1) {
      const pos = resolveMapPosition(player.mapId, player.x + (i - 1) * 48, player.y + 72, mDef.radius);
      monstersByMap[player.mapId].push({
        uid: nextUid('mob'),
        monsterId: mDef.id,
        mapId: player.mapId,
        x: pos.x,
        y: pos.y,
        homeX: pos.x,
        homeY: pos.y,
        vx: 0,
        vy: 0,
        hp: mDef.maxHp,
        maxHp: mDef.maxHp,
        alive: true,
        respawnAt: 0,
        targetPlayerId: null,
        aiState: 'idle',
        windupUntil: 0,
        windupX: pos.x,
        windupY: pos.y,
        windupKind: 'melee',
        lastHitAt: 0,
        koAt: 0,
      });
    }
    sendTo(ws, { type: 'notice', text: `[GM] เสก ${mDef.name} ×${count} สำเร็จ`, tone: 'success' });
  } else if (cmd === 'warp') {
    const mapId = parts[1] as MapId;
    const mapDef = MAPS[mapId];
    if (!mapDef) {
      sendTo(ws, { type: 'notice', text: `[GM] ไม่พบแผนที่ ${mapId}`, tone: 'warning' });
      return;
    }
    removePlayerFromDungeonRun(player.id);
    player.mapId = mapId;
    player.x = mapDef.spawnX;
    player.y = mapDef.spawnY;
    sendTo(ws, { type: 'notice', text: `[GM] วาร์ปไปยัง ${mapDef.name} สำเร็จ`, tone: 'success' });
  } else if (cmd === 'announce') {
    const text = parts.slice(1).join(' ');
    if (text) {
      broadcastChat({
        id: nextUid('chat'),
        channel: 'world',
        sender: '[ประกาศ GM]',
        text,
        timestamp: now,
      });
    }
  } else {
    sendTo(ws, { type: 'notice', text: GM_HELP_TEXT, tone: 'info' });
  }
  persistPlayer(player, false);
}

function applyStatusEffectToMob(mob: MonsterEntity, skill: SkillDef, sourcePlayerId: string, now: number) {
  const st = skill.applyStatus;
  if (!st) return;
  if (Math.random() > st.chance) return;
  if (!mob.statusEffects) mob.statusEffects = [];
  const labelMap: Record<string, string> = {
    stun: 'มึนงง!',
    freeze: 'แช่แข็ง!',
    poison: 'ติดพิษ!',
    bleed: 'เลือดออก!',
    burn: 'เผาไหม้!',
    slow: 'ช้าลง!',
    curse_mark: 'คำสาปอาทรัม!',
  };
  if (st.kind === 'curse_mark') {
    const existingCount = mob.statusEffects.filter((e) => e.kind === 'curse_mark' && e.until > now).length;
    if (existingCount >= 3) {
      const oldest = mob.statusEffects.find((e) => e.kind === 'curse_mark');
      if (oldest) oldest.until = now + st.durationMs;
    } else {
      mob.statusEffects.push({
        kind: 'curse_mark',
        until: now + st.durationMs,
        potency: st.potency ?? 0.45,
        sourcePlayerId,
      });
    }
  } else {
    mob.statusEffects = mob.statusEffects.filter((e) => e.kind !== st.kind);
    mob.statusEffects.push({
      kind: st.kind,
      until: now + st.durationMs,
      potency: st.potency ?? 0.3,
      sourcePlayerId,
      nextTickAt: now + 1000,
    });
  }
  addFloatingText(mob.mapId, {
    x: mob.x + (Math.random() - 0.5) * 14,
    y: mob.y - 44,
    text: labelMap[st.kind] ?? st.kind,
    tone: st.kind === 'curse_mark' ? 'magic' : st.kind === 'stun' || st.kind === 'freeze' ? 'crit' : 'normal',
  });
}

function executeResolvedSkill(
  ws: WebSocket,
  session: ClientSession,
  player: PlayerState,
  skillId: string,
  targetX: number,
  targetY: number,
  targetMonsterUid: string | undefined,
  now: number,
) {
  const cls = CLASSES[player.classId];
  const baseSkill = findJobSkillById(player.classId, skillId);
  if (!baseSkill) return;

  const skillLv = Math.max(1, getEffectiveSkillLevel(player.classId, baseSkill.id, player.skillLevels));
  const eff = getSkillEffectiveStats(baseSkill, skillLv);
  const skill: SkillDef = {
    ...baseSkill,
    multiplier: eff.multiplier,
    mpCost: eff.mpCost,
    cooldownMs: eff.cooldownMs,
  };

  if (now < (player.skillCooldowns[skill.id] ?? 0)) return;
  if (player.mp < skill.mpCost) {
    sendTo(ws, { type: 'notice', text: 'MP ไม่เพียงพอสำหรับใช้สกิลนี้', tone: 'warning' });
    return;
  }

  let skillAmmoBonus = 0;
  const usesWeaponAmmo =
    (skill.kind === 'damage' || skill.kind === 'dash') &&
    !skill.isMagic &&
    skill.vfxStyle !== 'rock_throw' &&
    skill.vfxStyle !== 'coin_toss';
  if (usesWeaponAmmo) {
    const reqAmmoKind = getRequiredAmmoKind(player.equipped.weapon?.itemId);
    if (reqAmmoKind) {
      skillAmmoBonus = getEquippedAmmoAtkBonus(player);
      const ammoSpend = skill.aoeRadius > 100 ? 2 : 1;
      if (!ensureAndConsumeAmmo(ws, player, reqAmmoKind, ammoSpend)) {
        return;
      }
    }
  }

  player.mp -= skill.mpCost;
  player.skillCooldowns[skill.id] = now + skill.cooldownMs;
  session.lastSwingAt = now;
  player.lastCastAt = now;
  session.lastAttackVfx = skill.vfxStyle;

  const derived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    player.classId,
    player.buffUntil > now ? (player.activeBuffProfile ?? true) : false,
    player.collectedSpirits,
    player.race,
    player.fashion,
    player.activePet,
    player.mountRank ?? 0,
    player.skillLevels,
    player.c3UnlockedJobs,
    getActiveEventBuffForPlayer(player, serverEventRuntime.activeEventId, now),
  );
  const effectiveAttackElement = getEffectiveAttackElement(player);

  let bloodSacrificeBonus = 1;
  if (skill.specialMechanic === 'blood_sacrifice' && player.hp > player.maxHp * 0.15) {
    const sac = Math.max(10, Math.round(player.hp * 0.12));
    player.hp = Math.max(1, player.hp - sac);
    bloodSacrificeBonus = 1.25;
    addFloatingText(player.mapId, { x: player.x, y: player.y - 42, text: `สังเวย -${sac} HP`, tone: 'player_hurt' });
  }

  if (skill.specialMechanic === 'stealth') {
    for (const mob of monstersByMap[player.mapId]) {
      if (!isMobVisibleToPlayer(mob, player)) continue;
      if (mob.targetPlayerId === player.id) {
        mob.targetPlayerId = null;
        mob.aiState = 'idle';
      }
    }
  }

  if (skill.specialMechanic === 'time_stop_invuln') {
    player.invulnUntil = now + (skill.durationMs ?? 3500);
    const freezeRadius = Math.max(180, skill.aoeRadius);
    for (const mob of monstersByMap[player.mapId]) {
      if (!mob.alive || !isMobVisibleToPlayer(mob, player)) continue;
      if (Math.hypot(mob.x - player.x, mob.y - player.y) <= freezeRadius) {
        applyStatusEffectToMob(mob, skill, player.id, now);
      }
    }
  }

  if (skill.kind === 'buff') {
    const durationMs = skill.durationMs ?? 18000;
    const profile = skill.buffProfile ?? 'rally';
    player.buffUntil = now + durationMs;
    player.activeBuffProfile = profile;
    refreshPlayerVitals(player);

    const isPartyBuff =
      skill.aoeRadius >= 150 &&
      (profile === 'rally' ||
        profile === 'elemental_field' ||
        profile === 'fountain' ||
        profile === 'guard' ||
        profile === 'holy_ward');

    if (isPartyBuff) {
      const mapPeers = getPlayersOnMap(player.mapId);
      const buffRadius = Math.max(190, skill.aoeRadius);
      for (const peer of mapPeers) {
        if (!peer.player || peer.player.hp <= 0) continue;
        if (Math.hypot(peer.player.x - player.x, peer.player.y - player.y) <= buffRadius) {
          peer.player.buffUntil = now + durationMs;
          peer.player.activeBuffProfile = profile;
          refreshPlayerVitals(peer.player);

          if (profile === 'fountain') {
            const hpGain = Math.max(25, Math.round(peer.player.maxHp * 0.22));
            const mpGain = Math.max(20, Math.round(peer.player.maxMp * 0.32));
            peer.player.hp = Math.min(peer.player.maxHp, peer.player.hp + hpGain);
            peer.player.mp = Math.min(peer.player.maxMp, peer.player.mp + mpGain);
            addFloatingText(player.mapId, { x: peer.player.x, y: peer.player.y - 36, text: `+${hpGain} HP +${mpGain} MP`, tone: 'heal' });
          } else if (skill.id === 'centurion_spirit_8950' && peer.player.id === player.id) {
            peer.player.hp = peer.player.maxHp;
            peer.player.mp = peer.player.maxMp;
            addFloatingText(player.mapId, { x: peer.player.x, y: peer.player.y - 36, text: `${skill.name}! (ฟื้นเต็ม)`, tone: 'heal' });
          } else {
            addFloatingText(player.mapId, { x: peer.player.x, y: peer.player.y - 34, text: getBuffProfileLabel(profile), tone: 'heal' });
          }
        }
      }
    } else {
      const healAmt =
        skill.multiplier > 0 && skill.specialMechanic !== 'time_stop_invuln'
          ? Math.round(derived.maxHp * Math.min(0.45, Math.max(0.1, skill.multiplier)))
          : 0;
      if (healAmt > 0) {
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
      }
      addFloatingText(player.mapId, {
        x: player.x,
        y: player.y - 34,
        text: `${skill.name}! (${getBuffProfileLabel(profile)})`,
        tone: 'heal',
      });
    }

    if (skill.id === 'berserker_spirit_8250' && skill.aoeRadius > 0) {
      for (const mob of monstersByMap[player.mapId]) {
        if (!isMobVisibleToPlayer(mob, player)) continue;
        const mDef = MONSTERS[mob.monsterId];
        if (!mDef) continue;
        if (Math.hypot(mob.x - player.x, mob.y - player.y) <= skill.aoeRadius + (mDef.radius ?? 20)) {
          const burstDmg = Math.max(15, Math.round(derived.atk * 1.15));
          const dealt = recordDamageAndCheckBossPhase(mob, mDef, player, burstDmg, now);
          addFloatingText(player.mapId, { x: mob.x, y: mob.y - 24, text: `-${dealt}`, tone: 'crit' });
          if (mob.hp <= 0) handleMonsterDeath(mob, player, now);
        }
      }
      applyPvpAndSiegeHit(player, derived.atk * 1.15, skill.aoeRadius, player.x, player.y, false, now);
    }

    addEffect(player.mapId, {
      kind: 'buff',
      vfxStyle: skill.vfxStyle ?? 'buff_rally',
      asuraEffectName: skill.asuraEffectName,
      skillName: skill.name,
      x: player.x,
      y: player.y,
      radius: Math.max(82, skill.aoeRadius),
      color: skill.color,
    });
    return;
  }

  if (skill.kind === 'heal') {
    const healAmt = Math.round((derived.matk * 1.45 + player.level * 14) * skill.multiplier);
    const healRadius = Math.max(150, skill.aoeRadius);
    const mapPeers = getPlayersOnMap(player.mapId);
    for (const peer of mapPeers) {
      if (!peer.player) continue;
      if (Math.hypot(peer.player.x - player.x, peer.player.y - player.y) <= healRadius) {
        if (peer.player.hp <= 0) {
          if (skill.specialMechanic === 'revive_ally') {
            peer.player.hp = Math.max(1, Math.round(peer.player.maxHp * 0.45));
            peer.player.mp = Math.max(peer.player.mp, Math.round(peer.player.maxMp * 0.35));
            addFloatingText(player.mapId, { x: peer.player.x, y: peer.player.y - 38, text: `คืนชีพ! +${peer.player.hp} HP`, tone: 'heal' });
          }
          continue;
        }
        peer.player.hp = Math.min(peer.player.maxHp, peer.player.hp + healAmt);
        addFloatingText(player.mapId, { x: peer.player.x, y: peer.player.y - 34, text: `+${healAmt}`, tone: 'heal' });
      }
    }
    addEffect(player.mapId, {
      kind: 'heal',
      vfxStyle: skill.vfxStyle ?? 'heal_light',
      asuraEffectName: skill.asuraEffectName,
      skillName: skill.name,
      x: player.x,
      y: player.y,
      radius: healRadius,
      color: skill.color,
    });
    return;
  }

  const wasStealthed = player.buffUntil > now && player.activeBuffProfile === 'stealth';
  const ambushMult = wasStealthed ? 1.35 : 1;

  if (skill.kind === 'dash') {
    const dx = targetX - player.x;
    const dy = targetY - player.y;
    const len = Math.hypot(dx, dy) || 1;
    const dashRange = Math.max(120, skill.range || 160);
    const steps = Math.max(4, Math.ceil(dashRange / 20));
    let curX = player.x;
    let curY = player.y;
    for (let s = 1; s <= steps; s += 1) {
      const stepPos = resolveMapPosition(
        player.mapId,
        curX + (dx / len) * (dashRange / steps),
        curY + (dy / len) * (dashRange / steps),
        18,
        curX,
        curY,
      );
      if (Math.hypot(stepPos.x - curX, stepPos.y - curY) < 2) break;
      curX = stepPos.x;
      curY = stepPos.y;
    }
    const resolved = { x: curX, y: curY };
    addEffect(player.mapId, {
      kind: 'dash',
      vfxStyle: skill.vfxStyle ?? 'dash_strike',
      asuraEffectName: skill.asuraEffectName,
      skillName: skill.name,
      dirX: dx / len,
      dirY: dy / len,
      x: player.x,
      y: player.y,
      targetX: resolved.x,
      targetY: resolved.y,
      radius: Math.max(70, skill.aoeRadius),
      color: skill.color,
    });
    player.x = resolved.x;
    player.y = resolved.y;
    player.dirX = dx / len;
    player.dirY = dy / len;
    if (wasStealthed) {
      player.buffUntil = 0;
      player.activeBuffProfile = null;
      refreshPlayerVitals(player);
    } else if (player.buffUntil <= now && skill.buffProfile) {
      player.buffUntil = now + (skill.durationMs ?? 7000);
      player.activeBuffProfile = skill.buffProfile;
      refreshPlayerVitals(player);
    }
    const dashRadius = Math.max(85, skill.aoeRadius);
    const dashElement = skill.element ?? inferSkillElement(skill.name, effectiveAttackElement);
    for (const mob of monstersByMap[player.mapId]) {
      if (!isMobVisibleToPlayer(mob, player)) continue;
      const mDef = MONSTERS[mob.monsterId];
      if (!mDef) continue;
      if (Math.hypot(mob.x - resolved.x, mob.y - resolved.y) <= dashRadius + (mDef.radius ?? 20)) {
        const effTargetDef = skill.specialMechanic === 'armor_pierce' ? Math.round(mDef.def * 0.45) : mDef.def;
        const res = calculateDamage({
          atkPower: skill.isMagic ? derived.matk : derived.atk + skillAmmoBonus,
          targetDef: effTargetDef,
          attackerHit: derived.hit + 24,
          targetFlee: mDef.flee,
          critChance: wasStealthed ? 1 : derived.critChance + 0.12,
          critMultiplier: derived.critMultiplier,
          skillMultiplier: Math.max(1.2, skill.multiplier) * ambushMult,
          isMagic: skill.isMagic,
          attackerElement: dashElement,
          targetElement: mDef.element,
        });
        if (!res.isMiss) {
          if (res.elementRelation === 'heal') {
            const healed = Math.min(mob.maxHp - mob.hp, res.healTargetAmount);
            mob.hp = Math.min(mob.maxHp, mob.hp + res.healTargetAmount);
            mob.lastHitAt = now;
            mob.targetPlayerId = player.id;
            addFloatingText(player.mapId, {
              x: mob.x,
              y: mob.y - 30,
              text: `+${healed || res.healTargetAmount} (ธาตุเดียวกัน!)`,
              tone: 'elem_heal',
            });
          } else {
            const dealt = recordDamageAndCheckBossPhase(mob, mDef, player, res.damage, now);
            const elemTag = res.elementRelation === 'weak' ? ' แพ้ธาตุ!' : res.elementRelation === 'resist' ? ' ต้านธาตุ' : '';
            const tone = res.isCrit
              ? 'crit'
              : res.elementRelation === 'weak'
                ? 'elem_weak'
                : res.elementRelation === 'resist'
                  ? 'elem_resist'
                  : 'normal';
            addFloatingText(player.mapId, {
              x: mob.x,
              y: mob.y - 30,
              text: `${dealt}${res.isCrit ? '!' : ''}${elemTag}`,
              tone,
            });
            applyStatusEffectToMob(mob, skill, player.id, now);
            if (mob.hp <= 0) handleMonsterDeath(mob, player, now);
          }
        }
      }
    }
    applyPvpAndSiegeHit(
      player,
      (skill.isMagic ? derived.matk : derived.atk) * Math.max(1.2, skill.multiplier) * ambushMult,
      dashRadius,
      resolved.x,
      resolved.y,
      skill.isMagic,
      now,
    );
    return;
  }

  let castX = targetX;
  let castY = targetY;
  const effectiveRange = Math.max(80, skill.range);
  const distToTarget = Math.hypot(castX - player.x, castY - player.y);
  if (skill.range <= 0) {
    castX = player.x;
    castY = player.y;
  } else if (distToTarget > effectiveRange) {
    const ratio = effectiveRange / distToTarget;
    castX = player.x + (castX - player.x) * ratio;
    castY = player.y + (castY - player.y) * ratio;
  }
  if (!skill.isMagic && skill.range <= 165 && skill.aoeRadius >= 110) {
    castX = player.x;
    castY = player.y;
  }

  const resolvedStyle: SkillVfxStyle =
    skill.vfxStyle ?? (skill.isSpiritSkill ? 'spirit_nova' : skill.isMagic ? 'fire_pillar' : 'slash');
  const isProjectileSkill =
    resolvedStyle === 'arrow_shot' ||
    resolvedStyle === 'bullet_shot' ||
    resolvedStyle === 'magic_arrow' ||
    resolvedStyle === 'magic_bolt' ||
    resolvedStyle === 'rock_throw' ||
    resolvedStyle === 'coin_toss';

  const fxKind: CombatEffectEvent['kind'] = isProjectileSkill
    ? 'projectile'
    : skill.isSpiritSkill
      ? 'holy_nova'
      : skill.isMagic
        ? 'firestorm'
        : cls.attackRange >= 180
          ? 'arrow_rain'
          : 'slash';

  addEffect(player.mapId, {
    kind: fxKind,
    vfxStyle: resolvedStyle,
    asuraEffectName: skill.asuraEffectName,
    hitCount: skill.hitCount,
    dirX: castX - player.x,
    dirY: castY - player.y,
    skillName: skill.name,
    x: isProjectileSkill ? player.x : castX,
    y: isProjectileSkill ? player.y - 12 : castY,
    targetX: castX,
    targetY: isProjectileSkill ? castY - 12 : castY,
    radius: Math.max(70, skill.aoeRadius),
    color: skill.color,
  });

  const skillElement = skill.element ?? inferSkillElement(skill.name, effectiveAttackElement);
  const mobs = monstersByMap[player.mapId];
  const targets: MonsterEntity[] = [];

  if (skill.aoeRadius <= 75) {
    let picked: MonsterEntity | undefined;
    if (targetMonsterUid) {
      const sel = mobs.find((m) => m.uid === targetMonsterUid && isMobVisibleToPlayer(m, player));
      if (sel) {
        const r = MONSTERS[sel.monsterId]?.radius ?? 20;
        if (Math.hypot(sel.x - player.x, sel.y - player.y) - r <= effectiveRange + 70) {
          picked = sel;
        }
      }
    }
    if (!picked) {
      let bestDist = 110;
      for (const mob of mobs) {
        if (!isMobVisibleToPlayer(mob, player)) continue;
        const r = MONSTERS[mob.monsterId]?.radius ?? 20;
        const d = Math.hypot(mob.x - castX, mob.y - castY) - r;
        if (d < bestDist) {
          bestDist = d;
          picked = mob;
        }
      }
    }
    if (picked) targets.push(picked);
  } else {
    for (const mob of mobs) {
      if (!isMobVisibleToPlayer(mob, player)) continue;
      const mDef = MONSTERS[mob.monsterId];
      const d = Math.hypot(mob.x - castX, mob.y - castY) - (mDef?.radius ?? 20);
      if (d <= Math.max(70, skill.aoeRadius)) {
        targets.push(mob);
      }
    }
  }

  if (wasStealthed) {
    player.buffUntil = 0;
    player.activeBuffProfile = null;
    refreshPlayerVitals(player);
  }

  const hits = Math.max(1, Math.min(6, skill.hitCount ?? 1));
  let totalDealtAll = 0;

  for (const mob of targets) {
    const mDef = MONSTERS[mob.monsterId];
    let mobTotalDmg = 0;
    let anyCrit = false;
    let weakTag = '';
    let hitsLanded = 0;

    const effDef = skill.specialMechanic === 'armor_pierce' ? Math.round(mDef.def * 0.45) : mDef.def;
    const isMobFrozen = (mob.statusEffects ?? []).some((e) => e.kind === 'freeze' && e.until > now);
    const frozenBonus =
      isMobFrozen && (skillElement === 'ธาตุไฟ' || skillElement === 'ธาตุลม' || skillElement === 'ธาตุดิน') ? 1.25 : 1;

    let curseBurstBonus = 1;
    let detonatedCount = 0;
    if (skill.specialMechanic === 'curse_detonate' && mob.statusEffects?.length) {
      detonatedCount = mob.statusEffects.filter((e) => e.kind === 'curse_mark' && e.until > now).length;
      if (detonatedCount > 0) {
        mob.statusEffects = mob.statusEffects.filter((e) => e.kind !== 'curse_mark');
        curseBurstBonus = 1 + detonatedCount * 0.45;
      }
    }

    const totalScale = (skill.multiplier / hits) * ambushMult * bloodSacrificeBonus * frozenBonus * curseBurstBonus;

    let mobTotalHeal = 0;
    let lastElemRelation: 'weak' | 'resist' | 'neutral' | 'heal' = 'neutral';
    for (let h = 0; h < hits; h += 1) {
      const res = calculateDamage({
        atkPower: skill.isMagic ? derived.matk : derived.atk + skillAmmoBonus,
        targetDef: effDef,
        attackerHit: derived.hit + 18,
        targetFlee: mDef.flee,
        critChance: wasStealthed ? 1 : derived.critChance + (cls.attackRange >= 200 ? 0.1 : 0.05),
        critMultiplier: derived.critMultiplier,
        skillMultiplier: totalScale,
        isMagic: skill.isMagic,
        attackerElement: skillElement,
        targetElement: mDef.element,
      });
      if (!res.isMiss) {
        hitsLanded += 1;
        lastElemRelation = res.elementRelation;
        if (res.elementRelation === 'heal') {
          mobTotalHeal += res.healTargetAmount;
        } else {
          mobTotalDmg += res.damage;
          if (res.isCrit) anyCrit = true;
          if (res.elementRelation === 'weak') weakTag = ' แพ้ธาตุ!';
          else if (res.elementRelation === 'resist' && !weakTag) weakTag = ' ต้านธาตุ';
        }
      }
    }

    if (hitsLanded === 0) {
      addFloatingText(player.mapId, { x: mob.x, y: mob.y - 26, text: 'MISS', tone: 'miss' });
    } else if (lastElemRelation === 'heal' && mobTotalHeal > 0) {
      const healed = Math.min(mob.maxHp - mob.hp, mobTotalHeal);
      mob.hp = Math.min(mob.maxHp, mob.hp + mobTotalHeal);
      mob.lastHitAt = now;
      mob.targetPlayerId = player.id;
      addFloatingText(player.mapId, {
        x: mob.x + (Math.random() - 0.5) * 16,
        y: mob.y - 30,
        text: `+${healed || mobTotalHeal} (ธาตุเดียวกัน!)`,
        tone: 'elem_heal',
      });
    } else {
      const dealt = recordDamageAndCheckBossPhase(mob, mDef, player, mobTotalDmg, now);
      totalDealtAll += dealt;
      const hitBadge = hits > 1 ? ` (${hits}ฮิต)` : '';
      const detTag = detonatedCount > 0 ? ` ระเบิดคำสาปx${detonatedCount}!` : '';
      const tone = anyCrit
        ? 'crit'
        : lastElemRelation === 'weak'
          ? 'elem_weak'
          : lastElemRelation === 'resist'
            ? 'elem_resist'
            : skill.isMagic
              ? 'magic'
              : 'normal';
      addFloatingText(player.mapId, {
        x: mob.x + (Math.random() - 0.5) * 16,
        y: mob.y - 30,
        text: `${dealt}${anyCrit ? '!' : ''}${hitBadge}${weakTag}${detTag}`,
        tone,
      });
      applyStatusEffectToMob(mob, skill, player.id, now);
      if (mob.hp <= 0) {
        handleMonsterDeath(mob, player, now);
      }
    }
  }

  applyPvpAndSiegeHit(
    player,
    (skill.isMagic ? derived.matk : derived.atk) * skill.multiplier * ambushMult * bloodSacrificeBonus,
    Math.max(85, skill.aoeRadius || 70),
    castX,
    castY,
    skill.isMagic,
    now,
  );

  if (totalDealtAll > 0) {
    if (skill.drainHpPct && skill.drainHpPct > 0) {
      const drainHp = Math.max(8, Math.round(totalDealtAll * skill.drainHpPct));
      player.hp = Math.min(player.maxHp, player.hp + drainHp);
      addFloatingText(player.mapId, { x: player.x, y: player.y - 34, text: `+${drainHp} HP`, tone: 'heal' });
    }
    if (skill.drainMpPct && skill.drainMpPct > 0) {
      const drainMp = Math.max(6, Math.round(totalDealtAll * skill.drainMpPct));
      player.mp = Math.min(player.maxMp, player.mp + drainMp);
      addFloatingText(player.mapId, { x: player.x + 14, y: player.y - 44, text: `+${drainMp} MP`, tone: 'magic' });
    }
  }
}

// Authoritative 20Hz World Simulation Loop
let tickCount = 0;
setInterval(() => {
  const now = Date.now();
  tickCount += 1;
  const dt = 0.05; // 50ms

  // Resolve active player skill casts & movement interrupts
  for (const s of sessions.values()) {
    const p = s.player;
    if (!p) continue;
    if (p.casting) {
      if (p.hp <= 0) {
        p.casting = null;
      } else if (Math.hypot(p.x - p.casting.startX, p.y - p.casting.startY) > 18) {
        p.casting = null;
        addFloatingText(p.mapId, { x: p.x, y: p.y - 38, text: 'ยกเลิกร่าย!', tone: 'miss' });
      } else if (now >= p.casting.completesAt) {
        const c = p.casting;
        p.casting = null;
        executeResolvedSkill(s.ws, s, p, c.skillId, c.targetX, c.targetY, c.targetMonsterUid, now);
      }
    }
  }

  // Passive HP/MP regen & NPC Buff timers once per second (regen disabled when bag weight >= 50%)
  if (tickCount % 20 === 0) {
    for (const s of sessions.values()) {
      const p = s.player;
      if (!p || p.hp <= 0) continue;
      if (p.buffUntil > 0 && now >= p.buffUntil) {
        p.buffUntil = 0;
        p.activeBuffProfile = null;
        refreshPlayerVitals(p);
      }
      if (p.autoLootUntil && now >= p.autoLootUntil) {
        p.autoLootUntil = 0;
      } else if (p.autoLootUntil && p.autoLootUntil > now) {
        autoCollectDropsForPlayer(p, 210);
      }
      if (p.fortuneLuckUntil && now >= p.fortuneLuckUntil) {
        p.fortuneLuckUntil = 0;
        p.fortuneLuckTier = null;
      }
      if (p.marvelBuffUntil && now >= p.marvelBuffUntil) {
        p.marvelBuffUntil = 0;
        p.marvelBuffKind = null;
      }
      if (p.houseBuffUntil && now >= p.houseBuffUntil) {
        p.houseBuffUntil = 0;
      }
      if (p.ailmentDebuff) {
        if (now >= p.ailmentDebuff.until) {
          p.ailmentDebuff = null;
        } else if (p.ailmentDebuff.kind === 'burn' || p.ailmentDebuff.kind === 'poison') {
          const dot = Math.max(12, Math.round(p.maxHp * 0.025));
          p.hp = Math.max(1, p.hp - dot);
          addFloatingText(p.mapId, {
            x: p.x + (Math.random() - 0.5) * 14,
            y: p.y - 38,
            text: `${p.ailmentDebuff.kind === 'burn' ? 'ไฟเผา' : 'พิษ'} -${dot}`,
            tone: 'player_hurt',
          });
        }
      }
      if (getWeightStatus(p).stopRegen50) {
        continue;
      }
      const inTown = p.mapId === 'town';
      const derived = calculateDerivedStats(
        p.baseStats,
        p.level,
        p.equipped,
        p.classId,
        p.buffUntil > now ? (p.activeBuffProfile ?? true) : false,
        p.collectedSpirits,
        p.race,
        p.fashion,
        p.activePet,
        p.mountRank ?? 0,
        p.skillLevels,
        p.c3UnlockedJobs,
        getActiveEventBuffForPlayer(p, serverEventRuntime.activeEventId, now),
      );
      const marvelRegenHp = p.marvelBuffUntil && p.marvelBuffUntil > now && p.marvelBuffKind === 'hp_regen' ? 35 : 0;
      const marvelRegenMp = p.marvelBuffUntil && p.marvelBuffUntil > now && p.marvelBuffKind === 'hp_regen' ? 15 : 0;
      const houseRegenHp = p.houseBuffUntil && p.houseBuffUntil > now ? 15 : 0;
      const houseRegenMp = p.houseBuffUntil && p.houseBuffUntil > now ? 8 : 0;
      const hpRegen =
        (inTown ? Math.max(6, Math.round(p.maxHp * 0.04)) : Math.max(2, Math.round(p.maxHp * 0.01))) +
        Math.max(0, derived.hpRegenBonus ?? 0) +
        marvelRegenHp +
        houseRegenHp;
      const mpRegen =
        (inTown ? Math.max(5, Math.round(p.maxMp * 0.05)) : Math.max(2, Math.round(p.maxMp * 0.02))) +
        Math.max(0, derived.mpRegenBonus ?? 0) +
        marvelRegenMp +
        houseRegenMp;
      p.hp = Math.min(p.maxHp, p.hp + hpRegen);
      p.mp = Math.min(p.maxMp, p.mp + mpRegen);
    }
  }

  if (tickCount % 10 === 0) {
    cachedBossStatuses = buildBossStatuses(now);
  }
  if (tickCount % 100 === 0) {
    cachedRankings = buildServerRankings(now);
  }
  if (tickCount % 5 === 0) {
    for (const [ownerId, run] of Array.from(towerRunsByPlayerId.entries())) {
      if (run.status === 'fighting' && now >= run.expiresAt) {
        cleanupTowerRunForPlayer(ownerId);
        const ownerSess = findSessionByPlayerId(ownerId);
        if (ownerSess?.player) {
          const p = ownerSess.player;
          if (p.mapId === 'trial_tower') {
            p.mapId = 'town';
            p.x = MAPS.town.spawnX;
            p.y = MAPS.town.spawnY;
            p.isMoving = false;
          }
          refreshPlayerVitals(p);
          p.hp = p.maxHp;
          p.mp = p.maxMp;
          sendTo(ownerSess.ws, {
            type: 'notice',
            text: `หมดเวลาท้าทายหอคอยอสุราชั้นที่ ${run.floor} — กลับสู่เมืองเซาท์เทิร์นฟอร์ท`,
            tone: 'warning',
          });
        }
      }
    }
    for (const [instId, run] of Array.from(dungeonRunsById.entries())) {
      if ((run.status === 'fighting' || run.status === 'stage_cleared') && now >= run.expiresAt) {
        const members = [...run.memberPlayerIds];
        cleanupDungeonInstance(instId);
        for (const pid of members) {
          const sess = findSessionByPlayerId(pid);
          if (sess?.player) {
            const p = sess.player;
            p.ailmentDebuff = null;
            if (p.mapId === run.mapId) {
              p.mapId = 'town';
              p.x = MAPS.town.spawnX;
              p.y = MAPS.town.spawnY;
              p.isMoving = false;
            }
            refreshPlayerVitals(p);
            p.hp = p.maxHp;
            p.mp = p.maxMp;
            sendTo(sess.ws, {
              type: 'notice',
              text: `หมดเวลาดันเจี้ยน "${run.dungeonName}" — กลับสู่เมืองเซาท์เทิร์นฟอร์ท`,
              tone: 'warning',
            });
          }
        }
      }
    }
    for (const [duelId, duel] of Array.from(duelsById.entries())) {
      if (now >= duel.expiresAt) {
        duelsById.delete(duelId);
        const sA = findSessionByPlayerId(duel.playerA);
        const sB = findSessionByPlayerId(duel.playerB);
        for (const s of [sA, sB]) {
          if (!s?.player) continue;
          s.player.activeDuelId = null;
          refreshPlayerVitals(s.player);
          s.player.hp = s.player.maxHp;
          s.player.mp = s.player.maxMp;
          sendTo(s.ws, { type: 'notice', text: 'หมดเวลาประลอง 1v1 — เสมอกัน!', tone: 'info' });
        }
      }
    }
  }

  // Update Monsters, Gathering Nodes & Loot per Map
  for (const mapId of Object.keys(MAPS) as MapId[]) {
    const mapPlayers = getPlayersOnMap(mapId);
    const mobs = monstersByMap[mapId];
    const drops = lootByMap[mapId];
    const nodes = gatheringNodesByMap[mapId] ?? [];

    for (const node of nodes) {
      if (!node.alive && now >= node.respawnAt) {
        node.alive = true;
      }
    }

    // Expire old loot after 90s
    if (drops.length > 0) {
      for (let i = drops.length - 1; i >= 0; i -= 1) {
        if (now - drops[i].createdAt > 90000) drops.splice(i, 1);
      }
    }

    // Fast-path for empty maps: only handle respawns & reset stray mobs
    if (mapPlayers.length === 0) {
      pendingEffects[mapId].length = 0;
      pendingTexts[mapId].length = 0;
      for (let mi = mobs.length - 1; mi >= 0; mi -= 1) {
        const mob = mobs[mi];
        const mDef = MONSTERS[mob.monsterId];
        if (!mDef) continue;
        if (
          mob.towerOwnerId ||
          mob.dungeonInstanceId ||
          temporaryMobUids.has(mob.uid) ||
          eventMobUids.has(mob.uid) ||
          mob.uid.startsWith('evmob_') ||
          mob.uid.startsWith('evboss_')
        ) {
          if (!mob.alive) {
            temporaryMobUids.delete(mob.uid);
            eventMobUids.delete(mob.uid);
            mobDamageMap.delete(mob.uid);
            activeBossWindupPattern.delete(mob.uid);
            mobs.splice(mi, 1);
          }
          continue;
        }
        if (!mob.alive && now >= mob.respawnAt) {
          mob.alive = true;
          mob.hp = mDef.maxHp;
          mob.bossPhase = 1;
          mob.bossShieldHp = 0;
          mob.bossEnragedUntil = 0;
          mob.mvpTop = undefined;
          mobDamageMap.delete(mob.uid);
          mob.x = mob.homeX;
          mob.y = mob.homeY;
          mob.aiState = 'idle';
          mob.targetPlayerId = null;
          if (mDef.isBoss && mDef.rank === 'บอส' && !ALIAS_WIKI_SLUGS.has(mapId)) {
            broadcastChat({
              id: nextUid('chat'),
              channel: 'world',
              sender: 'BOSS ALERT',
              text: `[WORLD BOSS] ${mDef.name} (Lv.${mDef.level}) ปรากฏตัวอีกครั้ง ณ ${MAPS[mapId].name}!`,
              timestamp: now,
            });
          }
        } else if (mob.alive && (mob.x !== mob.homeX || mob.y !== mob.homeY)) {
          mob.x = mob.homeX;
          mob.y = mob.homeY;
          mob.aiState = 'idle';
          mob.targetPlayerId = null;
        }
      }
      continue;
    }

    // Ensure high-res pixel collision grid is active for every map with online players
    activateServerMapCollision(mapId);

    // Attack token pool: max 4 simultaneous active windups on non-bosses
    let activeWindups = mobs.filter((m) => m.alive && m.aiState === 'windup' && !MONSTERS[m.monsterId]?.isBoss).length;

    // Clean up defeated festival wave monsters after brief KO display
    for (let mi = mobs.length - 1; mi >= 0; mi -= 1) {
      const m = mobs[mi];
      if (!m.alive && (m.uid.startsWith('evmob_') || m.uid.startsWith('evboss_')) && now - (m.koAt ?? 0) > 1200) {
        eventMobUids.delete(m.uid);
        mobDamageMap.delete(m.uid);
        activeBossWindupPattern.delete(m.uid);
        mobs.splice(mi, 1);
      }
    }

    for (const mob of mobs) {
      const mDef = MONSTERS[mob.monsterId];
      if (!mDef) continue;

      if (!mob.alive) {
        if (
          mob.towerOwnerId ||
          mob.dungeonInstanceId ||
          temporaryMobUids.has(mob.uid) ||
          eventMobUids.has(mob.uid) ||
          mob.uid.startsWith('evmob_') ||
          mob.uid.startsWith('evboss_')
        ) {
          continue;
        }
        if (now >= mob.respawnAt) {
          mob.alive = true;
          mob.hp = mDef.maxHp;
          mob.bossPhase = 1;
          mob.bossShieldHp = 0;
          mob.bossEnragedUntil = 0;
          mob.mvpTop = undefined;
          mobDamageMap.delete(mob.uid);
          mob.x = mob.homeX;
          mob.y = mob.homeY;
          mob.aiState = 'idle';
          mob.targetPlayerId = null;
          mob.statusEffects = [];
          if (mDef.isBoss && mDef.rank === 'บอส' && !ALIAS_WIKI_SLUGS.has(mapId)) {
            broadcastChat({
              id: nextUid('chat'),
              channel: 'world',
              sender: 'BOSS ALERT',
              text: `[WORLD BOSS] ${mDef.name} (Lv.${mDef.level}) ปรากฏตัวอีกครั้ง ณ ${MAPS[mapId].name}!`,
              timestamp: now,
            });
          }
        }
        continue;
      }

      // Tick and prune Monster Status Ailments (poison/bleed/burn/stun/freeze/slow)
      if (mob.statusEffects && mob.statusEffects.length > 0) {
        mob.statusEffects = mob.statusEffects.filter((e) => e.until > now);
        for (const eff of mob.statusEffects) {
          if ((eff.kind === 'poison' || eff.kind === 'bleed' || eff.kind === 'burn') && now >= (eff.nextTickAt ?? 0)) {
            eff.nextTickAt = now + 1000;
            const srcPlayer = eff.sourcePlayerId ? findSessionByPlayerId(eff.sourcePlayerId)?.player : undefined;
            const baseStat = srcPlayer ? Math.max(srcPlayer.level * 5, 30) : 40;
            const pctCap = Math.min(Math.round(mob.maxHp * 0.025), mDef.isBoss ? 480 : 320);
            const dotDmg = Math.max(10, Math.min(pctCap, Math.round(baseStat * (0.85 + eff.potency) + mob.maxHp * 0.012)));
            mob.hp = Math.max(0, mob.hp - dotDmg);
            mob.lastHitAt = now;
            addFloatingText(mapId, {
              x: mob.x + (Math.random() - 0.5) * 14,
              y: mob.y - 24,
              text: `${eff.kind === 'poison' ? 'พิษ' : eff.kind === 'bleed' ? 'เลือดออก' : 'เผา'} -${dotDmg}`,
              tone: eff.kind === 'burn' ? 'crit' : 'magic',
            });
            if (mob.hp <= 0) {
              const killer = srcPlayer ?? mapPlayers.find((ps) => ps.player)?.player;
              if (killer) handleMonsterDeath(mob, killer, now);
              break;
            }
          }
        }
        if (!mob.alive) continue;
      }

      const activeStatuses = mob.statusEffects ?? [];
      if (activeStatuses.some((e) => e.kind === 'stun' || e.kind === 'freeze')) {
        if (mob.aiState === 'windup') mob.aiState = 'chase';
        continue;
      }
      const mobSpeedScale = activeStatuses.some((e) => e.kind === 'slow') ? 0.55 : 1;

      // Find nearest alive target (ignoring stealthed players and enforcing tower/dungeon isolation)
      let targetSession: ClientSession | undefined;
      let bestDist = mob.towerOwnerId || mob.dungeonInstanceId ? 950 : mDef.aggroRange;
      for (const s of mapPlayers) {
        if (!s.player || s.player.hp <= 0) continue;
        if (!isMobVisibleToPlayer(mob, s.player)) continue;
        if (s.player.buffUntil > now && s.player.activeBuffProfile === 'stealth') continue;
        const d = Math.hypot(s.player.x - mob.x, s.player.y - mob.y);
        if (s.player.id === mob.targetPlayerId && d < bestDist * 1.45) {
          targetSession = s;
          bestDist = d;
          break;
        }
        if (d < bestDist) {
          bestDist = d;
          targetSession = s;
        }
      }

      if (!targetSession || !targetSession.player) {
        mob.targetPlayerId = null;
        mob.aiState = 'idle';
        // Gently return near home
        const homeDist = Math.hypot(mob.homeX - mob.x, mob.homeY - mob.y);
        if (homeDist > 25) {
          const speed = mDef.moveSpeed * 0.55 * mobSpeedScale * dt;
          const nx = mob.x + ((mob.homeX - mob.x) / homeDist) * speed;
          const ny = mob.y + ((mob.homeY - mob.y) / homeDist) * speed;
          const resolved = resolveMapPosition(mapId, nx, ny, mDef.radius, mob.x, mob.y);
          mob.x = resolved.x;
          mob.y = resolved.y;
        }
        continue;
      }

      const target = targetSession.player;
      mob.targetPlayerId = target.id;
      const dx = target.x - mob.x;
      const dy = target.y - mob.y;
      const dist = Math.hypot(dx, dy) || 1;

      if (mob.aiState === 'windup') {
        if (now >= mob.windupUntil) {
          const pattern = activeBossWindupPattern.get(mob.uid);
          activeBossWindupPattern.delete(mob.uid);
          const dmgMult = pattern?.damageMult ?? 1.45;
          const patternRadius = mob.windupRadius ?? pattern?.radius ?? (mob.bossPhase === 3 ? 205 : 170);
          const effName = pattern?.asuraEffectName;
          const fxColor =
            mob.windupElement === 'ธาตุน้ำ'
              ? '#38bdf8'
              : mob.windupElement === 'ธาตุลม'
                ? '#34d399'
                : mob.windupElement === 'ธาตุดิน'
                  ? '#eab308'
                  : mob.windupElement === 'ธาตุแสง'
                    ? '#fde047'
                    : mob.windupElement === 'ธาตุมืด'
                      ? '#a855f7'
                      : '#ef4444';

          // Execute telegraphed attack!
          if (mob.windupKind === 'charge') {
            const startX = mob.x;
            const startY = mob.y;
            const cDx = mob.windupX - startX;
            const cDy = mob.windupY - startY;
            const cDist = Math.hypot(cDx, cDy) || 1;
            const dashDist = Math.min(patternRadius, cDist + 45);
            const resPos = resolveMapPosition(
              mapId,
              startX + (cDx / cDist) * dashDist,
              startY + (cDy / cDist) * dashDist,
              mDef.radius,
              startX,
              startY,
            );
            mob.x = resPos.x;
            mob.y = resPos.y;
            addEffect(mapId, {
              kind: 'dash',
              asuraEffectName: effName ?? 'asura_high_impact',
              x: startX,
              y: startY,
              targetX: resPos.x,
              targetY: resPos.y,
              color: fxColor,
            });

            const segDx = resPos.x - startX;
            const segDy = resPos.y - startY;
            const segLenSq = segDx * segDx + segDy * segDy || 1;
            for (const ps of mapPlayers) {
              if (!ps.player || ps.player.hp <= 0) continue;
              if (!isMobVisibleToPlayer(mob, ps.player)) continue;
              const tProj = Math.max(
                0,
                Math.min(1, ((ps.player.x - startX) * segDx + (ps.player.y - startY) * segDy) / segLenSq),
              );
              const closestX = startX + tProj * segDx;
              const closestY = startY + tProj * segDy;
              if (Math.hypot(ps.player.x - closestX, ps.player.y - closestY) <= mDef.radius + 36) {
                applyMonsterHit(mob, mDef, ps.player, pattern ? dmgMult : 1.35, mapId, now, pattern?.ailment, pattern?.ailmentMs);
              }
            }
          } else if (mob.windupKind === 'cross') {
            addEffect(mapId, {
              kind: 'boss_slam',
              asuraEffectName: effName ?? 'asura_gates_of_hell',
              x: mob.x,
              y: mob.y,
              radius: patternRadius,
              color: fxColor,
            });
            for (const ps of mapPlayers) {
              if (!ps.player || ps.player.hp <= 0) continue;
              if (!isMobVisibleToPlayer(mob, ps.player)) continue;
              const adx = Math.abs(ps.player.x - mob.x);
              const ady = Math.abs(ps.player.y - mob.y);
              const hitHoriz = ady <= 32 && adx <= patternRadius;
              const hitVert = adx <= 38 && ady <= patternRadius * 0.68;
              if (hitHoriz || hitVert) {
                applyMonsterHit(mob, mDef, ps.player, dmgMult, mapId, now, pattern?.ailment, pattern?.ailmentMs);
              }
            }
          } else if (mob.windupKind === 'nova') {
            addEffect(mapId, {
              kind: 'holy_nova',
              asuraEffectName: effName ?? 'asura_oracle_amageddon',
              x: mob.x,
              y: mob.y,
              radius: patternRadius,
              color: fxColor,
            });
            for (const ps of mapPlayers) {
              if (!ps.player || ps.player.hp <= 0) continue;
              if (!isMobVisibleToPlayer(mob, ps.player)) continue;
              const ex = (ps.player.x - mob.x) / patternRadius;
              const ey = (ps.player.y - mob.y) / (patternRadius * 0.58);
              if (ex * ex + ey * ey <= 1.04) {
                applyMonsterHit(mob, mDef, ps.player, dmgMult, mapId, now, pattern?.ailment, pattern?.ailmentMs);
              }
            }
          } else if (mob.windupKind === 'aoe') {
            const aoeRadius = mob.windupRadius ?? (mob.bossPhase === 3 ? 205 : 175);
            addEffect(mapId, {
              kind: 'boss_slam',
              asuraEffectName: effName ?? 'asura_earth_scream',
              x: mob.windupX,
              y: mob.windupY,
              radius: aoeRadius,
              color: fxColor,
            });
            for (const ps of mapPlayers) {
              if (!ps.player || ps.player.hp <= 0) continue;
              if (!isMobVisibleToPlayer(mob, ps.player)) continue;
              const ex = (ps.player.x - mob.windupX) / aoeRadius;
              const ey = (ps.player.y - mob.windupY) / (aoeRadius * 0.58);
              if (ex * ex + ey * ey <= 1.05) {
                applyMonsterHit(
                  mob,
                  mDef,
                  ps.player,
                  pattern ? dmgMult : (mob.bossPhase === 3 ? 1.68 : 1.5),
                  mapId,
                  now,
                  pattern?.ailment,
                  pattern?.ailmentMs,
                );
              }
            }
          } else if (mob.windupKind === 'orb') {
            addEffect(mapId, {
              kind: 'projectile',
              asuraEffectName: 'warlock_fang',
              x: mob.x,
              y: mob.y - 10,
              targetX: target.x,
              targetY: target.y - 10,
              color: '#c084fc',
            });
            if (dist <= mDef.attackRange + 55) {
              applyMonsterHit(mob, mDef, target, 1.05, mapId, now);
            }
          } else {
            // Melee hit
            if (dist <= mDef.attackRange + 28) {
              applyMonsterHit(mob, mDef, target, 1.0, mapId, now);
            }
          }
          mob.aiState = 'recover';
          mob.windupDurationMs = undefined;
          mob.windupRadius = undefined;
          mob.windupElement = undefined;
          mob.windupSkillName = undefined;
          mob.windupUntil = now + (mob.bossPhase === 3 ? Math.round(mDef.attackCooldownMs * 0.72) : mDef.attackCooldownMs);
        }
        continue;
      }

      if (mob.aiState === 'recover') {
        if (now >= mob.windupUntil) {
          mob.aiState = 'chase';
        }
        continue;
      }

      // Movement & Attack Initiation by MonsterBehavior
      const effMobSpeed = mDef.moveSpeed * mobSpeedScale;
      if (mDef.behavior === 'kiter') {
        if (dist < 120) {
          const nx = mob.x - (dx / dist) * effMobSpeed * dt;
          const ny = mob.y - (dy / dist) * effMobSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius, mob.x, mob.y);
          mob.x = resPos.x;
          mob.y = resPos.y;
        } else if (dist > mDef.attackRange - 20) {
          const nx = mob.x + (dx / dist) * effMobSpeed * dt;
          const ny = mob.y + (dy / dist) * effMobSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius, mob.x, mob.y);
          mob.x = resPos.x;
          mob.y = resPos.y;
        }
        if (dist <= mDef.attackRange && activeWindups < 4) {
          mob.aiState = 'windup';
          mob.windupKind = 'orb';
          mob.windupX = target.x;
          mob.windupY = target.y;
          mob.windupUntil = now + 520;
          mob.windupDurationMs = 520;
          activeWindups += 1;
        }
      } else if (mDef.behavior === 'charger') {
        if (dist <= mDef.attackRange && dist > 60 && activeWindups < 4) {
          mob.aiState = 'windup';
          mob.windupKind = 'charge';
          mob.windupX = target.x;
          mob.windupY = target.y;
          mob.windupUntil = now + 680;
          mob.windupDurationMs = 680;
          mob.windupRadius = 185;
          activeWindups += 1;
        } else if (dist <= 60 && activeWindups < 4) {
          mob.aiState = 'windup';
          mob.windupKind = 'melee';
          mob.windupX = target.x;
          mob.windupY = target.y;
          mob.windupUntil = now + 350;
          mob.windupDurationMs = 350;
          activeWindups += 1;
        } else {
          const nx = mob.x + (dx / dist) * effMobSpeed * dt;
          const ny = mob.y + (dy / dist) * effMobSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius, mob.x, mob.y);
          mob.x = resPos.x;
          mob.y = resPos.y;
        }
      } else if (mDef.behavior === 'boss') {
        const patterns = getBossSkillPatterns(mDef.id, mDef.element).filter(
          (pt) => (pt.minPhase ?? 1) <= (mob.bossPhase ?? 1),
        );
        const maxPatternRange = patterns.reduce((mx, pt) => Math.max(mx, pt.radius * 0.92), 145);
        if (dist <= maxPatternRange) {
          const useSignature = patterns.length > 0 && (dist > 130 || Math.random() < 0.72);
          if (useSignature) {
            const picked = patterns[Math.floor(Math.random() * patterns.length)];
            activeBossWindupPattern.set(mob.uid, picked);
            const windupMs =
              mob.bossPhase === 3 ? Math.max(700, Math.round(picked.windupMs * 0.82)) : picked.windupMs;
            mob.aiState = 'windup';
            mob.windupKind = picked.shape;
            mob.windupX = picked.shape === 'aoe' || picked.shape === 'charge' ? target.x : mob.x;
            mob.windupY = picked.shape === 'aoe' || picked.shape === 'charge' ? target.y : mob.y;
            mob.windupUntil = now + windupMs;
            mob.windupDurationMs = windupMs;
            mob.windupRadius = picked.radius;
            mob.windupElement = picked.element;
            mob.windupSkillName = picked.name;
          } else {
            activeBossWindupPattern.delete(mob.uid);
            mob.aiState = 'windup';
            mob.windupKind = 'melee';
            mob.windupX = target.x;
            mob.windupY = target.y;
            mob.windupUntil = now + 420;
            mob.windupDurationMs = 420;
            mob.windupRadius = undefined;
            mob.windupElement = undefined;
            mob.windupSkillName = undefined;
          }
        } else {
          const nx = mob.x + (dx / dist) * effMobSpeed * dt;
          const ny = mob.y + (dy / dist) * effMobSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius, mob.x, mob.y);
          mob.x = resPos.x;
          mob.y = resPos.y;
        }
      } else {
        const flankAngle = mDef.behavior === 'flanker' ? 0.45 : 0;
        const dirX = (dx * Math.cos(flankAngle) - dy * Math.sin(flankAngle)) / dist;
        const dirY = (dx * Math.sin(flankAngle) + dy * Math.cos(flankAngle)) / dist;
        if (dist > mDef.attackRange) {
          const nx = mob.x + dirX * effMobSpeed * dt;
          const ny = mob.y + dirY * effMobSpeed * dt;
          const resPos = resolveMapPosition(mapId, nx, ny, mDef.radius, mob.x, mob.y);
          mob.x = resPos.x;
          mob.y = resPos.y;
        } else if (activeWindups < 4) {
          mob.aiState = 'windup';
          mob.windupKind = 'melee';
          mob.windupX = target.x;
          mob.windupY = target.y;
          mob.windupUntil = now + 320;
          activeWindups += 1;
        }
      }
    }

    // Companion Pet Active Combat Skills (Lv.21/41/61 unlocked skills when assist mode)
    if (mapPlayers.length > 0) {
      for (const s of mapPlayers) {
        const p = s.player;
        if (!p || p.hp <= 0 || !p.activePet || p.activePet.controlMode === 'passive') continue;
        if (now - (s.lastPetSkillAt ?? 0) < 3400) continue;

        const unlocked = getPetUnlockedSlotCount(p.activePet.level);
        const activeSkillIds = (p.activePet.skills ?? [])
          .slice(0, unlocked)
          .filter((sid) => {
            const def = getPetSkillDef(sid);
            return Boolean(def && def.kind !== 'passive_buff' && def.kind !== 'command');
          });

        let targetMob: MonsterEntity | null = null;
        let bestDist = 220;
        for (const mob of mobs) {
          if (!mob.alive || !isMobVisibleToPlayer(mob, p)) continue;
          const d = Math.hypot(mob.x - p.x, mob.y - p.y);
          if (d <= bestDist && (mob.targetPlayerId === p.id || now - p.lastAttackAt <= 7500)) {
            bestDist = d;
            targetMob = mob;
          }
        }
        if (!targetMob) continue;
        const tDef = MONSTERS[targetMob.monsterId];
        if (!tDef) continue;

        s.lastPetSkillAt = now;
        const effLv = Math.min(p.activePet.level, p.level);
        const petBonus = getPetBonusSummary(p.activePet, p.level);
        const skillId =
          activeSkillIds.length > 0
            ? activeSkillIds[Math.floor(Math.random() * activeSkillIds.length)]
            : 0;
        const skillDef = skillId ? getPetSkillDef(skillId) : undefined;

        if (skillId === 9340) {
          const drain = 100 + effLv * 10;
          targetMob.hp = Math.max(0, targetMob.hp - drain);
          targetMob.lastHitAt = now;
          targetMob.targetPlayerId = p.id;
          p.hp = Math.min(p.maxHp, p.hp + drain);
          addEffect(mapId, { kind: 'heal', asuraEffectName: 'asura_drain_hp_mp', x: p.x, y: p.y, radius: 52, color: '#f43f5e' });
          addFloatingText(mapId, { x: p.x, y: p.y - 34, text: `+${drain} HP (ดูดเลือด)`, tone: 'heal' });
          addFloatingText(mapId, { x: targetMob.x, y: targetMob.y - 26, text: `-${drain}`, tone: 'normal' });
          if (targetMob.hp <= 0) handleMonsterDeath(targetMob, p, now);
        } else if (skillId === 9341) {
          const mpDrain = 100 + effLv * 5;
          const dmg = 60 + effLv * 6;
          targetMob.hp = Math.max(0, targetMob.hp - dmg);
          targetMob.lastHitAt = now;
          targetMob.targetPlayerId = p.id;
          p.mp = Math.min(p.maxMp, p.mp + mpDrain);
          addEffect(mapId, { kind: 'buff', asuraEffectName: 'asura_power_regen', x: p.x, y: p.y, radius: 50, color: '#38bdf8' });
          addFloatingText(mapId, { x: p.x, y: p.y - 34, text: `+${mpDrain} MP`, tone: 'heal' });
          addFloatingText(mapId, { x: targetMob.x, y: targetMob.y - 26, text: `-${dmg}`, tone: 'magic' });
          if (targetMob.hp <= 0) handleMonsterDeath(targetMob, p, now);
        } else if (skillId === 9301) {
          const aoeRadius = 155 + Math.floor(effLv / 20) * 30;
          const mult = 1.0 + effLv * 0.02;
          addEffect(mapId, { kind: 'holy_nova', asuraEffectName: 'cleric_m_god_light', x: targetMob.x, y: targetMob.y, radius: aoeRadius, color: '#f472b6' });
          let hitCount = 0;
          for (const mob of mobs) {
            if (!mob.alive || !isMobVisibleToPlayer(mob, p) || hitCount >= 4) continue;
            if (Math.hypot(mob.x - targetMob.x, mob.y - targetMob.y) > aoeRadius) continue;
            const mDef2 = MONSTERS[mob.monsterId];
            if (!mDef2) continue;
            const dmgRes = calculateDamage({
              atkPower: Math.max(18, petBonus.atk * 1.4),
              targetDef: mDef2.def,
              attackerHit: 100 + petBonus.hit,
              targetFlee: mDef2.flee,
              critChance: 0.14,
              critMultiplier: 1.75,
              skillMultiplier: mult,
            });
            hitCount += 1;
            if (!dmgRes.isMiss) {
              mob.hp = Math.max(0, mob.hp - dmgRes.damage);
              mob.lastHitAt = now;
              mob.targetPlayerId = p.id;
              addFloatingText(mapId, {
                x: mob.x,
                y: mob.y - 24,
                text: `ตีกวาด -${dmgRes.damage}`,
                tone: dmgRes.isCrit ? 'crit' : 'normal',
              });
              if (mob.hp <= 0) handleMonsterDeath(mob, p, now);
            }
          }
        } else {
          const isMagic = skillDef?.kind === 'active_magic' || skillDef?.kind === 'active_drain_curse';
          const mult =
            skillId === 9300
              ? 2.0 + effLv * 0.05
              : skillId === 9320
                ? 2.5 + effLv * 0.03
                : skillDef
                  ? 1.5 + effLv * 0.02
                  : 0.9;
          const atkPow = isMagic ? Math.max(20, petBonus.matk * 1.55) : Math.max(18, petBonus.atk * 1.45);
          const elem = skillDef?.element ?? 'ปกติ';
          const dmgRes = calculateDamage({
            atkPower: atkPow,
            targetDef: tDef.def,
            attackerHit: 100 + petBonus.hit,
            targetFlee: tDef.flee,
            critChance: 0.15,
            critMultiplier: 1.75,
            skillMultiplier: mult,
            isMagic,
            attackerElement: elem,
            targetElement: tDef.element,
          });
          addEffect(mapId, {
            kind: isMagic ? 'projectile' : 'slash',
            asuraEffectName: isMagic ? 'magic_arrow' : 'power_strike',
            x: targetMob.x,
            y: targetMob.y,
            radius: 42,
            color: '#f472b6',
          });
          if (!dmgRes.isMiss) {
            if (dmgRes.elementRelation === 'heal') {
              targetMob.hp = Math.min(targetMob.maxHp, targetMob.hp + dmgRes.healTargetAmount);
              targetMob.lastHitAt = now;
              targetMob.targetPlayerId = p.id;
              addFloatingText(mapId, {
                x: targetMob.x,
                y: targetMob.y - 28,
                text: `${skillDef ? `${skillDef.name} ` : ''}+${dmgRes.healTargetAmount}`,
                tone: 'elem_heal',
              });
            } else {
              targetMob.hp = Math.max(0, targetMob.hp - dmgRes.damage);
              targetMob.lastHitAt = now;
              targetMob.targetPlayerId = p.id;
              addFloatingText(mapId, {
                x: targetMob.x,
                y: targetMob.y - 28,
                text: `${skillDef ? `${skillDef.name} ` : ''}-${dmgRes.damage}`,
                tone: dmgRes.isCrit
                  ? 'crit'
                  : dmgRes.elementRelation === 'weak'
                    ? 'elem_weak'
                    : dmgRes.elementRelation === 'resist'
                      ? 'elem_resist'
                      : isMagic
                        ? 'magic'
                        : 'normal',
              });
              if (targetMob.hp <= 0) handleMonsterDeath(targetMob, p, now);
            }
          }
        }
      }
    }

    // Broadcast snapshots & effects to players on this map
    if (mapPlayers.length > 0) {
      const publicPlayers = mapPlayers.map(toPublicPlayer);
      const onlineCount = Array.from(sessions.values()).filter((s) => s.player).length;
      const fx = pendingEffects[mapId].splice(0, pendingEffects[mapId].length);
      const tx = pendingTexts[mapId].splice(0, pendingTexts[mapId].length);

      const hasGmOnMap = mapPlayers.some((s) => s.player?.isGm);
      const gmPlayersList = hasGmOnMap ? buildGmPlayersOverview() : undefined;

      const siegeView = buildSiegeView();
      const marketListingsView = serverDb.getMarketListings();

      for (const s of mapPlayers) {
        const visibleMobs = mobs.filter((m) => isMobVisibleToPlayer(m, s.player!));
        sendTo(s.ws, {
          type: 'state',
          snapshot: {
            mapId,
            serverTime: now,
            self: s.player!,
            players: publicPlayers,
            monsters: visibleMobs,
            loot: drops,
            gatheringNodes: nodes,
            onlineCount,
            bossStatuses: cachedBossStatuses,
            party: buildPartyInfo(s.player!),
            guild: buildGuildInfo(s.player!),
            storage: getStorageViewForSession(s),
            trade: buildTradeView(s.player!.id),
            towerRun: buildTowerRunView(s.player!),
            dungeonRun: buildDungeonRunView(s.player!),
            duel: buildDuelView(s.player!),
            siege: siegeView,
            marketListings: marketListingsView,
            mailbox: getMailboxForPlayer(s.player!),
            rankings: cachedRankings,
            eventWorld: buildServerEventWorldView(),
            gmPlayers: s.player?.isGm ? gmPlayersList : undefined,
          },
        });
        if (fx.length > 0 || tx.length > 0) {
          sendTo(s.ws, { type: 'effects', effects: fx, texts: tx });
        }
      }
    } else {
      pendingEffects[mapId].length = 0;
      pendingTexts[mapId].length = 0;
    }
  }
}, 50);

function applyMonsterHit(
  mob: MonsterEntity,
  mDef: (typeof MONSTERS)[string],
  player: PlayerState,
  mult: number,
  mapId: MapId,
  now: number,
  ailment?: 'burn' | 'freeze' | 'poison' | 'slow',
  ailmentMs?: number,
) {
  if (player.invulnUntil && player.invulnUntil > now) {
    addFloatingText(mapId, { x: player.x, y: player.y - 34, text: 'อมตะ!', tone: 'magic' });
    return;
  }
  const buffActive = player.buffUntil > now;
  const buffProfile = buffActive ? (player.activeBuffProfile ?? 'rally') : null;
  const derived = calculateDerivedStats(
    player.baseStats,
    player.level,
    player.equipped,
    player.classId,
    buffProfile ?? false,
    player.collectedSpirits,
    player.race,
    player.fashion,
    player.activePet,
    player.mountRank ?? 0,
    player.skillLevels,
    player.c3UnlockedJobs,
    getActiveEventBuffForPlayer(player, serverEventRuntime.activeEventId, now),
  );
  const towerAtkScale = mob.towerOwnerId && mob.towerFloor ? (getTowerFloorDef(mob.towerFloor)?.atkScale ?? 1) : 1;
  let dungeonAtkScale = 1;
  if (mob.dungeonInstanceId) {
    const dRun = dungeonRunsById.get(mob.dungeonInstanceId);
    const dDef = dRun ? getDungeonDef(dRun.dungeonId) : undefined;
    const stDef = dDef?.stages.find((st) => st.stage === mob.dungeonStage);
    dungeonAtkScale = stDef?.atkScale ?? 1;
  }
  const bossEnrageScale = mob.bossEnragedUntil && mob.bossEnragedUntil > now ? 1.22 : 1;
  const isMagicMob = mDef.behavior === 'kiter';
  const res = calculateDamage({
    atkPower: Math.round(mDef.atk * towerAtkScale * dungeonAtkScale * bossEnrageScale),
    targetDef: isMagicMob ? derived.mdef : derived.def,
    attackerHit: 85 + mDef.level * 3,
    targetFlee: derived.flee,
    critChance: 0.06,
    skillMultiplier: mult,
    isMagic: isMagicMob,
    attackerElement: mDef.element,
    targetElement: derived.defenseElement,
    targetCritResistPct: derived.critResistPct,
    targetMagicDodgePct: derived.magicDodgePct,
  });
  if (res.isMiss) {
    addFloatingText(mapId, { x: player.x, y: player.y - 32, text: isMagicMob ? 'MAGIC DODGE' : 'DODGE', tone: 'miss' });
    return;
  }
  if (res.elementRelation === 'heal') {
    const healed = Math.min(player.maxHp - player.hp, res.healTargetAmount);
    player.hp = Math.min(player.maxHp, player.hp + res.healTargetAmount);
    addFloatingText(mapId, {
      x: player.x,
      y: player.y - 34,
      text: `+${healed || res.healTargetAmount} (เกราะธาตุ!)`,
      tone: 'heal',
    });
    return;
  }
  let finalDamage = res.damage;
  let blockedHit = false;
  if (derived.blockChancePct && derived.blockChancePct > 0 && Math.random() * 100 < derived.blockChancePct) {
    finalDamage = Math.max(1, Math.round(finalDamage * 0.35));
    blockedHit = true;
  }
  if (buffProfile === 'guard') {
    finalDamage = Math.max(1, Math.round(finalDamage * 0.75));
  } else if (buffProfile === 'holy_ward') {
    finalDamage = Math.max(1, Math.round(finalDamage * 0.65));
  }
  player.hp = Math.max(0, player.hp - finalDamage);
  player.lastHurtAt = now;
  if (player.casting && finalDamage > player.maxHp * 0.08 && buffProfile !== 'holy_ward') {
    player.casting = null;
    addFloatingText(mapId, { x: player.x, y: player.y - 46, text: 'ถูกขัดจังหวะ!', tone: 'miss' });
  }
  addFloatingText(mapId, {
    x: player.x + (Math.random() - 0.5) * 14,
    y: player.y - 34,
    text: blockedHit ? `BLOCK! -${finalDamage}` : `-${finalDamage}`,
    tone: blockedHit ? 'miss' : 'player_hurt',
  });
  if (ailment && player.hp > 0 && finalDamage > 0) {
    player.ailmentDebuff = { kind: ailment, until: now + (ailmentMs ?? 3500) };
    const ailmentText: Record<'burn' | 'freeze' | 'poison' | 'slow', string> = {
      burn: 'ติดสถานะเผาไหม้!',
      freeze: 'หนาวสั่นชะงัก!',
      poison: 'ติดพิษร้าย!',
      slow: 'ติดหนืดเชื่องช้า!',
    };
    addFloatingText(mapId, {
      x: player.x,
      y: player.y - 52,
      text: ailmentText[ailment],
      tone: 'magic',
    });
  }
}

async function startServer() {
  await serverDb.initialize();
  authSessions.clear();
  for (const [tokenHash, session] of await serverDb.loadAuthSessions()) {
    authSessions.set(tokenHash, session);
  }
  await serverDb.removeExpiredAuthSessions();
  guilds.clear();
  for (const [id, guild] of Object.entries(serverDb.getAllGuilds())) guilds.set(id, guild);
  Object.assign(siegeRuntime, serverDb.getSiegeState());

  if (process.env.NODE_ENV === 'production' && !process.env.CORS_ALLOWED_ORIGINS?.trim()) {
    throw new Error('CORS_ALLOWED_ORIGINS must contain the exact frontend origins in production.');
  }

  const allowedOrigins = new Set(
    (process.env.CORS_ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
      .map((origin) => new URL(origin).origin),
  );
  if (process.env.NODE_ENV !== 'production') {
    allowedOrigins.add('http://localhost:3000');
    allowedOrigins.add('http://127.0.0.1:3000');
  }
  const originIsAllowed = (origin: string, requestHost?: string): boolean => {
    try {
      const parsed = new URL(origin);
      return (
        allowedOrigins.has(parsed.origin) ||
        (process.env.NODE_ENV !== 'production' && parsed.host.toLowerCase() === requestHost?.toLowerCase())
      );
    } catch {
      return false;
    }
  };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=63072000');
    }

    const origin = req.headers.origin;
    if (origin) {
      if (!originIsAllowed(origin, req.headers.host)) {
        res.status(403).json({ error: 'Origin not allowed' });
        return;
      }
      const normalizedOrigin = new URL(origin).origin;
      res.setHeader('Access-Control-Allow-Origin', normalizedOrigin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Vary', 'Origin');
    }

    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });
  app.use(express.json({ limit: '256kb' }));
  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 256 * 1024, perMessageDeflate: false });

  server.on('upgrade', (req, socket, head) => {
    try {
      const { pathname } = new URL(req.url || '/', 'http://localhost');
      const origin = req.headers.origin;
      if (
        (origin && !originIsAllowed(origin, req.headers.host)) ||
        (process.env.NODE_ENV === 'production' && !origin)
      ) {
        socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
      if (pathname !== '/ws') {
        socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
      if (wss.clients.size >= MAX_WEBSOCKET_CONNECTIONS) {
        socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
        socket.destroy();
        return;
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } catch {
      socket.destroy();
    }
  });

  const aliveByWs = new WeakMap<WebSocket, boolean>();
  const wsMessageWindows = new WeakMap<WebSocket, { startedAt: number; count: number }>();
  const wsHeartbeat = setInterval(() => {
    for (const client of wss.clients) {
      if (aliveByWs.get(client) === false) {
        try {
          client.terminate();
        } catch {
          // ignore
        }
        continue;
      }
      aliveByWs.set(client, false);
      try {
        if (client.readyState === WebSocket.OPEN) {
          client.ping();
        }
      } catch {
        // ignore
      }
    }
  }, 20000);
  wss.on('close', () => clearInterval(wsHeartbeat));

  wss.on('connection', (ws) => {
    aliveByWs.set(ws, true);
    wsMessageWindows.set(ws, { startedAt: Date.now(), count: 0 });
    sessions.set(ws, { ws, player: null, lastSwingAt: 0, lastAttackVfx: undefined, lastPetSkillAt: 0 });
    ws.on('pong', () => {
      aliveByWs.set(ws, true);
    });
    ws.on('error', (err) => {
      console.warn('[ws] client socket error:', err instanceof Error ? err.message : err);
    });
    ws.on('message', (raw) => {
      aliveByWs.set(ws, true);
      const now = Date.now();
      const rateWindow = wsMessageWindows.get(ws);
      if (!rateWindow || now - rateWindow.startedAt >= 1000) {
        wsMessageWindows.set(ws, { startedAt: now, count: 1 });
      } else {
        rateWindow.count += 1;
        if (rateWindow.count > MAX_WEBSOCKET_MESSAGES_PER_SECOND) {
          ws.close(1008, 'Message rate limit exceeded');
          return;
        }
      }
      let msg: ClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        // Ignore malformed JSON packets
        return;
      }
      try {
        handleClientMessage(ws, msg);
      } catch (err) {
        console.error('[ws] handleClientMessage error for', msg?.type, err);
      }
    });
    ws.on('close', () => {
      const s = sessions.get(ws);
      if (s?.player) {
        const now = Date.now();
        cancelTradeForPlayer(s.player.id, `${s.player.name} ออกจากเกม`);
        cleanupTowerRunForPlayer(s.player.id);
        removePlayerFromDungeonRun(s.player.id);
        if (s.player.activeDuelId) {
          const duel = duelsById.get(s.player.activeDuelId);
          if (duel) {
            const oppId = duel.playerA === s.player.id ? duel.playerB : duel.playerA;
            const oppSess = findSessionByPlayerId(oppId);
            if (oppSess?.player) {
              endDuelWithWinner(duel, oppSess.player, s.player, 'ฝ่ายตรงข้ามออกจากเกม', now);
            } else {
              duelsById.delete(duel.id);
              s.player.activeDuelId = null;
            }
          }
        }
        removePlayerFromParty(s.player);
        persistPlayer(s.player, true);
      }
      sessions.delete(ws);
    });
  });

  app.get('/api/health', async (_req, res) => {
    const ready = await serverDb.isReady();
    res.status(ready ? 200 : 503).json({ ok: ready });
  });

  app.post('/api/auth/register', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (!checkAuthRateLimit(`reg:${ip}`, 15, 60_000)) {
      res.status(429).json({ error: 'ลองใหม่อีกครั้งในอีกสักครู่' });
      return;
    }
    const body = req.body as { username?: unknown; password?: unknown; migrateGuestKey?: unknown } | undefined;
    const username = normalizeUsername(body?.username);
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!isValidUsername(username)) {
      res.status(400).json({ error: 'ไอดีต้องใช้ตัวอักษรภาษาอังกฤษพิมพ์เล็ก ตัวเลข หรือ _ ความยาว 3-20 ตัว' });
      return;
    }
    if (password.length < 6 || password.length > 64) {
      res.status(400).json({ error: 'รหัสผ่านต้องมีความยาว 6-64 ตัวอักษร' });
      return;
    }
    if (serverDb.getAccount(username)) {
      res.status(409).json({ error: 'ไอดีนี้ถูกใช้งานแล้ว กรุณาเลือกไอดีอื่น' });
      return;
    }

    try {
      const account = serverDb.createAccount(username, hashPassword(password));
      let migratedCount = 0;
      const migrateGuestKey =
        typeof body?.migrateGuestKey === 'string' ? body.migrateGuestKey.trim().slice(0, 64) : '';
      if (/^acc_[a-z0-9_-]{4,60}$/i.test(migrateGuestKey)) {
        migratedCount = serverDb.migrateGuestToAccount(migrateGuestKey, account.accountKey);
      }
      await serverDb.flushAndWait();
      const token = await issueAuthSession(account.username, account.accountKey);
      res.json({
        ok: true,
        token,
        user: { username: account.username, accountKey: account.accountKey },
        migratedCount,
      });
    } catch {
      res.status(503).json({ error: 'ไม่สามารถบันทึกบัญชีได้ในขณะนี้ กรุณาลองเข้าสู่ระบบอีกครั้ง' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    if (!checkAuthRateLimit(`login:${ip}`, 25, 60_000)) {
      res.status(429).json({ error: 'พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่' });
      return;
    }
    const body = req.body as { username?: unknown; password?: unknown } | undefined;
    const username = normalizeUsername(body?.username);
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!isValidUsername(username) || !password) {
      res.status(400).json({ error: 'ไอดีหรือรหัสผ่านไม่ถูกต้อง' });
      return;
    }
    const account = serverDb.getAccount(username);
    if (!account || !verifyPassword(password, account.passwordHash)) {
      res.status(401).json({ error: 'ไอดีหรือรหัสผ่านไม่ถูกต้อง' });
      return;
    }

    try {
      serverDb.touchAccountLogin(account.username);
      await serverDb.flushAndWait();
      const token = await issueAuthSession(account.username, account.accountKey);
      res.json({
        ok: true,
        token,
        user: { username: account.username, accountKey: account.accountKey },
      });
    } catch {
      res.status(503).json({ error: 'ไม่สามารถตรวจสอบบัญชีได้ในขณะนี้ กรุณาลองอีกครั้ง' });
    }
  });

  app.get('/api/auth/me', (req, res) => {
    const token = extractBearerToken(req);
    const sess = getAuthSessionByToken(token);
    if (!sess) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    res.json({ ok: true, user: { username: sess.username, accountKey: sess.accountKey } });
  });

  app.post('/api/auth/logout', async (req, res) => {
    const token = extractBearerToken(req);
    if (token && /^[a-f0-9]{64}$/i.test(token)) {
      const tokenHash = hashAuthToken(token);
      authSessions.delete(tokenHash);
      try {
        await serverDb.deleteAuthSession(tokenHash);
      } catch {
        res.status(503).json({ error: 'ไม่สามารถออกจากระบบได้ในขณะนี้' });
        return;
      }
    }
    res.json({ ok: true });
  });

  app.get('/api/characters', (req, res) => {
    const authSess = getAuthSessionByToken(extractBearerToken(req));
    const requestedKey = String(req.query.accountKey || 'default').trim().slice(0, 64) || 'default';
    if (
      (isRegisteredAccountKey(requestedKey) && (!authSess || authSess.accountKey !== requestedKey)) ||
      (!authSess && !isGuestAccountKey(requestedKey))
    ) {
      res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนโหลดตัวละครของไอดีนี้' });
      return;
    }
    const accountKey = authSess ? authSess.accountKey : requestedKey;
    res.json({ characters: serverDb.listCharactersByAccount(accountKey) });
  });

  app.post('/api/characters/save', async (req, res) => {
    const body = req.body as Partial<PlayerState> | undefined;
    if (!body || typeof body.name !== 'string' || typeof body.classId !== 'string') {
      res.status(400).json({ error: 'Invalid character payload' });
      return;
    }
    const name = body.name.trim();
    if (name.length < 2 || name.length > 20 || /[\u0000-\u001f<>]/u.test(name)) {
      res.status(400).json({ error: 'Invalid character name' });
      return;
    }
    const authSess = getAuthSessionByToken(extractBearerToken(req));
    const requestedKey = typeof body.accountKey === 'string' ? body.accountKey.trim().slice(0, 64) : 'default';
    if (
      (isRegisteredAccountKey(requestedKey) && (!authSess || authSess.accountKey !== requestedKey)) ||
      (!authSess && !isGuestAccountKey(requestedKey))
    ) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const accountKey = authSess ? authSess.accountKey : requestedKey;
    const existingServerChar = body.characterId ? serverDb.getCharacter(String(body.characterId)) : null;
    if (existingServerChar) {
      if ((existingServerChar.accountKey || 'default') !== accountKey) {
        res.status(403).json({ error: 'Forbidden' });
        return;
      }
      res.status(409).json({ error: 'Character state is server-authoritative; join the game to save updates.' });
      return;
    }

    const race = body.race === 'asura' ? 'asura' : 'human';
    const requestedClass = Object.prototype.hasOwnProperty.call(CLASSES, body.classId)
      ? (body.classId as keyof typeof CLASSES)
      : undefined;
    const defaultClass = race === 'asura' ? 'apprentice' : 'cadet';
    const classId = requestedClass && CLASSES[requestedClass].race === race ? requestedClass : defaultClass;
    const created = createStarterPlayer(nextUid('plr'), name, classId, body.fashion);
    created.race = race;
    created.accountKey = accountKey;
    created.characterId = nextUid('chr');
    const saved = serverDb.saveCharacter(created, true);
    try {
      await serverDb.flushAndWait();
    } catch {
      res.status(503).json({ error: 'Unable to save character right now.' });
      return;
    }
    res.json({ ok: true, characterId: saved.characterId, updatedAt: saved.updatedAt });
  });

  app.delete('/api/characters/:characterId', async (req, res) => {
    const characterId = String(req.params.characterId || '').trim();
    const authSess = getAuthSessionByToken(extractBearerToken(req));
    const requestedKey = req.query.accountKey ? String(req.query.accountKey).trim().slice(0, 64) : undefined;
    if (
      (requestedKey && isRegisteredAccountKey(requestedKey) && (!authSess || authSess.accountKey !== requestedKey)) ||
      (!authSess && (!requestedKey || !isGuestAccountKey(requestedKey)))
    ) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const accountKey = authSess ? authSess.accountKey : requestedKey!;
    const existing = serverDb.getCharacter(characterId);
    if (existing && (existing.accountKey || 'default') !== accountKey) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
    const deleted = serverDb.deleteCharacter(characterId, accountKey);
    if (deleted) {
      try {
        await serverDb.flushAndWait();
      } catch {
        res.status(503).json({ error: 'Unable to delete character right now.' });
        return;
      }
    }
    res.json({ ok: deleted });
  });

  interface DressCoreCachePayload {
    ver: string;
    drawn_full: string[];
    sheets: Record<string, string>;
    meta: Record<string, unknown>;
  }
  let dressCoreCache: DressCoreCachePayload | null = null;
  let dressCoreInflight: Promise<DressCoreCachePayload> | null = null;
  const dressAtlasCache = new Map<string, { contentType: string; data: Buffer }>();
  const asuraAssetCache = new Map<string, { contentType: string; data: Buffer }>();

  async function serveCachedUpstreamAsset(
    cacheKey: string,
    upstreamUrl: string,
    contentType: string,
    res: express.Response,
  ) {
    const cached = asuraAssetCache.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Content-Type', cached.contentType);
      res.send(cached.data);
      return;
    }
    try {
      const upstream = await fetch(upstreamUrl, { signal: AbortSignal.timeout(10000) });
      if (!upstream.ok) {
        res.status(upstream.status).json({ error: 'Upstream asset not found' });
        return;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (asuraAssetCache.size >= 1200) {
        const firstKey = asuraAssetCache.keys().next().value;
        if (firstKey) asuraAssetCache.delete(firstKey);
      }
      asuraAssetCache.set(cacheKey, { contentType, data: buf });
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Content-Type', contentType);
      res.send(buf);
    } catch {
      res.status(502).json({ error: 'Failed to fetch asset' });
    }
  }

  app.get('/api/asura-dress/core', async (_req, res) => {
    if (dressCoreCache) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.json(dressCoreCache);
      return;
    }
    try {
      if (!dressCoreInflight) {
        dressCoreInflight = (async () => {
          type RawDressCore = {
            ver?: string;
            drawn_full?: string[];
            sheets?: Record<string, string>;
            meta?: Record<string, unknown>;
          };
          let raw: RawDressCore | null = null;
          try {
            const r = await fetch('https://asura-wiki.online/dressdata/core', {
              signal: AbortSignal.timeout(10000),
            });
            if (r.ok) {
              raw = (await r.json()) as RawDressCore;
            }
          } catch {
            // Fall through to cached wiki_core.json if available
          }
          if (!raw && fs.existsSync('/tmp/wiki_core.json')) {
            try {
              raw = JSON.parse(fs.readFileSync('/tmp/wiki_core.json', 'utf8')) as RawDressCore;
            } catch {
              raw = null;
            }
          }
          const rawObj: RawDressCore = raw ?? {};
          const patched = patchDressCoreWithLocalDpacks({
            ver: rawObj.ver ?? '1',
            drawn_full: rawObj.drawn_full ?? [],
            sheets: rawObj.sheets ?? {},
            meta: rawObj.meta ?? {},
          });
          dressCoreCache = patched;
          return dressCoreCache;
        })().finally(() => {
          dressCoreInflight = null;
        });
      }
      const result = await dressCoreInflight;
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.json(result);
    } catch {
      res.status(502).json({ error: 'Failed to load dress core metadata' });
    }
  });

  app.get('/api/asura-dress/atlas/:kind/:file', async (req, res) => {
    const kind = String(req.params.kind || '').trim();
    const file = String(req.params.file || '').trim();
    if (!['ride', 'body', 'hair', 'helmet', 'mask', 'wing', 'weapon'].includes(kind)) {
      res.status(400).json({ error: 'Invalid atlas kind' });
      return;
    }
    if (!/^[a-z0-9_.-]+\.(json|png)$/i.test(file)) {
      res.status(400).json({ error: 'Invalid atlas file' });
      return;
    }

    const cacheKey = `${kind}/${file}`;
    const cached = dressAtlasCache.get(cacheKey);
    if (cached) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Content-Type', cached.contentType);
      res.send(cached.data);
      return;
    }

    const tryServeLocalDpackAtlas = (): boolean => {
      const m = file.match(/^(.+?)\.(?:([a-z])\.)?(json|png)$/i);
      if (!m) return false;
      const baseName = m[1];
      const sheetChar = (m[2] || (kind === 'ride' ? 'r' : kind === 'body' ? 'b' : 's')).toLowerCase();
      const ext = m[3].toLowerCase();
      const built = buildLocalAtlas(kind, baseName);
      if (!built) return false;
      let buf: Buffer | undefined;
      let contentType = 'application/json; charset=utf-8';
      if (ext === 'json') {
        buf = Buffer.from(JSON.stringify(built.json), 'utf8');
      } else {
        buf = built.sheets.get(sheetChar) ?? built.sheets.values().next().value;
        contentType = 'image/png';
      }
      if (!buf) return false;
      if (dressAtlasCache.size >= 1600) {
        const firstKey = dressAtlasCache.keys().next().value;
        if (firstKey) dressAtlasCache.delete(firstKey);
      }
      dressAtlasCache.set(cacheKey, { contentType, data: buf });
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Content-Type', contentType);
      res.send(buf);
      return true;
    };

    // For local-only weapon kind or local-first files, check local D-PACK first
    if (kind === 'weapon' && tryServeLocalDpackAtlas()) {
      return;
    }

    try {
      const upstream = await fetch(
        `https://asura-wiki.online/assets/img/dress-atlas/${kind}/${encodeURIComponent(file)}`,
        { signal: AbortSignal.timeout(8000) },
      );
      if (!upstream.ok) {
        if (tryServeLocalDpackAtlas()) return;
        res.status(upstream.status).json({ error: 'Upstream atlas not found' });
        return;
      }
      const arrBuf = await upstream.arrayBuffer();
      const buf = Buffer.from(arrBuf);
      const contentType = file.endsWith('.json') ? 'application/json; charset=utf-8' : 'image/png';
      if (dressAtlasCache.size >= 1600) {
        const firstKey = dressAtlasCache.keys().next().value;
        if (firstKey) dressAtlasCache.delete(firstKey);
      }
      dressAtlasCache.set(cacheKey, { contentType, data: buf });
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.setHeader('Content-Type', contentType);
      res.send(buf);
    } catch {
      if (tryServeLocalDpackAtlas()) return;
      res.status(502).json({ error: 'Failed to fetch atlas asset' });
    }
  });

  app.get('/api/asura-dress/item-sheet/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^small_\d+\.png$/i.test(file)) {
      res.status(400).json({ error: 'Invalid item sheet file' });
      return;
    }
    await serveCachedUpstreamAsset(
      `item/${file}`,
      `https://asura-wiki.online/assets/img/items/${encodeURIComponent(file)}`,
      'image/png',
      res,
    );
  });

  app.get('/api/asura-dress/buff-sheet/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^buff_\d+\.png$/i.test(file)) {
      res.status(400).json({ error: 'Invalid buff sheet file' });
      return;
    }
    await serveCachedUpstreamAsset(
      `buff/${file}`,
      `https://asura-wiki.online/assets/img/buffs/${encodeURIComponent(file)}`,
      'image/png',
      res,
    );
  });

  app.get('/api/asura-dress/npc/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^[a-z0-9_.-]+\.png$/i.test(file)) {
      res.status(400).json({ error: 'Invalid npc file' });
      return;
    }
    await serveCachedUpstreamAsset(
      `npc/${file}`,
      `https://asura-wiki.online/assets/img/npc/${encodeURIComponent(file)}`,
      'image/png',
      res,
    );
  });

  app.get('/api/asura-dress/monster/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^[a-z0-9_.-]+\.(gif|png)$/i.test(file)) {
      res.status(400).json({ error: 'Invalid monster file' });
      return;
    }
    const contentType = file.toLowerCase().endsWith('.png') ? 'image/png' : 'image/gif';
    await serveCachedUpstreamAsset(
      `monster/${file}`,
      `https://asura-wiki.online/assets/img/monsters/${encodeURIComponent(file)}`,
      contentType,
      res,
    );
  });

  app.get('/api/asura-dress/shadow/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^(player|medium)\.png$/i.test(file)) {
      res.status(400).json({ error: 'Invalid shadow file' });
      return;
    }
    await serveCachedUpstreamAsset(
      `shadow/${file}`,
      `https://asura-wiki.online/assets/img/ui/shadow/${encodeURIComponent(file)}`,
      'image/png',
      res,
    );
  });

  app.get('/api/asura-dress/effects/:name/:file', async (req, res) => {
    const name = String(req.params.name || '').trim();
    const file = String(req.params.file || '').trim();
    if (!/^[a-z0-9_.-]+$/i.test(name) || !/^[a-z0-9_.-]+\.(json|png)$/i.test(file)) {
      res.status(400).json({ error: 'Invalid effect file' });
      return;
    }
    if (hasLocalSkillEffect(name)) {
      const localEff = synthesizePopupEffect(name);
      if (localEff) {
        if (file === 'effect.json') {
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.json(localEff.json);
          return;
        }
        if (file === 'sheet.png') {
          res.setHeader('Cache-Control', 'public, max-age=86400');
          res.setHeader('Content-Type', 'image/png');
          res.send(localEff.sheetPng);
          return;
        }
      }
    }
    const contentType = file.endsWith('.json') ? 'application/json; charset=utf-8' : 'image/png';
    await serveCachedUpstreamAsset(
      `fx/${name}/${file}`,
      `https://asura-wiki.online/assets/img/effects/${encodeURIComponent(name)}/${encodeURIComponent(file)}`,
      contentType,
      res,
    );
  });

  app.get('/api/asura-dress/map/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^(big|minimap)_[a-z0-9_]+\.png$/i.test(file)) {
      res.status(400).json({ error: 'Invalid map image file' });
      return;
    }
    await serveCachedUpstreamAsset(
      `map/${file}`,
      `https://asura-wiki.online/assets/img/maps/${encodeURIComponent(file)}`,
      'image/png',
      res,
    );
  });

  app.get('/api/asura-dress/emblem/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^[a-z0-9_.-]+\.png$/i.test(file)) {
      res.status(400).json({ error: 'Invalid emblem file' });
      return;
    }
    await serveCachedUpstreamAsset(
      `emblem/${file}`,
      `https://asura-wiki.online/assets/img/emblems/${encodeURIComponent(file)}`,
      'image/png',
      res,
    );
  });

  app.get('/api/asura-dress/status/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^[a-z0-9_.-]+\.png$/i.test(file)) {
      res.status(400).json({ error: 'Invalid status portrait file' });
      return;
    }
    await serveCachedUpstreamAsset(
      `status/${file}`,
      `https://asura-wiki.online/assets/img/status/${encodeURIComponent(file)}`,
      'image/png',
      res,
    );
  });

  app.get('/api/asura-dress/worldmap-icon/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^[a-z0-9_.-]+\.png$/i.test(file)) {
      res.status(400).json({ error: 'Invalid worldmap icon file' });
      return;
    }
    await serveCachedUpstreamAsset(
      `worldmap/icons/${file}`,
      `https://asura-wiki.online/assets/img/worldmap/icons/${encodeURIComponent(file)}`,
      'image/png',
      res,
    );
  });

  app.get('/api/asura-dress/worldmap-cell/:file', async (req, res) => {
    const file = String(req.params.file || '').trim();
    if (!/^[a-z0-9_.-]+\.png$/i.test(file)) {
      res.status(400).json({ error: 'Invalid worldmap cell file' });
      return;
    }
    await serveCachedUpstreamAsset(
      `worldmap/cell/${file}`,
      `https://asura-wiki.online/assets/img/worldmap/cell/${encodeURIComponent(file)}`,
      'image/png',
      res,
    );
  });

  // --- Local D-PACK2 Archive Endpoints ---
  app.get('/api/asura-pack/catalog', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(buildDpackCatalog(dressCoreCache?.sheets));
  });

  app.get('/api/asura-pack/npc-job/:jobFile', (req, res) => {
    const jobId = String(req.params.jobFile || '').replace(/\.png$/i, '').trim();
    if (!/^[a-z0-9_]{1,40}$/i.test(jobId)) {
      res.status(400).json({ error: 'Invalid job id' });
      return;
    }
    const png = renderJobPortraitPng(jobId);
    if (!png) {
      res.status(404).json({ error: 'Job portrait not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  app.get('/api/asura-pack/emotion/:idFile', (req, res) => {
    const idStr = String(req.params.idFile || '').replace(/\.png$/i, '').trim();
    if (!/^\d{1,4}$/.test(idStr)) {
      res.status(400).json({ error: 'Invalid emotion id' });
      return;
    }
    const png = renderEmotionStripPng(Number(idStr));
    if (!png) {
      res.status(404).json({ error: 'Emotion not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  app.get('/api/asura-pack/sticker/:idFile', (req, res) => {
    const idStr = String(req.params.idFile || '').replace(/\.png$/i, '').trim();
    if (!/^\d{1,4}$/.test(idStr)) {
      res.status(400).json({ error: 'Invalid sticker id' });
      return;
    }
    const png = renderStickerStripPng(Number(idStr));
    if (!png) {
      res.status(404).json({ error: 'Sticker not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  app.get('/api/asura-pack/guildicon/:idFile', (req, res) => {
    const idStr = String(req.params.idFile || '').replace(/\.png$/i, '').trim();
    if (!/^\d{1,4}$/.test(idStr)) {
      res.status(400).json({ error: 'Invalid guild icon id' });
      return;
    }
    const png = renderGuildIconPng(Number(idStr));
    if (!png) {
      res.status(404).json({ error: 'Guild icon not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  app.get('/api/asura-pack/preview/:group/:nameFile', (req, res) => {
    const group = String(req.params.group || '').trim();
    const rawName = String(req.params.nameFile || '').replace(/\.png$/i, '').trim();
    if (!/^[a-z0-9_.-]{1,80}$/i.test(rawName)) {
      res.status(400).json({ error: 'Invalid asset name' });
      return;
    }
    const folderMap: Record<string, string[]> = {
      dungeon: ['image'],
      event: ['image'],
      library: ['image'],
      pass: ['image'],
      story: ['image'],
      prof: ['image'],
      weapon: ['component', 'weapon'],
      mask: ['component', 'mask'],
      helmet: ['component', 'helmet'],
      wing: ['component', 'wing'],
      ride: ['monster'],
    };
    const subParts = folderMap[group];
    if (!subParts) {
      res.status(400).json({ error: 'Invalid group' });
      return;
    }
    const frameIdx = Math.max(0, Math.min(200, Number(req.query.f) || 0));
    const png = renderSingleFramePng(path.join(...subParts, `${rawName}.dat`), frameIdx);
    if (!png) {
      res.status(404).json({ error: 'Preview asset not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  // --- Local D-PACK2 Archive Endpoints ---
  app.get('/api/asura-pack/catalog', (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(buildDpackCatalog(dressCoreCache?.sheets));
  });

  app.get('/api/asura-pack/npc-job/:jobFile', (req, res) => {
    const jobId = String(req.params.jobFile || '').replace(/\.png$/i, '').trim();
    if (!/^[a-z0-9_]{1,40}$/i.test(jobId)) {
      res.status(400).json({ error: 'Invalid job id' });
      return;
    }
    const png = renderJobPortraitPng(jobId);
    if (!png) {
      res.status(404).json({ error: 'Job portrait not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  app.get('/api/asura-pack/emotion/:idFile', (req, res) => {
    const idStr = String(req.params.idFile || '').replace(/\.png$/i, '').trim();
    if (!/^\d{1,4}$/.test(idStr)) {
      res.status(400).json({ error: 'Invalid emotion id' });
      return;
    }
    const png = renderEmotionStripPng(Number(idStr));
    if (!png) {
      res.status(404).json({ error: 'Emotion not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  app.get('/api/asura-pack/sticker/:idFile', (req, res) => {
    const idStr = String(req.params.idFile || '').replace(/\.png$/i, '').trim();
    if (!/^\d{1,4}$/.test(idStr)) {
      res.status(400).json({ error: 'Invalid sticker id' });
      return;
    }
    const png = renderStickerStripPng(Number(idStr));
    if (!png) {
      res.status(404).json({ error: 'Sticker not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  app.get('/api/asura-pack/guildicon/:idFile', (req, res) => {
    const idStr = String(req.params.idFile || '').replace(/\.png$/i, '').trim();
    if (!/^\d{1,4}$/.test(idStr)) {
      res.status(400).json({ error: 'Invalid guild icon id' });
      return;
    }
    const png = renderGuildIconPng(Number(idStr));
    if (!png) {
      res.status(404).json({ error: 'Guild icon not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  app.get('/api/asura-pack/preview/:group/:nameFile', (req, res) => {
    const group = String(req.params.group || '').trim();
    const rawName = String(req.params.nameFile || '').replace(/\.png$/i, '').trim();
    if (!/^[a-z0-9_.-]{1,80}$/i.test(rawName)) {
      res.status(400).json({ error: 'Invalid asset name' });
      return;
    }
    const folderMap: Record<string, string[]> = {
      dungeon: ['image'],
      event: ['image'],
      library: ['image'],
      pass: ['image'],
      story: ['image'],
      prof: ['image'],
      weapon: ['component', 'weapon'],
      mask: ['component', 'mask'],
      helmet: ['component', 'helmet'],
      wing: ['component', 'wing'],
      ride: ['monster'],
    };
    const subParts = folderMap[group];
    if (!subParts) {
      res.status(400).json({ error: 'Invalid group' });
      return;
    }
    const frameIdx = Math.max(0, Math.min(200, Number(req.query.f) || 0));
    const png = renderSingleFramePng(path.join(...subParts, `${rawName}.dat`), frameIdx);
    if (!png) {
      res.status(404).json({ error: 'Preview asset not found' });
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('Content-Type', 'image/png');
    res.send(png);
  });

  const wikiMapCache = new Map<
    string,
    {
      slug: string;
      dimensions: string;
      bigImgUrl: string;
      minimapUrl: string;
      pins: Array<{ kind: 'npc' | 'por'; cell: string; ids: string; leftPct: number; topPct: number; label: string }>;
      npcs: Array<{ key: string; name: string; role: string; coord: string; imgUrl: string }>;
      portals: Array<{ targetSlug: string; targetName: string; coord: string }>;
      monsters: Array<{ id: string; name: string; meta: string; imgUrl: string }>;
    }
  >();

  app.get('/api/wiki-map/:slug', async (req, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!/^[a-z0-9_]{1,80}$/i.test(slug)) {
      res.status(400).json({ error: 'Invalid map slug' });
      return;
    }

    const cached = wikiMapCache.get(slug);
    if (cached) {
      res.json(cached);
      return;
    }

    const fallback = {
      slug,
      dimensions: '256 x 256',
      bigImgUrl: `https://asura-wiki.online/assets/img/maps/big_${slug}.png`,
      minimapUrl: `https://asura-wiki.online/assets/img/maps/minimap_${slug}.png`,
      pins: [] as Array<{ kind: 'npc' | 'por'; cell: string; ids: string; leftPct: number; topPct: number; label: string }>,
      npcs: [] as Array<{ key: string; name: string; role: string; coord: string; imgUrl: string }>,
      portals: [] as Array<{ targetSlug: string; targetName: string; coord: string }>,
      monsters: [] as Array<{ id: string; name: string; meta: string; imgUrl: string }>,
    };

    try {
      const response = await fetch(`https://asura-wiki.online/maps/${encodeURIComponent(slug)}`, {
        signal: AbortSignal.timeout(6500),
      });
      if (!response.ok) {
        res.json(fallback);
        return;
      }
      const html = await response.text();

      const dimMatch = html.match(/<header class="md-head"><h1>[^<]*<small>[^<]*·\s*([^<]+)<\/small>/);
      const dimensions = dimMatch ? dimMatch[1].trim() : '256 x 256';

      const pins: typeof fallback.pins = [];
      const pinsBlock = html.match(/id="md-pins">([\s\S]*?)<\/div>\s*<\/div>/);
      if (pinsBlock) {
        for (const pm of pinsBlock[1].matchAll(
          /<button[^>]*data-kind="(npc|por)"[^>]*data-cell="([^"]*)"[^>]*data-ids="([^"]*)"[^>]*style="left:([\d.]+)%;top:([\d.]+)%"[^>]*aria-label="([^"]*)"/g,
        )) {
          pins.push({
            kind: pm[1] as 'npc' | 'por',
            cell: pm[2],
            ids: pm[3],
            leftPct: Number(pm[4]),
            topPct: Number(pm[5]),
            label: pm[6],
          });
        }
      }

      const npcs: typeof fallback.npcs = [];
      const npcSecIdx = html.indexOf('id="md-p-npc"');
      const porSecIdx = html.indexOf('id="md-p-por"');
      const monSecIdx = html.indexOf('id="md-p-mon"');

      if (npcSecIdx >= 0 && porSecIdx > npcSecIdx) {
        const npcHtml = html.slice(npcSecIdx, porSecIdx);
        for (const nm of npcHtml.matchAll(
          /<div class="md-row npc"[^>]*data-key="([^"]*)"[\s\S]*?<img class="npcimg" src="([^"]*)"[\s\S]*?<b>([^<]*)<\/b>(?:<small>([^<]*)<\/small>)?<span class="md-coord">([^<]*)<\/span>/g,
        )) {
          const imgPath = nm[2].startsWith('http') ? nm[2] : `https://asura-wiki.online${nm[2]}`;
          npcs.push({
            key: nm[1],
            name: nm[3].trim(),
            role: (nm[4] || '').trim(),
            coord: nm[5].trim(),
            imgUrl: imgPath,
          });
        }
      }

      const portals: typeof fallback.portals = [];
      if (porSecIdx >= 0 && monSecIdx > porSecIdx) {
        const porHtml = html.slice(porSecIdx, monSecIdx);
        for (const pm of porHtml.matchAll(
          /<div class="md-row" data-kind="por" data-key="([^"]*)"[\s\S]*?<b>([^<]*)<\/b>[\s\S]*?(?:data-cell="([^"]*)")?/g,
        )) {
          portals.push({
            targetSlug: pm[1],
            targetName: pm[2].trim(),
            coord: (pm[3] || '').trim(),
          });
        }
      }

      const monsters: typeof fallback.monsters = [];
      if (monSecIdx >= 0) {
        const monHtml = html.slice(monSecIdx, monSecIdx + 12000);
        for (const mm of monHtml.matchAll(
          /<div class="md-row mon"[^>]*data-key="([^"]*)"[\s\S]*?<img class="monport" src="([^"]*)"[\s\S]*?<b>([^<]*)<\/b><small>([^<]*)<\/small>/g,
        )) {
          const imgPath = mm[2].startsWith('http') ? mm[2] : `https://asura-wiki.online${mm[2]}`;
          monsters.push({
            id: mm[1],
            name: mm[3].trim(),
            meta: mm[4].trim(),
            imgUrl: imgPath,
          });
        }
      }

      const result = {
        slug,
        dimensions,
        bigImgUrl: fallback.bigImgUrl,
        minimapUrl: fallback.minimapUrl,
        pins,
        npcs,
        portals,
        monsters,
      };
      if (wikiMapCache.size >= 300) {
        const firstKey = wikiMapCache.keys().next().value;
        if (firstKey) wikiMapCache.delete(firstKey);
      }
      wikiMapCache.set(slug, result);
      res.json(result);
    } catch {
      res.json(fallback);
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Asurin Online server listening on http://0.0.0.0:${PORT}`);
  });

  let shuttingDown = false;
  const gracefulShutdown = (signal: NodeJS.Signals) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.info(`[server] ${signal} received; draining connections and saving state.`);
    clearInterval(dbFlushTimer);
    clearInterval(wsHeartbeat);
    const hardStop = setTimeout(() => process.exit(1), 12_000);
    hardStop.unref();
    for (const client of wss.clients) {
      try {
        client.close(1001, 'Server shutting down');
      } catch {
        client.terminate();
      }
    }
    const forceClose = setTimeout(() => {
      for (const client of wss.clients) client.terminate();
    }, 3_000);
    forceClose.unref();
    server.close(() => {
      clearTimeout(forceClose);
      void serverDb
        .close()
        .then(() => clearTimeout(hardStop))
        .catch(() => {
          process.exitCode = 1;
        });
    });
  };
  process.once('SIGINT', gracefulShutdown);
  process.once('SIGTERM', gracefulShutdown);
}

startServer().catch((error) => {
  console.error('[server] startup failed:', error instanceof Error ? error.message : 'unknown error');
  void serverDb.close().catch(() => {
    process.exitCode = 1;
  });
  process.exitCode = 1;
});
