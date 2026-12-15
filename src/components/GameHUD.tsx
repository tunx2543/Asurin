import React, { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  BookOpen,
  Crown,
  Globe,
  Hammer,
  Library,
  Pause,
  Shield,
  Shirt,
  Skull,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CLASSES, JOB_ORDER, JOBS, MAPS, MONSTERS, NPCS } from '../shared/gameData';
import { canAdvanceJob, canDrawSpirit, ELEMENT_OPTIONS, getBuffProfileLabel, getItemDef } from '../shared/rules';
import type {
  BossStatusEntry,
  ChatMessage,
  GatheringNodeEntity,
  LootDrop,
  MonsterEntity,
  PlayerState,
  PublicPlayer,
  WeaponElement,
} from '../shared/types';
import { toProxiedMinimapUrl, toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';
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
  | 'systems';

interface GameHUDProps {
  self: PlayerState;
  players: PublicPlayer[];
  monsters: MonsterEntity[];
  loot: LootDrop[];
  gatheringNodes?: GatheringNodeEntity[];
  onlineCount: number;
  bossStatuses?: BossStatusEntry[];
  selectedMonster: MonsterEntity | null;
  chatMessages: ChatMessage[];
  muted: boolean;
  autoHunt?: boolean;
  activeModal: HudModalId | null;
  onToggleModal: (modal: HudModalId) => void;
  onToggleMute: () => void;
  onToggleAutoHunt?: () => void;
  onSelectElement?: (element: WeaponElement) => void;
  onPause: () => void;
  onTriggerSkill: (slotIndex: number) => void;
  onUseQuickItem: (itemId: string) => void;
  onBasicAttack: () => void;
  onInteractOrPickup: () => void;
  onSendChat: (channel: 'world' | 'map', text: string) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  self,
  players,
  monsters,
  loot,
  gatheringNodes = [],
  onlineCount,
  bossStatuses = [],
  selectedMonster,
  chatMessages,
  muted,
  autoHunt = false,
  activeModal,
  onToggleModal,
  onToggleMute,
  onToggleAutoHunt,
  onSelectElement,
  onPause,
  onTriggerSkill,
  onUseQuickItem,
  onBasicAttack,
  onInteractOrPickup,
  onSendChat,
}) => {
  const cls = CLASSES[self.classId] ?? CLASSES.cadet;
  const mapDef = MAPS[self.mapId] ?? MAPS.town;
  const [ghostHpPct, setGhostHpPct] = useState(100);
  const [chatText, setChatText] = useState('');
  const [chatChannel, setChatChannel] = useState<'world' | 'map'>('world');
  const [nowTick, setNowTick] = useState(() => Date.now());
  const chatInputRef = useRef<HTMLInputElement>(null);
  const chatLogRef = useRef<HTMLDivElement>(null);

  const hpPct = Math.max(0, Math.min(100, (self.hp / Math.max(1, self.maxHp)) * 100));
  const mpPct = Math.max(0, Math.min(100, (self.mp / Math.max(1, self.maxMp)) * 100));
  const expPct = Math.max(0, Math.min(100, (self.exp / Math.max(1, self.expToNext)) * 100));

  useEffect(() => {
    const timer = setTimeout(() => {
      setGhostHpPct(hpPct);
    }, 280);
    return () => clearTimeout(timer);
  }, [hpPct]);

  useEffect(() => {
    const now = Date.now();
    const hasCd = cls.skills.some((s) => (self.skillCooldowns[s.id] ?? 0) > now);
    const hasBuff = self.buffUntil > now;
    if (!hasCd && !hasBuff) return;
    const interval = setInterval(() => {
      setNowTick(Date.now());
    }, 150);
    return () => clearInterval(interval);
  }, [cls.skills, self.buffUntil, self.skillCooldowns]);

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [chatMessages.length]);

  const countItem = (itemId: string) =>
    self.inventory.reduce((sum, it) => (it.itemId === itemId ? sum + it.quantity : sum), 0);

  const hpPotCount = countItem('pot_hp_small') + countItem('pot_hp_med');
  const mpPotCount = countItem('pot_mp_small');
  const scrollCount = countItem('scroll_town');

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
    const isNewUnlock = !self.unlockedJobs.includes(jid) && canAdvanceJob(self, jid).ok;
    const canSpirit = canDrawSpirit(self, jid).ok;
    return isNewUnlock || canSpirit;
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

  const mmW = 148;
  const mmH = Math.round((mapDef.height / mapDef.width) * mmW);
  const toMiniX = (wx: number) => (wx / mapDef.width) * mmW;
  const toMiniY = (wy: number) => (wy / mapDef.height) * mmH;

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* Low HP peripheral warning vignette */}
      {hpPct < 30 && hpPct > 0 && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px rgba(220, 38, 38, 0.48)',
          }}
        />
      )}

      {/* TOP ROW */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Top-Left Character Vitality Cluster */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5 bg-[#141722]/90 border border-[#8c6a36]/65 rounded-lg p-2 sm:p-2.5 shadow-lg max-w-[215px] sm:max-w-[330px]">
          <div className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-md overflow-hidden border border-amber-500/70 shrink-0 bg-[#0b0e15] flex items-center justify-center">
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
          <div className="min-w-[136px] sm:min-w-[195px] space-y-1">
            <div className="flex items-center justify-between gap-1.5 text-xs">
              <div className="flex items-center gap-1 min-w-0">
                {(self.rebirthCount ?? 0) > 0 && (
                  <span
                    className={`px-1 py-0.2 rounded text-[9px] font-bold shrink-0 ${
                      (self.rebirthCount ?? 0) >= 6
                        ? 'bg-red-600/80 text-white'
                        : 'bg-sky-500/80 text-stone-950'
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

            {/* HP Bar */}
            <div className="relative h-3.5 bg-stone-950 rounded-sm overflow-hidden border border-stone-700/80">
              <div
                className="absolute inset-y-0 left-0 bg-amber-300/65 transition-all duration-300"
                style={{ width: `${ghostHpPct}%` }}
              />
              <div
                className="absolute inset-y-0 left-0 bg-red-600 transition-all duration-100"
                style={{ width: `${hpPct}%` }}
              />
              <div className="relative z-10 flex items-center justify-between px-1.5 text-[10px] font-mono-num font-bold text-white leading-[14px]">
                <span>HP</span>
                <span>
                  {Math.round(self.hp)}/{Math.round(self.maxHp)}
                </span>
              </div>
            </div>

            {/* MP Bar */}
            <div className="relative h-3 bg-stone-950 rounded-sm overflow-hidden border border-stone-700/80">
              <div
                className="absolute inset-y-0 left-0 bg-blue-600 transition-all duration-100"
                style={{ width: `${mpPct}%` }}
              />
              <div className="relative z-10 flex items-center justify-between px-1.5 text-[10px] font-mono-num font-bold text-white leading-[12px]">
                <span>MP</span>
                <span>
                  {Math.round(self.mp)}/{Math.round(self.maxMp)}
                </span>
              </div>
            </div>

            {/* EXP & Gold Row */}
            <div className="flex items-center justify-between gap-1.5 pt-0.5 text-[10px] sm:text-[11px] font-mono-num text-stone-300">
              <span title="ค่าประสบการณ์" className="whitespace-nowrap">
                EXP {Math.floor(expPct)}%
              </span>
              <span className="text-amber-300 font-semibold whitespace-nowrap">
                {self.gold.toLocaleString()} G
              </span>
              {onSelectElement && (
                <select
                  aria-label="เลือกธาตุอาวุธ"
                  title="เคลือบธาตุอาวุธ (ไฟ>ดิน>ลม>น้ำ>ไฟ, แสง<->มืด)"
                  value={self.activeElement ?? 'ปกติ'}
                  onChange={(e) => {
                    e.currentTarget.blur();
                    onSelectElement(e.target.value as WeaponElement);
                  }}
                  className="bg-[#0b0e15] border border-amber-700/60 rounded px-1 py-0.5 text-[9px] sm:text-[10px] text-amber-200 focus:outline-none cursor-pointer"
                >
                  {ELEMENT_OPTIONS.map((el) => (
                    <option key={el} value={el}>
                      {el}
                    </option>
                  ))}
                </select>
              )}
              {self.statPoints > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleModal('status');
                  }}
                  className="px-1.5 py-0.5 rounded bg-amber-500 text-stone-950 font-bold text-[9px] sm:text-[10px] cursor-pointer hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  +{self.statPoints}
                </button>
              )}
            </div>
            {self.buffUntil > nowTick && (
              <div className="flex items-center justify-between gap-1.5 text-[10px] text-amber-200 bg-amber-950/50 border border-amber-500/40 rounded px-1.5 py-0.5">
                <span className="truncate font-semibold flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                  {getBuffProfileLabel(self.activeBuffProfile)}
                </span>
                <span className="font-mono-num text-amber-300 shrink-0">
                  {Math.max(1, Math.ceil((self.buffUntil - nowTick) / 1000))}วิ
                </span>
              </div>
            )}
            {self.activePet && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleModal('systems');
                }}
                className="w-full flex items-center justify-between gap-1 text-[10px] text-pink-200 border-t border-stone-800/80 pt-1 hover:text-pink-100 cursor-pointer text-left"
                title="คลิกเพื่อจัดการผอบและสกิล (Lv.21/41/61)"
              >
                <span className="truncate">
                  คู่หู: {self.activePet.name} Lv.{self.activePet.level}
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  {(self.activePet.skills ?? []).slice(0, 3).map((sid) => (
                    <AsuraSkillIcon
                      key={sid}
                      skillId={String(sid)}
                      size={14}
                      className="rounded border border-pink-400/50 bg-[#0b0e15]"
                    />
                  ))}
                  <span className="font-mono-num text-pink-300/85">
                    {self.activePet.controlMode === 'passive' ? 'นิ่ง' : self.activePet.line}
                  </span>
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Center Target Monster / Boss Encounter Bar */}
        {selectedMonster && selectedMonster.alive && MONSTERS[selectedMonster.monsterId] && (() => {
          const mDef = MONSTERS[selectedMonster.monsterId];
          const pct = Math.max(0, Math.min(100, (selectedMonster.hp / Math.max(1, selectedMonster.maxHp)) * 100));
          const isBoss = Boolean(mDef.isBoss);

          return (
            <div
              className={`hidden sm:flex items-center gap-3 rounded-lg px-3.5 py-2 shadow-xl border ${
                isBoss
                  ? 'bg-gradient-to-r from-[#231018]/95 via-[#181524]/95 to-[#231018]/95 border-amber-500/80 min-w-[300px]'
                  : 'bg-[#141722]/90 border-red-800/70 min-w-[240px]'
              }`}
            >
              {mDef.wikiImgUrl && (
                <div
                  className={`w-10 h-10 rounded-md bg-[#0b0e15] border flex items-center justify-center shrink-0 overflow-hidden ${
                    isBoss ? 'border-amber-400/80' : 'border-stone-700'
                  }`}
                >
                  <img
                    src={toProxiedMonsterUrl(mDef.wikiImgUrl) ?? mDef.wikiImgUrl}
                    alt={mDef.name}
                    referrerPolicy="no-referrer"
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              )}
              <div className="flex-1 min-w-[180px]">
                <div className="flex items-center justify-between gap-2 text-xs mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {isBoss && (
                      <span className="px-1.5 py-0.2 rounded bg-red-600 text-white text-[9px] font-bold shrink-0">
                        {mDef.rank ?? 'บอส'}
                      </span>
                    )}
                    <span className={`font-bold truncate ${isBoss ? 'text-amber-200' : 'text-amber-100'}`}>
                      {mDef.name}
                    </span>
                  </div>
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
                <div className="flex items-center justify-between gap-2 text-[10px] font-mono-num text-stone-300 mt-0.5">
                  <span>
                    {Math.round(selectedMonster.hp).toLocaleString()} / {Math.round(selectedMonster.maxHp).toLocaleString()}
                  </span>
                  <span className="text-sky-300">
                    {mDef.element ?? 'ปกติ'}
                    {mDef.race ? ` · ${mDef.race}` : ''}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Top-Right Minimap & Utility Buttons */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            title="เปิดแผนที่โลกอสุรา [G]"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleModal('worldmap');
            }}
            className="sm:hidden bg-[#141722]/90 border border-[#8c6a36]/65 hover:border-sky-400 rounded-md px-2 py-1 text-[11px] font-semibold text-amber-200 max-w-[155px] truncate cursor-pointer"
          >
            {mapDef.name} [G]
          </button>
          <div
            role="button"
            tabIndex={-1}
            title="คลิกเพื่อเปิดแผนที่โลก & 250 แมพ [G]"
            onClick={() => onToggleModal('worldmap')}
            className="hidden sm:block bg-[#141722]/90 hover:border-sky-400/80 border border-[#8c6a36]/65 rounded-lg p-2 shadow-lg cursor-pointer transition-colors"
          >
            <div className="flex items-center justify-between gap-2 text-[11px] mb-1.5">
              <span className="font-semibold text-amber-200 truncate max-w-[105px]">{mapDef.name}</span>
              <span className="font-mono-num text-stone-400">ออนไลน์ {onlineCount}</span>
            </div>
            <div
              className="relative bg-[#0b0e15] border border-stone-700 rounded overflow-hidden"
              style={{ width: mmW, height: mmH }}
            >
              <img
                src={toProxiedMinimapUrl(self.mapId)}
                alt={mapDef.name}
                className="absolute inset-0 w-full h-full object-cover opacity-85 pointer-events-none"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              {mapDef.obstacles.map((obs, i) =>
                obs.kind === 'void' ? null : (
                  <div
                    key={i}
                    className="absolute bg-black/25 border border-white/10"
                    style={{
                      left: toMiniX(obs.x),
                      top: toMiniY(obs.y),
                      width: Math.max(2, toMiniX(obs.w)),
                      height: Math.max(2, toMiniY(obs.h)),
                    }}
                  />
                ),
              )}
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
              {gatheringNodes
                .filter((n) => n.alive)
                .map((n) => (
                  <div
                    key={n.uid}
                    className="absolute w-1.5 h-1.5 rounded-full bg-emerald-300 -translate-x-0.5 -translate-y-0.5"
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
                className="absolute w-2 h-2 rounded-full bg-emerald-400 border border-white -translate-x-1 -translate-y-1"
                style={{ left: toMiniX(self.x), top: toMiniY(self.y) }}
              />
            </div>
          </div>

          {/* Utility Buttons Cluster (including Jobs [J] & Dressroom [F]) */}
          <div className="flex flex-wrap justify-end items-center gap-1 sm:gap-1.5 max-w-[144px] sm:max-w-none">
            <button
              type="button"
              tabIndex={-1}
              aria-label="สายอาชีพและดวงจิต (J)"
              title="สายอาชีพและดวงจิต [J]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('jobs');
              }}
              className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'jobs'
                  ? 'bg-amber-600 border-amber-300 text-stone-950'
                  : 'bg-[#141722]/90 border-[#8c6a36]/65 text-amber-200 hover:bg-stone-800'
              }`}
            >
              <Crown className="w-4 h-4" />
              {hasJobOrSpiritAlert && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-400 text-stone-950 text-[9px] font-bold flex items-center justify-center">
                  !
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="ห้องลองชุดแฟชั่น (F)"
              title="ห้องลองชุดแฟชั่น [F]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('dressroom');
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'dressroom'
                  ? 'bg-amber-600 border-amber-300 text-stone-950'
                  : 'bg-[#141722]/90 border-[#8c6a36]/65 text-pink-200 hover:bg-stone-800'
              }`}
            >
              <Shirt className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="สถานะตัวละคร (C)"
              title="สถานะตัวละคร [C]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('status');
              }}
              className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'status'
                  ? 'bg-amber-600 border-amber-300 text-stone-950'
                  : 'bg-[#141722]/90 border-[#8c6a36]/65 text-amber-100 hover:bg-stone-800'
              }`}
            >
              <Shield className="w-4 h-4" />
              {self.statPoints > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-400 text-stone-950 text-[9px] font-bold flex items-center justify-center">
                  !
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="กระเป๋าสัมภาระ (I)"
              title="กระเป๋าสัมภาระ [I]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('inventory');
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'inventory'
                  ? 'bg-amber-600 border-amber-300 text-stone-950'
                  : 'bg-[#141722]/90 border-[#8c6a36]/65 text-amber-100 hover:bg-stone-800'
              }`}
            >
              <Backpack className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="ภารกิจ (Q)"
              title="ภารกิจ [Q]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('quests');
              }}
              className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'quests'
                  ? 'bg-amber-600 border-amber-300 text-stone-950'
                  : 'bg-[#141722]/90 border-[#8c6a36]/65 text-amber-100 hover:bg-stone-800'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              {completedQuestsCount > 0 && (
                <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 text-stone-950 text-[9px] font-bold flex items-center justify-center">
                  {completedQuestsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="เรดาร์มหาบอสโลก (B)"
              title="เรดาร์มหาบอสโลก & วาร์ป [B]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('bosses');
              }}
              className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'bosses'
                  ? 'bg-red-600 border-red-300 text-white'
                  : 'bg-[#141722]/90 border-red-700/65 text-red-300 hover:bg-stone-800'
              }`}
            >
              <Skull className="w-4 h-4" />
              {aliveWorldBossCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-3.5 h-3.5 px-0.5 rounded-full bg-emerald-400 text-stone-950 text-[9px] font-mono-num font-bold flex items-center justify-center">
                  {aliveWorldBossCount}
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="แผนที่โลก (G)"
              title="แผนที่โลก & สารบัญ 250 แมพ [G]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('worldmap');
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'worldmap'
                  ? 'bg-sky-500 border-sky-200 text-stone-950'
                  : 'bg-[#141722]/90 border-sky-700/65 text-sky-300 hover:bg-stone-800'
              }`}
            >
              <Globe className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="การงานและคราฟต์ (P)"
              title="การงาน 20 สาย & คราฟต์ 676 สูตร [P]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('professions');
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'professions'
                  ? 'bg-emerald-500 border-emerald-200 text-stone-950'
                  : 'bg-[#141722]/90 border-emerald-700/65 text-emerald-300 hover:bg-stone-800'
              }`}
            >
              <Hammer className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="เสริมแกร่ง คู่หู และแลกของ (U)"
              title="ยกระดับ ฟิวชัน จุติ มณีวิญญาณ คู่หู สัตว์ขี่ & แลกของ [U]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('systems');
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'systems'
                  ? 'bg-fuchsia-500 border-fuchsia-200 text-stone-950'
                  : 'bg-[#141722]/90 border-fuchsia-700/65 text-fuchsia-300 hover:bg-stone-800'
              }`}
            >
              <Sparkles className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="สารานุกรมอสุรา (K)"
              title="สารานุกรมข้อมูล Asura Wiki [K]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleModal('wiki');
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-md border flex items-center justify-center cursor-pointer transition-colors ${
                activeModal === 'wiki'
                  ? 'bg-sky-500 border-sky-300 text-stone-950'
                  : 'bg-[#141722]/90 border-[#8c6a36]/65 text-sky-200 hover:bg-stone-800'
              }`}
            >
              <Library className="w-4 h-4" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'เปิดเสียง (M)' : 'ปิดเสียง (M)'}
              title="เปิด/ปิดเสียง [M]"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-[#141722]/90 border border-[#8c6a36]/65 text-amber-100 hover:bg-stone-800 flex items-center justify-center cursor-pointer transition-colors"
            >
              {muted ? <VolumeX className="w-4 h-4 text-stone-400" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="หยุดเกม (Esc)"
              title="หยุดเกม [Esc]"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-md bg-[#141722]/90 border border-[#8c6a36]/65 text-amber-100 hover:bg-stone-800 flex items-center justify-center cursor-pointer transition-colors"
            >
              <Pause className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW: Left Compact Chat + Center Skill/Item Hotbar */}
      <div className="flex items-end justify-between gap-2 sm:gap-4">
        {/* Bottom-Left Chat Box */}
        <div className="pointer-events-auto hidden md:flex flex-col w-[280px] bg-[#12151f]/88 border border-[#8c6a36]/50 rounded-lg overflow-hidden shadow-lg">
          <div
            ref={chatLogRef}
            className="h-[100px] overflow-y-auto px-2.5 py-2 space-y-1 text-xs rpg-scroll"
          >
            {chatMessages.map((msg) => (
              <div key={msg.id} className="leading-snug break-words">
                {msg.channel === 'system' ? (
                  <span className="text-amber-300">{msg.text}</span>
                ) : (
                  <>
                    <span className={msg.channel === 'world' ? 'text-sky-300 font-semibold' : 'text-emerald-300 font-semibold'}>
                      [{msg.channel === 'world' ? 'โลก' : 'แมพ'}] {msg.sender}:{' '}
                    </span>
                    <span className="text-stone-100">{msg.text}</span>
                  </>
                )}
              </div>
            ))}
          </div>
          <form onSubmit={handleChatSubmit} className="flex items-center border-t border-stone-800 bg-[#0c0f17]">
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setChatChannel((c) => (c === 'world' ? 'map' : 'world'))}
              className="px-2 py-1.5 text-[11px] font-semibold text-amber-300 hover:text-amber-200 border-r border-stone-800 cursor-pointer shrink-0"
            >
              {chatChannel === 'world' ? 'โลก' : 'แมพ'}
            </button>
            <input
              ref={chatInputRef}
              type="text"
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
              placeholder="พิมพ์แชท... (Enter)"
              className="flex-1 bg-transparent px-2.5 py-1.5 text-xs text-stone-100 focus:outline-none"
            />
          </form>
        </div>

        {/* Bottom-Center Contextual Prompt + 5-Skill + 3-Item Hotbar */}
        <div className="pointer-events-auto mx-auto md:mx-0 flex flex-col items-center gap-1.5">
          {interactLabel && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onInteractOrPickup();
              }}
              className="px-4 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs shadow-lg cursor-pointer transition-colors"
            >
              {interactLabel}
            </button>
          )}

          <div className="flex items-center gap-0.5 sm:gap-1.5 bg-[#141722]/92 border border-[#8c6a36]/70 rounded-lg p-1 sm:p-1.5 shadow-xl max-w-full overflow-x-auto">
            {/* Auto-Hunt Toggle */}
            {onToggleAutoHunt && (
              <button
                type="button"
                tabIndex={-1}
                title="บอทล่ามอนสเตอร์อัตโนมัติ [Z]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleAutoHunt();
                }}
                className={`relative w-9 h-10 sm:w-11 sm:h-11 rounded-md border flex flex-col items-center justify-center cursor-pointer transition-colors shrink-0 ${
                  autoHunt
                    ? 'bg-emerald-500 border-emerald-200 text-stone-950 animate-pulse'
                    : 'bg-stone-900 hover:bg-stone-800 border-stone-600 text-emerald-300'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span className="text-[7px] sm:text-[8px] font-bold leading-tight mt-0.5">
                  {autoHunt ? 'บอท ON' : 'ออโต้'}
                </span>
                <span className="text-[7px] font-mono-num opacity-80">[Z]</span>
              </button>
            )}

            {/* Basic Attack */}
            <button
              type="button"
              tabIndex={-1}
              title="โจมตีปกติ [Space]"
              onClick={(e) => {
                e.currentTarget.blur();
                onBasicAttack();
              }}
              className="relative w-9 h-10 sm:w-11 sm:h-11 rounded-md bg-stone-900 hover:bg-stone-800 border border-stone-600 flex flex-col items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              <span className="text-[9px] sm:text-[10px] font-bold text-amber-200">โจมตี</span>
              <span className="text-[8px] sm:text-[9px] font-mono-num text-stone-400">[SPC]</span>
            </button>

            {/* Up to 5 Job Skills (1..5) */}
            {cls.skills.slice(0, 5).map((skill, idx) => {
              const readyAt = self.skillCooldowns[skill.id] ?? 0;
              const cdRemaining = Math.max(0, readyAt - nowTick);
              const onCd = cdRemaining > 0;
              const notEnoughMp = self.mp < skill.mpCost;

              return (
                <button
                  key={skill.id}
                  type="button"
                  tabIndex={-1}
                  title={`${skill.name} (MP ${skill.mpCost})${skill.isSpiritSkill ? ' [ทักษะแห่งจิต]' : ''} — ${skill.description}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onTriggerSkill(idx);
                  }}
                  className={`relative w-9 h-10 sm:w-11 sm:h-11 rounded-md border flex flex-col items-center justify-center overflow-hidden cursor-pointer transition-colors shrink-0 ${
                    notEnoughMp
                      ? 'bg-stone-900/70 border-stone-700 opacity-65'
                      : skill.isSpiritSkill
                        ? 'bg-[#1a1524] hover:bg-[#231b32] border-amber-400'
                        : 'bg-stone-900 hover:bg-stone-800 border-amber-700/80'
                  }`}
                >
                  <AsuraSkillIcon skillId={skill.id} size={20} className="rounded-sm" alt={skill.name} />
                  <span className="text-[8px] sm:text-[9px] font-semibold text-stone-100 truncate max-w-[34px] sm:max-w-[42px] leading-tight">
                    {skill.name}
                  </span>
                  <span className="text-[7px] sm:text-[8px] font-mono-num text-sky-300 leading-none">
                    {skill.mpCost}
                  </span>
                  <span className="absolute top-0.5 left-0.5 text-[8px] sm:text-[9px] font-mono-num font-bold text-amber-300">
                    {idx + 1}
                  </span>
                  {skill.isSpiritSkill && (
                    <span className="absolute top-0.5 right-0.5 text-[8px] text-amber-300">★</span>
                  )}
                  {onCd && (
                    <div className="absolute inset-0 bg-stone-950/80 flex items-center justify-center text-[11px] font-mono-num font-bold text-amber-300">
                      {(cdRemaining / 1000).toFixed(1)}
                    </div>
                  )}
                </button>
              );
            })}

            {/* Slot 6: HP Potion */}
            <button
              type="button"
              tabIndex={-1}
              title={getItemDef('pot_hp_small')?.description ?? 'น้ำยาฟื้นพลัง HP'}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseQuickItem('pot_hp');
              }}
              className="relative w-9 h-10 sm:w-11 sm:h-11 rounded-md bg-stone-900 hover:bg-stone-800 border border-red-800/70 flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0"
            >
              <AsuraItemIcon itemId="pot_hp_small" size={20} alt="น้ำยา HP" />
              <span className="text-[9px] sm:text-[10px] font-mono-num font-bold text-stone-100 leading-none">x{hpPotCount}</span>
              <span className="absolute top-0.5 left-0.5 text-[8px] sm:text-[9px] font-mono-num font-bold text-amber-300">6</span>
            </button>

            {/* Slot 7: MP Potion */}
            <button
              type="button"
              tabIndex={-1}
              title={getItemDef('pot_mp_small')?.description ?? 'น้ำยามานา MP'}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseQuickItem('pot_mp');
              }}
              className="relative w-9 h-10 sm:w-11 sm:h-11 rounded-md bg-stone-900 hover:bg-stone-800 border border-blue-800/70 flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0"
            >
              <AsuraItemIcon itemId="pot_mp_small" size={20} alt="น้ำยา MP" />
              <span className="text-[9px] sm:text-[10px] font-mono-num font-bold text-stone-100 leading-none">x{mpPotCount}</span>
              <span className="absolute top-0.5 left-0.5 text-[8px] sm:text-[9px] font-mono-num font-bold text-amber-300">7</span>
            </button>

            {/* Slot 8: Town Return Scroll */}
            <button
              type="button"
              tabIndex={-1}
              title={getItemDef('scroll_town')?.description ?? 'หินวาร์ปกลับเมือง'}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseQuickItem('scroll_town');
              }}
              className="relative w-9 h-10 sm:w-11 sm:h-11 rounded-md bg-stone-900 hover:bg-stone-800 border border-sky-700/70 flex flex-col items-center justify-center gap-0.5 cursor-pointer shrink-0"
            >
              <AsuraItemIcon itemId="scroll_town" size={20} alt="หินวาร์ปกลับเมือง" />
              <span className="text-[9px] sm:text-[10px] font-mono-num font-bold text-stone-100 leading-none">x{scrollCount}</span>
              <span className="absolute top-0.5 left-0.5 text-[8px] sm:text-[9px] font-mono-num font-bold text-amber-300">8</span>
            </button>
          </div>
        </div>

        <div className="hidden md:block w-[120px]" />
      </div>
    </div>
  );
};
