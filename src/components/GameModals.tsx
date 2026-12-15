import React, { useState } from 'react';
import { Compass, Crown, Gem, Hammer, MapPin, Package, Plus, Shield, ShieldCheck, Sparkles, Store, Users, X } from 'lucide-react';
import { PLAYER_TITLE_LIST } from '../shared/asuraSystemsData';
import { CLASSES, MAP_ORDER, MAPS, QUESTS, SHOP_ITEM_IDS } from '../shared/gameData';
import {
  calculateDerivedStats,
  calculateSpiritBonuses,
  canEquipItemForJob,
  createDefaultHotbar,
  getDebiumAmberCount,
  getDebiumRankName,
  getDebiumUpgradeCost,
  getItemDef,
  getSkillEffectiveStats,
  getUpgradeSuccessRate,
} from '../shared/rules';
import type {
  BossStatusEntry,
  ClientSettings,
  EquipSlot,
  FashionCategory,
  FashionLoadout,
  GachaRewardResult,
  GemSlotType,
  GuildInfo,
  HotbarEntry,
  JobId,
  MapId,
  NpcDef,
  PartyInfo,
  PlayerState,
  PublicPlayer,
  StatKey,
  StorageVaultView,
  TradeSessionView,
} from '../shared/types';
import { toProxiedEmblemUrl, toProxiedNpcUrl } from '../shared/asuraAssetsCatalog';
import { AsuraItemIcon, AsuraSkillIcon } from './AsuraItemIcon';
import { BossModal } from './BossModal';
import { DressroomModal } from './DressroomModal';
import type { HudModalId } from './GameHUD';
import { JobsModal } from './JobsModal';
import { ProfessionsModal } from './ProfessionsModal';
import { SocialAndShopModals, type SocialModalId } from './SocialAndShopModals';
import { SystemsModal } from './SystemsModal';
import { WikiModal } from './WikiModal';
import { WorldMapModal } from './WorldMapModal';

interface GameModalsProps {
  self: PlayerState;
  players?: PublicPlayer[];
  bossStatuses?: BossStatusEntry[];
  party?: PartyInfo | null;
  guild?: GuildInfo | null;
  storage?: StorageVaultView;
  trade?: TradeSessionView | null;
  gachaResults?: GachaRewardResult[] | null;
  settings: ClientSettings;
  activeModal: HudModalId | null;
  activeNpc: NpcDef | null;
  gameState: 'playing' | 'paused' | 'gameover';
  onCloseModal: () => void;
  onOpenModal: (modal: HudModalId) => void;
  onUpdateSettings: (patch: Partial<ClientSettings>) => void;
  onResetKeybinds: () => void;
  onSaveCharacter: () => void;
  onAllocateStat: (stat: StatKey) => void;
  onUpgradeSkill: (skillId: string) => void;
  onSetHotbar: (slotIndex: number, entry: HotbarEntry | null) => void;
  onSetTitle: (title: string) => void;
  onUseItem: (uid: string) => void;
  onEquipItem: (uid: string) => void;
  onSellItem: (uid: string) => void;
  onBuyItem: (itemId: string) => void;
  onUpgradeSlot: (payload: {
    slot: EquipSlot;
    useAmber?: boolean;
    debiumItemId?: string;
    chanceItemId?: string;
    protectItemId?: string;
  }) => void;
  onCraftRecipe: (recipeId: number, count?: number) => void;
  onEnhanceSlot: (slot: EquipSlot) => void;
  onFuseSlot: (payload: {
    slot: EquipSlot;
    action?: 'fuse' | 'change' | 'value' | 'extract' | 'imprint';
    lockedIndices?: number[];
    useAmber?: boolean;
  }) => void;
  onResetSlot?: (slot: EquipSlot, target: 'enhance' | 'refine' | 'fusion') => void;
  onPowderSnack?: (itemUid: string, count?: number) => void;
  onRebirthSlot: (slot: EquipSlot, tabletItemId: string) => void;
  onGemSlot: (payload: {
    slot: EquipSlot;
    action: 'drill' | 'socket' | 'upgrade_slot' | 'rank_up' | 'chaos' | 'alteration' | 'remove';
    gemType?: GemSlotType;
    rank?: 1 | 2 | 3;
    gemStatIndex?: number;
  }) => void;
  onEvolveMount: () => void;
  onAdoptPet: (petId: number) => void;
  onRentPet?: (rentalId: string, tierLevel: 15 | 40 | 65 | 90) => void;
  onFeedPet: (foodItemId?: string) => void;
  onTogglePetControl?: () => void;
  onRerollPetSkills?: (slotIndex?: number) => void;
  onExchangeItem: (offerId: string) => void;
  onCharacterRebirth: (mode: 'quest' | 'billa', quizPassed: boolean) => void;
  onAcceptQuest: (questId: string) => void;
  onClaimQuest: (questId: string) => void;
  onHealFountain: () => void;
  onWarpMap: (mapId: MapId) => void;
  onAdvanceJob: (targetJobId: JobId) => void;
  onDrawSpirit: (jobId: JobId) => void;
  onTrialBoost: () => void;
  onEquipFashion: (patch: Partial<FashionLoadout>) => void;
  onBuyFashion: (category: FashionCategory, itemId: number | string, equipNow?: boolean) => void;
  onStorageAction: (payload: {
    action: 'deposit_item' | 'withdraw_item' | 'deposit_gold' | 'withdraw_gold';
    itemUid?: string;
    goldAmount?: number;
  }) => void;
  onGachaRoll: (bannerId: 'normal' | 'premium', count: 1 | 5) => void;
  onBuyPremium: (offerId: string) => void;
  onPartyAction: (action: 'create' | 'invite' | 'accept' | 'decline' | 'leave' | 'kick', targetPlayerId?: string) => void;
  onGuildAction: (payload: {
    action: 'create' | 'invite' | 'accept' | 'decline' | 'leave' | 'kick' | 'deposit_gold' | 'set_notice';
    name?: string;
    tag?: string;
    targetPlayerId?: string;
    goldAmount?: number;
    notice?: string;
  }) => void;
  onTradeAction: (payload: {
    action: 'request' | 'accept' | 'decline' | 'add_item' | 'remove_item' | 'set_gold' | 'lock' | 'confirm' | 'cancel';
    targetPlayerId?: string;
    itemUid?: string;
    goldAmount?: number;
  }) => void;
  onGmCommand: (command: string) => void;
  onResume: () => void;
  onRespawn: () => void;
  onReturnTitle: () => void;
}

