import React, { useState } from 'react';
import { Compass, Crown, Flame, Gem, Gift, Hammer, Heart, MapPin, Package, Plus, Shield, ShieldCheck, Sparkles, Store, Train, Users, X } from 'lucide-react';
import { PLAYER_TITLE_LIST } from '../shared/asuraSystemsData';
import { CLASSES, MAP_ORDER, MAPS, MONSTERS, QUESTS, SHOP_ITEM_IDS } from '../shared/gameData';
import {
  ACADEMY_TRAINING_RECOMMENDATIONS,
  BUFFY_AUTOLOOT_BLESSING,
  BUFFY_BLESSINGS,
  BUFFY_FREE_MAX_LEVEL,
  BUFFY_HIGH_LEVEL_FEE_GOLD,
  GIFT_WRAP_BOX_ITEM_ID,
  GIFT_WRAP_FEE_GOLD,
  GORDON_LOCKPICK_FEE_GOLD,
  getJobNpcTip,
  resolveNpcProfile,
  resolveNpcScript,
} from '../shared/npcCatalog';
import { C3_JOB_CONFIGS } from '../shared/class3AndSkillsData';
import {
  ALL_EQUIP_SLOTS,
  AMMO_KIND_LABELS,
  ELEMENT_OPTIONS,
  EQUIP_SLOT_LABELS,
  UPGRADEABLE_EQUIP_SLOTS,
  calculateDerivedStats,
  calculateSpiritBonuses,
  canEquipItemForJob,
  canUpgradeSkill,
  createDefaultHotbar,
  createDefaultHotbarPage2,
  findJobSkillById,
  getDebiumAmberCount,
  getDebiumRankName,
  getDebiumUpgradeCost,
  getEffectiveCastTimeMs,
  getEffectiveSkillLevel,
  getActiveEventBuffForPlayer,
  getItemDef,
  getItemUnitWeight,
  getJobActiveSkills,
  getJobPassiveSkills,
  getRequiredAmmoKind,
  getSkillEffectiveStats,
  getUpgradeSuccessRate,
  getWeightStatus,
} from '../shared/rules';
import type {
  BossStatusEntry,
  ClientMessage,
  ClientSettings,
  DungeonRunView,
  EquipSlot,
  FashionCategory,
  FashionLoadout,
  GachaRewardResult,
  GemSlotType,
  GmPlayerOverview,
  GuildInfo,
  HotbarEntry,
  JobId,
  MapId,
  NpcDef,
  PartyInfo,
  PlayerState,
  PublicPlayer,
  ServerEventStateView,
  StatKey,
  StorageVaultView,
  TradeSessionView,
} from '../shared/types';
import { toProxiedEmblemUrl, toProxiedNpcUrl } from '../shared/asuraAssetsCatalog';
import { AsuraItemIcon, AsuraSkillIcon } from './AsuraItemIcon';
import { BossModal } from './BossModal';
import { DressroomModal } from './DressroomModal';
import { EventsModal, type EventsModalActionPayload } from './EventsModal';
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
  gmPlayers?: GmPlayerOverview[];
  bossStatuses?: BossStatusEntry[];
  dungeonRun?: DungeonRunView | null;
  party?: PartyInfo | null;
  guild?: GuildInfo | null;
  storage?: StorageVaultView;
  trade?: TradeSessionView | null;
  eventWorld?: ServerEventStateView | null;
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
  onSetHotbar: (slotIndex: number, entry: HotbarEntry | null, page?: 1 | 2) => void;
  onSetTitle: (title: string) => void;
  onUseItem: (uid: string) => void;
  onEquipItem: (uid: string, targetSlot?: 'accessory' | 'accessory2') => void;
  onUnequipItem?: (slot: EquipSlot) => void;
  onSellItem: (uid: string, npcId?: string) => void;
  onBuyItem: (itemId: string, quantity?: number) => void;
  onNpcAction: (
    npcId: string,
    action: Extract<ClientMessage, { type: 'npc_action' }>['action'],
    param?: string,
    message?: string,
  ) => void;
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
  onDungeonAction?: (action: 'enter' | 'next_stage' | 'leave', dungeonId?: string) => void;
  onAdvanceJob: (targetJobId: JobId) => void;
  onDrawSpirit: (jobId: JobId) => void;
  onTrialBoost: () => void;
  onAwakenC3?: (jobId: JobId) => void;
  onSetC3Dye?: (jobId: JobId, dyeRow: number) => void;
  onTrialBoostC3?: () => void;
  onEquipFashion: (patch: Partial<FashionLoadout>) => void;
  onBuyFashion: (category: FashionCategory, itemId: number | string, equipNow?: boolean) => void;
  onStorageAction: (payload: {
    action: 'deposit_item' | 'withdraw_item' | 'deposit_gold' | 'withdraw_gold';
    itemUid?: string;
    goldAmount?: number;
  }) => void;
  onGachaRoll: (bannerId: 'normal' | 'premium', count: 1 | 5) => void;
  onBuyPremium: (offerId: string, quantity?: number, useNow?: boolean) => void;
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
  onEventAction: (payload: EventsModalActionPayload) => void;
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
  gmPlayers = [],
  bossStatuses = [],
  dungeonRun = null,
  party,
  guild,
  storage,
  trade,
  eventWorld = null,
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
  onUnequipItem,
  onSellItem,
  onBuyItem,
  onNpcAction,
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
  onDungeonAction,
  onAdvanceJob,
  onDrawSpirit,
  onTrialBoost,
  onAwakenC3,
  onSetC3Dye,
  onTrialBoostC3,
  onEquipFashion,
  onBuyFashion,
  onStorageAction,
  onGachaRoll,
  onBuyPremium,
  onPartyAction,
  onGuildAction,
  onTradeAction,
  onGmCommand,
  onEventAction,
  onResume,
  onRespawn,
  onReturnTitle,
}) => {
  const [useAmber, setUseAmber] = useState(false);
  const [worldMapSlug, setWorldMapSlug] = useState<string | null>(null);
  const [statusTab, setStatusTab] = useState<'stats' | 'skills'>('stats');
  const [systemsTabOverride, setSystemsTabOverride] = useState<'simulator' | null>(null);
  const [hotbarEditPage, setHotbarEditPage] = useState<1 | 2>(1);
  const [assignSkillId, setAssignSkillId] = useState<string | null>(null);
  const [giftTargetUid, setGiftTargetUid] = useState<string>('');
  const [giftMessage, setGiftMessage] = useState<string>('');
  const [branchSelection, setBranchSelection] = useState<{ npcId: string; branchId: string } | null>(null);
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
    self.skillLevels,
    self.c3UnlockedJobs,
    getActiveEventBuffForPlayer(self, eventWorld?.activeEventId),
  );
  const spiritTotals = calculateSpiritBonuses(self.collectedSpirits, self.race);
  const activeNpcSpec = activeNpc ? resolveNpcProfile(activeNpc) : null;
  const activeNpcDialogue = activeNpc ? resolveNpcScript(activeNpc, self) : null;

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
        key={activeNpc?.id ?? 'modal_jobs'}
        self={self}
        npcContext={
          activeNpc && activeNpcSpec
            ? {
                npcId: activeNpc.id,
                name: activeNpc.name,
                badgeLabel: activeNpcSpec.badgeLabel,
                serviceSummary: activeNpcSpec.serviceSummary,
                recommendedRace: activeNpcSpec.recommendedRace,
                focusJobs: activeNpcSpec.focusJobs,
                dialogue: activeNpcDialogue ?? undefined,
              }
            : null
        }
        onClose={onCloseModal}
        onAdvanceJob={onAdvanceJob}
        onDrawSpirit={onDrawSpirit}
        onTrialBoost={onTrialBoost}
        onAwakenC3={onAwakenC3}
        onSetC3Dye={onSetC3Dye}
        onTrialBoostC3={onTrialBoostC3}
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

  if (activeModal === 'events') {
    return (
      <EventsModal
        self={self}
        eventWorld={eventWorld}
        onClose={onCloseModal}
        onEventAction={onEventAction}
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
        dungeonRun={dungeonRun}
        onClose={onCloseModal}
        onWarpMap={onWarpMap}
        onDungeonAction={onDungeonAction}
      />
    );
  }

  if (activeModal === 'professions' || activeNpc?.role === 'crafter') {
    return (
      <ProfessionsModal
        key={activeNpc?.id ?? 'modal_professions'}
        self={self}
        npcContext={
          activeNpc && activeNpcSpec
            ? {
                name: activeNpc.name,
                badgeLabel: activeNpcSpec.badgeLabel,
                serviceSummary: activeNpcSpec.serviceSummary,
                focusProfId: activeNpcSpec.focusProfId,
              }
            : null
        }
        onClose={onCloseModal}
        onCraftRecipe={onCraftRecipe}
      />
    );
  }

  if (activeModal === 'systems' || activeNpc?.role === 'rebirth' || activeNpc?.role === 'exchange') {
    return (
      <SystemsModal
        key={activeNpc?.id ?? 'modal_systems'}
        self={self}
        initialTab={
          systemsTabOverride ??
          (activeNpc?.role === 'rebirth'
            ? 'char_rebirth'
            : activeNpc?.role === 'exchange'
              ? 'exchange'
              : 'enhance')
        }
        npcContext={
          activeNpc && activeNpcSpec
            ? {
                npcId: activeNpc.id,
                name: activeNpc.name,
                badgeLabel: activeNpcSpec.badgeLabel,
                serviceSummary: activeNpcSpec.serviceSummary,
                exchangeGroup: activeNpcSpec.exchangeGroup,
                dialogue: activeNpcDialogue ?? undefined,
              }
            : null
        }
        onClose={() => {
          setSystemsTabOverride(null);
          onCloseModal();
        }}
        onOpenModal={onOpenModal}
        onWarpMap={onWarpMap}
        onNpcAction={onNpcAction}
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
      : activeNpc?.role === 'storage' && activeNpcSpec?.kind !== 'storage_tollus'
        ? 'storage'
        : activeNpc?.role === 'gacha'
          ? 'gacha'
          : null;

  if (resolvedSocialModal) {
    return (
      <SocialAndShopModals
        key={activeNpc?.id ?? resolvedSocialModal}
        modal={resolvedSocialModal}
        npcContext={
          activeNpc && activeNpcSpec
            ? {
                name: activeNpc.name,
                badgeLabel: activeNpcSpec.badgeLabel,
                serviceSummary: activeNpcSpec.serviceSummary,
              }
            : null
        }
        self={self}
        players={players}
        gmPlayers={gmPlayers}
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
        onOpenGacha={() => onOpenModal('gacha')}
        onBuyPremium={onBuyPremium}
        onPartyAction={onPartyAction}
        onGuildAction={onGuildAction}
        onTradeAction={onTradeAction}
        onGmCommand={onGmCommand}
      />
    );
  }

  // NPC Dialog Modal (Specialized per Asura Online NPC)
  if (activeNpc && activeNpcSpec) {
    const upgradeStoneCount = self.inventory.reduce(
      (sum, it) => (it.itemId === 'stone_upgrade' ? sum + it.quantity : sum),
      0,
    );
    const amberCount = self.inventory.reduce(
      (sum, it) => (it.itemId === 'amber_insurance' ? sum + it.quantity : sum),
      0,
    );
    const currentMap = MAPS[self.mapId];
    const shopIds = activeNpcSpec.shopItemIds ?? SHOP_ITEM_IDS;
    const sellBonusMult = 1 + (activeNpcSpec.junkSellBonusPct ?? 0) / 100;
    const respawnMapName = MAPS[self.respawnMapId ?? 'town']?.name ?? 'ปราสาทเซาท์เทิร์นฟอร์ท';

    const renderQuestCards = (filterFn?: (q: (typeof QUESTS)[number]) => boolean) => {
      const list = filterFn ? QUESTS.filter(filterFn) : QUESTS;
      const effectiveList = list.length > 0 ? list : QUESTS;
      return (
        <div className="space-y-3">
          {effectiveList.map((q) => {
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
      );
    };

    const shopWeightStatus = getWeightStatus(self);
    const renderShopGrid = (buyTitle: string) => (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-xs font-bold text-amber-200">{buyTitle}</h3>
            <div className="flex items-center gap-2 text-xs font-mono-num">
              <span className={shopWeightStatus.overMax100 ? 'text-red-400 font-bold' : shopWeightStatus.stopRegen50 ? 'text-amber-300' : 'text-stone-400'}>
                น้ำหนัก {shopWeightStatus.currentWeight}/{shopWeightStatus.maxWeight}
              </span>
              <span className="text-amber-300 font-bold">{self.gold.toLocaleString()} G</span>
            </div>
          </div>
          <div className="space-y-2 max-h-[340px] overflow-y-auto rpg-scroll pr-1">
            {shopIds.map((id) => {
              const item = getItemDef(id);
              if (!item) return null;
              const unitWeight = getItemUnitWeight(item.id);
              const bulkQty = item.category === 'ammo' ? 100 : item.category === 'consumable' || item.category === 'material' || item.category === 'scroll' ? 10 : 1;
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
                      <div className="text-xs font-semibold text-stone-100 truncate">
                        {item.name}{' '}
                        <span className="text-[10px] font-mono-num text-stone-400">(หนัก {unitWeight})</span>
                      </div>
                      <div className="text-[11px] text-stone-400 truncate">{item.description}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={self.gold < item.buyPrice || shopWeightStatus.overMax100}
                      onClick={() => onBuyItem(item.id, 1)}
                      className="px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer tabular-nums"
                    >
                      ซื้อ {item.buyPrice}G
                    </button>
                    {bulkQty > 1 && (
                      <button
                        type="button"
                        disabled={self.gold < item.buyPrice * bulkQty || shopWeightStatus.overMax100}
                        title={`ซื้อ ${bulkQty} ชิ้น (${(item.buyPrice * bulkQty).toLocaleString()} G)`}
                        onClick={() => onBuyItem(item.id, bulkQty)}
                        className="px-2 py-1.5 rounded bg-amber-500/85 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer tabular-nums"
                      >
                        ×{bulkQty}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h3 className="text-xs font-bold text-emerald-300">
              ขายของในกระเป๋า{activeNpcSpec.junkSellBonusPct ? ` (+${activeNpcSpec.junkSellBonusPct}%)` : ''}
            </h3>
            {activeNpcSpec.allowBulkMaterialSell && (
              <button
                type="button"
                onClick={() => onNpcAction(activeNpc.id, 'sell_all_materials')}
                className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-[11px] cursor-pointer"
              >
                ขายวัตถุดิบทั้งหมด (+{activeNpcSpec.junkSellBonusPct ?? 0}%)
              </button>
            )}
          </div>
          <div className="space-y-2 max-h-[340px] overflow-y-auto rpg-scroll pr-1">
            {self.inventory.length === 0 ? (
              <p className="text-xs text-stone-500 py-4 text-center">ไม่มีไอเทมในกระเป๋า</p>
            ) : (
              self.inventory.map((inv) => {
                const def = getItemDef(inv.itemId);
                if (!def) return null;
                const sellValue = Math.max(1, Math.round(def.sellPrice * sellBonusMult));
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
                      onClick={() => onSellItem(inv.uid, activeNpc.id)}
                      className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-xs shrink-0 cursor-pointer tabular-nums"
                    >
                      ขาย +{sellValue}G
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    );

    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeNpc.name}
          className="w-full max-w-2xl max-h-[88vh] flex flex-col bg-[#151924] border border-[#a17c42] rounded-lg shadow-2xl overflow-hidden"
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
                  {activeNpc.name} · <span className="text-xs font-semibold text-sky-300">{activeNpcSpec.badgeLabel}</span>
                </h2>
                <p className="text-xs text-stone-300 mt-0.5 truncate">
                  {activeNpcDialogue?.greeting ?? activeNpc.greeting}
                </p>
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

          <div className="px-5 py-2 bg-[#111520] border-b border-stone-800 text-[11px] text-amber-100/85 flex flex-wrap items-center justify-between gap-2">
            <span>{activeNpcSpec.serviceSummary}</span>
            {activeNpcDialogue && (
              <span className="text-stone-400 shrink-0">{activeNpcDialogue.faction}</span>
            )}
          </div>

          <div className="p-5 overflow-y-auto rpg-scroll space-y-4">
            {/นางนพมาศ|กอบบลิน|ไพ่จับคู่|หลวงตา|วาเลนเซีย|วาเลนติโน่|อาหมวย|เจ๊เบล|คู\s*ทุบ\s*เอง|สาวน้อยขายดอกไม้|ลูกแก้ว|เซียนขุดเหมือง|เชียร์ฟุตบอล|กิจกรรม|เทศกาล/.test(
              activeNpc.name,
            ) && (
              <div className="p-3 rounded-md bg-rose-950/35 border border-rose-500/60 flex flex-wrap items-center justify-between gap-2.5">
                <div className="text-xs text-rose-100">
                  <strong className="text-amber-300">{activeNpc.name}</strong> เป็น NPC ประจำเทศกาล/กิจกรรมของอสุรา
                  <span className="block text-[11px] text-rose-200/80">
                    เปิดหน้าต่างกิจกรรมเพื่อเช็กอิน ปล่อยเวฟมอนสเตอร์ แลกเหรียญ & แฟชั่น หรือเล่นมินิเกมได้เลย
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenModal('events')}
                  className="px-3.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer shrink-0"
                >
                  เปิดกิจกรรม & เทศกาล [V]
                </button>
              </div>
            )}
            {/* Authentic Asura NPC Script, Bio & Interactive Dialogue Topics */}
            {activeNpcDialogue && (() => {
              const selectedBranch =
                (branchSelection?.npcId === activeNpc.id
                  ? activeNpcDialogue.branches.find((b) => b.id === branchSelection.branchId)
                  : null) ??
                activeNpcDialogue.branches[0] ??
                null;
              return (
                <div className="p-3.5 rounded-md bg-[#0e1119] border border-stone-700/80 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-200">
                      {activeNpcDialogue.archetypeTag}
                    </span>
                    <span className="text-[11px] italic text-amber-300/90">
                      {activeNpcDialogue.signatureQuote}
                    </span>
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    {activeNpcDialogue.roleplayBio}
                  </p>
                  {activeNpcDialogue.branches.length > 0 && (
                    <div className="space-y-2 pt-1 border-t border-stone-800/90">
                      <div className="flex flex-wrap gap-1.5">
                        {activeNpcDialogue.branches.map((br) => {
                          const isCurrent = selectedBranch?.id === br.id;
                          return (
                            <button
                              key={br.id}
                              type="button"
                              onClick={() => setBranchSelection({ npcId: activeNpc.id, branchId: br.id })}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors ${
                                isCurrent
                                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                  : 'bg-[#141926] border-stone-700 text-stone-300 hover:border-stone-500'
                              }`}
                            >
                              {br.label}
                            </button>
                          );
                        })}
                      </div>
                      {selectedBranch && (
                        <div className="p-2.5 rounded bg-[#141926] border border-stone-800 space-y-1">
                          {selectedBranch.lines.map((line, i) => (
                            <p key={i} className="text-xs text-stone-200 leading-relaxed">
                              {line}
                            </p>
                          ))}
                          {selectedBranch.tip && (
                            <p className="text-[11px] text-emerald-300 pt-1">
                              คำแนะนำ: {selectedBranch.tip}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* HEALER: Buffy Buffs vs Clinic Save Point */}
            {activeNpc.role === 'healer' && activeNpcSpec.kind === 'buffy' && (() => {
              const nowMs = Date.now();
              const isFree = self.level <= BUFFY_FREE_MAX_LEVEL;
              const feeGold = isFree ? 0 : BUFFY_HIGH_LEVEL_FEE_GOLD;
              const autoLootRemSec =
                self.autoLootUntil && self.autoLootUntil > nowMs
                  ? Math.ceil((self.autoLootUntil - nowMs) / 1000)
                  : 0;
              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-md bg-[#0e1119] border border-stone-700">
                    <div className="text-xs text-stone-200 space-y-0.5">
                      <div>
                        HP ปัจจุบัน <strong className="font-mono-num text-emerald-300">{Math.round(self.hp)}/{Math.round(self.maxHp)}</strong> · MP{' '}
                        <strong className="font-mono-num text-sky-300">{Math.round(self.mp)}/{Math.round(self.maxMp)}</strong>
                      </div>
                      <div className="text-[11px] font-mono-num text-amber-300">
                        {isFree
                          ? `สิทธิ์ผู้เริ่มต้น (Lv.1–${BUFFY_FREE_MAX_LEVEL}): รับบัฟฟรีไม่เสียเงิน!`
                          : `Lv.${self.level} (เกิน ${BUFFY_FREE_MAX_LEVEL}): ค่าธรรมเนียมบัฟครั้งละ ${BUFFY_HIGH_LEVEL_FEE_GOLD} G`}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onHealFountain}
                      className="px-4 py-2 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      ฟื้นฟู HP & MP เต็ม 100% (ฟรี)
                    </button>
                  </div>

                  {/* Buffy signature Auto-Loot Blessing */}
                  <div className="p-3.5 rounded-md bg-emerald-950/25 border border-emerald-500/50 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                        {BUFFY_AUTOLOOT_BLESSING.name}
                      </div>
                      <div className="text-[11px] text-stone-300 mt-0.5">
                        {BUFFY_AUTOLOOT_BLESSING.effectLabel}
                        {autoLootRemSec > 0 && (
                          <span className="ml-2 font-mono-num text-emerald-300 font-bold">
                            (กำลังทำงาน: เหลือ {autoLootRemSec}s)
                          </span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={feeGold > 0 && self.gold < feeGold}
                      onClick={() => onNpcAction(activeNpc.id, 'buffy_autoloot')}
                      className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer shrink-0 tabular-nums"
                    >
                      {autoLootRemSec > 0 ? 'ต่ออายุเก็บของอัตโนมัติ' : 'เปิดใช้หนูขี้เกียจเก็บของ'}{' '}
                      {feeGold > 0 ? `(${feeGold}G)` : '(ฟรี)'}
                    </button>
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      เลือกรับบัฟช่วยเหลือจากบัฟฟี่ (ฟื้นพลังเต็ม + นาน 5 นาที)
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {BUFFY_BLESSINGS.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          disabled={feeGold > 0 && self.gold < feeGold}
                          onClick={() => onNpcAction(activeNpc.id, 'buffy_buff', b.id)}
                          className="p-3 rounded-md bg-[#0e1119] border border-amber-500/40 hover:border-amber-400 disabled:opacity-50 text-left cursor-pointer transition-colors"
                        >
                          <div className="text-xs font-bold text-amber-200 flex items-center justify-between gap-2">
                            <span>{b.name}</span>
                            <span className="font-mono-num text-[11px] text-amber-300">
                              {feeGold > 0 ? `${feeGold}G` : 'ฟรี'}
                            </span>
                          </div>
                          <div className="text-[11px] text-emerald-300 mt-0.5">{b.effectLabel}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            {activeNpc.role === 'healer' && activeNpcSpec.kind === 'healer_clinic' && (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 text-center space-y-3">
                  <p className="text-sm text-stone-200 font-mono-num">
                    HP ปัจจุบัน {Math.round(self.hp)}/{Math.round(self.maxHp)} · MP ปัจจุบัน {Math.round(self.mp)}/{Math.round(self.maxMp)}
                  </p>
                  <p className="text-xs text-stone-400">
                    จุดฟื้นคืนชีพที่บันทึกไว้ปัจจุบัน: <strong className="text-sky-300">{respawnMapName}</strong>
                  </p>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={onHealFountain}
                      className="px-5 py-2.5 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      ฟื้นฟู HP & MP เต็ม 100% (ฟรี)
                    </button>
                    <button
                      type="button"
                      onClick={() => onNpcAction(activeNpc.id, 'clergy_cleanse')}
                      className="px-5 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      ชำระล้างคำสาป รับพรคุ้มภัย & บันทึกจุดเกิด
                    </button>
                    <button
                      type="button"
                      onClick={() => onNpcAction(activeNpc.id, 'bind_respawn')}
                      className="px-5 py-2.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      บันทึก &quot;{currentMap?.name ?? self.mapId}&quot; เป็นจุดเกิด (Save Point)
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TOLLUS: Storage Vault + Professions Craft Shop */}
            {activeNpcSpec.kind === 'storage_tollus' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenModal('storage')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-amber-500/50 hover:border-amber-400 text-left cursor-pointer"
                  >
                    <Package className="w-5 h-5 text-amber-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-amber-200">เปิดคลังฝากของ & เงินบิลล่า</div>
                      <div className="text-[11px] text-stone-400">ฝาก/ถอนไอเทมและทองร่วมกันทั้งบัญชี</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenModal('professions')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-emerald-500/50 hover:border-emerald-400 text-left cursor-pointer"
                  >
                    <Hammer className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-emerald-200">เปิดหน้าต่างการงาน 20 สาย [P]</div>
                      <div className="text-[11px] text-stone-400">ผลิตไอเทม 676 สูตรจากวัตถุดิบของโตลัส</div>
                    </div>
                  </button>
                </div>
                {renderShopGrid('อุปกรณ์ช่าง & วัตถุดิบการงาน (โตลัส)')}
              </div>
            )}

            {/* QUEST NPCs: Academy / Fortune / Monk / Gordon / Hunter / Commander / Local */}
            {activeNpc.role === 'quest' && (
              <div className="space-y-4">
                {activeNpcSpec.kind === 'quest_academy' && (() => {
                  const wrappableItems = self.inventory.filter((it) => !it.wrappedItem && Boolean(getItemDef(it.itemId)));
                  const selectedGiftItem = wrappableItems.find((it) => it.uid === giftTargetUid) ?? wrappableItems[0] ?? null;
                  const canAffordWrap = self.gold >= GIFT_WRAP_FEE_GOLD;
                  return (
                    <div className="space-y-3">
                      {activeNpcSpec.canBindRespawn && (
                        <div className="p-3.5 rounded-md bg-[#0e1119] border border-sky-500/40 flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-0.5">
                            <div className="text-xs font-bold text-sky-200 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-sky-400" />
                              บันทึกเมืองเกิด (Save Point)
                            </div>
                            <div className="text-[11px] text-stone-300">
                              จุดเกิดปัจจุบัน: <strong className="text-sky-300">{respawnMapName}</strong> (บันทึกฟรี + ฟื้นฟู HP/MP เต็ม 100%)
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNpcAction(activeNpc.id, 'bind_respawn')}
                            className="px-4 py-2 rounded-md bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                          >
                            บันทึกเมืองเกิดที่นี่
                          </button>
                        </div>
                      )}

                      {activeNpcSpec.allowGiftWrap && (
                        <div className="p-3.5 rounded-md bg-[#0e1119] border border-pink-500/40 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <AsuraItemIcon
                                itemId={GIFT_WRAP_BOX_ITEM_ID}
                                wikiId={31073}
                                size={26}
                                alt="กล่องของขวัญ"
                                className="rounded border border-pink-500/40 bg-[#141824]"
                              />
                              <div>
                                <div className="text-xs font-bold text-pink-200 flex items-center gap-1.5">
                                  <Gift className="w-3.5 h-3.5 text-pink-400" />
                                  บริการห่อของขวัญ (Gift Wrap)
                                </div>
                                <div className="text-[11px] text-stone-400">
                                  ห่อไอเทมในกระเป๋าเป็นกล่องของขวัญ (ค่าบริการ {GIFT_WRAP_FEE_GOLD.toLocaleString()} G)
                                </div>
                              </div>
                            </div>
                            <span className="text-xs font-mono-num text-amber-300">
                              ทอง: {self.gold.toLocaleString()} G
                            </span>
                          </div>

                          {wrappableItems.length === 0 ? (
                            <p className="text-xs text-stone-500 py-1">ไม่มีไอเทมในกระเป๋าที่สามารถห่อของขวัญได้</p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                              <select
                                aria-label="เลือกไอเทมที่จะห่อของขวัญ"
                                value={selectedGiftItem?.uid ?? ''}
                                onChange={(e) => setGiftTargetUid(e.target.value)}
                                className="sm:col-span-5 px-2.5 py-2 rounded bg-[#141824] border border-stone-700 text-xs text-stone-100"
                              >
                                {wrappableItems.map((it) => {
                                  const d = getItemDef(it.itemId);
                                  if (!d) return null;
                                  return (
                                    <option key={it.uid} value={it.uid}>
                                      {d.name}
                                      {it.plusLevel > 0 ? ` +${it.plusLevel}` : ''}
                                      {it.quantity > 1 ? ` (x${it.quantity})` : ''}
                                    </option>
                                  );
                                })}
                              </select>
                              <input
                                type="text"
                                maxLength={60}
                                value={giftMessage}
                                onChange={(e) => setGiftMessage(e.target.value)}
                                placeholder="ข้อความบนกล่อง (ไม่บังคับ)"
                                className="sm:col-span-4 px-2.5 py-2 rounded bg-[#141824] border border-stone-700 text-xs text-stone-100 placeholder:text-stone-500"
                              />
                              <button
                                type="button"
                                disabled={!selectedGiftItem || !canAffordWrap}
                                onClick={() => {
                                  if (!selectedGiftItem) return;
                                  onNpcAction(activeNpc.id, 'gift_wrap', selectedGiftItem.uid, giftMessage);
                                  setGiftMessage('');
                                }}
                                className="sm:col-span-3 px-3 py-2 rounded bg-pink-500 hover:bg-pink-400 disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs cursor-pointer"
                              >
                                ห่อของขวัญ ({GIFT_WRAP_FEE_GOLD}G)
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="space-y-2.5">
                        <div className="text-xs font-bold text-sky-300">
                          แผนที่เก็บเลเวลที่อะคาเดมีแนะนำสำหรับตัวคุณ (Lv.{self.level})
                        </div>
                        <div className="space-y-2">
                          {ACADEMY_TRAINING_RECOMMENDATIONS.map((rec) => {
                            const isMatch = self.level >= rec.minLv && self.level <= rec.maxLv;
                            return (
                              <div
                                key={rec.mapId}
                                className={`flex items-center justify-between gap-3 p-3 rounded-md border ${
                                  isMatch
                                    ? 'bg-sky-950/35 border-sky-400/70'
                                    : 'bg-[#0e1119] border-stone-700/80'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                                    <span>{rec.label}</span>
                                    {isMatch && (
                                      <span className="px-1.5 py-0.5 rounded bg-sky-500 text-stone-950 text-[10px] font-bold">
                                        เหมาะกับเลเวลคุณ!
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-stone-300 mt-0.5">{rec.tip}</div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onWarpMap(rec.mapId);
                                    onCloseModal();
                                  }}
                                  className="px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs shrink-0 cursor-pointer"
                                >
                                  วาร์ปฝึกฝน
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {activeNpcSpec.kind === 'quest_fortune' && (() => {
                  const nowMs = Date.now();
                  const luckActiveSec =
                    self.fortuneLuckUntil && self.fortuneLuckUntil > nowMs
                      ? Math.ceil((self.fortuneLuckUntil - nowMs) / 1000)
                      : 0;
                  const luckTierLabel =
                    self.fortuneLuckTier === 'great'
                      ? 'มหาโชค (+15% EXP · +20% Drop)'
                      : self.fortuneLuckTier === 'good'
                        ? 'ดวงรุ่งเรือง (+5% EXP · +10% Drop)'
                        : self.fortuneLuckTier === 'steady'
                          ? 'ดวงมั่นคง (+5% Drop)'
                          : null;
                  return (
                    <div className="space-y-3">
                      <div className="p-3.5 rounded-md bg-[#0e1119] border border-fuchsia-500/50 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-fuchsia-200 flex items-center gap-1.5">
                            <Sparkles className="w-4 h-4 text-fuchsia-400 shrink-0" />
                            พยากรณ์ดวงชะตาประจำวัน (Horoscope Luck Buff)
                          </div>
                          <div className="text-[11px] text-stone-300 mt-0.5">
                            เปิดไพ่รับพรเสริมดวง +EXP และอัตราดรอปนาน 10 นาที (ฟรี)
                            {luckActiveSec > 0 && luckTierLabel && (
                              <span className="block font-mono-num text-emerald-300 font-semibold mt-0.5">
                                ดวงปัจจุบัน: {luckTierLabel} · เหลือ {luckActiveSec}s
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNpcAction(activeNpc.id, 'lulu_horoscope')}
                          className="px-3.5 py-2 rounded bg-fuchsia-500 hover:bg-fuchsia-400 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                        >
                          {luckActiveSec > 0 ? 'เสี่ยงทายดวงใหม่อีกครั้ง' : 'พยากรณ์ดวงชะตาประจำวัน'}
                        </button>
                      </div>

                      <div className="p-3.5 rounded-md bg-[#0e1119] border border-violet-500/50 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-violet-200">
                              พยากรณ์ธาตุอาวุธประจำวัน (ธาตุปัจจุบัน: {self.activeElement ?? 'ปกติ'})
                            </div>
                            <div className="text-[11px] text-stone-400">
                              ลูลู่สามารถดูดวงสุ่มหรือเลือกเคลือบธาตุอาวุธให้คุณได้ฟรีเพื่อชนะทางมอนสเตอร์
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNpcAction(activeNpc.id, 'fortune_element')}
                            className="px-3.5 py-1.5 rounded bg-violet-500 hover:bg-violet-400 text-white font-bold text-xs cursor-pointer"
                          >
                            สุ่มทำนายธาตุนำโชค
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ELEMENT_OPTIONS.filter((e) => e !== 'ปกติ').map((el) => (
                            <button
                              key={el}
                              type="button"
                              onClick={() => onNpcAction(activeNpc.id, 'fortune_element', el)}
                              className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                                self.activeElement === el
                                  ? 'bg-violet-500 border-violet-300 text-white'
                                  : 'bg-stone-900 border-stone-700 text-stone-300 hover:border-violet-400'
                              }`}
                            >
                              {el}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {(activeNpcSpec.kind === 'quest_monk' || activeNpcSpec.kind === 'quest_clergy') && (
                  <div className="p-3.5 rounded-md bg-[#0e1119] border border-amber-500/40 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-stone-200">
                      {activeNpcSpec.kind === 'quest_clergy' ? (
                        <>
                          รับพรชำระล้างคำสาปจากคณะนักบวช ฟื้นพลัง HP/MP เต็ม 100% และตั้งค่า{' '}
                          <strong className="text-amber-300">{currentMap?.name}</strong> เป็นจุดเกิด
                        </>
                      ) : (
                        <>
                          รับพรปัดเป่าภัยจากหลวงตา ฟื้นพลัง HP/MP เต็ม 100% และตั้งค่า{' '}
                          <strong className="text-amber-300">{currentMap?.name}</strong> เป็นจุดเกิด
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onNpcAction(activeNpc.id, 'clergy_cleanse')}
                      className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                    >
                      ชำระล้างคำสาป รับพร & บันทึกจุดเกิด
                    </button>
                  </div>
                )}

                {activeNpcSpec.kind === 'quest_gordon' && (
                  <div className="space-y-2.5">
                    <div className="p-3.5 rounded-md bg-amber-950/25 border border-amber-500/60 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-amber-200">
                          บริการงัดแม่กุญแจกล่องสมบัติตลาด (กอร์ดอนนักงัด)
                        </div>
                        <div className="text-[11px] text-stone-300 mt-0.5">
                          ลุ้นอำพันลึกลับ, หินดีเบียม, ผลึกมณีวิญญาณ, หรืออุปกรณ์ตลาดแบบไม่ใช้กุญแจ (ค่าจ้าง{' '}
                          <span className="font-mono-num text-amber-300">{GORDON_LOCKPICK_FEE_GOLD} G</span>)
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={self.gold < GORDON_LOCKPICK_FEE_GOLD}
                        onClick={() => onNpcAction(activeNpc.id, 'gordon_lockpick')}
                        className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer shrink-0 tabular-nums"
                      >
                        จ้างงัดกล่องสมบัติ ({GORDON_LOCKPICK_FEE_GOLD}G)
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenModal('systems')}
                        className="p-3 rounded-md bg-[#0e1119] border border-fuchsia-500/50 hover:border-fuchsia-400 text-left cursor-pointer"
                      >
                        <div className="text-xs font-bold text-fuchsia-200">ห้องปรับแต่ง / ฟิวชัน / มณี [U]</div>
                        <div className="text-[11px] text-stone-400">ปลดล็อกรูมณีและสุ่มออปชันฟิวชันอุปกรณ์</div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenModal('gacha')}
                        className="p-3 rounded-md bg-[#0e1119] border border-amber-500/50 hover:border-amber-400 text-left cursor-pointer"
                      >
                        <div className="text-xs font-bold text-amber-200">สุ่มกล่องสมบัติตลาด (กาชา)</div>
                        <div className="text-[11px] text-stone-400">เปิดหีบเสี่ยงโชคกับกอร์ดอนนักงัด</div>
                      </button>
                    </div>
                  </div>
                )}

                {activeNpcSpec.kind === 'quest_hunter' && (
                  <div className="p-3 rounded-md bg-[#0e1119] border border-rose-500/40 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-rose-200">
                      สมาคมนักล่า: ตรวจสอบเวลารีสปอว์นและพิกัดมหาบอสโลกทั้งหมด
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenModal('bosses')}
                      className="px-3.5 py-1.5 rounded bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs cursor-pointer"
                    >
                      เปิดเรดาร์บอสโลก [B]
                    </button>
                  </div>
                )}

                {activeNpcSpec.kind === 'quest_commander' && (
                  <div className="p-3 rounded-md bg-[#0e1119] border border-sky-500/40 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-stone-200">
                      จุดเกิดปัจจุบัน: <strong className="text-sky-300">{respawnMapName}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => onNpcAction(activeNpc.id, 'bind_respawn')}
                      className="px-3.5 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      บันทึกเมืองนี้เป็นจุดเกิด
                    </button>
                  </div>
                )}

                {activeNpcSpec.kind === 'quest_local' && currentMap && (
                  <div className="p-3.5 rounded-md bg-[#0e1119] border border-stone-700 space-y-2">
                    <div className="text-xs font-bold text-amber-200 flex items-center justify-between gap-2">
                      <span>ข้อมูลพื้นที่: {currentMap.name}</span>
                      <span className="text-emerald-300 font-mono-num">{currentMap.recommendedLevel}</span>
                    </div>
                    <div className="text-[11px] text-stone-300">
                      {currentMap.monsterSpawns.length > 0 ? (
                        <>
                          มอนสเตอร์ในพื้นที่:{' '}
                          <span className="text-amber-100">
                            {Array.from(
                              new Set(
                                currentMap.monsterSpawns
                                  .map((sp) => MONSTERS[sp.monsterId]?.name)
                                  .filter(Boolean),
                              ),
                            )
                              .slice(0, 6)
                              .join(', ')}
                          </span>
                        </>
                      ) : (
                        'เขตปลอดภัย — ไม่มีมอนสเตอร์โจมตีในแผนที่นี้'
                      )}
                    </div>
                    {currentMap.portals.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        <span className="text-[11px] text-stone-400">ทางเชื่อมใกล้เคียง:</span>
                        {Array.from(new Map(currentMap.portals.map((pt) => [pt.targetMap, pt])).values())
                          .slice(0, 4)
                          .map((pt) => (
                            <button
                              key={pt.id}
                              type="button"
                              onClick={() => {
                                onWarpMap(pt.targetMap);
                                onCloseModal();
                              }}
                              className="px-2 py-0.5 rounded bg-stone-800 hover:bg-sky-700 text-sky-200 text-[11px] cursor-pointer"
                            >
                              → {MAPS[pt.targetMap]?.name ?? pt.label}
                            </button>
                          ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="px-3 py-2 rounded bg-[#111623] border border-stone-800 text-[11px] text-sky-200">
                  {getJobNpcTip(self.classId)}
                </div>

                {renderQuestCards(
                  activeNpcSpec.kind === 'quest_academy'
                    ? (q) => q.minLevel <= Math.max(25, self.level + 5)
                    : activeNpcSpec.kind === 'quest_local'
                      ? (q) => q.minLevel <= Math.max(20, self.level + 12)
                      : undefined,
                )}
              </div>
            )}

            {/* SPECIALIZED SHOPS */}
            {activeNpc.role === 'shop' && (
              <div className="space-y-3">
                {activeNpcSpec.kind === 'shop_pet' && (
                  <div className="p-3 rounded-md bg-[#0e1119] border border-pink-500/40 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-pink-200">
                      ต้องการอัญเชิญคู่หู ให้อาหาร ปรับสกิล หรือพัฒนาร่างสัตว์ขี่?
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenModal('systems')}
                      className="px-3.5 py-1.5 rounded bg-pink-500 hover:bg-pink-400 text-white font-bold text-xs cursor-pointer"
                    >
                      เปิดหน้าต่างคู่หู & สัตว์ขี่ [U]
                    </button>
                  </div>
                )}
                {renderShopGrid(
                  activeNpcSpec.kind === 'shop_weapon'
                    ? 'อาวุธประจำอาชีพ & ดีเบียม'
                    : activeNpcSpec.kind === 'shop_alchemist'
                      ? 'โพชั่น & ประกันชีวิต'
                      : activeNpcSpec.kind === 'shop_general'
                        ? 'เสบียง คาถา & อุปกรณ์พื้นฐาน'
                        : activeNpcSpec.kind === 'shop_fruit'
                          ? 'ผลไม้สด & เบเกอรี่'
                          : activeNpcSpec.kind === 'shop_sea'
                            ? 'อาหารทะเล & เสบียงท่าเรือ'
                            : activeNpcSpec.kind === 'shop_pet'
                              ? 'ผงตะโก้ & ขนมคู่หู'
                              : activeNpcSpec.kind === 'shop_junk'
                                ? 'กล่องสมบัติ & เสบียง'
                                : 'สินค้าเฉพาะร้านนี้',
                )}
              </div>
            )}

            {/* BLACKSMITH */}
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

                {UPGRADEABLE_EQUIP_SLOTS.map((slot) => {
                  const eq = self.equipped[slot];
                  const def = eq ? getItemDef(eq.itemId) : null;
                  const plus = eq?.plusLevel ?? 0;
                  const rate = Math.round(getUpgradeSuccessRate(plus) * 100);
                  const cost = getDebiumUpgradeCost(plus);
                  const amberCost = getDebiumAmberCount(plus);
                  const needAmber = useAmber && amberCost > 0;
                  const currentRank = plus > 0 ? getDebiumRankName(plus) : null;
                  const slotLabel = EQUIP_SLOT_LABELS[slot];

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

            {/* TELEPORTER: Train + Scroll Shop / Ship / Local Portals + 7 Core Maps */}
            {activeNpc.role === 'teleporter' && (
              <div className="space-y-4">
                {activeNpcSpec.warpRoutes && activeNpcSpec.warpRoutes.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs text-sky-300 font-semibold">
                      {activeNpcSpec.kind === 'teleporter_train' ? (
                        <Train className="w-4 h-4" />
                      ) : (
                        <Compass className="w-4 h-4" />
                      )}
                      {activeNpcSpec.kind === 'teleporter_train'
                        ? 'เส้นทางรถไฟสายนี้'
                        : activeNpcSpec.kind === 'teleporter_caravan'
                          ? 'เส้นทางกองคาราวาน (ช้างขนส่ง / อูฐเดินทาง)'
                          : 'ท่าเรือปลายทางเดินสมุทร'}
                    </div>
                    {activeNpcSpec.warpRoutes.map((rt) => {
                      const isHere = self.mapId === rt.mapId;
                      return (
                        <div
                          key={rt.mapId}
                          className="flex items-center justify-between gap-3 p-3 rounded-md bg-[#0e1119] border border-stone-700/80"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-amber-200 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                              <span>{rt.label}</span>
                            </div>
                            <div className="text-xs text-stone-400 truncate mt-0.5">{rt.subtitle}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              onWarpMap(rt.mapId);
                              onCloseModal();
                            }}
                            className={`px-4 py-2 rounded-md font-bold text-xs cursor-pointer shrink-0 ${
                              isHere
                                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                                : 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                            }`}
                          >
                            {isHere ? 'อยู่ที่นี่แล้ว' : 'เดินทางทันที'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeNpcSpec.kind === 'teleporter_train' && activeNpcSpec.shopItemIds && (
                  <div className="space-y-2 pt-2 border-t border-stone-800">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-300">ซื้อคาถาเคลื่อนย้ายพกพา (ใช้จากกระเป๋าได้ทันที)</span>
                      <span className="font-mono-num text-amber-300">ทอง: {self.gold.toLocaleString()} G</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {activeNpcSpec.shopItemIds.map((id) => {
                        const item = getItemDef(id);
                        if (!item) return null;
                        return (
                          <div
                            key={id}
                            className="flex items-center justify-between gap-2 p-2 rounded bg-[#0e1119] border border-stone-800"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <AsuraItemIcon itemId={item.id} wikiId={item.wikiId} size={26} alt={item.name} />
                              <span className="text-xs text-stone-100 truncate">{item.name}</span>
                            </div>
                            <button
                              type="button"
                              disabled={self.gold < item.buyPrice}
                              onClick={() => onBuyItem(item.id)}
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-[11px] shrink-0 cursor-pointer"
                            >
                              {item.buyPrice}G
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeNpcSpec.kind === 'teleporter_portal' && (
                  <div className="space-y-3">
                    {currentMap && currentMap.portals.length > 0 && (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
                          <Compass className="w-4 h-4" />
                          ประตูเชื่อมต่อในเขตนี้ (จาก {currentMap.name})
                        </div>
                        {Array.from(new Map(currentMap.portals.map((p) => [p.targetMap, p])).values()).map((pt) => {
                          const targetDef = MAPS[pt.targetMap];
                          return (
                            <div
                              key={pt.id}
                              className="flex items-center justify-between gap-3 p-3 rounded-md bg-[#0e1119] border border-emerald-700/50"
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-emerald-200 flex items-center gap-1.5">
                                  <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  <span>{targetDef?.name ?? pt.label}</span>
                                  {targetDef && (
                                    <span className="text-[11px] font-mono-num text-amber-300 font-normal">
                                      ({targetDef.recommendedLevel})
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-stone-400 truncate mt-0.5">
                                  {targetDef?.subtitle ?? pt.label}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  onWarpMap(pt.targetMap);
                                  onCloseModal();
                                }}
                                className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                              >
                                วาร์ปตรง
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-sky-300 font-semibold">
                        <Compass className="w-4 h-4" />
                        7 ดินแดนหลัก & ลานประลองมหาบอสโลก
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
                  </div>
                )}
              </div>
            )}

            {/* MAYOR: Arena Guard vs Town Hall vs Dimensional House */}
            {activeNpc.role === 'mayor' && (
              <div className="space-y-3">
                {activeNpcSpec.allowHouseBlessing && (() => {
                  const nowMs = Date.now();
                  const houseRemSec =
                    self.houseBuffUntil && self.houseBuffUntil > nowMs
                      ? Math.ceil((self.houseBuffUntil - nowMs) / 1000)
                      : 0;
                  return (
                    <div className="p-3.5 rounded-md bg-emerald-950/25 border border-emerald-500/50 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-emerald-200 flex items-center gap-1.5">
                          <Heart className="w-4 h-4 text-emerald-400 shrink-0" />
                          พักผ่อนบ้านต่างมิติ (+10% EXP · ฟื้น HP/MP ต่อเนื่อง 10 นาที)
                        </div>
                        <div className="text-[11px] text-stone-300 mt-0.5">
                          ฟื้นพลัง HP/MP เต็ม 100% + บันทึกจุดเกิดที่นี่พร้อมรับพรแห่งบ้านต่างมิติ
                          {houseRemSec > 0 && (
                            <span className="ml-2 font-mono-num text-emerald-300 font-bold">
                              (กำลังทำงาน: เหลือ {houseRemSec}s)
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNpcAction(activeNpc.id, 'house_blessing')}
                        className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                      >
                        รับพรแห่งบ้านต่างมิติ & บันทึกจุดเกิด
                      </button>
                    </div>
                  );
                })()}
                <p className="text-xs text-stone-300 leading-relaxed">
                  {activeNpcSpec.kind === 'mayor_arena'
                    ? 'ศูนย์ลงทะเบียนแบทเทิลอารีน่า กิลด์วอร์ และทางเข้าลานประลองมหาบอสโลก'
                    : 'ศูนย์กลางบริหารเมือง: จัดการกิลด์, ปาร์ตี้, คลังฝากของ หรือเลือกบริการพิเศษของเมืองได้ทันที'}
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
                  {activeNpcSpec.kind === 'mayor_arena' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onWarpMap('boss_sanctum');
                          onCloseModal();
                        }}
                        className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-rose-600/50 hover:border-rose-400 text-left cursor-pointer"
                      >
                        <Flame className="w-5 h-5 text-rose-400 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-rose-200">วาร์ปลานประลองมหาบอสโลก</div>
                          <div className="text-[11px] text-stone-400">เข้าท้าทายบอสโลกและสมรภูมิอารีน่า</div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenModal('bosses')}
                        className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-orange-600/50 hover:border-orange-400 text-left cursor-pointer"
                      >
                        <Crown className="w-5 h-5 text-orange-400 shrink-0" />
                        <div>
                          <div className="text-xs font-bold text-orange-200">เรดาร์มหาบอสโลก [B]</div>
                          <div className="text-[11px] text-stone-400">เช็คสถานะบอสและเวลาเกิดใหม่</div>
                        </div>
                      </button>
                    </>
                  ) : (
                    <>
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
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenModal('premiumshop')}
                    className="flex items-center gap-2.5 p-3 rounded-md bg-[#0e1119] border border-cyan-600/50 hover:border-cyan-400 text-left cursor-pointer"
                  >
                    <Store className="w-5 h-5 text-cyan-400 shrink-0" />
                    <div>
                      <div className="text-xs font-bold text-cyan-200">ร้านค้าโซล (Asura Soul Shop)</div>
                      <div className="text-[11px] text-stone-400">ใช้โซลอสุราซื้อไอเทม VIP แฟชั่น คู่หู และตัวช่วยตีบวก</div>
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
                    <div>ASPD: <strong className="text-sky-300">{derived.aspdScore ?? 150}/216</strong></div>
                    <div>BLOCK โล่: <strong className="text-sky-300">{derived.blockChancePct ?? 0}%</strong></div>
                    <div>ต้านคริ: <strong className="text-orange-300">{derived.critResistPct ?? 0}%</strong></div>
                    <div>ต้านสถานะ: <strong className="text-lime-300">{derived.statusResistPct ?? 0}%</strong></div>
                    <div>ธาตุเกราะ: <strong className="text-emerald-200">{derived.defenseElement ?? 'ปกติ'}</strong></div>
                    <div>ความเร็ว: <strong className="text-stone-100">{Math.round(derived.moveSpeed * getWeightStatus(self).speedMult)}</strong></div>
                    <div className="col-span-2">น้ำหนัก: <strong className="text-amber-200">{getWeightStatus(self).currentWeight}/{getWeightStatus(self).maxWeight}</strong></div>
                    <div className="col-span-2 text-sky-300">
                      ลดเวลาร่าย: <strong>-{Math.min(50, Math.round(derived.castSpeedPct ?? 0))}%</strong> <span className="text-stone-400">(สูงสุด 50%)</span>
                    </div>
                    <div className="col-span-1 sm:col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setSystemsTabOverride('simulator');
                          onOpenModal('systems');
                        }}
                        className="px-2.5 py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/60 text-sky-200 text-[11px] font-bold cursor-pointer"
                      >
                        เปิดห้องจำลอง Asura
                      </button>
                    </div>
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
                (() => {
                  const allActive = getJobActiveSkills(self.classId);
                  const regularActive = allActive.filter((s) => !s.isC3);
                  const c3Active = allActive.filter((s) => s.isC3);
                  const passives = getJobPassiveSkills(self.classId);
                  const c3UnlockedForJob = Boolean(self.c3UnlockedJobs?.includes(self.classId));
                  const hasC3Cfg = Boolean(C3_JOB_CONFIGS[self.classId]);
                  const activeHotbar =
                    hotbarEditPage === 2
                      ? self.hotbarBindingsPage2 && self.hotbarBindingsPage2.length === 8
                        ? self.hotbarBindingsPage2
                        : createDefaultHotbarPage2(self.classId)
                      : self.hotbarBindings && self.hotbarBindings.length === 8
                        ? self.hotbarBindings
                        : createDefaultHotbar(self.classId);

                  const renderActiveSkillRow = (sk: (typeof allActive)[number]) => {
                    const lv = getEffectiveSkillLevel(self.classId, sk.id, self.skillLevels);
                    const eff = getSkillEffectiveStats(sk, Math.max(1, lv));
                    const effCast = getEffectiveCastTimeMs(
                      sk.castTimeMs,
                      self.baseStats.dex,
                      derived.castSpeedPct ?? 0,
                    );
                    const upg = canUpgradeSkill(self, sk.id);
                    const isAssigning = assignSkillId === sk.id;
                    const reqName = sk.prereqSkillId
                      ? findJobSkillById(self.classId, sk.prereqSkillId)?.name ??
                        passives.find((p) => p.id === sk.prereqSkillId)?.name ??
                        sk.prereqSkillId
                      : null;
                    return (
                      <div
                        key={sk.id}
                        className={`p-2.5 rounded border flex items-center justify-between gap-2.5 ${
                          sk.isC3
                            ? 'bg-violet-950/25 border-violet-700/60'
                            : 'bg-[#0e1119] border-stone-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded bg-[#141824] border border-stone-700 flex items-center justify-center shrink-0">
                            <AsuraSkillIcon skillId={sk.id} size={28} alt={sk.name} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5 flex-wrap">
                              <span>{sk.name}</span>
                              {sk.isC3 && (
                                <span className="px-1 py-0.2 rounded bg-violet-900/80 text-violet-200 border border-violet-500/60 text-[9.5px]">
                                  C3
                                </span>
                              )}
                              <span
                                className={`px-1.5 py-0.2 rounded border font-mono-num text-[10px] ${
                                  lv > 0
                                    ? 'bg-sky-950 text-sky-300 border-sky-700/60'
                                    : 'bg-stone-900 text-stone-400 border-stone-700'
                                }`}
                              >
                                Lv.{lv}/10
                              </span>
                              {reqName && (
                                <span className="text-[10px] text-amber-300/85">
                                  (ต้องมี {reqName} Lv.{sk.prereqLevel ?? 1})
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-stone-400 truncate">
                              แรง x{eff.multiplier} · {effCast > 0 ? `ร่าย ${(effCast / 1000).toFixed(1)}s` : 'ฉับพลัน'} · MP {eff.mpCost} · CD {(eff.cooldownMs / 1000).toFixed(1)}s · {sk.description}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={lv <= 0}
                            onClick={() => setAssignSkillId(isAssigning ? null : sk.id)}
                            className={`px-2 py-1.5 rounded text-[11px] font-bold cursor-pointer disabled:bg-stone-900 disabled:text-stone-600 ${
                              isAssigning
                                ? 'bg-amber-500 text-stone-950'
                                : 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                            }`}
                          >
                            {isAssigning ? 'เลือกช่อง...' : 'ติดช่องลัด'}
                          </button>
                          <button
                            type="button"
                            disabled={!upg.ok}
                            title={upg.reason}
                            onClick={() => onUpgradeSkill(sk.id)}
                            className="px-2.5 py-1.5 rounded bg-sky-500 hover:bg-sky-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                          >
                            {lv >= 10 ? 'MAX' : lv === 0 ? '+ปลดล็อก' : '+อัปสกิล'}
                          </button>
                        </div>
                      </div>
                    );
                  };

                  return (
                    <div className="space-y-3">
                      <div className="bg-[#0e1119] border border-stone-800 rounded-md p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-sky-300">ช่องลัดบนหน้าจอ</span>
                            <button
                              type="button"
                              onClick={() => setHotbarEditPage(1)}
                              className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                                hotbarEditPage === 1
                                  ? 'bg-sky-600 border-sky-400 text-white'
                                  : 'bg-[#141824] border-stone-700 text-stone-400'
                              }`}
                            >
                              หน้า 1 [1–8]
                            </button>
                            <button
                              type="button"
                              onClick={() => setHotbarEditPage(2)}
                              className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                                hotbarEditPage === 2
                                  ? 'bg-amber-500 border-amber-300 text-stone-950'
                                  : 'bg-[#141824] border-stone-700 text-stone-400'
                              }`}
                            >
                              หน้า 2 [Tab / Alt+1–8]
                            </button>
                          </div>
                          <span className="text-[11px] text-stone-400">
                            {assignSkillId
                              ? `คลิกช่องหน้า ${hotbarEditPage} เพื่อติดตั้ง`
                              : 'คลิก "ติดช่องลัด" แล้วเลือกช่อง'}
                          </span>
                        </div>
                        <div className="grid grid-cols-8 gap-1.5">
                          {Array.from({ length: 8 }).map((_, idx) => {
                            const entry = activeHotbar[idx];
                            const sk = entry?.kind === 'skill' ? findJobSkillById(self.classId, entry.refId) : null;
                            const itemDef = entry?.kind === 'item' ? getItemDef(entry.refId) : null;
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  if (assignSkillId) {
                                    onSetHotbar(idx, { kind: 'skill', refId: assignSkillId }, hotbarEditPage);
                                    setAssignSkillId(null);
                                  } else if (entry) {
                                    onSetHotbar(idx, null, hotbarEditPage);
                                  }
                                }}
                                title={
                                  assignSkillId
                                    ? `ติดตั้งลงหน้า ${hotbarEditPage} ช่อง [${idx + 1}]`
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
                                  {hotbarEditPage === 2 ? `A${idx + 1}` : idx + 1}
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
                              onClick={() =>
                                onSetHotbar(preset.slot, { kind: 'item', refId: preset.refId }, hotbarEditPage)
                              }
                              className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 cursor-pointer"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-bold text-amber-200">
                          สกิลใช้งานประจำอาชีพ ({regularActive.length} สกิล)
                        </div>
                        {regularActive.map(renderActiveSkillRow)}
                      </div>

                      {c3Active.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
                              <Crown className="w-3.5 h-3.5 text-amber-400" />
                              สกิลปลุกพลัง คลาส 3 (C3)
                            </span>
                            {hasC3Cfg && !c3UnlockedForJob && (
                              <button
                                type="button"
                                onClick={() => onOpenModal('jobs')}
                                className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-[10.5px] cursor-pointer"
                              >
                                ปลุกพลัง คลาส 3 [J]
                              </button>
                            )}
                          </div>
                          {c3Active.map(renderActiveSkillRow)}
                        </div>
                      )}

                      {passives.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            ผังสกิลติดตัว (Passive Tree)
                          </div>
                          {passives.map((p) => {
                            const lv = getEffectiveSkillLevel(self.classId, p.id, self.skillLevels);
                            const upg = canUpgradeSkill(self, p.id);
                            const reqName = p.prereqSkillId
                              ? passives.find((x) => x.id === p.prereqSkillId)?.name ??
                                findJobSkillById(self.classId, p.prereqSkillId)?.name ??
                                p.prereqSkillId
                              : null;
                            return (
                              <div
                                key={p.id}
                                className={`p-2.5 rounded border flex items-center justify-between gap-2.5 ${
                                  p.isC3
                                    ? 'bg-violet-950/20 border-violet-700/50'
                                    : 'bg-[#0e1119] border-stone-800'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-emerald-200 flex items-center gap-1.5 flex-wrap">
                                    <span>{p.name}</span>
                                    {p.isC3 && (
                                      <span className="px-1 py-0.2 rounded bg-violet-900/80 text-violet-200 border border-violet-500/60 text-[9.5px]">
                                        C3
                                      </span>
                                    )}
                                    <span className="px-1.5 py-0.2 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/60 font-mono-num text-[10px]">
                                      Lv.{lv}/{p.maxLevel}
                                    </span>
                                    {reqName && (
                                      <span className="text-[10px] text-amber-300/85">
                                        (ต้องมี {reqName} Lv.{p.prereqLevel ?? 1})
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-stone-400">{p.description}</div>
                                </div>
                                <button
                                  type="button"
                                  disabled={!upg.ok}
                                  title={upg.reason}
                                  onClick={() => onUpgradeSkill(p.id)}
                                  className="px-2.5 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-[11px] shrink-0 cursor-pointer"
                                >
                                  {lv >= p.maxLevel ? 'MAX' : '+อัปพาสซีฟ'}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()
              )}
            </>
          )}

          {activeModal === 'inventory' && (() => {
            const weightStatus = getWeightStatus(self);
            const weaponDef = self.equipped.weapon ? getItemDef(self.equipped.weapon.itemId) : null;
            const holdingTwoHanded = Boolean(weaponDef?.isTwoHanded);
            const reqAmmoKind = getRequiredAmmoKind(self.equipped.weapon?.itemId);
            return (
              <>
                {/* Bag Weight & Threshold Bar */}
                <div className="p-3 rounded-md bg-[#0e1119] border border-stone-700/80 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-stone-200">
                      น้ำหนักสัมภาระ (Bag Weight):{' '}
                      <span
                        className={`font-mono-num ${
                          weightStatus.overMax100
                            ? 'text-red-400'
                            : weightStatus.heavyPenalty90
                              ? 'text-rose-300'
                              : weightStatus.stopRegen50
                                ? 'text-amber-300'
                                : 'text-emerald-300'
                        }`}
                      >
                        {weightStatus.currentWeight} / {weightStatus.maxWeight} ({weightStatus.pct}%)
                      </span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        weightStatus.overMax100
                          ? 'bg-red-950 text-red-200 border border-red-500/70'
                          : weightStatus.heavyPenalty90
                            ? 'bg-rose-950 text-rose-200 border border-rose-500/70'
                            : weightStatus.stopRegen50
                              ? 'bg-amber-950 text-amber-200 border border-amber-500/60'
                              : 'bg-emerald-950 text-emerald-300 border border-emerald-700/60'
                      }`}
                    >
                      {weightStatus.overMax100
                        ? 'เกิน 100% — เก็บ/ซื้อของเพิ่มไม่ได้'
                        : weightStatus.heavyPenalty90
                          ? 'เกิน 90% — เดินช้าลง & โจมตีไม่ได้'
                          : weightStatus.stopRegen50
                            ? 'เกิน 50% — หยุดฟื้นฟู HP/MP อัตโนมัติ'
                            : 'น้ำหนักปกติ'}
                    </span>
                  </div>
                  <div className="relative h-2 bg-stone-950 rounded overflow-hidden border border-stone-800">
                    <div
                      className={`h-full transition-all duration-200 ${
                        weightStatus.heavyPenalty90
                          ? 'bg-red-500'
                          : weightStatus.stopRegen50
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${Math.min(100, weightStatus.pct)}%` }}
                    />
                    <div className="absolute inset-y-0 left-1/2 w-px bg-stone-500/70" title="50% หยุดรีเจน" />
                    <div className="absolute inset-y-0 left-[90%] w-px bg-red-400/80" title="90% โจมตีไม่ได้" />
                  </div>
                  <div className="text-[10px] text-stone-400 flex flex-wrap justify-between gap-1">
                    <span>เพิ่มขีดจำกัดได้จากการอัป STR, เลเวล, จุติ และสกิลคู่หูแบกน้ำหนัก</span>
                    <span>50% หยุดรีเจน · 90% ห้ามโจมตี · 100% ห้ามรับของเพิ่ม</span>
                  </div>
                </div>

                {/* 10 Authentic Asura Equipment Slots */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {ALL_EQUIP_SLOTS.map((slot) => {
                    const eq = self.equipped[slot];
                    const def = eq ? getItemDef(eq.itemId) : null;
                    const label = EQUIP_SLOT_LABELS[slot];
                    const hasEnhance = Boolean(eq && ((eq.enhanceTier ?? 0) > 0 || (eq.enhanceStep ?? 0) > 0));
                    const isShieldBlocked = slot === 'shield' && holdingTwoHanded && !eq;
                    const isAmmoNeeded = slot === 'ammo' && reqAmmoKind && (!eq || eq.quantity <= 0 || def?.ammoKind !== reqAmmoKind);
                    return (
                      <div
                        key={slot}
                        className={`p-2 rounded bg-[#0e1119] border space-y-1 ${
                          isAmmoNeeded
                            ? 'border-red-500/70'
                            : isShieldBlocked
                              ? 'border-stone-800/70 opacity-75'
                              : 'border-stone-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 text-[10px] text-stone-400">
                          <span className="truncate">{label}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            {eq?.rebirthLevel ? (
                              <span className="text-amber-300 font-bold">★{eq.rebirthLevel}</span>
                            ) : null}
                            {eq && onUnequipItem && (
                              <button
                                type="button"
                                onClick={() => onUnequipItem(slot)}
                                className="px-1 py-0.2 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 text-[9px] cursor-pointer"
                              >
                                ถอด
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <AsuraItemIcon
                            itemId={eq?.itemId}
                            wikiId={def?.wikiId}
                            size={26}
                            alt={def?.name ?? label}
                            className="rounded border border-stone-700 bg-[#141824] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold text-amber-200 truncate">
                              {def
                                ? `${def.name}${eq && eq.plusLevel > 0 ? ` +${eq.plusLevel}` : ''}`
                                : isShieldBlocked
                                  ? 'มือสองถูกใช้ (อาวุธ 2 มือ)'
                                  : isAmmoNeeded && reqAmmoKind
                                    ? `ต้องใช้${AMMO_KIND_LABELS[reqAmmoKind]}`
                                    : 'ว่าง'}
                            </div>
                            {eq && slot === 'ammo' && (
                              <div className="text-[10px] font-mono-num text-sky-300 font-semibold">
                                คงเหลือ ×{eq.quantity} นัด
                              </div>
                            )}
                          </div>
                        </div>
                        {eq && (hasEnhance || eq.fusionOptions?.length || eq.socketedGem) && (
                          <div className="flex flex-wrap gap-1 text-[9px]">
                            {hasEnhance && (
                              <span className="px-1 rounded bg-sky-950 text-sky-300 border border-sky-700/60">
                                {eq.enhanceTier ?? 0}.{eq.enhanceStep ?? 0}
                              </span>
                            )}
                            {eq.fusionOptions && eq.fusionOptions.length > 0 && (
                              <span className="px-1 rounded bg-violet-950 text-violet-300 border border-violet-700/60">
                                ฟิว {eq.fusionOptions.length}
                              </span>
                            )}
                            {eq.socketedGem && (
                              <span className="px-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/60">
                                R{eq.socketedGem.rank}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Quick Combat Summary */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded bg-[#0e1119] border border-stone-800 text-[11px] font-mono-num text-stone-300">
                  <span>ATK <strong className="text-amber-200">{derived.atk}</strong></span>
                  <span>MATK <strong className="text-violet-300">{derived.matk}</strong></span>
                  <span>DEF <strong className="text-emerald-300">{derived.def}</strong></span>
                  <span>บล็อกโล่ <strong className="text-sky-300">{derived.blockChancePct ?? 0}%</strong></span>
                  <span>ความเร็ว <strong className="text-stone-100">{Math.round(derived.moveSpeed * weightStatus.speedMult)}</strong></span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-stone-300">
                    <span>ไอเทมในกระเป๋า ({self.inventory.length}/80 ช่อง)</span>
                    <span className="font-mono-num text-amber-300 font-bold">{self.gold.toLocaleString()} G</span>
                  </div>
                  {self.inventory.length === 0 ? (
                    <p className="text-xs text-stone-500 text-center py-6">กระเป๋ายังว่างเปล่า</p>
                  ) : (
                    self.inventory.map((inv) => {
                      const def = getItemDef(inv.itemId);
                      if (!def) return null;
                      const wrappedDef = inv.wrappedItem ? getItemDef(inv.wrappedItem.itemId) : null;
                      const curRebirth = self.rebirthCount ?? 0;
                      const equipAllowed = def.equipSlot ? canEquipItemForJob(def, self.classId, curRebirth, self.level) : false;
                      const needsRebirth = Boolean(def.requiredRebirth && curRebirth < def.requiredRebirth);
                      const needsLevel = Boolean(def.minLevel && self.level < def.minLevel);
                      const stackWeight = Number((getItemUnitWeight(def.id) * Math.max(1, inv.quantity)).toFixed(1));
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
                              <div className="text-xs font-semibold text-stone-100 flex flex-wrap items-center gap-1.5">
                                <span>
                                  {inv.wrappedItem && wrappedDef
                                    ? `กล่องของขวัญ (${wrappedDef.name}${inv.wrappedItem.plusLevel > 0 ? ` +${inv.wrappedItem.plusLevel}` : ''})`
                                    : `${def.name}${inv.plusLevel > 0 ? ` +${inv.plusLevel}` : ''}${inv.quantity > 1 ? ` (x${inv.quantity})` : ''}`}
                                </span>
                                {def.isTwoHanded && (
                                  <span className="px-1 py-0.2 rounded bg-stone-800 text-amber-300 text-[9px] border border-stone-700">
                                    2 มือ
                                  </span>
                                )}
                                {def.equipSlot && (
                                  <span className="px-1 py-0.2 rounded bg-stone-900 text-stone-400 text-[9px]">
                                    {EQUIP_SLOT_LABELS[def.equipSlot]}
                                  </span>
                                )}
                                <span className="text-[10px] font-mono-num text-stone-400">
                                  หนัก {stackWeight}
                                </span>
                              </div>
                              <div className="text-[11px] text-stone-400 truncate">
                                {inv.wrappedItem
                                  ? `ห่อโดย ${inv.wrappedItem.wrappedBy ?? 'นักผจญภัย'}${inv.wrappedItem.message ? ` · "${inv.wrappedItem.message}"` : ' · กดเปิดเพื่อรับไอเทมข้างใน'}`
                                  : def.description}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {(def.category === 'consumable' || def.category === 'scroll' || Boolean(inv.wrappedItem)) && (
                              <button
                                type="button"
                                onClick={() => onUseItem(inv.uid)}
                                className="px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs cursor-pointer"
                              >
                                {inv.wrappedItem ? 'เปิดกล่อง' : def.isAmmoPack ? 'แกะซอง' : 'ใช้'}
                              </button>
                            )}
                            {def.equipSlot === 'accessory' ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={!equipAllowed}
                                  title={equipAllowed ? 'สวมใส่ช่องเครื่องประดับ 1' : needsRebirth ? `ต้องจุติ ${def.requiredRebirth}` : needsLevel ? `ต้อง Lv.${def.minLevel}` : `อาชีพ ${cls.name} ใส่ไม่ได้`}
                                  onClick={() => onEquipItem(inv.uid, 'accessory')}
                                  className="px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                                >
                                  {equipAllowed ? 'ใส่ 1' : needsRebirth ? `จุติ ${def.requiredRebirth}` : needsLevel ? `Lv.${def.minLevel}` : 'ต่างสาย'}
                                </button>
                                {equipAllowed && (
                                  <button
                                    type="button"
                                    title="สวมใส่ช่องเครื่องประดับ 2"
                                    onClick={() => onEquipItem(inv.uid, 'accessory2')}
                                    className="px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs cursor-pointer"
                                  >
                                    ใส่ 2
                                  </button>
                                )}
                              </div>
                            ) : def.equipSlot ? (
                              <button
                                type="button"
                                disabled={!equipAllowed}
                                title={
                                  equipAllowed
                                    ? 'สวมใส่อุปกรณ์นี้'
                                    : needsRebirth
                                      ? `ต้องจุติตัวละครอย่างน้อยรอบที่ ${def.requiredRebirth}`
                                      : needsLevel
                                        ? `ต้องมีเลเวลอย่างน้อย Lv.${def.minLevel}`
                                        : `อาชีพ ${cls.name} ไม่สามารถสวมใส่อุปกรณ์ชิ้นนี้`
                                }
                                onClick={() => onEquipItem(inv.uid)}
                                className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                              >
                                {equipAllowed
                                  ? def.equipSlot === 'ammo'
                                    ? 'บรรจุ'
                                    : 'สวมใส่'
                                  : needsRebirth
                                    ? `จุติ ${def.requiredRebirth}`
                                    : needsLevel
                                      ? `Lv.${def.minLevel}`
                                      : 'ต่างสาย'}
                              </button>
                            ) : null}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </>
            );
          })()}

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
