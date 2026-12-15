import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Crown,
  Gem,
  Globe,
  Hammer,
  LayoutGrid,
  Library,
  Minus,
  Package,
  Pause,
  Plus,
  Save,
  Settings,
  Shield,
  Shirt,
  Skull,
  Sparkles,
  Store,
  Swords,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { toProxiedMinimapUrl, toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';
import { CLASSES, JOB_ORDER, JOBS, MAPS, MONSTERS, NPCS } from '../shared/gameData';
import {
  canAdvanceJob,
  canDrawSpirit,
  createDefaultHotbar,
  ELEMENT_OPTIONS,
  getBuffProfileLabel,
  getItemDef,
  getSkillEffectiveStats,
  TILE_LOGICAL,
} from '../shared/rules';
import type {
  BossStatusEntry,
  ChatMessage,
  ClientSettings,
  GatheringNodeEntity,
  GuildInfo,
  LootDrop,
  MonsterEntity,
  PartyInfo,
  PlayerState,
  PublicPlayer,
  WeaponElement,
} from '../shared/types';
import { AsuraItemIcon, AsuraSkillIcon } from './AsuraItemIcon';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

export type HudModalId =
  | 'status'
  | 'inventory'
  | 'quests'
  | 'jobs'
  | 'dressroom'
  | 'wiki'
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
  party?: PartyInfo | null;
  guild?: GuildInfo | null;
  selectedMonster: MonsterEntity | null;
  selectedPeer?: PublicPlayer | null;
  chatMessages: ChatMessage[];
  muted: boolean;
  autoHunt?: boolean;
  activeModal: HudModalId | null;
  settings: ClientSettings;
  isTouchLayout: boolean;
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
  onTriggerHotbarSlot: (slotIndex: number) => void;
  onBasicAttack: () => void;
  onInteractOrPickup: () => void;
  onSendChat: (channel: 'world' | 'map' | 'party' | 'guild', text: string) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  self,
  players,
  monsters,
  loot,
  gatheringNodes = [],
  onlineCount,
  bossStatuses = [],
  party,
  guild,
  selectedMonster,
  selectedPeer,
  chatMessages,
  muted,
  autoHunt = false,
  activeModal,
  settings,
  isTouchLayout,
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
  onTriggerHotbarSlot,
  onBasicAttack,
  onInteractOrPickup,
  onSendChat,
}) => {
  const cls = CLASSES[self.classId] ?? CLASSES.cadet;
  const mapDef = MAPS[self.mapId] ?? MAPS.town;
  const [ghostHpPct, setGhostHpPct] = useState(100);
  const [chatText, setChatText] = useState('');
  const [chatChannel, setChatChannel] = useState<'world' | 'map' | 'party' | 'guild'>('world');
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatOpenOnMobile, setChatOpenOnMobile] = useState(false);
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
    const hasCd = cls.skills.some((s) => (self.skillCooldowns[s.id] ?? 0) > now);
    const hasBuff = self.buffUntil > now;
    if (!hasCd && !hasBuff) return;
    const interval = setInterval(() => setNowTick(Date.now()), 150);
    return () => clearInterval(interval);
  }, [cls.skills, self.buffUntil, self.skillCooldowns]);

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [chatMessages.length]);

  const countItem = (itemId: string) =>
    self.inventory.reduce((sum, it) => (it.itemId === itemId ? sum + it.quantity : sum), 0);

  const nearNpc = NPCS.find(
    (n) => n.mapId === self.mapId && Math.hypot(n.x - self.x, n.y - self.y) <= 86,
  );
  const nearPortal = mapDef.portals.find((p) => Math.hypot(p.x - self.x, p.y - self.y) <= p.radius + 30);
  const nearLoot = loot.find((l) => Math.hypot(l.x - self.x, l.y - self.y) <= 75);
  const nearNode = gatheringNodes.find((n) => n.alive && Math.hypot(n.x - self.x, n.y - self.y) <= 125);

  let interactLabel = '';
  if (nearLoot) {
    interactLabel = nearLoot.gold > 0 ? `เก็บ ${nearLoot.gold} G [E]` : `เก็บของ [E]`;
  } else if (nearNode) {
    interactLabel = `เก็บเกี่ยว ${nearNode.label} [E]`;
  } else if (nearNpc) {
    interactLabel = `คุยกับ ${nearNpc.name} [E]`;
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
    Array.isArray(self.hotbarBindings) && self.hotbarBindings.length === 8
      ? self.hotbarBindings
      : createDefaultHotbar(self.classId);

  const mmW = 148;
  const mmH = Math.max(92, Math.min(148, Math.round((mapDef.height / mapDef.width) * mmW)));
  const toMiniX = (wx: number) => (wx / mapDef.width) * mmW;
  const toMiniY = (wy: number) => (wy / mapDef.height) * mmH;
  const tileX = Math.floor(self.x / TILE_LOGICAL);
  const tileY = Math.floor(self.y / TILE_LOGICAL);

  const menuItems: Array<{
    id: HudModalId;
    label: string;
    keyHint: string;
    icon: React.ReactNode;
    badge?: number | string;
  }> = [
    { id: 'status', label: 'ตัวละคร & สกิล', keyHint: 'C', icon: <Shield className="w-4 h-4" />, badge: self.statPoints + (self.skillPoints ?? 0) || undefined },
    { id: 'inventory', label: 'กระเป๋า & สวมใส่', keyHint: 'I', icon: <Backpack className="w-4 h-4" /> },
    { id: 'jobs', label: 'สายอาชีพ/ดวงจิต', keyHint: 'J', icon: <Crown className="w-4 h-4" />, badge: hasJobOrSpiritAlert ? '!' : undefined },
    { id: 'dressroom', label: 'ห้องลองชุดแฟชั่น', keyHint: 'F', icon: <Shirt className="w-4 h-4" /> },
    { id: 'quests', label: 'ภารกิจ', keyHint: 'Q', icon: <BookOpen className="w-4 h-4" />, badge: completedQuestsCount || undefined },
    { id: 'party', label: 'ปาร์ตี้ & ผู้เล่น', keyHint: '', icon: <Users className="w-4 h-4 text-emerald-300" />, badge: party?.members.length },
    { id: 'guild', label: 'สมาคมกิลด์', keyHint: '', icon: <Shield className="w-4 h-4 text-amber-300" /> },
    { id: 'storage', label: 'คลังเก็บของ', keyHint: '', icon: <Package className="w-4 h-4 text-amber-200" /> },
    { id: 'gacha', label: 'ตู้กาชาปอง', keyHint: '', icon: <Sparkles className="w-4 h-4 text-amber-300" /> },
    { id: 'premiumshop', label: 'ร้านเพชรพรีเมียม', keyHint: '', icon: <Store className="w-4 h-4 text-sky-300" /> },
    { id: 'professions', label: 'การงาน 20 สาย', keyHint: 'P', icon: <Hammer className="w-4 h-4 text-emerald-300" /> },
    { id: 'systems', label: 'ตีบวก/จุติ/คู่หู', keyHint: 'U', icon: <Sparkles className="w-4 h-4 text-fuchsia-300" /> },
    { id: 'bosses', label: 'เรดาร์บอสโลก', keyHint: 'B', icon: <Skull className="w-4 h-4 text-red-400" />, badge: aliveWorldBossCount || undefined },
    { id: 'worldmap', label: 'แผนที่ 257 แมพ', keyHint: 'G', icon: <Globe className="w-4 h-4 text-sky-300" /> },
    { id: 'wiki', label: 'สารานุกรม Wiki', keyHint: 'K', icon: <Library className="w-4 h-4 text-sky-200" /> },
    { id: 'settings', label: 'ตั้งค่า & GM', keyHint: '', icon: <Settings className="w-4 h-4 text-stone-200" /> },
  ];

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-2 sm:p-3 pb-3.5">
      {hpPct < 30 && hpPct > 0 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{ boxShadow: 'inset 0 0 90px rgba(220, 38, 38, 0.48)' }}
        />
      )}

      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-2">
        {/* TOP-LEFT: Asura-style Avatar + Vitals + Party List */}
        <div className="pointer-events-auto flex flex-col gap-1.5 max-w-[235px] sm:max-w-[345px]">
          <div className="flex items-center gap-2 bg-[#121622]/92 border-2 border-[#a17b3e]/80 rounded-lg p-2 shadow-xl">
            <div className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-md overflow-hidden border border-amber-400/75 shrink-0 bg-[#0b0e15] flex items-center justify-center">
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
                width={44}
                height={44}
                scale={0.76}
              />
            </div>

            <div className="min-w-[148px] sm:min-w-[210px] space-y-1">
              <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs">
                <div className="flex items-center gap-1 min-w-0">
                  {self.isGm && (
                    <span className="px-1 rounded bg-violet-600 text-white text-[9px] font-bold shrink-0">GM</span>
                  )}
                  {(self.rebirthCount ?? 0) > 0 && (
                    <span
                      className={`px-1 rounded text-[9px] font-bold shrink-0 ${
                        (self.rebirthCount ?? 0) >= 6 ? 'bg-red-600 text-white' : 'bg-sky-500 text-stone-950'
                      }`}
                    >
                      ★{self.rebirthCount}
                    </span>
                  )}
                  <span className="font-bold text-amber-100 truncate">{self.name}</span>
                </div>
                <span className="font-mono-num font-bold text-amber-400 shrink-0">
                  Lv.{self.level} {cls.name}
                </span>
              </div>

              {(self.title || guild?.name) && (
                <div className="flex items-center gap-1.5 text-[10px] leading-none truncate">
                  {guild?.name && <span className="text-sky-300 font-semibold">[{guild.name}]</span>}
                  {self.title && <span className="text-amber-300/85 truncate">&lt;{self.title}&gt;</span>}
                </div>
              )}

              {/* HP */}
              <div className="relative h-3.5 bg-stone-950 rounded-sm overflow-hidden border border-stone-700/80">
                <div className="absolute inset-y-0 left-0 bg-amber-300/65 transition-all duration-300" style={{ width: `${ghostHpPct}%` }} />
                <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-red-700 to-red-500 transition-all duration-100" style={{ width: `${hpPct}%` }} />
                <div className="relative z-10 flex items-center justify-between px-1.5 text-[10px] font-mono-num font-bold text-white leading-[14px]">
                  <span>HP</span>
                  <span>{Math.round(self.hp)}/{Math.round(self.maxHp)}</span>
                </div>
              </div>

              {/* MP */}
              <div className="relative h-3 bg-stone-950 rounded-sm overflow-hidden border border-stone-700/80">
                <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-700 to-sky-500 transition-all duration-100" style={{ width: `${mpPct}%` }} />
                <div className="relative z-10 flex items-center justify-between px-1.5 text-[10px] font-mono-num font-bold text-white leading-[12px]">
                  <span>MP</span>
                  <span>{Math.round(self.mp)}/{Math.round(self.maxMp)}</span>
                </div>
              </div>

              {/* Currency, Element & Points */}
              <div className="flex items-center justify-between gap-1 pt-0.5 text-[10px] font-mono-num">
                <span className="text-amber-300 font-bold">{self.gold.toLocaleString()} G</span>
                <span className="text-sky-300 font-bold flex items-center gap-0.5">
                  <Gem className="w-2.5 h-2.5" />
                  {(self.cashGems ?? 0).toLocaleString()}
                </span>
                {onSelectElement && (
                  <select
                    aria-label="เลือกธาตุอาวุธ"
                    value={self.activeElement ?? 'ปกติ'}
                    onChange={(e) => {
                      e.currentTarget.blur();
                      onSelectElement(e.target.value as WeaponElement);
                    }}
                    className="bg-[#0b0e15] border border-amber-700/60 rounded px-1 py-0.2 text-[9px] text-amber-200 cursor-pointer"
                  >
                    {ELEMENT_OPTIONS.map((el) => (
                      <option key={el} value={el}>{el}</option>
                    ))}
                  </select>
                )}
                {(self.statPoints > 0 || (self.skillPoints ?? 0) > 0) && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => onToggleModal('status')}
                    className="px-1.5 py-0.2 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[9px] cursor-pointer"
                  >
                    +{self.statPoints + (self.skillPoints ?? 0)}
                  </button>
                )}
              </div>

              {self.buffUntil > nowTick && (
                <div className="flex items-center justify-between gap-1 text-[10px] text-amber-200 bg-amber-950/50 border border-amber-500/40 rounded px-1.5 py-0.5">
                  <span className="truncate font-semibold flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                    {getBuffProfileLabel(self.activeBuffProfile)}
                  </span>
                  <span className="font-mono-num text-amber-300 shrink-0">
                    {Math.max(1, Math.ceil((self.buffUntil - nowTick) / 1000))}s
                  </span>
                </div>
              )}

              {self.activePet && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => onToggleModal('systems')}
                  className="w-full flex items-center justify-between gap-1 text-[10px] text-pink-200 border-t border-stone-800/80 pt-1 hover:text-pink-100 cursor-pointer text-left"
                >
                  <span className="truncate">
                    คู่หู: {self.activePet.name} Lv.{self.activePet.level}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {(self.activePet.skills ?? []).slice(0, 3).map((sid) => (
                      <AsuraSkillIcon key={sid} skillId={String(sid)} size={13} className="rounded border border-pink-400/50" />
                    ))}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Party Members Strip */}
          {party && party.members.length > 0 && (
            <div className="bg-[#121622]/85 border border-emerald-600/50 rounded-md p-1.5 space-y-1">
              <div className="flex items-center justify-between text-[10px] text-emerald-300 font-bold px-1">
                <span>ปาร์ตี้ ({party.members.length}/5)</span>
                <button type="button" onClick={() => onToggleModal('party')} className="text-stone-300 hover:text-white cursor-pointer">
                  จัดการ
                </button>
              </div>
              {party.members
                .filter((m) => m.id !== self.id)
                .map((m) => {
                  const mHpPct = Math.max(0, Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100));
                  return (
                    <div key={m.id} className="px-1 space-y-0.5 text-[10px]">
                      <div className="flex justify-between text-stone-200">
                        <span className="truncate">{m.name}</span>
                        <span className="font-mono-num text-amber-300">Lv.{m.level}</span>
                      </div>
                      <div className="h-1.5 bg-stone-950 rounded-sm overflow-hidden">
                        <div className="h-full bg-emerald-500" style={{ width: `${mHpPct}%` }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        {/* TOP-CENTER: Target Monster / Boss OR Selected Player */}
        <div className="pointer-events-auto flex flex-col items-center gap-1.5">
          {selectedMonster && selectedMonster.alive && MONSTERS[selectedMonster.monsterId] && (() => {
            const mDef = MONSTERS[selectedMonster.monsterId];
            const pct = Math.max(0, Math.min(100, (selectedMonster.hp / Math.max(1, selectedMonster.maxHp)) * 100));
            const isBoss = Boolean(mDef.isBoss);
            return (
              <div
                className={`flex items-center gap-2.5 rounded-lg px-3 py-1.5 shadow-xl border ${
                  isBoss
                    ? 'bg-gradient-to-r from-[#231018]/95 via-[#181524]/95 to-[#231018]/95 border-amber-500/85 min-w-[200px] sm:min-w-[300px]'
                    : 'bg-[#141722]/92 border-red-700/75 min-w-[180px] sm:min-w-[240px]'
                }`}
              >
                {mDef.wikiImgUrl && (
                  <div className="hidden sm:flex w-9 h-9 rounded-md bg-[#0b0e15] border border-stone-700 items-center justify-center shrink-0 overflow-hidden">
                    <img
                      src={toProxiedMonsterUrl(mDef.wikiImgUrl) ?? mDef.wikiImgUrl}
                      alt={mDef.name}
                      referrerPolicy="no-referrer"
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-[140px]">
                  <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs mb-0.5">
                    <span className={`font-bold truncate ${isBoss ? 'text-amber-200' : 'text-amber-100'}`}>
                      {isBoss ? `[${mDef.rank ?? 'บอส'}] ` : ''}
                      {mDef.name}
                    </span>
                    <span className="font-mono-num text-stone-300 shrink-0">Lv.{mDef.level}</span>
                  </div>
                  <div className="w-full h-2.5 bg-stone-950 rounded-sm overflow-hidden border border-stone-700">
                    <div
                      className={`h-full transition-all duration-100 ${
                        isBoss ? 'bg-gradient-to-r from-red-600 via-orange-500 to-amber-400' : 'bg-red-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono-num text-stone-300 mt-0.5">
                    <span>{Math.round(selectedMonster.hp).toLocaleString()} / {Math.round(selectedMonster.maxHp).toLocaleString()}</span>
                    <span className="text-sky-300">{mDef.element ?? 'ปกติ'}</span>
                  </div>
                </div>
              </div>
            );
          })()}

          {selectedPeer && selectedPeer.id !== self.id && (
            <div className="flex flex-wrap items-center gap-2 bg-[#141824]/95 border border-sky-500/75 rounded-lg px-3 py-2 text-xs shadow-xl">
              <div>
                <span className="font-bold text-sky-200">{selectedPeer.name}</span>{' '}
                <span className="font-mono-num text-amber-300">Lv.{selectedPeer.level}</span>
              </div>
              <button
                type="button"
                onClick={() => onInviteParty(selectedPeer.id)}
                className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-[11px] cursor-pointer"
              >
                ชวนปาร์ตี้
              </button>
              {guild && guild.leaderName === self.name && !selectedPeer.guildId && (
                <button
                  type="button"
                  onClick={() => onInviteGuild(selectedPeer.id)}
                  className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                >
                  ชวนกิลด์
                </button>
              )}
              <button
                type="button"
                onClick={() => onRequestTrade(selectedPeer.id)}
                className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-stone-950 font-bold text-[11px] cursor-pointer"
              >
                แลกเปลี่ยน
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

        {/* TOP-RIGHT: Minimap + Zoom + Quick Utility + Collapsible RPG Menu */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          {/* Mobile Map Pill */}
          <button
            type="button"
            tabIndex={-1}
            onClick={() => onToggleModal('worldmap')}
            className="sm:hidden bg-[#121622]/92 border border-[#a17b3e]/75 rounded-md px-2.5 py-1 text-[11px] font-bold text-amber-200 max-w-[155px] truncate cursor-pointer"
          >
            {mapDef.name} ({tileX},{tileY})
          </button>

          {/* Desktop Minimap */}
          <div className="hidden sm:block bg-[#121622]/92 border-2 border-[#a17b3e]/75 rounded-lg p-2 shadow-xl">
            <div className="flex items-center justify-between gap-2 text-[11px] mb-1">
              <button
                type="button"
                onClick={() => onToggleModal('worldmap')}
                className="font-semibold text-amber-200 hover:text-amber-100 truncate max-w-[105px] cursor-pointer text-left"
              >
                {mapDef.name}
              </button>
              <span className="font-mono-num text-[10px] text-stone-300">
                ({tileX},{tileY}) · {onlineCount}
              </span>
            </div>
            <div
              role="button"
              tabIndex={-1}
              title="เปิดแผนที่โลก & 257 แมพ [G]"
              onClick={() => onToggleModal('worldmap')}
              className="relative bg-[#0b0e15] border border-stone-700 rounded overflow-hidden cursor-pointer"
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
                  className="absolute w-2 h-2 rounded-full bg-sky-400 -translate-x-1 -translate-y-1"
                  style={{ left: toMiniX(pt.x), top: toMiniY(pt.y) }}
                />
              ))}
              {NPCS.filter((n) => n.mapId === self.mapId).map((n) => (
                <div
                  key={n.id}
                  className="absolute w-1.5 h-1.5 rounded-full bg-amber-300 -translate-x-0.5 -translate-y-0.5"
                  style={{ left: toMiniX(n.x), top: toMiniY(n.y) }}
                />
              ))}
              {monsters
                .filter((m) => m.alive)
                .map((m) => (
                  <div
                    key={m.uid}
                    className={`absolute rounded-full -translate-x-0.5 -translate-y-0.5 ${
                      MONSTERS[m.monsterId]?.isBoss ? 'w-2.5 h-2.5 bg-red-500' : 'w-1 h-1 bg-rose-400/80'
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
                className="absolute w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white -translate-x-1 -translate-y-1"
                style={{ left: toMiniX(self.x), top: toMiniY(self.y) }}
              />
            </div>

            {/* Camera Zoom Row */}
            <div className="flex items-center justify-between gap-1 mt-1.5 text-[10px]">
              <button
                type="button"
                aria-label="ซูมออก"
                onClick={() => onChangeZoom(Math.max(1.0, Number((settings.cameraZoom - 0.1).toFixed(2))))}
                className="px-1.5 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="font-mono-num text-stone-300">ซูม {settings.cameraZoom.toFixed(1)}x</span>
              <button
                type="button"
                aria-label="ซูมเข้า"
                onClick={() => onChangeZoom(Math.min(2.4, Number((settings.cameraZoom + 0.1).toFixed(2))))}
                className="px-1.5 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Primary Top-Right Action Strip */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="บันทึกตัวละครลงเซิร์ฟเวอร์"
              onClick={onSaveCharacter}
              className="h-8 sm:h-9 px-2 rounded-md bg-emerald-700/85 hover:bg-emerald-600 border border-emerald-400/60 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">เซฟ</span>
            </button>
            <button
              type="button"
              title="ร้านเพชร & กาชา"
              onClick={() => onToggleModal('gacha')}
              className="h-8 sm:h-9 px-2 rounded-md bg-amber-600/90 hover:bg-amber-500 border border-amber-300 text-stone-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">กาชา</span>
            </button>
            <button
              type="button"
              title="เสียง [M]"
              onClick={onToggleMute}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-[#121622]/90 border border-[#a17b3e]/70 text-amber-100 hover:bg-stone-800 flex items-center justify-center cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className={`h-8 sm:h-9 px-2.5 rounded-md border flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                menuOpen
                  ? 'bg-amber-500 border-amber-200 text-stone-950'
                  : 'bg-[#121622]/92 border-[#a17b3e]/80 text-amber-200 hover:bg-stone-800'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>เมนู</span>
              {(hasJobOrSpiritAlert || completedQuestsCount > 0 || self.statPoints > 0 || (self.skillPoints ?? 0) > 0) && (
                <span className="w-2 h-2 rounded-full bg-red-500" />
              )}
            </button>
            <button
              type="button"
              aria-label="หยุดเกม [Esc]"
              onClick={onPause}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-[#121622]/90 border border-[#a17b3e]/70 text-amber-100 hover:bg-stone-800 flex items-center justify-center cursor-pointer"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>

          {/* Collapsible 4x4 RPG Menu Grid */}
          {menuOpen && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#121622]/96 border-2 border-[#a17b3e]/80 rounded-lg p-2 shadow-2xl w-[260px] sm:w-[440px]">
              {menuItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onToggleModal(item.id);
                  }}
                  className={`relative flex items-center gap-2 px-2 py-2 rounded border text-left text-[11px] font-semibold cursor-pointer transition-colors ${
                    activeModal === item.id
                      ? 'bg-amber-600 border-amber-300 text-stone-950'
                      : 'bg-[#0b0e15] hover:bg-stone-800 border-stone-700/80 text-stone-100'
                  }`}
                >
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                  {item.keyHint && (
                    <span className="ml-auto text-[9px] font-mono-num text-stone-400">[{item.keyHint}]</span>
                  )}
                  {item.badge !== undefined && (
                    <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-amber-400 text-stone-950 text-[9px] font-bold flex items-center justify-center">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ROW: Chat + Customizable 8-Slot Hotbar (Desktop) */}
      <div className="flex items-end justify-between gap-2 sm:gap-4 mb-1.5">
        {/* Multi-tab Chat Box */}
        <div className="pointer-events-auto flex flex-col">
          {isTouchLayout && !chatOpenOnMobile ? (
            <button
              type="button"
              onClick={() => setChatOpenOnMobile(true)}
              className="mb-36 px-2.5 py-1 rounded bg-[#121622]/85 border border-stone-700 text-[11px] text-amber-200 cursor-pointer"
            >
              แชท ({chatMessages.length})
            </button>
          ) : (
            <div
              className={`flex flex-col w-[260px] sm:w-[310px] bg-[#101420]/90 border border-[#8c6a36]/60 rounded-lg overflow-hidden shadow-xl ${
                isTouchLayout ? 'mb-36' : ''
              }`}
            >
              <div className="flex items-center justify-between px-1.5 py-1 bg-[#0b0e17] border-b border-stone-800 text-[10px]">
                <div className="flex items-center gap-1">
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
                      className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                        chatChannel === ch ? 'bg-amber-600 text-stone-950' : 'text-stone-400 hover:text-stone-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {isTouchLayout && (
                  <button
                    type="button"
                    onClick={() => setChatOpenOnMobile(false)}
                    className="text-stone-400 hover:text-white px-1 cursor-pointer"
                  >
                    ซ่อน
                  </button>
                )}
              </div>
              <div ref={chatLogRef} className="h-[88px] overflow-y-auto px-2.5 py-1.5 space-y-1 text-[11px] rpg-scroll">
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
              <form onSubmit={handleChatSubmit} className="flex items-center border-t border-stone-800 bg-[#0b0e17]">
                <input
                  ref={chatInputRef}
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="พิมพ์แชท หรือ /gm heal ... (Enter)"
                  className="flex-1 bg-transparent px-2.5 py-1.5 text-xs text-stone-100 focus:outline-none"
                />
              </form>
            </div>
          )}
        </div>

        {/* Desktop Hotbar (hidden when touch controls active) */}
        {!isTouchLayout && (
          <div className="pointer-events-auto mx-auto md:mx-0 flex flex-col items-center gap-1.5">
            {interactLabel && (
              <button
                type="button"
                tabIndex={-1}
                onClick={onInteractOrPickup}
                className="px-4 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs shadow-lg cursor-pointer"
              >
                {interactLabel}
              </button>
            )}

            <div className="flex items-center gap-1 bg-[#121622]/94 border-2 border-[#a17b3e]/80 rounded-lg p-1.5 shadow-2xl">
              {onToggleAutoHunt && (
                <button
                  type="button"
                  tabIndex={-1}
                  title="บอทล่ามอนสเตอร์อัตโนมัติ"
                  onClick={onToggleAutoHunt}
                  className={`relative w-11 h-11 rounded-md border flex flex-col items-center justify-center cursor-pointer ${
                    autoHunt
                      ? 'bg-emerald-500 border-emerald-200 text-stone-950 animate-pulse'
                      : 'bg-stone-900 hover:bg-stone-800 border-stone-600 text-emerald-300'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span className="text-[8px] font-bold">{autoHunt ? 'บอท ON' : 'ออโต้'}</span>
                </button>
              )}

              <button
                type="button"
                tabIndex={-1}
                title="โจมตีปกติ"
                onClick={onBasicAttack}
                className="relative w-11 h-11 rounded-md bg-stone-900 hover:bg-stone-800 border border-stone-600 flex flex-col items-center justify-center cursor-pointer"
              >
                <span className="text-[10px] font-bold text-amber-200">โจมตี</span>
                <span className="text-[8px] font-mono-num text-stone-400">
                  [{settings.keybinds.attack.replace('Space', 'SPC').replace('Key', '')}]
                </span>
              </button>

              {hotbar.map((entry, idx) => {
                const keyLabel = (settings.keybinds.slots[idx] ?? `Digit${idx + 1}`)
                  .replace('Digit', '')
                  .replace('Key', '');

                if (!entry) {
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onToggleModal('status')}
                      className="relative w-11 h-11 rounded-md bg-stone-950/80 border border-stone-800 flex items-center justify-center text-[10px] text-stone-600 cursor-pointer"
                    >
                      <span className="absolute top-0.5 left-1 text-[8px] font-mono-num text-stone-500">{keyLabel}</span>
                      ว่าง
                    </button>
                  );
                }

                if (entry.kind === 'skill') {
                  const sk = cls.skills.find((s) => s.id === entry.refId);
                  if (!sk) return null;
                  const skLv = self.skillLevels?.[sk.id] ?? 1;
                  const eff = getSkillEffectiveStats(sk, skLv);
                  const cdRem = Math.max(0, (self.skillCooldowns[sk.id] ?? 0) - nowTick);
                  const notEnoughMp = self.mp < eff.mpCost;
                  return (
                    <button
                      key={idx}
                      type="button"
                      tabIndex={-1}
                      title={`${sk.name} Lv.${skLv} (MP ${eff.mpCost})`}
                      onClick={() => onTriggerHotbarSlot(idx)}
                      className={`relative w-11 h-11 rounded-md border flex flex-col items-center justify-center overflow-hidden cursor-pointer ${
                        notEnoughMp
                          ? 'bg-stone-900/70 border-stone-700 opacity-65'
                          : 'bg-stone-900 hover:bg-stone-800 border-amber-700/80'
                      }`}
                    >
                      <AsuraSkillIcon skillId={sk.id} size={20} alt={sk.name} />
                      <span className="text-[8px] font-semibold text-stone-100 truncate max-w-[40px] leading-tight">
                        {sk.name}
                      </span>
                      <span className="text-[7px] font-mono-num text-sky-300 leading-none">{eff.mpCost}</span>
                      <span className="absolute top-0.5 left-0.5 text-[8px] font-mono-num font-bold text-amber-300">{keyLabel}</span>
                      {skLv > 1 && (
                        <span className="absolute top-0.5 right-0.5 text-[7px] font-mono-num text-emerald-300">L{skLv}</span>
                      )}
                      {cdRem > 0 && (
                        <div className="absolute inset-0 bg-stone-950/80 flex items-center justify-center text-[11px] font-mono-num font-bold text-amber-300">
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
                    onClick={() => onTriggerHotbarSlot(idx)}
                    className="relative w-11 h-11 rounded-md bg-stone-900 hover:bg-stone-800 border border-sky-700/70 flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <AsuraItemIcon itemId={entry.refId} wikiId={def?.wikiId} size={20} alt={def?.name ?? entry.refId} />
                    <span className="text-[9px] font-mono-num font-bold text-stone-100 leading-none">x{qty}</span>
                    <span className="absolute top-0.5 left-0.5 text-[8px] font-mono-num font-bold text-amber-300">{keyLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="hidden md:block w-[110px]" />
      </div>

      {/* FULL-WIDTH CLASSIC MMORPG BOTTOM EXP BAR */}
      <div className="fixed inset-x-0 bottom-0 h-3 bg-stone-950/95 border-t border-[#8c6a36]/70 pointer-events-none z-20">
        <div
          className="h-full bg-gradient-to-r from-amber-600 via-yellow-400 to-amber-300 transition-all duration-200"
          style={{ width: `${expPct}%` }}
        />
        <div className="absolute inset-0 flex items-center justify-center text-[9px] font-mono-num font-bold text-white drop-shadow">
          EXP {self.exp.toLocaleString()} / {self.expToNext.toLocaleString()} ({expPct.toFixed(1)}%)
        </div>
      </div>
    </div>
  );
};