const STAT_LABELS: Array<{ key: StatKey; label: string; desc: string }> = [
  { key: 'str', label: 'STR (พละกำลัง)', desc: 'เพิ่มพลังโจมตีกายภาพ ATK' },
  { key: 'agi', label: 'AGI (ความว่องไว)', desc: 'เพิ่มความเร็วโจมตี, เดิน และหลบหลีก FLEE' },
  { key: 'vit', label: 'VIT (ความอึด)', desc: 'เพิ่ม Max HP และพลังป้องกัน DEF' },
  { key: 'int', label: 'INT (สติปัญญา)', desc: 'เพิ่มพลังโจมตีเวท MATK, MDEF และ Max MP' },
  { key: 'dex', label: 'DEX (ความแม่นยำ)', desc: 'เพิ่มความแม่นยำ HIT และโอกาสคริติคอล' },
  { key: 'luk', label: 'LUK (โชคลาภ)', desc: 'เพิ่มโอกาสคริติคอล ความแรงคริ และโอกาสดรอปไอเทม' },
];

export const GameModals: React.FC<GameModalsProps> = ({
  self,
  players = [],
  bossStatuses = [],
  party,
  guild,
  storage,
  trade,
  gachaResults = null,
  settings,
  activeModal,
  activeNpc,
  gameState,
  onCloseModal,
  onOpenModal,
  onUpdateSettings,
  onResetKeybinds,
  onSaveCharacter,
  onAllocateStat,
  onUpgradeSkill,
  onSetHotbar,
  onSetTitle,
  onUseItem,
  onEquipItem,
  onSellItem,
  onBuyItem,
  onUpgradeSlot,
  onCraftRecipe,
  onEnhanceSlot,
  onFuseSlot,
  onResetSlot,
  onPowderSnack,
  onRebirthSlot,
  onGemSlot,
  onEvolveMount,
  onAdoptPet,
  onRentPet,
  onFeedPet,
  onTogglePetControl,
  onRerollPetSkills,
  onExchangeItem,
  onCharacterRebirth,
  onAcceptQuest,
  onClaimQuest,
  onHealFountain,
  onWarpMap,
  onAdvanceJob,
  onDrawSpirit,
  onTrialBoost,
  onEquipFashion,
  onBuyFashion,
  onStorageAction,
  onGachaRoll,
  onBuyPremium,
  onPartyAction,
  onGuildAction,
  onTradeAction,
  onGmCommand,
  onResume,
  onRespawn,
  onReturnTitle,
}) => {
  const [useAmber, setUseAmber] = useState(false);
  const [worldMapSlug, setWorldMapSlug] = useState<string | null>(null);
  const [statusTab, setStatusTab] = useState<'stats' | 'skills'>('stats');
  const [assignSkillId, setAssignSkillId] = useState<string | null>(null);
  const cls = CLASSES[self.classId] ?? CLASSES.cadet;
  const derived = calculateDerivedStats(
    self.baseStats,
    self.level,
    self.equipped,
    self.classId,
    self.buffUntil > Date.now() ? (self.activeBuffProfile ?? true) : false,
    self.collectedSpirits,
    self.race,
    self.fashion,
    self.activePet,
    self.mountRank ?? 0,
  );
  const spiritTotals = calculateSpiritBonuses(self.collectedSpirits, self.race);

  // Pause Modal
  if (gameState === 'paused') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="หยุดเกมชั่วคราว"
          className="w-full max-w-sm bg-[#151924] border border-[#a17c42] rounded-lg p-6 shadow-2xl text-center space-y-5"
        >
          <div>
            <h2 className="font-display text-2xl font-bold text-amber-200">หยุดเกมชั่วคราว</h2>
            <p className="text-xs text-stone-400 mt-1">
              {self.name} · Lv.{self.level} {cls.name} ({self.race === 'human' ? 'มนุษย์' : 'อสุรา'})
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center bg-[#0d1018] rounded-md p-3 border border-stone-800">
            <div>
              <div className="text-[11px] text-stone-400">ระดับ</div>
              <div className="font-mono-num text-base font-bold text-amber-300">Lv.{self.level}</div>
            </div>
            <div>
              <div className="text-[11px] text-stone-400">กำจัดแล้ว</div>
              <div className="font-mono-num text-base font-bold text-stone-100">{self.killsTotal}</div>
            </div>
            <div>
              <div className="text-[11px] text-stone-400">ทอง</div>
              <div className="font-mono-num text-base font-bold text-amber-400">{self.gold.toLocaleString()} G</div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm cursor-pointer"
            >
              เล่นต่อ (Resume)
            </button>
            <button
              type="button"
              onClick={onRespawn}
              className="w-full py-2 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-100 text-sm cursor-pointer"
            >
              วาร์ปกลับปราสาทเซาท์เทิร์นฟอร์ท
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2 rounded-md bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 text-sm cursor-pointer"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Game Over Modal
  if (gameState === 'gameover') {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="ตัวละครพ่ายแพ้"
          className="w-full max-w-sm bg-[#1a1316] border border-red-700/70 rounded-lg p-6 shadow-2xl text-center space-y-5"
        >
          <div>
            <h2 className="font-display text-2xl font-bold text-red-400">พ่ายแพ้ในการต่อสู้</h2>
            <p className="text-xs text-stone-300 mt-1">
              พลังชีวิตของ {self.name} หมดลงแล้ว
            </p>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center bg-[#100c0e] rounded-md p-3 border border-stone-800">
            <div>
              <div className="text-[11px] text-stone-400">ระดับ</div>
              <div className="font-mono-num text-base font-bold text-amber-300">Lv.{self.level}</div>
            </div>
            <div>
              <div className="text-[11px] text-stone-400">มอนสเตอร์ที่โค่น</div>
              <div className="font-mono-num text-base font-bold text-stone-100">{self.killsTotal}</div>
            </div>
            <div>
              <div className="text-[11px] text-stone-400">ทองสะสม</div>
              <div className="font-mono-num text-base font-bold text-amber-400">{self.gold.toLocaleString()} G</div>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <button
              type="button"
              data-start="true"
              onClick={onRespawn}
              className="w-full py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm cursor-pointer"
            >
              ฟื้นคืนชีพที่เมือง (Respawn)
            </button>
            <button
              type="button"
              onClick={onReturnTitle}
              className="w-full py-2 rounded-md bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 text-sm cursor-pointer"
            >
              กลับหน้าหลัก
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Dedicated Modals for Jobs [J] & Dressroom [F] (also triggered by Jobmaster / Stylist NPCs)
  if (activeModal === 'jobs' || activeNpc?.role === 'jobmaster') {
    return (
      <JobsModal
        self={self}
        onClose={onCloseModal}
        onAdvanceJob={onAdvanceJob}
        onDrawSpirit={onDrawSpirit}
        onTrialBoost={onTrialBoost}
      />
    );
  }

  if (activeModal === 'dressroom' || activeNpc?.role === 'stylist') {
    return (
      <DressroomModal
        self={self}
        onClose={onCloseModal}
        onEquipFashion={onEquipFashion}
        onBuyFashion={onBuyFashion}
      />
    );
  }

  if (activeModal === 'wiki') {
    return (
      <WikiModal
        onClose={onCloseModal}
        onOpenWorldMap={(slug) => {
          setWorldMapSlug(slug ?? null);
          onOpenModal('worldmap');
        }}
      />
    );
  }

  if (activeModal === 'worldmap') {
    return (
      <WorldMapModal
        self={self}
        initialSlug={worldMapSlug}
        onClose={() => {
          setWorldMapSlug(null);
          onCloseModal();
        }}
        onWarpMap={onWarpMap}
      />
    );
  }

  if (activeModal === 'bosses') {
    return (
      <BossModal
        self={self}
        bossStatuses={bossStatuses}
        onClose={onCloseModal}
        onWarpMap={onWarpMap}
      />
    );
  }

  if (activeModal === 'professions' || activeNpc?.role === 'crafter') {
    return (
      <ProfessionsModal
        self={self}
        onClose={onCloseModal}
        onCraftRecipe={onCraftRecipe}
      />
    );
  }

  if (activeModal === 'systems' || activeNpc?.role === 'rebirth' || activeNpc?.role === 'exchange') {
    return (
      <SystemsModal
        self={self}
        initialTab={
          activeNpc?.role === 'rebirth'
            ? 'char_rebirth'
            : activeNpc?.role === 'exchange'
              ? 'exchange'
              : 'enhance'
        }
        onClose={onCloseModal}
        onOpenModal={onOpenModal}
        onWarpMap={onWarpMap}
        onCharacterRebirth={onCharacterRebirth}
        onUpgradeSlot={onUpgradeSlot}
        onEnhanceSlot={onEnhanceSlot}
        onFuseSlot={onFuseSlot}
        onResetSlot={onResetSlot}
        onPowderSnack={onPowderSnack}
        onRebirthSlot={onRebirthSlot}
        onGemSlot={onGemSlot}
        onEvolveMount={onEvolveMount}
        onAdoptPet={onAdoptPet}
        onRentPet={onRentPet}
        onFeedPet={onFeedPet}
        onTogglePetControl={onTogglePetControl}
        onRerollPetSkills={onRerollPetSkills}
        onExchangeItem={onExchangeItem}
      />
    );
  }

  const resolvedSocialModal: SocialModalId | null =
    activeModal === 'storage' ||
    activeModal === 'gacha' ||
    activeModal === 'premiumshop' ||
    activeModal === 'party' ||
    activeModal === 'guild' ||
    activeModal === 'trade' ||
    activeModal === 'settings'
      ? activeModal
      : activeNpc?.role === 'storage'
        ? 'storage'
        : activeNpc?.role === 'gacha'
          ? 'gacha'
          : null;

  if (resolvedSocialModal) {
    return (
      <SocialAndShopModals
        modal={resolvedSocialModal}
        self={self}
        players={players}
        party={party}
        guild={guild}
        storage={storage}
        trade={trade}
        gachaResults={gachaResults}
        settings={settings}
        onUpdateSettings={onUpdateSettings}
        onResetKeybinds={onResetKeybinds}
        onSaveCharacter={onSaveCharacter}
        onClose={onCloseModal}
        onStorageAction={onStorageAction}
        onGachaRoll={onGachaRoll}
        onBuyPremium={onBuyPremium}
        onPartyAction={onPartyAction}
        onGuildAction={onGuildAction}
        onTradeAction={onTradeAction}
        onGmCommand={onGmCommand}
      />
    );
  }

  // NPC Dialog Modal (Quest / Shop / Blacksmith / Healer / Teleporter)
  if (activeNpc) {
    const upgradeStoneCount = self.inventory.reduce(
      (sum, it) => (it.itemId === 'stone_upgrade' ? sum + it.quantity : sum),
      0,
    );
    const amberCount = self.inventory.reduce(
      (sum, it) => (it.itemId === 'amber_insurance' ? sum + it.quantity : sum),
      0,
    );

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeNpc.name}
          className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-[#151924] border border-[#a17c42] rounded-lg shadow-2xl overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-3.5 bg-[#1d212f] border-b border-stone-700 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {activeNpc.wikiImgUrl && (
                <div className="w-11 h-11 rounded-md bg-[#0e1119] border border-amber-500/50 flex items-center justify-center overflow-hidden shrink-0">
                  <img
                    src={toProxiedNpcUrl(activeNpc.wikiImgUrl) ?? activeNpc.wikiImgUrl}
                    alt={activeNpc.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                    className="max-w-full max-h-full object-contain"
                  />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-base font-bold text-amber-200 truncate">
                  {activeNpc.name} · <span className="text-xs font-normal text-stone-300">{activeNpc.title}</span>
                </h2>
                <p className="text-xs text-stone-300 mt-0.5 truncate">{activeNpc.greeting}</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="ปิดหน้าต่าง"
              onClick={onCloseModal}
              className="p-1.5 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 overflow-y-auto rpg-scroll space-y-4">
            {activeNpc.role === 'healer' && (
              <div className="text-center space-y-4 py-4">
                <p className="text-sm text-stone-200">
                  HP ปัจจุบัน {Math.round(self.hp)}/{Math.round(self.maxHp)} · MP ปัจจุบัน {Math.round(self.mp)}/{Math.round(self.maxMp)}
                </p>
                <button
                  type="button"
                  onClick={onHealFountain}
                  className="px-6 py-2.5 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-sm cursor-pointer"
                >
                  ฟื้นฟู HP & MP เต็ม 100% (ฟรี)
                </button>
              </div>
            )}

            {activeNpc.role === 'quest' && (
              <div className="space-y-3">
                {QUESTS.map((q) => {
                  const prog = self.quests.find((p) => p.questId === q.id);
                  const locked = self.level < q.minLevel;
                  const rewardDef = q.rewardItemId ? getItemDef(q.rewardItemId) : undefined;
                  return (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-md bg-[#0e1119] border border-stone-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="text-sm font-bold text-amber-200">
                          {q.title} <span className="text-xs font-normal text-stone-400">(แนะนำ Lv.{q.minLevel}+)</span>
                        </div>
                        <p className="text-xs text-stone-300">{q.description}</p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono-num text-amber-300/90">
                          <span>รางวัล: {q.rewardExp} EXP · {q.rewardGold} G</span>
                          {rewardDef && (
                            <span className="inline-flex items-center gap-1 text-amber-200">
                              <AsuraItemIcon itemId={rewardDef.id} wikiId={rewardDef.wikiId} size={18} alt={rewardDef.name} />
                              {rewardDef.name}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0">
                        {!prog ? (
                          <button
                            type="button"
                            disabled={locked}
                            onClick={() => onAcceptQuest(q.id)}
                            className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                          >
                            {locked ? `ต้อง Lv.${q.minLevel}` : 'รับภารกิจ'}
                          </button>
                        ) : prog.status === 'active' ? (
                          <span className="text-xs font-mono-num text-sky-300 font-semibold">
                            กำลังทำ ({prog.kills}/{q.requiredCount})
                          </span>
                        ) : prog.status === 'completed' ? (
                          <button
                            type="button"
                            onClick={() => onClaimQuest(q.id)}
                            className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs cursor-pointer"
                          >
                            ส่งเควสรับรางวัล!
                          </button>
                        ) : (
                          <span className="text-xs text-stone-400">สำเร็จแล้ว</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeNpc.role === 'shop' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-xs font-bold text-amber-200">สินค้าในร้าน</h3>
                    <span className="text-xs font-mono-num text-amber-300">ทองของคุณ: {self.gold.toLocaleString()} G</span>
                  </div>
                  <div className="space-y-2 max-h-[340px] overflow-y-auto rpg-scroll pr-1">
                    {SHOP_ITEM_IDS.map((id) => {
                      const item = getItemDef(id);
                      if (!item) return null;
                      return (
                        <div
                          key={id}
                          className="flex items-center justify-between gap-2 p-2.5 rounded bg-[#0e1119] border border-stone-800"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <AsuraItemIcon
                              itemId={item.id}
                              wikiId={item.wikiId}
                              size={32}
                              alt={item.name}
                              className="rounded border border-stone-700 bg-[#141824]"
                            />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-stone-100 truncate">{item.name}</div>
                              <div className="text-[11px] text-stone-400 truncate">{item.description}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={self.gold < item.buyPrice}
                            onClick={() => onBuyItem(item.id)}
                            className="px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs shrink-0 cursor-pointer tabular-nums"
                          >
                            ซื้อ {item.buyPrice}G
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-emerald-300 mb-2">ขายของในกระเป๋า</h3>
                  <div className="space-y-2 max-h-[340px] overflow-y-auto rpg-scroll pr-1">
                    {self.inventory.length === 0 ? (
                      <p className="text-xs text-stone-500 py-4 text-center">ไม่มีไอเทมในกระเป๋า</p>
                    ) : (
                      self.inventory.map((inv) => {
                        const def = getItemDef(inv.itemId);
                        if (!def) return null;
                        return (
                          <div
                            key={inv.uid}
                            className="flex items-center justify-between gap-2 p-2.5 rounded bg-[#0e1119] border border-stone-800"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <AsuraItemIcon
                                itemId={inv.itemId}
                                wikiId={def.wikiId}
                                size={32}
                                alt={def.name}
                                className="rounded border border-stone-700 bg-[#141824]"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-stone-100 truncate">
                                  {def.name}
                                  {inv.plusLevel > 0 ? ` +${inv.plusLevel}` : ''} (x{inv.quantity})
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSellItem(inv.uid)}
                              className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-xs shrink-0 cursor-pointer tabular-nums"
                            >
                              ขาย +{def.sellPrice}G
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeNpc.role === 'blacksmith' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#0e1119] border border-stone-800 rounded p-3">
                  <span className="text-stone-200 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1">
                      <AsuraItemIcon itemId="stone_upgrade" size={18} alt="ดีเบียมสีแดง" />
                      ดีเบียมสีแดง: <strong className="font-mono-num text-amber-300">{upgradeStoneCount} ก้อน</strong>
                    </span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <AsuraItemIcon itemId="amber_insurance" size={18} alt="อำพันลึกลับ" />
                      อำพันลึกลับ: <strong className="font-mono-num text-yellow-300">{amberCount} ชิ้น</strong>
                    </span>
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-amber-300">ทอง: {self.gold.toLocaleString()} G</span>
                    <button
                      type="button"
                      onClick={() => onOpenModal('systems')}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-white font-bold text-[11px] cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      ยกระดับ / ฟิวชัน / จุติ / มณี [U]
                    </button>
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3 p-3 rounded-md bg-amber-950/30 border border-amber-700/50 cursor-pointer">
                  <div className="flex items-center gap-2 text-xs text-amber-200">
                    <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      <strong>เปิดใช้ประกันอำพันลึกลับ</strong> — ป้องกันอุปกรณ์ลดระดับเมื่อตีบวกพลาด (มี {amberCount} ชิ้น)
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={useAmber}
                    onChange={(e) => setUseAmber(e.target.checked)}
                    className="w-4 h-4 accent-amber-500 cursor-pointer"
                  />
                </label>

                {(['weapon', 'armor', 'accessory'] as EquipSlot[]).map((slot) => {
                  const eq = self.equipped[slot];
                  const def = eq ? getItemDef(eq.itemId) : null;
                  const plus = eq?.plusLevel ?? 0;
                  const rate = Math.round(getUpgradeSuccessRate(plus) * 100);
                  const cost = getDebiumUpgradeCost(plus);
                  const amberCost = getDebiumAmberCount(plus);
                  const needAmber = useAmber && amberCost > 0;
                  const currentRank = plus > 0 ? getDebiumRankName(plus) : null;
                  const slotLabel = slot === 'weapon' ? 'อาวุธ' : slot === 'armor' ? 'ชุดเกราะ' : 'เครื่องประดับ';

                  return (
                    <div
                      key={slot}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-md bg-[#0e1119] border border-stone-700"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AsuraItemIcon
                          itemId={eq?.itemId}
                          wikiId={def?.wikiId}
                          size={36}
                          alt={def?.name ?? slotLabel}
                          className="rounded border border-stone-700 bg-[#141824]"
                        />
                        <div className="min-w-0">
                          <div className="text-xs text-stone-400">{slotLabel}</div>
                          {def && eq ? (
                            <>
                              <div className="text-sm font-bold text-amber-200 truncate">
                                {def.name}{' '}
                                <span className="text-amber-400">
                                  +{plus}
                                  {currentRank ? ` (${currentRank})` : ''}
                                </span>
                              </div>
                              <div className="text-xs text-stone-300 font-mono-num">
                                {plus >= 16
                                  ? 'ตีบวกถึงระดับสูงสุดแล้ว (+16 เทพ)'
                                  : `สู่ +${plus + 1} (${cost.rank}) · โอกาสสำเร็จ ${rate}% · ดีเบียม ${cost.stones} + ${cost.gold}G${
                                      amberCost > 0 ? ` · ประกัน ${amberCost} อำพัน` : ''
                                    }`}
                              </div>
                            </>
                          ) : (
                            <div className="text-xs text-stone-500">ยังไม่ได้สวมใส่</div>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={
                          !eq ||
                          plus >= 16 ||
                          upgradeStoneCount < cost.stones ||
                          self.gold < cost.gold ||
                          (needAmber && amberCount < amberCost)
                        }
                        onClick={() => onUpgradeSlot({ slot, useAmber: needAmber })}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-md bg-orange-500 hover:bg-orange-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        {plus >= 16 ? 'สูงสุด +16' : needAmber ? `ตีบวก +${plus + 1} (ประกัน)` : `ตีบวก +${plus + 1}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {activeNpc.role === 'teleporter' && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs text-sky-300 font-semibold">
                  <Compass className="w-4 h-4" />
                  เลือกดินแดนที่ต้องการเคลื่อนย้ายข้ามแผนที่ (7 แผนที่หลัก)
                </div>
                {MAP_ORDER.map((mId) => {
                  const mp = MAPS[mId];
                  const isHere = self.mapId === mId;
                  return (
                    <div
                      key={mId}
                      className="flex items-center justify-between gap-3 p-3 rounded-md bg-[#0e1119] border border-stone-700/80"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-amber-200 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          <span>{mp.name}</span>
                          <span className="text-[11px] font-mono-num text-emerald-300 font-normal">
                            ({mp.recommendedLevel})
                          </span>
                        </div>
                        <div className="text-xs text-stone-400 truncate mt-0.5">{mp.subtitle}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onWarpMap(mId);
                          onCloseModal();
                        }}
                        className={`px-4 py-2 rounded-md font-bold text-xs cursor-pointer shrink-0 ${
                          isHere
                            ? 'bg-sky-600 hover:bg-sky-500 text-white'
                            : 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                        }`}
                      >
                        {isHere ? 'จุดเกิดแมพนี้' : 'วาร์ปทันที'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {activeNpc.role === 'mayor' && (
              <div className="space-y-3">
                <p className="text-xs text-stone-300 leading-relaxed">
                  ศูนย์กลางบริหารเมืองหลวงปราสาทเซาท์เทิร์นฟอร์ท: จัดการกิลด์, ปาร์ตี้, คลังฝากของ หรือเลือกบริการพิเศษของเมืองได้ทันที
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenModal('guild')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-amber-600/50 hover:border-amber-400 text-left cursor-pointer"
                  >
                    <Shield className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-amber-200">กิลด์ฮอลล์ (Guild)</div>
                      <div className="text-[11px] text-stone-400">สร้างกิลด์ บริจาคคลัง และประกาศกิลด์</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModal('party')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-sky-600/50 hover:border-sky-400 text-left cursor-pointer"
                  >
                    <Users className="w-5 h-5 text-sky-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-sky-200">ระบบปาร์ตี้ (Party)</div>
                      <div className="text-[11px] text-stone-400">ตั้งตี้รับโบนัส EXP +10%/คน และแชร์เควส</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModal('storage')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-emerald-600/50 hover:border-emerald-400 text-left cursor-pointer"
                  >
                    <Package className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-emerald-200">คลังฝากไอเทม (Storage)</div>
                      <div className="text-[11px] text-stone-400">ฝาก/ถอนไอเทมและทองข้ามการผจญภัย</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModal('gacha')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-fuchsia-600/50 hover:border-fuchsia-400 text-left cursor-pointer"
                  >
                    <Sparkles className="w-5 h-5 text-fuchsia-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-fuchsia-200">กาชาปอง & ตู้สุ่มไอเทม</div>
                      <div className="text-[11px] text-stone-400">ลุ้นไอเทมหายาก หินดีเบียม และแฟชั่น</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModal('premiumshop')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-cyan-600/50 hover:border-cyan-400 text-left cursor-pointer"
                  >
                    <Store className="w-5 h-5 text-cyan-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-cyan-200">ร้านไอเทมพรีเมียม & Gems</div>
                      <div className="text-[11px] text-stone-400">แลกอัญมณีและซื้อบัฟ/ใบช่วยตีบวก</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModal('worldmap')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-stone-600 hover:border-amber-400 text-left cursor-pointer"
                  >
                    <Compass className="w-5 h-5 text-amber-300 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-stone-100">แผนที่โลก 257 แมพ</div>
                      <div className="text-[11px] text-stone-400">ดูข้อมูลทุกดินแดนและวาร์ปได้ทันที</div>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!activeModal) return null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={
          activeModal === 'status'
            ? 'หน้าต่างสถานะตัวละคร'
            : activeModal === 'inventory'
              ? 'กระเป๋าและอุปกรณ์'
              : 'สมุดภารกิจ'
        }
        className="w-full max-w-xl max-h-[85vh] flex flex-col bg-[#151924] border border-[#a17c42] rounded-lg shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#1d212f] border-b border-stone-700">
          <h2 className="text-base font-bold text-amber-200">
            {activeModal === 'status' && 'สถานะตัวละคร (Status)'}
            {activeModal === 'inventory' && 'กระเป๋าสัมภาระ & อุปกรณ์ (Inventory)'}
            {activeModal === 'quests' && 'สมุดภารกิจ (Quests)'}
          </h2>
          <button
            type="button"
            aria-label="ปิดหน้าต่าง"
            onClick={onCloseModal}
            className="p-1.5 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto rpg-scroll space-y-4">
          {activeModal === 'status' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0e1119] border border-stone-800 rounded-md px-4 py-2.5 text-xs">
                <span className="text-stone-200 flex items-center gap-2 flex-wrap">
                  {cls.emblemUrl && (
                    <img
                      src={toProxiedEmblemUrl(cls.emblemUrl) ?? cls.emblemUrl}
                      alt={cls.name}
                      className="w-6 h-6 object-contain shrink-0"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  )}
                  <span>
                    {self.name} · Lv.{self.level} <strong className="text-amber-300">{cls.name}</strong>{' '}
                    <span className="text-stone-400">
                      ({self.race === 'human' ? 'มนุษย์' : 'อสุรา'} · {cls.tier})
                    </span>
                  </span>
                  {(self.rebirthCount ?? 0) > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold text-[10px] ${
                        (self.rebirthCount ?? 0) >= 6
                          ? 'bg-red-950 text-red-300 border border-red-500/60'
                          : 'bg-sky-950 text-sky-300 border border-sky-500/60'
                      }`}
                    >
                      จุติ ★{self.rebirthCount}/6 (+{self.rebirthBonusPoints ?? 0} PT)
                    </span>
                  )}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono-num font-bold text-amber-300">
                    {self.statPoints} PT
                  </span>
                  <span className="font-mono-num font-bold text-sky-300">
                    · {self.skillPoints ?? 0} SP
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenModal('jobs')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                  >
                    <Crown className="w-3 h-3" />
                    สายอาชีพ [J]
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModal('systems')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    จุติ/เสริมแกร่ง [U]
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStatusTab('stats')}
                  className={`py-2 rounded text-xs font-bold border cursor-pointer ${
                    statusTab === 'stats'
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                      : 'bg-[#0e1119] border-stone-800 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  ค่าพลัง & ฉายา ({self.statPoints} PT)
                </button>
                <button
                  type="button"
                  onClick={() => setStatusTab('skills')}
                  className={`py-2 rounded text-xs font-bold border cursor-pointer ${
                    statusTab === 'skills'
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-[#0e1119] border-stone-800 text-stone-400 hover:text-stone-200'
                  }`}
                >
                  อัปเกรดสกิล & ช่องลัด ({self.skillPoints ?? 0} SP)
                </button>
              </div>

              {statusTab === 'stats' ? (
                <>
                  <div className="space-y-2">
                    {STAT_LABELS.map((st) => (
                      <div
                        key={st.key}
                        className="flex items-center justify-between gap-3 p-2.5 rounded bg-[#0e1119] border border-stone-800"
                      >
                        <div>
                          <div className="text-xs font-bold text-stone-100">{st.label}</div>
                          <div className="text-[11px] text-stone-400">{st.desc}</div>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-mono-num text-sm font-bold text-amber-300 w-8 text-right">
                            {self.baseStats[st.key] ?? 5}
                          </span>
                          <button
                            type="button"
                            aria-label={`เพิ่ม ${st.key}`}
                            disabled={self.statPoints <= 0}
                            onClick={() => onAllocateStat(st.key)}
                            className="w-7 h-7 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-600 text-stone-950 flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 text-xs bg-[#0e1119] border border-stone-800 rounded-md p-3 font-mono-num">
                    <div>ATK: <strong className="text-amber-200">{derived.atk}</strong></div>
                    <div>MATK: <strong className="text-violet-300">{derived.matk}</strong></div>
                    <div>DEF: <strong className="text-emerald-300">{derived.def}</strong></div>
                    <div>MDEF: <strong className="text-cyan-300">{derived.mdef}</strong></div>
                    <div>HIT: <strong className="text-stone-100">{derived.hit}</strong></div>
                    <div>FLEE: <strong className="text-stone-100">{derived.flee}</strong></div>
                    <div>CRIT: <strong className="text-amber-300">{Math.round(derived.critChance * 100)}%</strong></div>
                    <div>CRIT DMG: <strong className="text-rose-300">{Math.round(derived.critMultiplier * 100)}%</strong></div>
                  </div>

                  {/* Player Title Selector */}
                  <div className="bg-[#0e1119] border border-stone-800 rounded-md p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-200">ฉายาบนศีรษะตัวละคร</span>
                      <span className="text-[11px] text-amber-300 font-semibold">
                        กำลังใช้: {self.title || 'นักผจญภัยฝึกหัด'}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {Array.from(new Set([...PLAYER_TITLE_LIST, ...(self.unlockedTitles ?? [])])).map((t) => {
                        const active = (self.title || 'นักผจญภัยฝึกหัด') === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => onSetTitle(t)}
                            className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                              active
                                ? 'bg-amber-500 text-stone-950 border-amber-300'
                                : 'bg-[#141824] text-stone-300 border-stone-700 hover:border-amber-500/60'
                            }`}
                          >
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Cumulative Spirit Bonus Strip */}
                  <div className="bg-[#0e1119] border border-amber-700/40 rounded-md p-3 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-300">พลังดวงจิตแห่งอาชีพสะสม</span>
                      <span className="font-mono-num text-stone-400">
                        {self.collectedSpirits.length} ดวงจิต
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-num text-stone-300">
                      +{spiritTotals.hpMax} HP · +{spiritTotals.mpMax} MP · +{spiritTotals.atk} ATK · +{spiritTotals.matk} MATK · +{spiritTotals.critPct}% CRIT · +{spiritTotals.critDmgPct}% CRIT DMG
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="bg-[#0e1119] border border-stone-800 rounded-md p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-sky-300">ช่องลัด 1–8 บนหน้าจอ</span>
                      <span className="text-[11px] text-stone-400">
                        {assignSkillId
                          ? 'คลิกช่อง 1–8 เพื่อติดตั้งสกิลที่เลือก'
                          : 'คลิก "ติดช่องลัด" ที่สกิลหรือไอเทมด้านล่าง'}
                      </span>
                    </div>
                    <div className="grid grid-cols-8 gap-1.5">
                      {Array.from({ length: 8 }).map((_, idx) => {
                        const hotbar =
                          self.hotbarBindings && self.hotbarBindings.length === 8
                            ? self.hotbarBindings
                            : createDefaultHotbar(self.classId);
                        const entry = hotbar[idx];
                        const sk = entry?.kind === 'skill' ? cls.skills.find((s) => s.id === entry.refId) : null;
                        const itemDef = entry?.kind === 'item' ? getItemDef(entry.refId) : null;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              if (assignSkillId) {
                                onSetHotbar(idx, { kind: 'skill', refId: assignSkillId });
                                setAssignSkillId(null);
                              } else if (entry) {
                                onSetHotbar(idx, null);
                              }
                            }}
                            title={
                              assignSkillId
                                ? `ติดตั้งลงช่อง [${idx + 1}]`
                                : entry
                                  ? `คลิกเพื่อล้างช่อง [${idx + 1}]`
                                  : `ช่อง [${idx + 1}] ว่าง`
                            }
                            className={`h-11 rounded border flex flex-col items-center justify-center relative cursor-pointer ${
                              assignSkillId
                                ? 'border-amber-400 bg-amber-500/15'
                                : 'border-stone-700 bg-[#141824]'
                            }`}
                          >
                            <span className="absolute top-0.5 left-1 text-[9px] font-mono-num text-stone-400">
                              {idx + 1}
                            </span>
                            {sk ? (
                              <AsuraSkillIcon skillId={sk.id} size={22} alt={sk.name} />
                            ) : itemDef ? (
                              <AsuraItemIcon itemId={itemDef.id} wikiId={itemDef.wikiId} size={22} alt={itemDef.name} />
                            ) : (
                              <span className="text-[10px] text-stone-600">-</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                      <span className="text-stone-400">ติดตั้งไอเทมด่วน:</span>
                      {[
                        { slot: 5, refId: 'pot_hp_small', label: 'ยาแดง [6]' },
                        { slot: 6, refId: 'pot_mp_small', label: 'ยาฟ้า [7]' },
                        { slot: 7, refId: 'scroll_town', label: 'หินวาร์ป [8]' },
                      ].map((preset) => (
                        <button
                          key={preset.refId}
                          type="button"
                          onClick={() => onSetHotbar(preset.slot, { kind: 'item', refId: preset.refId })}
                          className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {cls.skills.map((sk) => {
                      const lv = self.skillLevels?.[sk.id] ?? 1;
                      const eff = getSkillEffectiveStats(sk, lv);
                      const isAssigning = assignSkillId === sk.id;
                      return (
                        <div
                          key={sk.id}
                          className="p-2.5 rounded bg-[#0e1119] border border-stone-800 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded bg-[#141824] border border-stone-700 flex items-center justify-center shrink-0">
                              <AsuraSkillIcon skillId={sk.id} size={28} alt={sk.name} />
                            </div>
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5 flex-wrap">
                                <span>{sk.name}</span>
                                <span className="px-1.5 py-0.2 rounded bg-sky-950 text-sky-300 border border-sky-700/60 font-mono-num text-[10px]">
                                  Lv.{lv}/10
                                </span>
                              </div>
                              <div className="text-[11px] text-stone-400 truncate">
                                แรง x{eff.multiplier} · MP {eff.mpCost} · CD {(eff.cooldownMs / 1000).toFixed(1)}s · {sk.description}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setAssignSkillId(isAssigning ? null : sk.id)}
                              className={`px-2 py-1.5 rounded text-[11px] font-bold cursor-pointer ${
                                isAssigning
                                  ? 'bg-amber-500 text-stone-950'
                                  : 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                              }`}
                            >
                              {isAssigning ? 'เลือกช่อง...' : 'ติดช่องลัด'}
                            </button>
                            <button
                              type="button"
                              disabled={(self.skillPoints ?? 0) <= 0 || lv >= 10}
                              onClick={() => onUpgradeSkill(sk.id)}
                              className="px-2.5 py-1.5 rounded bg-sky-500 hover:bg-sky-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                            >
                              {lv >= 10 ? 'MAX' : '+อัปสกิล'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {activeModal === 'inventory' && (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                {(['weapon', 'armor', 'accessory'] as EquipSlot[]).map((slot) => {
                  const eq = self.equipped[slot];
                  const def = eq ? getItemDef(eq.itemId) : null;
                  const label = slot === 'weapon' ? 'อาวุธ' : slot === 'armor' ? 'ชุดเกราะ' : 'ประดับ';
                  const hasEnhance = Boolean(eq && ((eq.enhanceTier ?? 0) > 0 || (eq.enhanceStep ?? 0) > 0));
                  return (
                    <div key={slot} className="p-2.5 rounded bg-[#0e1119] border border-stone-700 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-stone-400">
                        <span>{label}</span>
                        {eq?.rebirthLevel ? (
                          <span className="text-amber-300 font-bold">★{eq.rebirthLevel}</span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 min-w-0">
                        <AsuraItemIcon
                          itemId={eq?.itemId}
                          wikiId={def?.wikiId}
                          size={30}
                          alt={def?.name ?? label}
                          className="rounded border border-stone-700 bg-[#141824]"
                        />
                        <div className="text-xs font-bold text-amber-200 truncate">
                          {def ? `${def.name}${eq && eq.plusLevel > 0 ? ` +${eq.plusLevel}` : ''}` : 'ว่าง'}
                        </div>
                      </div>
                      {eq && (hasEnhance || eq.fusionOptions?.length || eq.socketedGem) && (
                        <div className="flex flex-wrap gap-1 text-[10px]">
                          {hasEnhance && (
                            <span className="px-1 rounded bg-sky-950 text-sky-300 border border-sky-700/60">
                              ขั้น {eq.enhanceTier ?? 0}.{eq.enhanceStep ?? 0}
                            </span>
                          )}
                          {eq.fusionOptions && eq.fusionOptions.length > 0 && (
                            <span className="px-1 rounded bg-violet-950 text-violet-300 border border-violet-700/60">
                              ฟิวชัน {eq.fusionOptions.length}
                            </span>
                          )}
                          {eq.socketedGem && (
                            <span className="px-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/60">
                              มณี R{eq.socketedGem.rank}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-stone-300">
                  <span>ไอเทมในกระเป๋า ({self.inventory.length}/80)</span>
                  <span className="font-mono-num text-amber-300 font-bold">{self.gold.toLocaleString()} G</span>
                </div>
                {self.inventory.length === 0 ? (
                  <p className="text-xs text-stone-500 text-center py-6">กระเป๋ายังว่างเปล่า</p>
                ) : (
                  self.inventory.map((inv) => {
                    const def = getItemDef(inv.itemId);
                    if (!def) return null;
                    const curRebirth = self.rebirthCount ?? 0;
                    const equipAllowed = def.equipSlot ? canEquipItemForJob(def, self.classId, curRebirth) : false;
                    const needsRebirth = Boolean(def.requiredRebirth && curRebirth < def.requiredRebirth);
                    return (
                      <div
                        key={inv.uid}
                        className="flex items-center justify-between gap-2 p-2.5 rounded bg-[#0e1119] border border-stone-800"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AsuraItemIcon
                            itemId={inv.itemId}
                            wikiId={def.wikiId}
                            size={32}
                            alt={def.name}
                            className="rounded border border-stone-700 bg-[#141824]"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-stone-100">
                              {def.name}
                              {inv.plusLevel > 0 ? ` +${inv.plusLevel}` : ''}
                              {inv.quantity > 1 ? ` (x${inv.quantity})` : ''}
                            </div>
                            <div className="text-[11px] text-stone-400 truncate">{def.description}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {(def.category === 'consumable' || def.category === 'scroll') && (
                            <button
                              type="button"
                              onClick={() => onUseItem(inv.uid)}
                              className="px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs cursor-pointer"
                            >
                              ใช้
                            </button>
                          )}
                          {def.equipSlot && (
                            <button
                              type="button"
                              disabled={!equipAllowed}
                              title={
                                equipAllowed
                                  ? 'สวมใส่อุปกรณ์นี้'
                                  : needsRebirth
                                    ? `ต้องจุติตัวละครอย่างน้อยรอบที่ ${def.requiredRebirth}`
                                    : `อาชีพ ${cls.name} ไม่สามารถสวมใส่อาวุธชนิดนี้`
                              }
                              onClick={() => onEquipItem(inv.uid)}
                              className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                            >
                              {equipAllowed ? 'สวมใส่' : needsRebirth ? `จุติ ${def.requiredRebirth}` : 'ต่างสาย'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {activeModal === 'quests' && (
            <div className="space-y-3">
              {self.quests.length === 0 ? (
                <p className="text-xs text-stone-400 text-center py-6">
                  ยังไม่มีภารกิจที่รับไว้ · ไปคุยกับ <strong className="text-amber-300">ผู้บังคับการเซาท์เทิร์นฟอร์ท</strong> กลางปราสาทเซาท์เทิร์นฟอร์ทเพื่อรับเควส!
                </p>
              ) : (
                self.quests.map((qp) => {
                  const qDef = QUESTS.find((q) => q.id === qp.questId);
                  if (!qDef) return null;
                  return (
                    <div
                      key={qp.questId}
                      className="p-3.5 rounded-md bg-[#0e1119] border border-stone-800 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-amber-200">{qDef.title}</span>
                        <span className="text-xs font-mono-num text-amber-300">
                          {qp.kills}/{qDef.requiredCount} {qDef.targetMonsterName}
                        </span>
                      </div>
                      <p className="text-xs text-stone-300">{qDef.description}</p>
                      <div className="flex items-center justify-between text-xs pt-1">
                        <span className="font-mono-num text-stone-400">
                          รางวัล: {qDef.rewardExp} EXP · {qDef.rewardGold} G
                        </span>
                        {qp.status === 'completed' ? (
                          <span className="text-emerald-400 font-bold">สำเร็จแล้ว! กลับไปส่งผู้บังคับการเซาท์เทิร์นฟอร์ท</span>
                        ) : qp.status === 'claimed' ? (
                          <span className="text-stone-500">รับรางวัลแล้ว</span>
                        ) : (
                          <span className="text-sky-300">กำลังดำเนินการ</span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
