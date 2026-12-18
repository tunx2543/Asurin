import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  CalendarHeart,
  ChevronDown,
  ChevronUp,
  Crown,
  Eye,
  EyeOff,
  Gem,
  Globe,
  Hammer,
  LayoutGrid,
  Library,
  Maximize2,
  MessageSquare,
  Minimize2,
  Minus,
  Package,
  Pause,
  Plus,
  Save,
  Settings,
  Shield,
  Shirt,
  Skull,
  Smile,
  Sparkles,
  Store,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { toProxiedMinimapUrl, toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';
import { CLASSES, JOB_ORDER, JOBS, MAPS, MONSTERS, NPCS } from '../shared/gameData';
import { resolveNpcProfile } from '../shared/npcCatalog';
import {
  AMMO_KIND_LABELS,
  canAdvanceJob,
  canDrawSpirit,
  createDefaultHotbar,
  createDefaultHotbarPage2,
  ELEMENT_OPTIONS,
  findJobSkillById,
  getBuffProfileLabel,
  getEffectiveSkillLevel,
  getItemDef,
  getJobActiveSkills,
  getRequiredAmmoKind,
  getSkillEffectiveStats,
  getWeightStatus,
  TILE_LOGICAL,
} from '../shared/rules';
import type {
  BossStatusEntry,
  ChatMessage,
  ClientSettings,
  DungeonRunView,
  GatheringNodeEntity,
  GuildInfo,
  LootDrop,
  MonsterEntity,
  PartyInfo,
  PlayerState,
  PublicPlayer,
  ServerEventStateView,
  WeaponElement,
} from '../shared/types';
import { getSeasonalEventForDate } from '../shared/asuraEventsData';
import { AsuraItemIcon, AsuraSkillIcon } from './AsuraItemIcon';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

export type HudModalId =
  | 'status'
  | 'inventory'
  | 'quests'
  | 'jobs'
  | 'dressroom'
  | 'wiki'
  | 'events'
  | 'bosses'
  | 'worldmap'
  | 'professions'
  | 'systems'
  | 'storage'
  | 'gacha'
  | 'premiumshop'
  | 'party'
  | 'guild'
  | 'trade'
  | 'settings';

interface GameHUDProps {
  self: PlayerState;
  players: PublicPlayer[];
  monsters: MonsterEntity[];
  loot: LootDrop[];
  gatheringNodes?: GatheringNodeEntity[];
  onlineCount: number;
  bossStatuses?: BossStatusEntry[];
  dungeonRun?: DungeonRunView | null;
  party?: PartyInfo | null;
  guild?: GuildInfo | null;
  eventWorld?: ServerEventStateView | null;
  selectedMonster: MonsterEntity | null;
  selectedPeer?: PublicPlayer | null;
  chatMessages: ChatMessage[];
  muted: boolean;
  autoHunt?: boolean;
  activeModal: HudModalId | null;
  settings: ClientSettings;
  isTouchLayout: boolean;
  isShortLandscape: boolean;
  isFullscreen: boolean;
  cleanHud: boolean;
  onToggleFullscreen: () => void;
  onToggleCleanHud: () => void;
  onChangeZoom: (zoom: number) => void;
  onSaveCharacter: () => void;
  onInviteParty: (playerId: string) => void;
  onInviteGuild: (playerId: string) => void;
  onRequestTrade: (playerId: string) => void;
  onClearSelectedPeer: () => void;
  onToggleModal: (modal: HudModalId) => void;
  onToggleMute: () => void;
  onToggleAutoHunt?: () => void;
  onSelectElement?: (element: WeaponElement) => void;
  onPause: () => void;
  hotbarPage?: 1 | 2;
  onToggleHotbarPage?: () => void;
  onTriggerHotbarSlot: (slotIndex: number, page?: 1 | 2) => void;
  onBasicAttack: () => void;
  onInteractOrPickup: () => void;
  onSendChat: (channel: 'world' | 'map' | 'party' | 'guild', text: string) => void;
  onSendEmote?: (kind: 'emotion' | 'sticker', id: number) => void;
  onDungeonAction?: (action: 'enter' | 'next_stage' | 'leave', dungeonId?: string) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  self,
  players,
  monsters,
  loot,
  gatheringNodes = [],
  onlineCount,
  bossStatuses = [],
  dungeonRun = null,
  party,
  guild,
  eventWorld = null,
  selectedMonster,
  selectedPeer,
  chatMessages,
  muted,
  autoHunt = false,
  activeModal,
  settings,
  isTouchLayout,
  isShortLandscape,
  isFullscreen,
  cleanHud,
  onToggleFullscreen,
  onToggleCleanHud,
  onChangeZoom,
  onSaveCharacter,
  onInviteParty,
  onInviteGuild,
  onRequestTrade,
  onClearSelectedPeer,
  onToggleModal,
  onToggleMute,
  onToggleAutoHunt,
  onSelectElement,
  onPause,
  hotbarPage = 1,
  onToggleHotbarPage,
  onTriggerHotbarSlot,
  onBasicAttack,
  onInteractOrPickup,
  onSendChat,
  onSendEmote,
  onDungeonAction,
}) => {
  const [emotePickerOpen, setEmotePickerOpen] = useState(false);
  const [emoteTab, setEmoteTab] = useState<'emotion' | 'sticker'>('emotion');
  const [emoteCatalog, setEmoteCatalog] = useState<{
    emotions: Array<{ id: number; frameCount: number; cellW: number; cellH: number; name: string }>;
    stickers: Array<{ id: number; frameCount: number; cellW: number; cellH: number; name: string }>;
  } | null>(null);

  useEffect(() => {
    if (!emotePickerOpen || emoteCatalog) return;
    void fetch('/api/asura-pack/catalog')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.emotions && data?.stickers) {
          setEmoteCatalog({ emotions: data.emotions, stickers: data.stickers });
        }
      })
      .catch(() => {});
  }, [emoteCatalog, emotePickerOpen]);
  const cls = CLASSES[self.classId] ?? CLASSES.cadet;
  const mapDef = MAPS[self.mapId] ?? MAPS.town;
  const [ghostHpPct, setGhostHpPct] = useState(100);
  const [chatText, setChatText] = useState('');
  const [chatChannel, setChatChannel] = useState<'world' | 'map' | 'party' | 'guild'>('world');
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatExpanded, setChatExpanded] = useState(false);
  const [minimapCollapsed, setMinimapCollapsed] = useState(false);
  const [detailsExpanded, setDetailsExpanded] = useState(false);
  const [partyCollapsed, setPartyCollapsed] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatLogRef = useRef<HTMLDivElement>(null);

  const hpPct = Math.max(0, Math.min(100, (self.hp / Math.max(1, self.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (self.mp / Math.max(1, self.maxMp)) * 100));
  const expPct = Math.max(0, Math.min(100, (self.exp / Math.max(1, self.expToNext)) * 100));

  useEffect(() => {
    const timer = setTimeout(() => setGhostHpPct(hpPct), 280);
    return () => clearTimeout(timer);
  }, [hpPct]);

  useEffect(() => {
    const now = Date.now();
    const allSkills = getJobActiveSkills(self.classId);
    const hasCd = allSkills.some((s) => (self.skillCooldowns[s.id] ?? 0) > now);
    const hasBuff = self.buffUntil > now;
    const hasCasting = Boolean(self.casting && self.casting.completesAt > now);
    if (!hasCd && !hasBuff && !hasCasting) return;
    const interval = setInterval(() => setNowTick(Date.now()), hasCasting ? 60 : 150);
    return () => clearInterval(interval);
  }, [self.buffUntil, self.casting, self.classId, self.skillCooldowns]);

  useEffect(() => {
    if (chatExpanded && chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [chatMessages.length, chatExpanded]);

  const countItem = (itemId: string) =>
    self.inventory.reduce((sum, it) => (it.itemId === itemId ? sum + it.quantity : sum), 0);

  const nearNpc = NPCS.find(
    (n) => n.mapId === self.mapId && Math.hypot(n.x - self.x, n.y - self.y) <= 86,
  );
  const nearPortal = mapDef.portals.find((p) => Math.hypot(p.x - self.x, p.y - self.y) <= p.radius + 60);
  const nearLoot = loot.find((l) => Math.hypot(l.x - self.x, l.y - self.y) <= 75);
  const nearNode = gatheringNodes.find((n) => n.alive && Math.hypot(n.x - self.x, n.y - self.y) <= 125);

  let interactLabel = '';
  if (nearLoot) {
    interactLabel = nearLoot.gold > 0 ? `เก็บ ${nearLoot.gold} G [E]` : `เก็บของ [E]`;
  } else if (nearNode) {
    interactLabel = `เก็บเกี่ยว ${nearNode.label} [E]`;
  } else if (nearNpc) {
    interactLabel = `คุยกับ ${nearNpc.name} (${resolveNpcProfile(nearNpc).badgeLabel}) [E]`;
  } else if (nearPortal) {
    interactLabel = `เข้าวาร์ป ${nearPortal.label} [E]`;
  }

  const completedQuestsCount = self.quests.filter((q) => q.status === 'completed').length;
  const aliveWorldBossCount = bossStatuses.filter((b) => b.rank === 'บอส' && b.alive).length;
  const hasJobOrSpiritAlert = JOB_ORDER.some((jid) => {
    const j = JOBS[jid];
    if (j.race !== self.race) return false;
    return (!self.unlockedJobs.includes(jid) && canAdvanceJob(self, jid).ok) || canDrawSpirit(self, jid).ok;
  });

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) {
      chatInputRef.current?.blur();
      return;
    }
    onSendChat(chatChannel, chatText);
    setChatText('');
    chatInputRef.current?.blur();
  };

  const hotbar =
    hotbarPage === 2
      ? Array.isArray(self.hotbarBindingsPage2) && self.hotbarBindingsPage2.length === 8
        ? self.hotbarBindingsPage2
        : createDefaultHotbarPage2(self.classId)
      : Array.isArray(self.hotbarBindings) && self.hotbarBindings.length === 8
        ? self.hotbarBindings
        : createDefaultHotbar(self.classId);

  const isC3Active = Boolean(self.c3UnlockedJobs?.includes(self.classId));
  const activeDyeRow = self.c3DyeByJob?.[self.classId] ?? 0;
  const weightStatus = getWeightStatus(self);
  const reqAmmoKind = getRequiredAmmoKind(self.equipped.weapon?.itemId);
  const equippedAmmo = self.equipped.ammo;
  const equippedAmmoDef = equippedAmmo ? getItemDef(equippedAmmo.itemId) : null;
  const ammoMismatch = Boolean(reqAmmoKind && equippedAmmoDef?.ammoKind !== reqAmmoKind);
  const ammoQty = ammoMismatch ? 0 : (equippedAmmo?.quantity ?? 0);
  const showAmmoBadge = Boolean(reqAmmoKind || (equippedAmmo && equippedAmmo.quantity > 0));
  const casting = self.casting && self.casting.completesAt > nowTick ? self.casting : null;
  const castProgress = casting
    ? Math.max(
        0,
        Math.min(1, (nowTick - casting.startedAt) / Math.max(1, casting.completesAt - casting.startedAt)),
      )
    : 0;

  const mmW = isShortLandscape ? 94 : 122;
  const mmH = isShortLandscape
    ? Math.max(58, Math.min(72, Math.round((mapDef.height / mapDef.width) * mmW)))
    : Math.max(74, Math.min(102, Math.round((mapDef.height / mapDef.width) * mmW)));
  const toMiniX = (wx: number) => (wx / mapDef.width) * mmW;
  const toMiniY = (wy: number) => (wy / mapDef.height) * mmH;
  const tileX = Math.floor(self.x / TILE_LOGICAL);
  const tileY = Math.floor(self.y / TILE_LOGICAL);

  const latestChat = chatMessages[chatMessages.length - 1];
  const hasAlerts =
    hasJobOrSpiritAlert || completedQuestsCount > 0 || self.statPoints > 0 || (self.skillPoints ?? 0) > 0;
  const showExpandedVitals = !isShortLandscape || detailsExpanded;

  const menuItems: Array<{
    id: HudModalId;
    label: string;
    keyHint: string;
    icon: React.ReactNode;
    badge?: number | string;
  }> = [
    { id: 'status', label: 'ตัวละคร & สกิล', keyHint: 'C', icon: <Shield className="w-3.5 h-3.5" />, badge: self.statPoints + (self.skillPoints ?? 0) || undefined },
    { id: 'inventory', label: 'กระเป๋า & สวมใส่', keyHint: 'I', icon: <Backpack className="w-3.5 h-3.5" /> },
    { id: 'jobs', label: 'สายอาชีพ/ดวงจิต', keyHint: 'J', icon: <Crown className="w-3.5 h-3.5" />, badge: hasJobOrSpiritAlert ? '!' : undefined },
    { id: 'dressroom', label: 'ห้องลองชุดแฟชั่น', keyHint: 'F', icon: <Shirt className="w-3.5 h-3.5" /> },
    { id: 'quests', label: 'ภารกิจ', keyHint: 'Q', icon: <BookOpen className="w-3.5 h-3.5" />, badge: completedQuestsCount || undefined },
    { id: 'party', label: 'ปาร์ตี้ & ผู้เล่น', keyHint: '', icon: <Users className="w-3.5 h-3.5 text-emerald-300" />, badge: party?.members.length },
    { id: 'guild', label: 'สมาคมกิลด์', keyHint: '', icon: <Shield className="w-3.5 h-3.5 text-amber-300" /> },
    { id: 'storage', label: 'คลังเก็บของ', keyHint: '', icon: <Package className="w-3.5 h-3.5 text-amber-200" /> },
    { id: 'gacha', label: 'ตู้กาชาปอง', keyHint: '', icon: <Sparkles className="w-3.5 h-3.5 text-amber-300" /> },
    { id: 'premiumshop', label: 'ร้านค้าโซล', keyHint: '', icon: <Store className="w-3.5 h-3.5 text-[#f6d97a]" /> },
    { id: 'professions', label: 'การงาน 20 สาย', keyHint: 'P', icon: <Hammer className="w-3.5 h-3.5 text-emerald-300" /> },
    { id: 'systems', label: 'ตีบวก/จุติ/คู่หู', keyHint: 'U', icon: <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" /> },
    { id: 'events', label: 'กิจกรรม & เทศกาล', keyHint: 'V', icon: <CalendarHeart className="w-3.5 h-3.5 text-rose-300" /> },
    { id: 'bosses', label: 'ดันเจี้ยน & บอส', keyHint: 'B', icon: <Skull className="w-3.5 h-3.5 text-red-400" />, badge: aliveWorldBossCount || undefined },
    { id: 'worldmap', label: 'แผนที่ 257 แมพ', keyHint: 'G', icon: <Globe className="w-3.5 h-3.5 text-sky-300" /> },
    { id: 'wiki', label: 'สารานุกรม Wiki', keyHint: 'K', icon: <Library className="w-3.5 h-3.5 text-sky-200" /> },
    { id: 'settings', label: self.isGm ? 'ตั้งค่า & GM' : 'ตั้งค่า', keyHint: '', icon: <Settings className="w-3.5 h-3.5 text-stone-200" /> },
  ];

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between hud-safe-inset">
      {hpPct < 30 && hpPct > 0 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ boxShadow: 'inset 0 0 80px rgba(220, 38, 38, 0.42)' }}
        />
      )}

      {/* TOP ROW — Sleek Edge-Pinned Corners */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP-LEFT: Compact Asura-Style Avatar + Vitals */}
        <div className="pointer-events-auto flex flex-col gap-1 max-w-[230px] sm:max-w-[270px]">
          <div className="flex items-center gap-1.5 bg-[#0d111a]/72 backdrop-blur-xs border border-[#a17b3e]/65 rounded-lg p-1 sm:p-1.5 shadow-lg">
            {/* Compact Avatar with Level Pill */}
            <button
              type="button"
              tabIndex={-1}
              title="ข้อมูลตัวละคร [C]"
              onClick={() => onToggleModal('status')}
              className={`relative rounded-md overflow-hidden border border-amber-400/70 shrink-0 bg-[#0b0e15] flex items-center justify-center cursor-pointer ${
                isShortLandscape ? 'w-9 h-9' : 'w-10 h-10 sm:w-11 sm:h-11'
              }`}
            >
              <CharacterPreviewCanvas
                race={self.race}
                classId={self.classId}
                fashion={self.fashion}
                weaponItemId={self.equipped.weapon?.itemId}
                weaponPlus={self.equipped.weapon?.plusLevel ?? 0}
                weaponColor={self.equipped.weapon?.debiumColor}
                mountRank={self.mountRank ?? 0}
                rebirthCount={self.rebirthCount ?? 0}
                buffActive={self.buffUntil > nowTick}
                buffProfile={self.activeBuffProfile ?? null}
                c3Awakened={isC3Active}
                c3DyeRow={activeDyeRow}
                width={40}
                height={40}
                scale={0.72}
              />
              <span className="absolute bottom-0 inset-x-0 bg-black/75 text-amber-300 font-mono-num text-[8px] font-bold leading-tight text-center">
                Lv.{self.level}
              </span>
            </button>

            {/* Name + HP/MP Bars */}
            <div className="min-w-[136px] sm:min-w-[168px] flex-1 space-y-0.5">
              <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] leading-tight">
                <div className="flex items-center gap-1 min-w-0">
                  {self.isGm && (
                    <span className="px-1 rounded bg-violet-600 text-white text-[8px] font-bold shrink-0">GM</span>
                  )}
                  {(self.rebirthCount ?? 0) > 0 && (
                    <span
                      className={`px-1 rounded text-[8px] font-bold shrink-0 ${
                        (self.rebirthCount ?? 0) >= 6 ? 'bg-red-600 text-white' : 'bg-sky-500 text-stone-950'
                      }`}
                    >
                      ★{self.rebirthCount}
                    </span>
                  )}
                  <span className="font-bold text-amber-100 truncate">{self.name}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {isC3Active && (
                    <span className="px-1 rounded bg-amber-500 text-stone-950 text-[8px] font-bold">C3</span>
                  )}
                  <span className="text-[9px] text-amber-300/90 font-semibold truncate max-w-[62px]">
                    {cls.name}
                  </span>
                  {isShortLandscape && !cleanHud && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="ซ่อนหรือแสดงรายละเอียดตัวละคร"
                      onClick={() => setDetailsExpanded((v) => !v)}
                      className="w-4 h-4 rounded bg-stone-800/80 text-stone-300 flex items-center justify-center cursor-pointer"
                    >
                      {detailsExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>

              {/* HP Bar (Asura vivid green -> crimson on low HP) */}
              <div className="relative h-3 bg-stone-950/90 rounded-sm overflow-hidden border border-stone-700/75">
                <div
                  className="absolute inset-y-0 left-0 bg-amber-300/60 transition-all duration-300"
                  style={{ width: `${ghostHpPct}%` }}
                />
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-100 ${
                    hpPct < 35
                      ? 'bg-gradient-to-r from-red-700 to-rose-500'
                      : 'bg-gradient-to-r from-emerald-600 to-green-500'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
                <div className="relative z-10 flex items-center justify-between px-1.5 text-[9px] font-mono-num font-bold text-white leading-[12px] drop-shadow">
                  <span>HP</span>
                  <span>
                    {Math.round(self.hp)}/{Math.round(self.maxHp)}
                  </span>
                </div>
              </div>

              {/* MP Bar */}
              <div className="relative h-2.5 bg-stone-950/90 rounded-sm overflow-hidden border border-stone-700/75">
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-600 to-sky-400 transition-all duration-100"
                  style={{ width: `${mpPct}%` }}
                />
                <div className="relative z-10 flex items-center justify-between px-1.5 text-[8.5px] font-mono-num font-bold text-white leading-[10px] drop-shadow">
                  <span>MP</span>
                  <span>
                    {Math.round(self.mp)}/{Math.round(self.maxMp)}
                  </span>
                </div>
              </div>

              {/* Compact Currency, Element & Points Row */}
              {!cleanHud && showExpandedVitals && (
                <div className="flex items-center justify-between gap-1 pt-0.5 text-[9.5px] font-mono-num">
                  <span className="text-amber-300 font-bold truncate">{self.gold.toLocaleString()} G</span>
                  <span
                    title="โซลอสุรา (ใช้ซื้อไอเทมในร้านค้าโซล)"
                    className="text-sky-300 font-bold flex items-center gap-0.5 shrink-0"
                  >
                    <Gem className="w-2.5 h-2.5" />
                    {(self.cashGems ?? 0).toLocaleString()} โซล
                  </span>
                  {onSelectElement && (
                    <select
                      aria-label="เลือกธาตุอาวุธ"
                      value={self.activeElement ?? 'ปกติ'}
                      onChange={(e) => {
                        e.currentTarget.blur();
                        onSelectElement(e.target.value as WeaponElement);
                      }}
                      className="bg-[#0b0e15]/90 border border-amber-700/55 rounded px-1 py-0 text-[9px] text-amber-200 cursor-pointer"
                    >
                      {ELEMENT_OPTIONS.map((el) => (
                        <option key={el} value={el}>
                          {el}
                        </option>
                      ))}
                    </select>
                  )}
                  {(self.statPoints > 0 || (self.skillPoints ?? 0) > 0) && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => onToggleModal('status')}
                      className="px-1 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[8.5px] cursor-pointer shrink-0"
                    >
                      +{self.statPoints + (self.skillPoints ?? 0)}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Compact Inline Chips: Buff, Pet, Weight, Ammo (hidden in cleanHud unless critical) */}
          {(!cleanHud || weightStatus.heavyPenalty90 || (reqAmmoKind && ammoQty <= 0)) && (
            <div className="flex flex-wrap items-center gap-1">
              {!cleanHud && !showExpandedVitals && (self.statPoints > 0 || (self.skillPoints ?? 0) > 0) && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onToggleModal('status')}
                  className="px-1.5 py-0.5 rounded bg-amber-500 text-stone-950 font-bold text-[9px] shadow cursor-pointer"
                >
                  อัปแต้ม +{self.statPoints + (self.skillPoints ?? 0)}
                </button>
              )}
              {!cleanHud && self.buffUntil > nowTick && (
                <div className="flex items-center gap-1 text-[9px] text-amber-200 bg-[#0d111a]/75 border border-amber-500/45 rounded px-1.5 py-0.5">
                  <Sparkles className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                  <span className="truncate max-w-[96px]">{getBuffProfileLabel(self.activeBuffProfile)}</span>
                  <span className="font-mono-num text-amber-300">
                    {Math.max(1, Math.ceil((self.buffUntil - nowTick) / 1000))}s
                  </span>
                </div>
              )}
              {self.ailmentDebuff && self.ailmentDebuff.until > nowTick && (() => {
                const debuffMeta: Record<'burn' | 'freeze' | 'poison' | 'slow', { label: string; cls: string }> = {
                  burn: { label: 'เผาไหม้', cls: 'bg-red-950/90 border-red-400 text-red-200' },
                  freeze: { label: 'หนาวสั่น', cls: 'bg-sky-950/90 border-sky-400 text-sky-200' },
                  poison: { label: 'ติดพิษ', cls: 'bg-emerald-950/90 border-emerald-400 text-emerald-200' },
                  slow: { label: 'เชื่องช้า', cls: 'bg-amber-950/90 border-amber-400 text-amber-200' },
                };
                const dInfo = debuffMeta[self.ailmentDebuff.kind];
                return (
                  <div className={`flex items-center gap-1 text-[9px] font-bold border rounded px-1.5 py-0.5 ${dInfo.cls}`}>
                    <span>{dInfo.label}</span>
                    <span className="font-mono-num">
                      {Math.max(1, Math.ceil((self.ailmentDebuff.until - nowTick) / 1000))}s
                    </span>
                  </div>
                );
              })()}
              {!cleanHud && self.activePet && showExpandedVitals && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onToggleModal('systems')}
                  className="flex items-center gap-1 text-[9px] text-pink-200 bg-[#0d111a]/75 border border-pink-500/40 rounded px-1.5 py-0.5 hover:border-pink-400 cursor-pointer"
                >
                  <span className="truncate max-w-[90px]">
                    {self.activePet.name} Lv.{self.activePet.level}
                  </span>
                  {(self.activePet.skills ?? []).slice(0, 2).map((sid) => (
                    <AsuraSkillIcon key={sid} skillId={String(sid)} size={11} className="rounded" />
                  ))}
                </button>
              )}
              {(showExpandedVitals || weightStatus.stopRegen50) && (
                <button
                  type="button"
                  tabIndex={-1}
                  title={`น้ำหนักกระเป๋า ${weightStatus.currentWeight}/${weightStatus.maxWeight} (${weightStatus.pct}%) — คลิกเพื่อเปิดกระเป๋า [I]`}
                  onClick={() => onToggleModal('inventory')}
                  className={`flex items-center gap-1 text-[9px] font-mono-num rounded px-1.5 py-0.5 border cursor-pointer ${
                    weightStatus.overMax100
                      ? 'bg-red-950/90 border-red-400 text-red-200 font-bold'
                      : weightStatus.heavyPenalty90
                        ? 'bg-rose-950/85 border-rose-400 text-rose-200 font-bold'
                        : weightStatus.stopRegen50
                          ? 'bg-amber-950/80 border-amber-500/70 text-amber-200 font-semibold'
                          : 'bg-[#0d111a]/75 border-stone-700/70 text-stone-300 hover:border-amber-500/60'
                  }`}
                >
                  <Backpack className="w-2.5 h-2.5 shrink-0" />
                  <span>
                    {weightStatus.overMax100
                      ? `หนักเต็ม ${weightStatus.pct}%`
                      : weightStatus.heavyPenalty90
                        ? `หนัก ${weightStatus.pct}% · ตีไม่ได้`
                        : weightStatus.stopRegen50
                          ? `หนัก ${weightStatus.pct}% · หยุดรีเจน`
                          : `${weightStatus.currentWeight}/${weightStatus.maxWeight} (${weightStatus.pct}%)`}
                  </span>
                </button>
              )}
              {showAmmoBadge && (
                <button
                  type="button"
                  tabIndex={-1}
                  title="กระสุน / ลูกธนูที่สวมใส่ — คลิกเพื่อเปิดกระเป๋า [I]"
                  onClick={() => onToggleModal('inventory')}
                  className={`flex items-center gap-1 text-[9px] font-mono-num rounded px-1.5 py-0.5 border cursor-pointer ${
                    reqAmmoKind && ammoQty <= 0
                      ? 'bg-red-950/90 border-red-400 text-red-200 font-bold'
                      : ammoQty <= 20
                        ? 'bg-amber-950/80 border-amber-500/70 text-amber-200'
                        : 'bg-[#0d111a]/75 border-sky-600/50 text-sky-200 hover:border-sky-400'
                  }`}
                >
                  {equippedAmmoDef && !ammoMismatch && (
                    <AsuraItemIcon
                      itemId={equippedAmmoDef.id}
                      wikiId={equippedAmmoDef.wikiId}
                      size={11}
                      alt={equippedAmmoDef.name}
                      className="rounded"
                    />
                  )}
                  <span>
                    {reqAmmoKind && ammoQty <= 0
                      ? `หมด${AMMO_KIND_LABELS[reqAmmoKind]}!`
                      : `${equippedAmmoDef?.name ?? (reqAmmoKind ? AMMO_KIND_LABELS[reqAmmoKind] : 'กระสุน')} ×${ammoQty}`}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Compact Collapsible Party Strip */}
          {!cleanHud && party && party.members.length > 0 && (
            <div className="bg-[#0d111a]/72 backdrop-blur-xs border border-emerald-600/45 rounded-md px-1.5 py-1 space-y-0.5 max-w-[190px]">
              <div className="flex items-center justify-between text-[9.5px] text-emerald-300 font-bold">
                <button
                  type="button"
                  onClick={() => setPartyCollapsed((c) => !c)}
                  className="flex items-center gap-1 cursor-pointer"
                >
                  <Users className="w-3 h-3" />
                  <span>ปาร์ตี้ ({party.members.length}/5)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleModal('party')}
                  className="text-stone-300 hover:text-white cursor-pointer"
                >
                  จัดการ
                </button>
              </div>
              {!partyCollapsed &&
                party.members
                  .filter((m) => m.id !== self.id)
                  .map((m) => {
                    const mHpPct = Math.max(0, Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100));
                    return (
                      <div key={m.id} className="space-y-0.5 text-[9px]">
                        <div className="flex justify-between text-stone-200">
                          <span className="truncate max-w-[110px]">{m.name}</span>
                          <span className="font-mono-num text-amber-300">Lv.{m.level}</span>
                        </div>
                        <div className="h-1 bg-stone-950 rounded-sm overflow-hidden">
                          <div className="h-full bg-emerald-500" style={{ width: `${mHpPct}%` }} />
                        </div>
                      </div>
                    );
                  })}
            </div>
          )}
        </div>

        {/* TOP-CENTER: Slim Target Monster / Boss, Active Dungeon Tracker OR Selected Player */}
        <div className="pointer-events-auto flex flex-col items-center gap-1 min-w-0">
          {selectedMonster && selectedMonster.alive && MONSTERS[selectedMonster.monsterId] && (() => {
            const mDef = MONSTERS[selectedMonster.monsterId];
            const pct = Math.max(0, Math.min(100, (selectedMonster.hp / Math.max(1, selectedMonster.maxHp)) * 100));
            const shieldHp = selectedMonster.bossShieldHp ?? 0;
            const shieldPct = shieldHp > 0 ? Math.min(100, (shieldHp / Math.max(1, selectedMonster.maxHp * 0.16)) * 100) : 0;
            const isBoss = Boolean(mDef.isBoss);
            return (
              <div
                className={`flex items-center gap-2 rounded-lg px-2.5 py-1 shadow-lg border backdrop-blur-xs ${
                  isBoss
                    ? 'bg-gradient-to-r from-[#231018]/88 via-[#181524]/88 to-[#231018]/88 border-amber-500/80 min-w-[175px] sm:min-w-[240px]'
                    : 'bg-[#0d111a]/78 border-red-700/70 min-w-[155px] sm:min-w-[205px]'
                }`}
              >
                {mDef.wikiImgUrl && !isShortLandscape && (
                  <div className="hidden sm:flex w-7 h-7 rounded bg-[#0b0e15] border border-stone-700 items-center justify-center shrink-0 overflow-hidden">
                    <img
                      src={toProxiedMonsterUrl(mDef.wikiImgUrl) ?? mDef.wikiImgUrl}
                      alt={mDef.name}
                      referrerPolicy="no-referrer"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-[125px]">
                  <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] mb-0.5 leading-tight">
                    <span className={`font-bold truncate ${isBoss ? 'text-amber-200' : 'text-amber-100'}`}>
                      {isBoss ? `[${mDef.rank ?? 'บอส'}] ` : ''}
                      {mDef.name}
                      {isBoss && (selectedMonster.bossPhase ?? 1) >= 2
                        ? ` · ระยะ ${selectedMonster.bossPhase}`
                        : ''}
                    </span>
                    <span className="font-mono-num text-stone-300 shrink-0">Lv.{mDef.level}</span>
                  </div>
                  <div className="w-full h-2 bg-stone-950 rounded-sm overflow-hidden border border-stone-700">
                    <div
                      className={`h-full transition-all duration-100 ${
                        isBoss ? 'bg-gradient-to-r from-red-600 via-orange-500 to-amber-400' : 'bg-red-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {shieldPct > 0 && (
                    <div className="w-full h-1 bg-stone-950 rounded-sm overflow-hidden mt-0.5">
                      <div className="h-full bg-sky-400 transition-all duration-100" style={{ width: `${shieldPct}%` }} />
                    </div>
                  )}
                  <div className="flex items-center justify-between text-[9px] font-mono-num text-stone-300 mt-0.5 leading-none">
                    <span>
                      {Math.round(selectedMonster.hp).toLocaleString()}/{Math.round(selectedMonster.maxHp).toLocaleString()}
                      {shieldHp > 0 ? ` (+เกราะ ${Math.round(shieldHp).toLocaleString()})` : ''}
                    </span>
                    <span className="text-sky-300">{mDef.element ?? 'ปกติ'}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {dungeonRun && !cleanHud && (() => {
            const remSec = Math.max(0, Math.ceil((dungeonRun.expiresAt - nowTick) / 1000));
            const mm = Math.floor(remSec / 60);
            const ss = String(remSec % 60).padStart(2, '0');
            return (
              <div className="bg-[#0e131f]/88 backdrop-blur-xs border border-amber-500/75 rounded-lg px-3 py-1.5 shadow-xl min-w-[235px] max-w-[340px] space-y-1">
                <div className="flex items-center justify-between gap-2 text-[10.5px] leading-tight">
                  <span className="font-bold text-amber-200 truncate">{dungeonRun.dungeonName}</span>
                  <span className="font-mono-num font-bold text-sky-300 shrink-0">
                    ชั้น {dungeonRun.stage}/{dungeonRun.totalStages} · {mm}:{ss}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[9.5px] text-stone-300 leading-tight">
                  <span className="truncate">{dungeonRun.stageTitle}</span>
                  <span className="font-mono-num text-amber-300 shrink-0">
                    เหลือ {dungeonRun.remainingMobs}/{dungeonRun.totalMobs}
                  </span>
                </div>
                {dungeonRun.bossMob?.windupSkillName && (
                  <div className="px-2 py-0.5 rounded bg-red-950/90 border border-red-500/80 text-[10px] font-bold text-red-200 text-center">
                    ระวัง! บอสกำลังร่าย: {dungeonRun.bossMob.windupSkillName}
                  </div>
                )}
                <div className="flex items-center justify-end gap-1.5 pt-0.5">
                  {dungeonRun.status === 'stage_cleared' && (
                    <button
                      type="button"
                      onClick={() => onDungeonAction?.('next_stage')}
                      className="px-2.5 py-0.5 rounded bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-[10px] cursor-pointer"
                    >
                      ไปด่านถัดไป
                    </button>
                  )}
                  {dungeonRun.status === 'dungeon_cleared' && (
                    <span className="text-[10px] font-bold text-emerald-300 mr-auto">
                      พิชิตดันเจี้ยนสำเร็จ!
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onDungeonAction?.('leave')}
                    className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-200 font-semibold text-[10px] cursor-pointer"
                  >
                    {dungeonRun.status === 'dungeon_cleared' ? 'กลับเมือง' : 'ออกจากดันเจี้ยน'}
                  </button>
                </div>
              </div>
            );
          })()}

          {selectedPeer && selectedPeer.id !== self.id && (
            <div className="flex flex-wrap items-center gap-1.5 bg-[#0d111a]/88 backdrop-blur-xs border border-sky-500/70 rounded-lg px-2.5 py-1.5 text-[11px] shadow-xl">
              <div>
                <span className="font-bold text-sky-200">{selectedPeer.name}</span>{' '}
                <span className="font-mono-num text-amber-300">Lv.{selectedPeer.level}</span>
              </div>
              <button
                type="button"
                onClick={() => onInviteParty(selectedPeer.id)}
                className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-[10px] cursor-pointer"
              >
                ปาร์ตี้
              </button>
              {guild && guild.leaderName === self.name && !selectedPeer.guildId && (
                <button
                  type="button"
                  onClick={() => onInviteGuild(selectedPeer.id)}
                  className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-[10px] cursor-pointer"
                >
                  กิลด์
                </button>
              )}
              <button
                type="button"
                onClick={() => onRequestTrade(selectedPeer.id)}
                className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-stone-950 font-bold text-[10px] cursor-pointer"
              >
                แลกของ
              </button>
              <button
                type="button"
                onClick={onClearSelectedPeer}
                className="text-stone-400 hover:text-white text-xs px-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        {/* TOP-RIGHT: Side-by-Side Utility Strip + Compact Translucent Minimap */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          <div className="flex items-start gap-1.5">
            {/* Compact Single-Row Utility Buttons */}
            <div className="flex items-center gap-1">
              {!cleanHud && (
                <>
                  <button
                    type="button"
                    title="บันทึกตัวละครลงเซิร์ฟเวอร์"
                    onClick={onSaveCharacter}
                    className="h-7 sm:h-8 px-1.5 sm:px-2 rounded-md bg-emerald-700/75 hover:bg-emerald-600 border border-emerald-400/50 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer backdrop-blur-xs"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">เซฟ</span>
                  </button>
                  <button
                    type="button"
                    title="กิจกรรม & เทศกาลอสุรา [V]"
                    onClick={() => onToggleModal('events')}
                    className="h-7 sm:h-8 px-1.5 sm:px-2 rounded-md bg-rose-900/80 hover:bg-rose-800 border border-rose-400/60 text-rose-100 text-[10px] font-bold flex items-center gap-1 cursor-pointer backdrop-blur-xs"
                  >
                    <CalendarHeart className="w-3.5 h-3.5 text-amber-300" />
                    <span className="hidden lg:inline">
                      {eventWorld?.seasonLabel ? 'กิจกรรม [V]' : `${getSeasonalEventForDate().shortName}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    title="ร้านค้าโซล (Asura Soul Shop)"
                    onClick={() => onToggleModal('premiumshop')}
                    className="h-7 sm:h-8 px-1.5 sm:px-2 rounded-md bg-[#1a2c4b]/90 hover:bg-[#243b63] border border-[#c49a45]/80 text-[#f6d97a] text-[10px] font-bold flex items-center gap-1 cursor-pointer backdrop-blur-xs"
                  >
                    <Store className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">ร้านโซล</span>
                  </button>
                  <button
                    type="button"
                    title="ตู้กาชาปอง"
                    onClick={() => onToggleModal('gacha')}
                    className="h-7 sm:h-8 px-1.5 sm:px-2 rounded-md bg-amber-600/80 hover:bg-amber-500 border border-amber-300/70 text-stone-950 text-[10px] font-bold flex items-center gap-1 cursor-pointer backdrop-blur-xs"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">กาชา</span>
                  </button>
                  <button
                    type="button"
                    title="เสียง [M]"
                    onClick={onToggleMute}
                    className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-[#0d111a]/72 border border-[#a17b3e]/55 text-amber-100 hover:bg-stone-800/90 flex items-center justify-center cursor-pointer backdrop-blur-xs"
                  >
                    {muted ? <VolumeX className="w-3.5 h-3.5 text-stone-400" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </>
              )}

              {/* Clean HUD Toggle (Hide/Show Extra Chrome) */}
              <button
                type="button"
                title={cleanHud ? 'แสดง UI ปกติ [H]' : 'โหมดจอโล่ง ซ่อน UI [H]'}
                onClick={onToggleCleanHud}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md border flex items-center justify-center cursor-pointer backdrop-blur-xs ${
                  cleanHud
                    ? 'bg-sky-500/85 border-sky-200 text-stone-950'
                    : 'bg-[#0d111a]/72 border-[#a17b3e]/55 text-amber-100 hover:bg-stone-800/90'
                }`}
              >
                {cleanHud ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>

              {/* True Fullscreen + Landscape Lock Button */}
              <button
                type="button"
                title={isFullscreen ? 'ออกจากเต็มจอ' : 'เล่นเต็มจอแนวนอน'}
                onClick={onToggleFullscreen}
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-md border flex items-center justify-center cursor-pointer backdrop-blur-xs ${
                  isFullscreen
                    ? 'bg-amber-500/85 border-amber-200 text-stone-950'
                    : 'bg-[#0d111a]/72 border-[#a17b3e]/55 text-amber-100 hover:bg-stone-800/90'
                }`}
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>

              {/* Main RPG Menu Button */}
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className={`relative h-7 sm:h-8 px-2 rounded-md border flex items-center gap-1 text-[11px] font-bold cursor-pointer backdrop-blur-xs ${
                  menuOpen
                    ? 'bg-amber-500 border-amber-200 text-stone-950'
                    : 'bg-[#0d111a]/78 border-[#a17b3e]/70 text-amber-200 hover:bg-stone-800/90'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">เมนู</span>
                {hasAlerts && <span className="w-1.5 h-1.5 rounded-full bg-red-500" />}
              </button>

              {/* Pause Button */}
              {!cleanHud && (
                <button
                  type="button"
                  aria-label="หยุดเกม [Esc]"
                  onClick={onPause}
                  className="w-7 h-7 sm:w-8 sm:h-8 rounded-md bg-[#0d111a]/72 border border-[#a17b3e]/55 text-amber-100 hover:bg-stone-800/90 flex items-center justify-center cursor-pointer backdrop-blur-xs"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Compact Translucent Minimap (Collapsible, Side-by-Side!) */}
            {!cleanHud && (
              <div className="bg-[#0d111a]/62 backdrop-blur-xs border border-[#a17b3e]/55 rounded-lg p-1 shadow-lg">
                {/* Inline Zoom & Collapse Header */}
                <div className="flex items-center justify-between gap-1 text-[9px] mb-0.5">
                  <button
                    type="button"
                    aria-label="ซ่อนหรือแสดงแผนที่ย่อ"
                    onClick={() => setMinimapCollapsed((c) => !c)}
                    className="w-4 h-4 rounded bg-stone-800/80 hover:bg-stone-700 text-stone-200 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    {minimapCollapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                  </button>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      aria-label="ซูมออก"
                      onClick={() => onChangeZoom(Math.max(0.35, Number((settings.cameraZoom - 0.1).toFixed(2))))}
                      className="w-4 h-4 rounded bg-stone-800/80 hover:bg-stone-700 text-stone-200 flex items-center justify-center cursor-pointer"
                    >
                      <Minus className="w-2.5 h-2.5" />
                    </button>
                    <span className="font-mono-num text-amber-200 px-0.5 font-semibold">
                      x{settings.cameraZoom.toFixed(2).replace(/0$/, '')}
                    </span>
                    <button
                      type="button"
                      aria-label="ซูมเข้า"
                      onClick={() => onChangeZoom(Math.min(2.0, Number((settings.cameraZoom + 0.1).toFixed(2))))}
                      className="w-4 h-4 rounded bg-stone-800/80 hover:bg-stone-700 text-stone-200 flex items-center justify-center cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>

                {minimapCollapsed ? (
                  <button
                    type="button"
                    onClick={() => onToggleModal('worldmap')}
                    className="block max-w-[106px] truncate text-[9px] font-semibold text-amber-200 hover:text-amber-100 cursor-pointer px-0.5"
                  >
                    {mapDef.name} ({tileX},{tileY})
                  </button>
                ) : (
                  <div
                    role="button"
                    tabIndex={-1}
                    title={`${mapDef.name} — กดเพื่อเปิดแผนที่โลก [G]`}
                    onClick={() => onToggleModal('worldmap')}
                    className="relative bg-[#090c12]/80 border border-stone-700/70 rounded overflow-hidden cursor-pointer"
                    style={{ width: mmW, height: mmH }}
                  >
                    <img
                      src={toProxiedMinimapUrl(self.mapId)}
                      alt={mapDef.name}
                      className="absolute inset-0 w-full h-full object-cover opacity-80 pointer-events-none"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    {mapDef.portals.map((pt) => (
                      <div
                        key={pt.id}
                        className="absolute w-1.5 h-1.5 rounded-full bg-sky-400 -translate-x-0.5 -translate-y-0.5"
                        style={{ left: toMiniX(pt.x), top: toMiniY(pt.y) }}
                      />
                    ))}
                    {NPCS.filter((n) => n.mapId === self.mapId).map((n) => (
                      <div
                        key={n.id}
                        className="absolute w-1 h-1 rounded-full bg-amber-300 -translate-x-0.5 -translate-y-0.5"
                        style={{ left: toMiniX(n.x), top: toMiniY(n.y) }}
                      />
                    ))}
                    {monsters
                      .filter((m) => m.alive)
                      .map((m) => (
                        <div
                          key={m.uid}
                          className={`absolute rounded-full -translate-x-0.5 -translate-y-0.5 ${
                            MONSTERS[m.monsterId]?.isBoss ? 'w-2 h-2 bg-red-500' : 'w-1 h-1 bg-rose-400/80'
                          }`}
                          style={{ left: toMiniX(m.x), top: toMiniY(m.y) }}
                        />
                      ))}
                    {players
                      .filter((p) => p.id !== self.id)
                      .map((p) => (
                        <div
                          key={p.id}
                          className="absolute w-1.5 h-1.5 rounded-full bg-cyan-300 -translate-x-0.5 -translate-y-0.5"
                          style={{ left: toMiniX(p.x), top: toMiniY(p.y) }}
                        />
                      ))}
                    <div
                      className="absolute w-2 h-2 rounded-full bg-emerald-400 border border-white -translate-x-1 -translate-y-1"
                      style={{ left: toMiniX(self.x), top: toMiniY(self.y) }}
                    />
                    {/* Map name & coordinates overlay at bottom */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-1 py-0.5 flex items-center justify-between text-[8px] leading-none">
                      <span className="text-amber-200 font-semibold truncate max-w-[56px]">{mapDef.name}</span>
                      <span className="font-mono-num text-stone-200">
                        {tileX},{tileY}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Collapsible 4x4 RPG Menu Grid (Landscape-scrollable!) */}
          {menuOpen && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-[#0d111a]/94 backdrop-blur-sm border border-[#a17b3e]/80 rounded-lg p-1.5 shadow-2xl w-[248px] sm:w-[420px] max-h-[calc(100dvh-64px)] overflow-y-auto rpg-scroll">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleModal(item.id);
                  }}
                  className={`relative flex items-center gap-1.5 px-2 py-1.5 rounded border text-left text-[10.5px] font-semibold cursor-pointer transition-colors ${
                    activeModal === item.id
                      ? 'bg-amber-600 border-amber-300 text-stone-950'
                      : 'bg-[#0b0e15]/90 hover:bg-stone-800 border-stone-700/75 text-stone-100'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                  {item.keyHint && (
                    <span className="ml-auto text-[8.5px] font-mono-num text-stone-400">[{item.keyHint}]</span>
                  )}
                  {item.badge !== undefined && (
                    <span className="absolute -top-1 -right-1 min-w-3.5 h-3.5 px-1 rounded-full bg-amber-400 text-stone-950 text-[8.5px] font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ROW — Unobtrusive Collapsible Chat + Compact Hotbar */}
      <div className="relative flex items-end justify-center sm:justify-between gap-2 mb-1">
        {/* Bottom-Left / Bottom-Center Sleek Collapsible Chat */}
        {!cleanHud && (
          <div
            className={`pointer-events-auto flex flex-col ${
              isTouchLayout ? 'mx-auto items-center' : 'items-start'
            }`}
          >
            {!chatExpanded ? (
              <button
                type="button"
                onClick={() => {
                  setChatExpanded(true);
                  setTimeout(() => chatInputRef.current?.focus(), 40);
                }}
                className={`flex items-center gap-1.5 h-7 px-2.5 rounded-md bg-[#0d111a]/65 hover:bg-[#0d111a]/82 backdrop-blur-xs border border-[#8c6a36]/45 text-[10.5px] text-stone-200 shadow cursor-pointer ${
                  isTouchLayout ? 'max-w-[220px] sm:max-w-[290px]' : 'w-[250px] sm:w-[290px]'
                }`}
              >
                <MessageSquare className="w-3 h-3 text-amber-300 shrink-0" />
                <span className="truncate flex-1 text-left">
                  {latestChat
                    ? latestChat.channel === 'system'
                      ? latestChat.text
                      : `${latestChat.sender}: ${latestChat.text}`
                    : 'แตะเพื่อเปิดแชท...'}
                </span>
                <ChevronUp className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              </button>
            ) : (
              <div
                className={`flex flex-col bg-[#0d111a]/88 backdrop-blur-sm border border-[#8c6a36]/65 rounded-lg overflow-hidden shadow-2xl ${
                  isTouchLayout ? 'w-[270px] sm:w-[320px] mb-1' : 'w-[280px] sm:w-[320px]'
                }`}
              >
                <div className="flex items-center justify-between px-1.5 py-1 bg-[#090c14]/90 border-b border-stone-800 text-[10px]">
                  <div className="flex items-center gap-0.5">
                    {(
                      [
                        ['world', 'โลก'],
                        ['map', 'แมพ'],
                        ['party', 'ปาร์ตี้'],
                        ['guild', 'กิลด์'],
                      ] as const
                    ).map(([ch, label]) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setChatChannel(ch)}
                        className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                          chatChannel === ch ? 'bg-amber-600 text-stone-950' : 'text-stone-400 hover:text-stone-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setChatExpanded(false)}
                    className="flex items-center gap-0.5 text-stone-300 hover:text-white px-1 cursor-pointer"
                  >
                    <span>ย่อ</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                </div>
                <div
                  ref={chatLogRef}
                  className={`${
                    isShortLandscape ? 'h-[66px]' : 'h-[92px]'
                  } overflow-y-auto px-2 py-1 space-y-0.5 text-[10.5px] rpg-scroll`}
                >
                  {chatMessages.map((msg) => (
                    <div key={msg.id} className="leading-snug break-words">
                      {msg.channel === 'system' ? (
                        <span className="text-amber-300">{msg.text}</span>
                      ) : (
                        <>
                          <span
                            className={`font-semibold ${
                              msg.channel === 'party'
                                ? 'text-emerald-300'
                                : msg.channel === 'guild'
                                  ? 'text-amber-300'
                                  : msg.channel === 'map'
                                    ? 'text-teal-300'
                                    : 'text-sky-300'
                            }`}
                          >
                            [
                            {msg.channel === 'world'
                              ? 'โลก'
                              : msg.channel === 'map'
                                ? 'แมพ'
                                : msg.channel === 'party'
                                  ? 'ปาร์ตี้'
                                  : 'กิลด์'}
                            ] {msg.sender}:{' '}
                          </span>
                          <span className="text-stone-100">{msg.text}</span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
                <div className="relative">
                  {emotePickerOpen && (
                    <div className="absolute bottom-full left-0 right-0 mb-1 bg-[#0d111a]/96 border border-amber-500/70 rounded-lg p-2 shadow-2xl z-30">
                      <div className="flex items-center justify-between gap-1 mb-1.5 pb-1 border-b border-stone-800">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setEmoteTab('emotion')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              emoteTab === 'emotion' ? 'bg-amber-500 text-stone-950' : 'bg-stone-800 text-stone-300'
                            }`}
                          >
                            อิโมจิ ({emoteCatalog?.emotions.length ?? 184})
                          </button>
                          <button
                            type="button"
                            onClick={() => setEmoteTab('sticker')}
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              emoteTab === 'sticker' ? 'bg-amber-500 text-stone-950' : 'bg-stone-800 text-stone-300'
                            }`}
                          >
                            สติกเกอร์ ({emoteCatalog?.stickers.length ?? 6})
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEmotePickerOpen(false)}
                          className="text-[10px] text-stone-400 hover:text-stone-200 px-1 cursor-pointer"
                        >
                          ปิด
                        </button>
                      </div>
                      <div className="max-h-40 overflow-y-auto rpg-scroll grid grid-cols-6 gap-1">
                        {!emoteCatalog ? (
                          <div className="col-span-6 text-center text-[10px] text-stone-400 py-4">กำลังโหลด...</div>
                        ) : (
                          (emoteTab === 'emotion' ? emoteCatalog.emotions : emoteCatalog.stickers).map((item) => (
                            <button
                              key={`${emoteTab}-${item.id}`}
                              type="button"
                              title={item.name}
                              onClick={() => {
                                onSendEmote?.(emoteTab, item.id);
                                setEmotePickerOpen(false);
                              }}
                              className="h-9 rounded bg-[#141926] hover:bg-amber-950/60 border border-stone-800 hover:border-amber-400 flex items-center justify-center p-1 cursor-pointer overflow-hidden"
                            >
                              <div
                                className="w-7 h-7 bg-no-repeat"
                                style={{
                                  backgroundImage: `url(/api/asura-pack/${emoteTab}/${item.id}.png)`,
                                  backgroundPosition: '0 50%',
                                  backgroundSize: `${Math.max(1, item.frameCount) * 100}% auto`,
                                  imageRendering: 'pixelated',
                                }}
                              />
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                  <form onSubmit={handleChatSubmit} className="flex items-center border-t border-stone-800 bg-[#090c14]/90">
                    <button
                      type="button"
                      title="ส่งอิโมจิ / สติกเกอร์"
                      onClick={() => setEmotePickerOpen((o) => !o)}
                      className={`px-2 py-1 border-r border-stone-800 cursor-pointer ${
                        emotePickerOpen ? 'text-amber-300 bg-amber-950/40' : 'text-stone-300 hover:text-amber-200'
                      }`}
                    >
                      <Smile className="w-3.5 h-3.5" />
                    </button>
                    <input
                      ref={chatInputRef}
                      type="text"
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder={self.isGm ? 'พิมพ์แชท หรือ /gm heal ... (Enter)' : 'พิมพ์ข้อความแชท... (Enter)'}
                      className="flex-1 bg-transparent px-2 py-1 text-[11px] text-stone-100 focus:outline-none"
                    />
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Live Cast Bar (Desktop & Touch) */}
        {casting && (
          <div className="pointer-events-none fixed bottom-20 left-1/2 -translate-x-1/2 z-30 w-[230px] sm:w-[270px] bg-[#0d111a]/92 border border-sky-400/80 rounded-md px-2.5 py-1.5 shadow-xl">
            <div className="flex items-center justify-between text-[10.5px] font-bold text-sky-200 mb-1">
              <span className="truncate">ร่าย: {casting.skillName}</span>
              <span className="font-mono-num text-amber-300 shrink-0">
                {Math.max(0.1, (casting.completesAt - nowTick) / 1000).toFixed(1)}s
              </span>
            </div>
            <div className="h-2 bg-stone-950 rounded-sm overflow-hidden border border-stone-700">
              <div
                className="h-full bg-gradient-to-r from-sky-500 via-cyan-400 to-amber-300 transition-[width] duration-75"
                style={{ width: `${Math.round(castProgress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Desktop Compact Translucent Hotbar (hidden when touch controls active) */}
        {!isTouchLayout && (
          <div className="pointer-events-auto mx-auto flex flex-col items-center gap-1">
            {interactLabel && (
              <button
                type="button"
                tabIndex={-1}
                onClick={onInteractOrPickup}
                className="px-3.5 py-1 rounded-md bg-amber-500/95 hover:bg-amber-400 text-stone-950 font-bold text-[11px] shadow-lg cursor-pointer"
              >
                {interactLabel}
              </button>
            )}

            <div className="flex items-center gap-1 bg-[#0d111a]/74 backdrop-blur-xs border border-[#a17b3e]/65 rounded-lg p-1 shadow-xl">
              {onToggleAutoHunt && (
                <button
                  type="button"
                  tabIndex={-1}
                  title="บอทล่ามอนสเตอร์อัตโนมัติ [Z]"
                  onClick={onToggleAutoHunt}
                  className={`relative ${
                    isShortLandscape ? 'w-9 h-9' : 'w-10 h-10'
                  } rounded-md border flex flex-col items-center justify-center cursor-pointer ${
                    autoHunt
                      ? 'bg-emerald-500 border-emerald-200 text-stone-950 animate-pulse'
                      : 'bg-stone-900/85 hover:bg-stone-800 border-stone-600/80 text-emerald-300'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span className="text-[7.5px] font-bold leading-none mt-0.5">{autoHunt ? 'ON' : 'ออโต้'}</span>
                </button>
              )}

              <button
                type="button"
                tabIndex={-1}
                title="โจมตีปกติ"
                onClick={onBasicAttack}
                className={`relative ${
                  isShortLandscape ? 'w-9 h-9' : 'w-10 h-10'
                } rounded-md bg-stone-900/85 hover:bg-stone-800 border border-stone-600/80 flex flex-col items-center justify-center cursor-pointer`}
              >
                <span className="text-[9.5px] font-bold text-amber-200 leading-tight">โจมตี</span>
                <span className="text-[7.5px] font-mono-num text-stone-400 leading-none">
                  [{settings.keybinds.attack.replace('Space', 'SPC').replace('Key', '')}]
                </span>
              </button>

              {hotbar.map((entry, idx) => {
                const rawKey = (settings.keybinds.slots[idx] ?? `Digit${idx + 1}`)
                  .replace('Digit', '')
                  .replace('Key', '');
                const keyLabel = hotbarPage === 2 ? `A${rawKey}` : rawKey;
                const slotBox = isShortLandscape ? 'w-9 h-9' : 'w-10 h-10';

                if (!entry) {
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onToggleModal('status')}
                      className={`relative ${slotBox} rounded-md bg-stone-950/65 border border-stone-800/80 flex items-center justify-center text-[9px] text-stone-600 cursor-pointer`}
                    >
                      <span className="absolute top-0.5 left-1 text-[7.5px] font-mono-num text-stone-500">{keyLabel}</span>
                      ว่าง
                    </button>
                  );
                }

                if (entry.kind === 'skill') {
                  const sk = findJobSkillById(self.classId, entry.refId);
                  if (!sk) return null;
                  const skLv = getEffectiveSkillLevel(self.classId, sk.id, self.skillLevels);
                  const isLocked = skLv <= 0 || (Boolean(sk.isC3) && !isC3Active);
                  const eff = getSkillEffectiveStats(sk, Math.max(1, skLv));
                  const cdRem = Math.max(0, (self.skillCooldowns[sk.id] ?? 0) - nowTick);
                  const notEnoughMp = self.mp < eff.mpCost;
                  return (
                    <button
                      key={idx}
                      type="button"
                      tabIndex={-1}
                      title={`${sk.name} Lv.${skLv} (MP ${eff.mpCost})`}
                      onClick={() => onTriggerHotbarSlot(idx, hotbarPage)}
                      className={`relative ${slotBox} rounded-md border flex flex-col items-center justify-center overflow-hidden cursor-pointer ${
                        isLocked || notEnoughMp
                          ? 'bg-stone-900/65 border-stone-700 opacity-60'
                          : sk.isC3
                            ? 'bg-violet-950/75 hover:bg-violet-900 border-violet-400/80'
                            : 'bg-stone-900/85 hover:bg-stone-800 border-amber-700/75'
                      }`}
                    >
                      <AsuraSkillIcon skillId={sk.id} size={18} alt={sk.name} />
                      <span className="text-[7.5px] font-semibold text-stone-100 truncate max-w-[36px] leading-tight">
                        {sk.name}
                      </span>
                      <span className="absolute top-0.5 left-0.5 text-[7.5px] font-mono-num font-bold text-amber-300">
                        {keyLabel}
                      </span>
                      {skLv > 1 && (
                        <span className="absolute top-0.5 right-0.5 text-[6.5px] font-mono-num text-emerald-300">
                          L{skLv}
                        </span>
                      )}
                      {cdRem > 0 && (
                        <div className="absolute inset-0 bg-stone-950/80 flex items-center justify-center text-[10px] font-mono-num font-bold text-amber-300">
                          {(cdRem / 1000).toFixed(1)}
                        </div>
                      )}
                    </button>
                  );
                }

                const def = getItemDef(entry.refId);
                const qty =
                  entry.refId === 'pot_hp_small'
                    ? countItem('pot_hp_small') + countItem('pot_hp_med')
                    : countItem(entry.refId);
                return (
                  <button
                    key={idx}
                    type="button"
                    tabIndex={-1}
                    title={def?.name ?? entry.refId}
                    onClick={() => onTriggerHotbarSlot(idx, hotbarPage)}
                    className={`relative ${slotBox} rounded-md bg-stone-900/85 hover:bg-stone-800 border border-sky-700/65 flex flex-col items-center justify-center gap-0.5 cursor-pointer`}
                  >
                    <AsuraItemIcon itemId={entry.refId} wikiId={def?.wikiId} size={18} alt={def?.name ?? entry.refId} />
                    <span className="text-[8.5px] font-mono-num font-bold text-stone-100 leading-none">x{qty}</span>
                    <span className="absolute top-0.5 left-0.5 text-[7.5px] font-mono-num font-bold text-amber-300">
                      {keyLabel}
                    </span>
                  </button>
                );
              })}

              {onToggleHotbarPage && (
                <button
                  type="button"
                  tabIndex={-1}
                  title="สลับแถบสกิลหน้า 1/2 [Tab] (หรือใช้ Alt+1..8 สำหรับหน้า 2)"
                  onClick={onToggleHotbarPage}
                  className={`relative ${
                    isShortLandscape ? 'w-9 h-9' : 'w-10 h-10'
                  } rounded-md border flex flex-col items-center justify-center cursor-pointer ${
                    hotbarPage === 2
                      ? 'bg-amber-500/90 border-amber-200 text-stone-950'
                      : 'bg-stone-900/85 hover:bg-stone-800 border-amber-700/60 text-amber-200'
                  }`}
                >
                  <span className="text-[9px] font-bold leading-tight font-mono-num">P.{hotbarPage}/2</span>
                  <span className="text-[7px] opacity-80 leading-none">[Tab]</span>
                </button>
              )}
            </div>
          </div>
        )}

        {!isTouchLayout && !cleanHud && (
          <div className="hidden lg:flex items-center text-[9.5px] font-mono-num text-stone-400/80 bg-[#0d111a]/55 px-2 py-1 rounded border border-stone-800/60">
            ออนไลน์ {onlineCount}
          </div>
        )}
      </div>

      {/* ULTRA-SLIM BOTTOM EXP BAR */}
      <div className="fixed inset-x-0 bottom-0 h-2.5 bg-stone-950/85 border-t border-[#8c6a36]/55 pointer-events-none z-20">
        <div
          className="h-full bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-300 transition-all duration-200"
          style={{ width: `${expPct}%` }}
        />
        <div className="absolute inset-0 flex items-center justify-center text-[8px] font-mono-num font-bold text-white drop-shadow leading-none">
          EXP {expPct.toFixed(1)}% ({self.exp.toLocaleString()} / {self.expToNext.toLocaleString()})
        </div>
      </div>
    </div>
  );
};
