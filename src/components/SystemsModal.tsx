import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Gem,
  Hammer,
  HeartHandshake,
  Lock,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star,
  Swords,
  Unlock,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import {
  ASURA_EXCHANGE_OFFERS,
  CHARACTER_REBIRTH_BONUS_PER_ROUND,
  CHARACTER_REBIRTH_EXP_PENALTY_PCT,
  CHARACTER_REBIRTH_MAX,
  CHARACTER_REBIRTH_TIERS,
  DEBIUM_COLOR_STONES,
  ENHANCE_TIER_RULES,
  GEM_MODIFY_COSTS,
  MODIFY_CHANCE_SCROLLS,
  MODIFY_PROTECT_ITEMS,
  MOUNT_EVOLUTION_TIERS,
  REBIRTH_OFFERINGS,
  REBIRTH_QUIZ_QUESTIONS,
  REBIRTH_RACE_SEALS,
  REBIRTH_TABLET_RULES,
  SOUL_GEM_OPTIONS,
} from '../shared/asuraSystemsData';
import {
  ASURA_PETS,
  ASURA_PET_SKILLS,
  ASURA_RENTAL_PETS,
  PET_SKILL_UNLOCK_LEVELS,
  getPetSkillDef,
} from '../shared/petsData';
import { JOBS, JOB_ORDER, MONSTERS } from '../shared/gameData';
import {
  type AsuraSimConfig,
  type AsuraSimResult,
  type AsuraSystemAuditReport,
  buildSimConfigFromPlayer,
  runAsuraSystemAudit,
  simulateCombatEncounter,
} from '../shared/asuraSimulator';
import {
  ELEMENT_OPTIONS,
  EQUIP_SLOT_LABELS,
  getBuffProfileLabel,
  getCharacterRebirthCheck,
  getDebiumAmberCount,
  getDebiumRankName,
  getDebiumUpgradeCost,
  getItemDef,
  getJobActiveSkills,
  getPetBonusSummary,
  getPowderForSnackItemId,
  getUpgradeSuccessRate,
  petExpRequired,
  UPGRADEABLE_EQUIP_SLOTS,
} from '../shared/rules';
import { toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';
import { getFashionItem } from '../shared/fashionData';
import {
  MARVEL_BLESSINGS,
  REBIRTH_SHADOW_QUIZ,
  type ResolvedNpcDialogue,
} from '../shared/npcCatalog';
import type {
  BuffProfileId,
  ClientMessage,
  DebiumColorId,
  EquipSlot,
  GemSlotType,
  JobId,
  MapId,
  PlayerState,
  StatKey,
  WeaponElement,
} from '../shared/types';
import { AsuraItemIcon, AsuraSkillIcon } from './AsuraItemIcon';
import type { HudModalId } from './GameHUD';
import { MountSpriteThumb } from './MountSpriteThumb';

export type SystemsTab =
  | 'refine'
  | 'enhance'
  | 'fusion'
  | 'rebirth'
  | 'char_rebirth'
  | 'gems'
  | 'reset'
  | 'pets'
  | 'mounts'
  | 'exchange'
  | 'archives'
  | 'simulator';

export interface SystemsNpcContext {
  npcId?: string;
  name: string;
  badgeLabel: string;
  serviceSummary: string;
  exchangeGroup?: 'parvel' | 'marvel' | 'pet' | 'gem' | 'debium' | 'rebirth' | 'gear' | 'all';
  dialogue?: ResolvedNpcDialogue;
}

interface SystemsModalProps {
  self: PlayerState;
  initialTab?: SystemsTab;
  npcContext?: SystemsNpcContext | null;
  onClose: () => void;
  onOpenModal?: (modal: HudModalId) => void;
  onWarpMap?: (mapId: MapId) => void;
  onNpcAction?: (
    npcId: string,
    action: Extract<ClientMessage, { type: 'npc_action' }>['action'],
    param?: string,
    message?: string,
  ) => void;
  onCharacterRebirth?: (mode: 'quest' | 'billa', quizPassed: boolean) => void;
  onUpgradeSlot?: (payload: {
    slot: EquipSlot;
    useAmber?: boolean;
    debiumItemId?: string;
    chanceItemId?: string;
    protectItemId?: string;
  }) => void;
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
}

const SLOT_LABELS = EQUIP_SLOT_LABELS;

export const SystemsModal: React.FC<SystemsModalProps> = ({
  self,
  initialTab = 'refine',
  npcContext = null,
  onClose,
  onOpenModal,
  onWarpMap,
  onNpcAction,
  onCharacterRebirth,
  onUpgradeSlot,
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
}) => {
  const initialExchangeCat =
    npcContext?.exchangeGroup === 'pet'
      ? 'pet'
      : npcContext?.exchangeGroup === 'rebirth'
        ? 'mount'
        : npcContext?.exchangeGroup === 'gear'
          ? 'gear'
          : npcContext?.exchangeGroup === 'gem' || npcContext?.exchangeGroup === 'debium'
            ? 'upgrade'
            : 'all';
  const [tab, setTab] = useState<SystemsTab>(initialTab);
  const [selectedSlot, setSelectedSlot] = useState<EquipSlot>('weapon');
  const [debiumId, setDebiumId] = useState<string>('stone_upgrade');
  const [chanceId, setChanceId] = useState<string>('');
  const [protectId, setProtectId] = useState<string>('');
  const [lockedFusionIndices, setLockedFusionIndices] = useState<number[]>([]);
  const [fusionUseAmber, setFusionUseAmber] = useState<boolean>(false);
  const [selectedTabletId, setSelectedTabletId] = useState<string>('wiki_9994');
  const [gemTypePick, setGemTypePick] = useState<'attack' | 'defense' | 'support'>('attack');
  const [gemStatIdx, setGemStatIdx] = useState<number>(0);
  const [exchangeCat, setExchangeCat] = useState<string>(initialExchangeCat);
  const [rebirthMode, setRebirthMode] = useState<'quest' | 'billa'>('quest');
  const [quizSeed, setQuizSeed] = useState<number>(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizResult, setQuizResult] = useState<{ submitted: boolean; score: number; passed: boolean }>({
    submitted: false,
    score: 0,
    passed: false,
  });
  const [shadowAnswers, setShadowAnswers] = useState<Record<number, number>>({});
  const [shadowError, setShadowError] = useState<string | null>(null);
  const [npcBranchId, setNpcBranchId] = useState<string | null>(null);
  const [archiveSubTab, setArchiveSubTab] = useState<
    'dungeon' | 'event' | 'library' | 'pass' | 'story' | 'prof' | 'weapon' | 'guildicon'
  >('dungeon');
  const [guildIconPage, setGuildIconPage] = useState(0);
  const [dpackCatalog, setDpackCatalog] = useState<{
    counts: Record<string, number>;
    dungeons: Array<{ name: string; title: string; frameCount: number; width: number; height: number }>;
    events: Array<{ name: string; title: string; frameCount: number; width: number; height: number }>;
    libraries: Array<{ name: string; title: string; frameCount: number; width: number; height: number }>;
    passes: Array<{ name: string; title: string; frameCount: number; width: number; height: number }>;
    stories: Array<{ name: string; title: string; frameCount: number; width: number; height: number }>;
    professions: Array<{ name: string; title: string; frameCount: number; width: number; height: number }>;
    weapons: Array<{ name: string; title: string; frameCount: number; width: number; height: number }>;
  } | null>(null);

  const [simConfig, setSimConfig] = useState<AsuraSimConfig>(() => buildSimConfigFromPlayer(self));
  const [simResult, setSimResult] = useState<AsuraSimResult | null>(() =>
    simulateCombatEncounter(buildSimConfigFromPlayer(self)),
  );
  const [auditReport, setAuditReport] = useState<AsuraSystemAuditReport | null>(null);
  const [simMonsterFilter, setSimMonsterFilter] = useState<string>('');

  const simMonsterOptions = useMemo(() => {
    const q = simMonsterFilter.trim().toLowerCase();
    const list = Object.values(MONSTERS);
    const filtered = q
      ? list.filter((m) => m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q) || (m.element ?? '').toLowerCase().includes(q))
      : list;
    return filtered.sort((a, b) => Number(Boolean(b.isBoss)) - Number(Boolean(a.isBoss)) || a.level - b.level).slice(0, 120);
  }, [simMonsterFilter]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (tab !== 'archives' || dpackCatalog) return;
    void fetch('/api/asura-pack/catalog')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.counts) setDpackCatalog(data);
      })
      .catch(() => {});
  }, [dpackCatalog, tab]);

  useEffect(() => {
    setLockedFusionIndices([]);
  }, [selectedSlot]);

  const quizQuestions = useMemo(() => {
    const out = [];
    const total = REBIRTH_QUIZ_QUESTIONS.length;
    for (let i = 0; i < Math.min(5, total); i += 1) {
      out.push(REBIRTH_QUIZ_QUESTIONS[(quizSeed + i) % total]);
    }
    return out;
  }, [quizSeed]);

  const invCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const it of self.inventory) {
      m.set(it.itemId, (m.get(it.itemId) ?? 0) + it.quantity);
    }
    return m;
  }, [self.inventory]);

  const countOf = (itemId: string) => invCounts.get(itemId) ?? 0;
  const countDebium = (stoneItemId: string) =>
    stoneItemId === 'stone_upgrade' || stoneItemId === 'wiki_10214'
      ? countOf('stone_upgrade') + countOf('wiki_10214')
      : countOf(stoneItemId);

  const activeEquip = self.equipped[selectedSlot];
  const activeEquipDef = activeEquip ? getItemDef(activeEquip.itemId) : null;

  const tabs: Array<{ id: SystemsTab; label: string; icon: React.ReactNode }> = [
    { id: 'refine', label: 'ตีบวกดีเบียม', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'enhance', label: 'ยกระดับ', icon: <Hammer className="w-3.5 h-3.5" /> },
    { id: 'fusion', label: 'ฟิวชัน', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'rebirth', label: 'จุติอุปกรณ์', icon: <Star className="w-3.5 h-3.5" /> },
    { id: 'char_rebirth', label: 'จุติตัวละคร', icon: <Crown className="w-3.5 h-3.5" /> },
    { id: 'gems', label: 'มณีวิญญาณ', icon: <Gem className="w-3.5 h-3.5" /> },
    { id: 'reset', label: 'ลบล้าง', icon: <RotateCcw className="w-3.5 h-3.5" /> },
    { id: 'pets', label: 'คู่หู (ผอบ)', icon: <HeartHandshake className="w-3.5 h-3.5" /> },
    { id: 'mounts', label: 'สัตว์ขี่', icon: <Swords className="w-3.5 h-3.5" /> },
    { id: 'exchange', label: 'แลกของ', icon: <ArrowRightLeft className="w-3.5 h-3.5" /> },
    { id: 'archives', label: 'คลังข้อมูล & กิจกรรม', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'simulator', label: 'ห้องจำลอง Asura', icon: <Activity className="w-3.5 h-3.5" /> },
  ];

  const slotSelector = (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {UPGRADEABLE_EQUIP_SLOTS.map((slot) => {
        const eq = self.equipped[slot];
        const def = eq ? getItemDef(eq.itemId) : null;
        const selected = selectedSlot === slot;
        const colorDef = eq?.debiumColor ? DEBIUM_COLOR_STONES.find((d) => d.colorId === eq.debiumColor) : null;
        return (
          <button
            key={slot}
            type="button"
            onClick={() => setSelectedSlot(slot)}
            className={`text-left p-2.5 rounded-md border cursor-pointer transition-colors ${
              selected ? 'bg-amber-950/40 border-amber-400' : 'bg-[#0e1119] border-stone-800 hover:border-stone-600'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] text-stone-400">
              <span>{SLOT_LABELS[slot]}</span>
              {colorDef && (
                <span className="inline-flex items-center gap-1 text-[10px]" style={{ color: colorDef.hex }}>
                  <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: colorDef.hex }} />
                  {colorDef.colorId}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1 min-w-0">
              <AsuraItemIcon
                itemId={eq?.itemId}
                wikiId={def?.wikiId}
                size={28}
                alt={def?.name ?? SLOT_LABELS[slot]}
                className="rounded border border-stone-700 bg-[#141824]"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-200 truncate">
                  {def ? `${def.name}${eq && eq.plusLevel > 0 ? ` +${eq.plusLevel}` : ''}` : 'ยังไม่ได้สวมใส่'}
                </div>
                {eq && (
                  <div className="text-[10px] font-mono-num text-stone-400">
                    ระดับ {eq.enhanceTier ?? 0}.{eq.enhanceStep ?? 0} · จุติ ★{eq.rebirthLevel ?? 0}
                  </div>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ระบบพัฒนาตัวละครและอุปกรณ์อสุรา"
        className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-[#151924] border border-[#a17c42] rounded-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#1d212f] border-b border-stone-700">
          <div>
            <h2 className="text-base font-bold text-amber-200 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-fuchsia-400" />
              {npcContext
                ? `${npcContext.name} · ${npcContext.badgeLabel}`
                : 'ระบบพัฒนาอุปกรณ์ คู่หู สัตว์ขี่ และแลกของ (Asura Systems)'}
            </h2>
            <p className="text-xs text-stone-300">
              {npcContext
                ? npcContext.serviceSummary
                : 'เสริมพลังจริงทุกช่องสวมใส่ · ปลุกพลังคู่หู 21 ชนิด · พัฒนาร่างสัตว์ขี่ · แลกไอเทมระดับสูง'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono-num font-bold text-amber-300">
              ทอง: {self.gold.toLocaleString()} G
            </span>
            <button
              type="button"
              aria-label="ปิดหน้าต่าง"
              onClick={onClose}
              className="p-1.5 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#121621] border-b border-stone-800 flex flex-wrap gap-1.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'bg-fuchsia-500 border-fuchsia-300 text-stone-950'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto rpg-scroll p-4 sm:p-5 space-y-4">
          {npcContext?.dialogue && (() => {
            const dlg = npcContext.dialogue;
            const activeBranch =
              (npcBranchId ? dlg.branches.find((b) => b.id === npcBranchId) : null) ??
              dlg.branches[0] ??
              null;
            return (
              <div className="p-3.5 rounded-md bg-[#0e1119] border border-stone-700/80 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-200">{dlg.archetypeTag} · {dlg.faction}</span>
                  <span className="text-[11px] italic text-amber-300/90">{dlg.signatureQuote}</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">{dlg.greeting}</p>
                <p className="text-[11px] text-stone-400 leading-relaxed">{dlg.roleplayBio}</p>
                {dlg.branches.length > 0 && (
                  <div className="space-y-2 pt-1 border-t border-stone-800/90">
                    <div className="flex flex-wrap gap-1.5">
                      {dlg.branches.map((br) => (
                        <button
                          key={br.id}
                          type="button"
                          onClick={() => setNpcBranchId(br.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                            activeBranch?.id === br.id
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-[#141926] border-stone-700 text-stone-300 hover:border-stone-500'
                          }`}
                        >
                          {br.label}
                        </button>
                      ))}
                    </div>
                    {activeBranch && (
                      <div className="p-2.5 rounded bg-[#141926] border border-stone-800 space-y-1">
                        {activeBranch.lines.map((ln, idx) => (
                          <p key={idx} className="text-xs text-stone-200 leading-relaxed">
                            {ln}
                          </p>
                        ))}
                        {activeBranch.tip && (
                          <p className="text-[11px] text-emerald-300 pt-1">คำแนะนำ: {activeBranch.tip}</p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 0. REFINE (ดีเบียม +N และสีออร่า + ใบเพิ่มโอกาส + ใบประกัน) */}
          {tab === 'refine' && (
            <div className="space-y-4">
              {slotSelector}
              {activeEquip && activeEquipDef ? (() => {
                const plus = activeEquip.plusLevel ?? 0;
                const isMax = plus >= 16;
                const cost = getDebiumUpgradeCost(plus);
                const baseRate = Math.round(getUpgradeSuccessRate(plus) * 100);
                const selectedStone = DEBIUM_COLOR_STONES.find((s) => s.itemId === debiumId) ?? DEBIUM_COLOR_STONES[0];
                const stoneOwned = countDebium(selectedStone.itemId);
                const chanceDef = chanceId ? MODIFY_CHANCE_SCROLLS.find((c) => c.itemId === chanceId) : undefined;
                const chanceOwned = chanceDef ? countOf(chanceDef.itemId) : 0;
                const protectDef = protectId ? MODIFY_PROTECT_ITEMS.find((p) => p.itemId === protectId) : undefined;
                const protectNeed = protectDef ? (protectDef.usesTierAmberCount ? getDebiumAmberCount(plus) : 1) : 0;
                const protectOwned = protectDef ? countOf(protectDef.itemId) : 0;
                const totalRate = Math.min(100, baseRate + (chanceDef?.bonusPct ?? 0));
                const currentRank = plus > 0 ? getDebiumRankName(plus) : 'ธรรมดา';
                const canRedye =
                  isMax &&
                  selectedStone.colorId !== activeEquip.debiumColor &&
                  stoneOwned >= 1 &&
                  self.gold >= 100 &&
                  Boolean(onUpgradeSlot);
                const canRefine =
                  !isMax &&
                  stoneOwned >= cost.stones &&
                  self.gold >= cost.gold &&
                  (!chanceDef || chanceOwned >= 1) &&
                  (!protectDef || protectNeed <= 0 || protectOwned >= protectNeed) &&
                  Boolean(onUpgradeSlot);

                return (
                  <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AsuraItemIcon
                          itemId={activeEquip.itemId}
                          wikiId={activeEquipDef.wikiId}
                          size={34}
                          alt={activeEquipDef.name}
                          className="rounded border border-amber-500/40 bg-[#141824]"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-amber-200 truncate">
                            {activeEquipDef.name}{' '}
                            <span className="text-orange-300">
                              +{plus} ({currentRank})
                            </span>
                          </div>
                          <div className="text-xs text-stone-300">
                            {isMax
                              ? 'ตีบวกครบ +16 เทพแล้ว — สามารถย้อมสีออร่าอาวุธใหม่ได้ด้วยดีเบียม ×1 + 100 G'
                              : `อัปเกรดสู่ +${plus + 1} (${cost.rank}) · อัตราสำเร็จพื้นฐาน ${baseRate}%${
                                  chanceDef ? ` + โบนัส ${chanceDef.bonusPct}% = ${totalRate}%` : ''
                                }`}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-emerald-300">
                        {isMax ? 'ย้อมสีออร่า 100%' : `โอกาสสำเร็จรวม ${totalRate}%`}
                      </span>
                    </div>

                    {/* Stone color picker */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-stone-200">1. เลือกหินดีเบียม (กำหนดสีออร่าอาวุธ)</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {DEBIUM_COLOR_STONES.map((stone) => {
                          const owned = countDebium(stone.itemId);
                          const isSelected = selectedStone.itemId === stone.itemId;
                          return (
                            <button
                              key={stone.colorId}
                              type="button"
                              onClick={() => setDebiumId(stone.itemId)}
                              className={`text-left p-2 rounded border text-xs cursor-pointer transition-colors ${
                                isSelected ? 'bg-amber-950/40 border-amber-400' : 'bg-[#141926] border-stone-800 hover:border-stone-600'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 font-bold text-stone-100 truncate">
                                <AsuraItemIcon
                                  itemId={stone.itemId}
                                  wikiId={stone.altWikiId}
                                  size={22}
                                  colorHint={stone.hex}
                                  alt={stone.name}
                                />
                                <span className="truncate">{stone.name.replace('ดีเบียม', '')}</span>
                              </div>
                              <div className="text-[10px] text-amber-200/85 mt-1 leading-snug">
                                {stone.statSummary}
                              </div>
                              <div className={`text-[10px] font-mono-num mt-0.5 ${owned > 0 ? 'text-emerald-300' : 'text-stone-500'}`}>
                                มี {owned} ก้อน
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {!isMax && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Chance scroll picker */}
                        <div className="p-3 rounded bg-[#141926] border border-stone-800 space-y-2">
                          <div className="text-xs font-bold text-sky-200">2. ใบเพิ่มโอกาส (ไม่บังคับ)</div>
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => setChanceId('')}
                              className={`w-full text-left px-2.5 py-1.5 rounded border text-[11px] cursor-pointer ${
                                chanceId === '' ? 'bg-sky-950/45 border-sky-400 text-white font-bold' : 'bg-[#0e1119] border-stone-800 text-stone-300'
                              }`}
                            >
                              ไม่ใช้ใบเพิ่มโอกาส
                            </button>
                            {MODIFY_CHANCE_SCROLLS.map((sc) => {
                              const owned = countOf(sc.itemId);
                              return (
                                <button
                                  key={sc.itemId}
                                  type="button"
                                  onClick={() => setChanceId(sc.itemId)}
                                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border text-[11px] cursor-pointer ${
                                    chanceId === sc.itemId
                                      ? 'bg-sky-950/45 border-sky-400 text-white font-bold'
                                      : 'bg-[#0e1119] border-stone-800 text-stone-300'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                                    <AsuraItemIcon itemId={sc.itemId} size={20} alt={sc.name} />
                                    <span className="truncate">{sc.name} (+{sc.bonusPct}%)</span>
                                  </span>
                                  <span className={`font-mono-num shrink-0 ${owned > 0 ? 'text-emerald-300' : 'text-stone-500'}`}>×{owned}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Protect item picker */}
                        <div className="p-3 rounded bg-[#141926] border border-stone-800 space-y-2">
                          <div className="text-xs font-bold text-amber-200">3. ประกันไม่ลดระดับ (ไม่บังคับ)</div>
                          <div className="space-y-1">
                            <button
                              type="button"
                              onClick={() => setProtectId('')}
                              className={`w-full text-left px-2.5 py-1.5 rounded border text-[11px] cursor-pointer ${
                                protectId === '' ? 'bg-amber-950/45 border-amber-400 text-white font-bold' : 'bg-[#0e1119] border-stone-800 text-stone-300'
                              }`}
                            >
                              ไม่ใช้ตัวประกัน (พลาดลด 1 ขั้น)
                            </button>
                            {MODIFY_PROTECT_ITEMS.map((pr) => {
                              const owned = countOf(pr.itemId);
                              const need = pr.usesTierAmberCount ? getDebiumAmberCount(plus) : 1;
                              return (
                                <button
                                  key={pr.itemId}
                                  type="button"
                                  onClick={() => setProtectId(pr.itemId)}
                                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded border text-[11px] cursor-pointer ${
                                    protectId === pr.itemId
                                      ? 'bg-amber-950/45 border-amber-400 text-white font-bold'
                                      : 'bg-[#0e1119] border-stone-800 text-stone-300'
                                  }`}
                                >
                                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                                    <AsuraItemIcon itemId={pr.itemId} size={20} alt={pr.name} />
                                    <span className="truncate">{pr.name} ({pr.saveRatePct}%)</span>
                                  </span>
                                  <span className={`font-mono-num shrink-0 ${owned >= need ? 'text-emerald-300' : 'text-rose-400'}`}>
                                    {owned}/{need}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div className="text-xs font-mono-num text-stone-300">
                        {isMax ? (
                          <span>
                            ต้องใช้: {selectedStone.name} ({stoneOwned}/1) · 100 G
                          </span>
                        ) : (
                          <span>
                            ต้องใช้: {selectedStone.name} ({stoneOwned}/{cost.stones}) · {cost.gold} G
                            {protectDef && protectNeed > 0 ? ` · ${protectDef.name} (${protectOwned}/${protectNeed})` : ''}
                          </span>
                        )}
                      </div>
                      {isMax ? (
                        <button
                          type="button"
                          disabled={!canRedye}
                          onClick={() => onUpgradeSlot?.({ slot: selectedSlot, debiumItemId: selectedStone.itemId })}
                          className="px-5 py-2 rounded-md bg-pink-500 hover:bg-pink-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          {selectedStone.colorId === activeEquip.debiumColor ? 'กำลังใช้สีนี้อยู่แล้ว' : 'ย้อมสีออร่า +16'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canRefine}
                          onClick={() =>
                            onUpgradeSlot?.({
                              slot: selectedSlot,
                              debiumItemId: selectedStone.itemId,
                              chanceItemId: chanceId || undefined,
                              protectItemId: protectId || undefined,
                            })
                          }
                          className="px-5 py-2 rounded-md bg-orange-500 hover:bg-orange-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          ตีบวกดีเบียม +{plus + 1} ({totalRate}%)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })() : (
                <p className="text-xs text-stone-400 text-center py-6">กรุณาเลือกช่องที่สวมใส่อุปกรณ์แล้ว</p>
              )}
            </div>
          )}

          {/* 1. ENHANCE */}
          {tab === 'enhance' && (
            <div className="space-y-4">
              {slotSelector}
              {activeEquip && activeEquipDef ? (() => {
                const tier = Math.max(0, Math.min(4, activeEquip.enhanceTier ?? 0));
                const step = Math.max(0, Math.min(9, activeEquip.enhanceStep ?? 0));
                const rule = ENHANCE_TIER_RULES[tier];
                const isMax = tier >= 4 && step >= 9;
                const isPromote = step >= 9;
                const matId = isPromote ? rule.promoteMaterialId : rule.stepMaterialId;
                const matQty = isPromote ? rule.promoteMaterialQty : rule.stepMaterialQty;
                const fee = isPromote ? rule.promoteFee : rule.stepFee;
                const rate = isPromote ? rule.promoteRatePct : rule.stepRatePct;
                const matName = getItemDef(matId)?.name ?? matId;
                const owned = countOf(matId);
                const canDo = !isMax && owned >= matQty && self.gold >= fee;

                return (
                  <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AsuraItemIcon
                          itemId={activeEquip.itemId}
                          wikiId={activeEquipDef.wikiId}
                          size={34}
                          alt={activeEquipDef.name}
                          className="rounded border border-amber-500/40 bg-[#141824]"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-amber-200 truncate">{activeEquipDef.name}</div>
                          <div className="text-xs text-stone-300">
                            {rule.label} · ขั้น {step}/9 (เพิ่ม +{tier * 30 + step * 3} พลัง)
                          </div>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-emerald-300">
                        อัตราสำเร็จ {rate}%
                      </span>
                    </div>
                    <div className="text-xs font-mono-num text-stone-300 flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <AsuraItemIcon itemId={matId} size={22} alt={matName} />
                        วัตถุดิบ: <strong className={owned >= matQty ? 'text-emerald-300' : 'text-rose-400'}>{matName} ({owned}/{matQty})</strong>
                      </span>
                      <span>ค่าบริการ: <strong className="text-amber-300">{fee} G</strong></span>
                    </div>
                    <button
                      type="button"
                      disabled={!canDo}
                      onClick={() => onEnhanceSlot(selectedSlot)}
                      className="px-5 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      {isMax ? 'ยกระดับถึงขั้นสูงสุดแล้ว' : isPromote ? `เลื่อนระดับ ${tier} → ${tier + 1}` : `ยกระดับขั้น ${step} → ${step + 1}`}
                    </button>
                  </div>
                );
              })() : (
                <p className="text-xs text-stone-400 text-center py-6">กรุณาเลือกช่องที่สวมใส่อุปกรณ์แล้ว</p>
              )}
            </div>
          )}

          {/* 2. FUSION (5 โหมดเต็ม: ฟิวชัน / ปรับพลัง+ล็อก / เสริมค่า / ถอดสกัด / ประทับพลัง) */}
          {tab === 'fusion' && (
            <div className="space-y-4">
              {slotSelector}
              {activeEquip && activeEquipDef ? (() => {
                const opts = activeEquip.fusionOptions ?? [];
                const etherOnly = countOf('wiki_2456');
                const fusionSpirit = countOf('wiki_10996');
                const etherCount = etherOnly + fusionSpirit;
                const platCount = countOf('wiki_10940');
                const keepCount = countOf('wiki_10991') + countOf('amber_insurance');
                const amberCount = countOf('amber_insurance');
                const validLocked = lockedFusionIndices.filter((i) => i >= 0 && i < opts.length);
                const lockCost = validLocked.length;
                const storedFusion = self.extractedFusionOptions ?? [];

                const canFuse = etherCount >= 1 && self.gold >= 200;
                const canChange =
                  opts.length > 0 &&
                  validLocked.length < opts.length &&
                  etherCount >= 1 &&
                  keepCount >= lockCost &&
                  self.gold >= 200;
                const canValue =
                  opts.length > 0 &&
                  platCount >= 1 &&
                  (!fusionUseAmber || amberCount >= 1) &&
                  self.gold >= 300;
                const canExtract = opts.length > 0 && fusionSpirit >= opts.length && self.gold >= 250;
                const canImprint = storedFusion.length > 0 && etherOnly >= 1 && self.gold >= 250;

                return (
                  <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AsuraItemIcon
                          itemId={activeEquip.itemId}
                          wikiId={activeEquipDef.wikiId}
                          size={34}
                          alt={activeEquipDef.name}
                          className="rounded border border-amber-500/40 bg-[#141824]"
                        />
                        <div className="text-sm font-bold text-amber-200 truncate">{activeEquipDef.name} — ระบบฟิวชันเต็มรูปแบบ</div>
                      </div>
                      <div className="text-[11px] font-mono-num text-sky-300 flex flex-wrap items-center gap-3">
                        <span className="inline-flex items-center gap-1"><AsuraItemIcon itemId="wiki_2456" size={18} />อีเทอร์: {etherOnly}</span>
                        <span className="inline-flex items-center gap-1"><AsuraItemIcon itemId="wiki_10996" size={18} />วิญญาณฟิวชัน: {fusionSpirit}</span>
                        <span className="inline-flex items-center gap-1"><AsuraItemIcon itemId="wiki_10940" size={18} />ดีเบียมทองคำขาว: {platCount}</span>
                        <span className="inline-flex items-center gap-1"><AsuraItemIcon itemId="wiki_10991" size={18} />คงรูป/อำพัน: {keepCount}</span>
                      </div>
                    </div>

                    {opts.length > 0 ? (
                      <div className="space-y-2">
                        <div className="text-[11px] text-stone-400">
                          คลิกที่แถวเพื่อล็อกคุณสมบัติไว้เมื่อกดปรับพลัง (ล็อกแถวละ 1 วิญญาณคงรูปหรืออำพันลึกลับ)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {opts.map((opt, idx) => {
                            const isLocked = validLocked.includes(idx);
                            return (
                              <button
                                key={idx}
                                type="button"
                                onClick={() =>
                                  setLockedFusionIndices((prev) =>
                                    prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx],
                                  )
                                }
                                className={`text-left p-2.5 rounded border text-xs cursor-pointer transition-colors ${
                                  isLocked
                                    ? 'bg-amber-950/35 border-amber-400'
                                    : 'bg-[#141926] border-sky-700/50 hover:border-sky-500'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1 text-stone-300">
                                  <span>{opt.label}</span>
                                  {isLocked ? (
                                    <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                  ) : (
                                    <Unlock className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                                  )}
                                </div>
                                <div className="font-mono-num font-bold text-sky-300 mt-0.5">+{opt.value}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-stone-400">ยังไม่มีออปชันฟิวชัน · กดฟิวชันเพื่อสุ่มออปชันโบนัส 2–3 แถว</p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={!canFuse}
                        onClick={() => onFuseSlot({ slot: selectedSlot, action: 'fuse' })}
                        className="px-4 py-2 rounded-md bg-sky-500 hover:bg-sky-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer text-left"
                      >
                        1. สุ่มฟิวชันใหม่ (อีเทอร์/วิญญาณ ×1 + 200G)
                      </button>

                      <button
                        type="button"
                        disabled={!canChange}
                        onClick={() =>
                          onFuseSlot({ slot: selectedSlot, action: 'change', lockedIndices: validLocked })
                        }
                        className="px-4 py-2 rounded-md bg-indigo-500 hover:bg-indigo-400 disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs cursor-pointer text-left"
                      >
                        2. ปรับพลังแถวที่ไม่ล็อก (ล็อก {lockCost} แถว · คงรูป×{lockCost} + 200G)
                      </button>

                      <div className="p-2.5 rounded-md bg-[#141926] border border-stone-800 space-y-2">
                        <label className="flex items-center gap-2 text-[11px] text-amber-200 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={fusionUseAmber}
                            onChange={(e) => setFusionUseAmber(e.target.checked)}
                            className="accent-amber-500"
                          />
                          ใช้อำพันลึกลับ ×1 ประกันพลังฟิวชันไม่หายเมื่อพลาด (มี {amberCount})
                        </label>
                        <button
                          type="button"
                          disabled={!canValue}
                          onClick={() =>
                            onFuseSlot({ slot: selectedSlot, action: 'value', useAmber: fusionUseAmber })
                          }
                          className="w-full px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          3. เสริมค่าพลังฟิวชัน (ดีเบียมทองคำขาว ×1 + 300G)
                        </button>
                      </div>

                      <div className="p-2.5 rounded-md bg-[#141926] border border-stone-800 space-y-2">
                        <button
                          type="button"
                          disabled={!canExtract}
                          onClick={() => onFuseSlot({ slot: selectedSlot, action: 'extract' })}
                          className="w-full px-3 py-1.5 rounded bg-fuchsia-500 hover:bg-fuchsia-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          4. ถอดสกัดวิญญาณฟิวชัน (วิญญาณฟิวชัน ×{Math.max(1, opts.length)} + 250G)
                        </button>
                        <button
                          type="button"
                          disabled={!canImprint}
                          onClick={() => onFuseSlot({ slot: selectedSlot, action: 'imprint' })}
                          className="w-full px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          5. ประทับพลังที่สกัดไว้ ({storedFusion.length > 0 ? `${storedFusion.length} แถว · อีเทอร์×1 + 250G` : 'ยังไม่มีพลังสกัด'})
                        </button>
                      </div>
                    </div>

                    {storedFusion.length > 0 && (
                      <div className="p-2.5 rounded bg-emerald-950/25 border border-emerald-700/60 text-xs text-emerald-200">
                        พลังที่ถอดสกัดเก็บไว้:{' '}
                        <span className="font-mono-num font-bold">
                          {storedFusion.map((o) => `${o.label}+${o.value}`).join(' · ')}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })() : (
                <p className="text-xs text-stone-400 text-center py-6">กรุณาเลือกช่องที่สวมใส่อุปกรณ์แล้ว</p>
              )}
            </div>
          )}

          {/* 3. REBIRTH */}
          {tab === 'rebirth' && (
            <div className="space-y-4">
              {slotSelector}
              {activeEquip && activeEquipDef ? (() => {
                const rb = Math.max(0, activeEquip.rebirthLevel ?? 0);
                const chosenTablet = REBIRTH_TABLET_RULES.find((t) => t.itemId === selectedTabletId) ?? REBIRTH_TABLET_RULES[0];
                const ratePct = rb >= 6 ? 0 : chosenTablet.ratesPct[rb] ?? 0;
                const canRb = rb < 6 && ratePct > 0 && countOf(chosenTablet.itemId) >= 1 && self.gold >= 300;

                return (
                  <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AsuraItemIcon
                          itemId={activeEquip.itemId}
                          wikiId={activeEquipDef.wikiId}
                          size={34}
                          alt={activeEquipDef.name}
                          className="rounded border border-amber-500/40 bg-[#141824]"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-amber-200 truncate">{activeEquipDef.name}</div>
                          <div className="text-xs text-stone-300">
                            ระดับจุติปัจจุบัน: <strong className="text-yellow-300">★ {rb}/6</strong> (+{rb * 15}% พลังพื้นฐานอุปกรณ์)
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono-num text-emerald-300 shrink-0">โอกาสสำเร็จ: {ratePct}%</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {REBIRTH_TABLET_RULES.map((tabRule) => {
                        const owned = countOf(tabRule.itemId);
                        const r = rb >= 6 ? 0 : tabRule.ratesPct[rb] ?? 0;
                        return (
                          <button
                            key={tabRule.itemId}
                            type="button"
                            onClick={() => setSelectedTabletId(tabRule.itemId)}
                            className={`text-left p-2.5 rounded border text-xs cursor-pointer flex items-center gap-2.5 ${
                              selectedTabletId === tabRule.itemId
                                ? 'bg-yellow-950/40 border-yellow-400'
                                : 'bg-[#141926] border-stone-800 hover:border-stone-600'
                            }`}
                          >
                            <AsuraItemIcon itemId={tabRule.itemId} size={28} alt={tabRule.name} />
                            <div className="min-w-0">
                              <div className="font-bold text-amber-100 truncate">{tabRule.name}</div>
                              <div className="font-mono-num text-[11px] text-stone-300 mt-0.5">
                                มี {owned} ชิ้น · โอกาส {r}%
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      disabled={!canRb}
                      onClick={() => onRebirthSlot(selectedSlot, chosenTablet.itemId)}
                      className="px-5 py-2 rounded-md bg-yellow-500 hover:bg-yellow-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      {rb >= 6 ? 'จุติถึงขั้นสูงสุด (6 ดาว)' : `จุติอุปกรณ์ด้วย ${chosenTablet.name} (300 G)`}
                    </button>
                  </div>
                );
              })() : (
                <p className="text-xs text-stone-400 text-center py-6">กรุณาเลือกช่องที่สวมใส่อุปกรณ์แล้ว</p>
              )}
            </div>
          )}

          {/* 3.5 CHARACTER REBIRTH */}
          {tab === 'char_rebirth' && (() => {
            const curRebirth = self.rebirthCount ?? 0;
            const bonusPoints = self.rebirthBonusPoints ?? curRebirth * CHARACTER_REBIRTH_BONUS_PER_ROUND;
            const isMax = curRebirth >= CHARACTER_REBIRTH_MAX;
            const nextRule = !isMax ? CHARACTER_REBIRTH_TIERS[curRebirth] : null;
            const check = getCharacterRebirthCheck(self, rebirthMode);
            const raceSeal = REBIRTH_RACE_SEALS[self.race];

            return (
              <div className="space-y-4">
                {/* Summary Banner */}
                <div
                  className={`p-4 rounded-md border space-y-2.5 ${
                    curRebirth >= 6
                      ? 'bg-gradient-to-r from-[#280e14] via-[#17121e] to-[#280e14] border-red-500/80'
                      : curRebirth > 0
                        ? 'bg-gradient-to-r from-[#0d1c2e] via-[#131826] to-[#0d1c2e] border-sky-500/75'
                        : 'bg-[#0e1119] border-amber-700/60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-amber-200 flex items-center gap-2">
                        <Crown className="w-4 h-4 text-sky-400" />
                        ระบบจุติตัวละคร (Rebirth) —{' '}
                        <span className={curRebirth >= 6 ? 'text-red-400' : 'text-sky-300'}>
                          จุติ ★ {curRebirth} / {CHARACTER_REBIRTH_MAX}
                        </span>
                      </div>
                      <p className="text-xs text-stone-300 mt-0.5">
                        ออร่าปัจจุบัน:{' '}
                        <strong className={curRebirth >= 6 ? 'text-red-400' : curRebirth > 0 ? 'text-sky-300' : 'text-stone-400'}>
                          {curRebirth >= 6
                            ? 'ประจุไฟฟ้าสีแดงเพลิง (ขั้นสูงสุด)'
                            : curRebirth > 0
                              ? `ประจุไฟฟ้าสีฟ้า (ขั้น ${curRebirth})`
                              : 'ยังไม่มีออร่าสายฟ้า (จุติรอบ 1 ปลดล็อกสายฟ้าสีฟ้า)'}
                        </strong>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {onWarpMap && (
                        <button
                          type="button"
                          onClick={() => {
                            onWarpMap('jaturakon_temple_field05');
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5" />
                          วาร์ปไปวิหารท้าวจตุรกร ชั้น 5
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setTab('exchange');
                          setExchangeCat('upgrade');
                        }}
                        className="px-3 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/50 text-amber-200 font-bold text-[11px] cursor-pointer"
                      >
                        แลกเครื่องบูชา
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono-num">
                    <div className="p-2 rounded bg-black/35 border border-stone-800">
                      <div className="text-[10px] text-stone-400">เลเวลปัจจุบัน</div>
                      <div className={self.level >= 99 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                        Lv.{self.level} / 99
                      </div>
                    </div>
                    <div className="p-2 rounded bg-black/35 border border-stone-800">
                      <div className="text-[10px] text-stone-400">แต้มโบนัสถาวรสะสม</div>
                      <div className="text-amber-300 font-bold">+{bonusPoints} PT</div>
                    </div>
                    <div className="p-2 rounded bg-black/35 border border-stone-800">
                      <div className="text-[10px] text-stone-400">ค่าประสบการณ์หลังจุติ</div>
                      <div className="text-sky-300 font-bold">
                        {curRebirth === 0 ? 'ปกติ 100%' : `-${curRebirth * CHARACTER_REBIRTH_EXP_PENALTY_PCT}%`}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-black/35 border border-stone-800">
                      <div className="text-[10px] text-stone-400">ของรางวัลทุกการจุติ</div>
                      <div className="text-pink-300 font-bold">กล่องเซ็ตจุติ +33 PT</div>
                    </div>
                  </div>

                  <p className="text-[11px] text-stone-300 leading-relaxed">
                    เงื่อนไขจริงอิงอสุรา: เมื่อตัวละครถึง <strong>Lv.99</strong> จะรีเซ็ตกลับเป็น{' '}
                    <strong>Lv.1 คาเดท / อสุราฝึกหัด</strong> พร้อมแต้ม <strong>+33 PT ถาวรต่อรอบ</strong> และปลดล็อกอุปกรณ์{' '}
                    <span className="text-sky-300">(จุติ1–6)</span> โดยยังคงอาชีพที่ปลดล็อก, ดวงจิตสะสม, การงาน 20 สาย, คู่หู (ผอบ),
                    สัตว์ขี่ และไอเทมในกระเป๋าครบถ้วน
                  </p>
                </div>

                {/* Active Ritual Panel */}
                {!isMax && nextRule ? (
                  <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-amber-200">{nextRule.title}</div>
                        <div className="text-xs text-stone-300">
                          โบนัสที่จะได้รับ: +{CHARACTER_REBIRTH_BONUS_PER_ROUND} PT ถาวร (รวม +{nextRule.totalBonusPoints} PT) ·{' '}
                          <span className={nextRule.auraColor === 'red' ? 'text-red-400' : 'text-sky-300'}>
                            {nextRule.auraLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Path Selector */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setRebirthMode('quest')}
                        className={`text-left p-3 rounded border text-xs cursor-pointer transition-colors ${
                          rebirthMode === 'quest'
                            ? 'bg-sky-950/45 border-sky-400'
                            : 'bg-[#141926] border-stone-800 hover:border-stone-600'
                        }`}
                      >
                        <div className="font-bold text-sky-200">สายเควสเงาปริศนา (เครื่องบูชา 6 + ตราเผ่า)</div>
                        <div className="font-mono-num text-[11px] text-amber-300 mt-0.5">
                          ค่าทำพิธี: {nextRule.questFee.toLocaleString()} G (ประหยัดทองกว่า 90%)
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRebirthMode('billa')}
                        className={`text-left p-3 rounded border text-xs cursor-pointer transition-colors ${
                          rebirthMode === 'billa'
                            ? 'bg-amber-950/45 border-amber-400'
                            : 'bg-[#141926] border-stone-800 hover:border-stone-600'
                        }`}
                      >
                        <div className="font-bold text-amber-200">สายบิลล่าเร่งด่วน (ใช้ทองล้วน ไม่ต้องหาของ)</div>
                        <div className="font-mono-num text-[11px] text-amber-300 mt-0.5">
                          ค่าทำพิธี: {nextRule.billaFee.toLocaleString()} G
                        </div>
                      </button>
                    </div>

                    {/* Offerings Checklist when Quest Mode */}
                    {rebirthMode === 'quest' && (
                      <div className="space-y-2">
                        <div className="text-xs font-bold text-stone-200">เครื่องบูชาแห่งเทพที่ต้องเตรียม (อย่างละ 1 ชิ้น):</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {[
                            ...REBIRTH_OFFERINGS.map((o) => ({ itemId: o.itemId, label: o.label, hint: o.sourceHint })),
                            { itemId: raceSeal.itemId, label: raceSeal.label, hint: raceSeal.hint },
                          ].map((req) => {
                            const owned = countOf(req.itemId);
                            const ok = owned >= 1;
                            return (
                                <div
                                  key={req.itemId}
                                  className={`p-2 rounded border text-xs flex items-center justify-between gap-2 ${
                                    ok ? 'bg-emerald-950/25 border-emerald-700/60' : 'bg-[#141926] border-stone-800'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <AsuraItemIcon itemId={req.itemId} size={26} alt={req.label} />
                                    <div className="min-w-0">
                                      <div className={`font-semibold truncate ${ok ? 'text-emerald-200' : 'text-stone-200'}`}>
                                        {req.label}
                                      </div>
                                      <div className="text-[10px] text-stone-400 truncate" title={req.hint}>
                                        {req.hint}
                                      </div>
                                    </div>
                                  </div>
                                  <span
                                    className={`font-mono-num text-[11px] font-bold shrink-0 ${
                                      ok ? 'text-emerald-300' : 'text-rose-400'
                                    }`}
                                  >
                                    {owned}/1
                                  </span>
                                </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Mystery Shadow Quiz */}
                    <div className="p-3 rounded-md bg-[#141926] border border-violet-700/60 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-violet-200">
                            {npcContext?.npcId
                              ? 'บททดสอบห้องปริศนา — เงาปริศนา 10 ข้อ (อสุราออนไลน์)'
                              : 'บททดสอบห้องปริศนา — เงาปริศนา (ตอบถูกอย่างน้อย 4/5 ข้อ)'}
                          </div>
                          <div className="text-[11px] text-stone-400">
                            ผู้เล่นต้องผ่านบททดสอบความรู้และคำสัตย์ปฏิญาณต่อหน้าเงาปริศนาก่อนประกอบพิธีจุติ
                          </div>
                        </div>
                        {(quizResult.passed || self.rebirthQuizPassed) && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/20 border border-emerald-500/60 text-emerald-300 text-xs font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {self.rebirthQuizPassed ? 'เงาปริศนารับรองคำปฏิญาณแล้ว (10/10)' : `ผ่านบททดสอบ (${quizResult.score}/5)`}
                          </span>
                        )}
                      </div>

                      {npcContext?.npcId && onNpcAction && !self.rebirthQuizPassed && !quizResult.passed ? (
                        <div className="space-y-2.5">
                          <div className="max-h-[300px] overflow-y-auto rpg-scroll space-y-2 pr-1">
                            {REBIRTH_SHADOW_QUIZ.map((q) => (
                              <div key={q.id} className="p-2.5 rounded bg-[#0e1119] border border-stone-800 space-y-1.5">
                                <div className="text-xs font-semibold text-stone-100">
                                  {q.id}. {q.prompt}
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                                  {q.options.map((opt, optIdx) => {
                                    const selected = shadowAnswers[q.id] === optIdx;
                                    return (
                                      <button
                                        key={optIdx}
                                        type="button"
                                        onClick={() => {
                                          setShadowError(null);
                                          setShadowAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                                        }}
                                        className={`text-left px-2.5 py-1.5 rounded border text-[11px] cursor-pointer transition-colors ${
                                          selected
                                            ? 'bg-violet-600/35 border-violet-400 text-white font-semibold'
                                            : 'bg-[#141824] border-stone-700 text-stone-300 hover:border-stone-500'
                                        }`}
                                      >
                                        {opt}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {shadowError ? (
                              <span className="text-xs text-rose-400 font-semibold">{shadowError}</span>
                            ) : (
                              <span className="text-[11px] font-mono-num text-stone-400">
                                ปฏิญาณแล้ว {Object.keys(shadowAnswers).length}/{REBIRTH_SHADOW_QUIZ.length} ข้อ
                              </span>
                            )}
                            <button
                              type="button"
                              disabled={Object.keys(shadowAnswers).length < REBIRTH_SHADOW_QUIZ.length}
                              onClick={() => {
                                const ordered = REBIRTH_SHADOW_QUIZ.map((q) => shadowAnswers[q.id] ?? -1);
                                const wrongQ = REBIRTH_SHADOW_QUIZ.find((q, i) => ordered[i] !== q.correctIndex);
                                onNpcAction(npcContext.npcId!, 'rebirth_quiz', JSON.stringify(ordered));
                                if (wrongQ) {
                                  setShadowError(`ข้อที่ ${wrongQ.id} ยังไม่ตรงตามคำสัตย์ (${wrongQ.hint})`);
                                } else {
                                  setShadowError(null);
                                  setQuizResult({ submitted: true, score: 5, passed: true });
                                }
                              }}
                              className="px-4 py-1.5 rounded bg-violet-500 hover:bg-violet-400 disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs cursor-pointer"
                            >
                              กล่าวคำสัตย์ปฏิญาณทั้ง 10 ข้อต่อเงาปริศนา
                            </button>
                          </div>
                        </div>
                      ) : !(quizResult.passed || self.rebirthQuizPassed) && (
                        <div className="space-y-2.5">
                          {quizQuestions.map((q, qIdx) => (
                            <div key={`${quizSeed}_${q.id}`} className="p-2.5 rounded bg-[#0e1119] border border-stone-800 space-y-1.5">
                              <div className="text-xs font-semibold text-stone-100">
                                {qIdx + 1}. {q.question}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {q.options.map((opt, optIdx) => {
                                  const selected = quizAnswers[q.id] === optIdx;
                                  return (
                                    <button
                                      key={optIdx}
                                      type="button"
                                      onClick={() =>
                                        setQuizAnswers((prev) => ({
                                          ...prev,
                                          [q.id]: optIdx,
                                        }))
                                      }
                                      className={`text-left px-2.5 py-1.5 rounded border text-[11px] cursor-pointer transition-colors ${
                                        selected
                                          ? 'bg-violet-600/35 border-violet-400 text-white font-semibold'
                                          : 'bg-[#141824] border-stone-700 text-stone-300 hover:border-stone-500'
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {quizResult.submitted && !quizResult.passed ? (
                              <span className="text-xs text-rose-400 font-semibold">
                                ตอบถูก {quizResult.score}/5 ข้อ (ต้องได้ 4/5 ขึ้นไป) — ลองสุ่มชุดคำถามใหม่ได้เลย!
                              </span>
                            ) : (
                              <span className="text-[11px] text-stone-400">
                                ตอบแล้ว {Object.keys(quizAnswers).length}/{quizQuestions.length} ข้อ
                              </span>
                            )}
                            <div className="flex items-center gap-2">
                              {quizResult.submitted && !quizResult.passed && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setQuizSeed((s) => s + 3);
                                    setQuizAnswers({});
                                    setQuizResult({ submitted: false, score: 0, passed: false });
                                  }}
                                  className="px-3 py-1.5 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold cursor-pointer"
                                >
                                  สุ่มคำถามใหม่
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={Object.keys(quizAnswers).length < quizQuestions.length}
                                onClick={() => {
                                  let correct = 0;
                                  for (const q of quizQuestions) {
                                    if (quizAnswers[q.id] === q.answerIndex) correct += 1;
                                  }
                                  setQuizResult({
                                    submitted: true,
                                    score: correct,
                                    passed: correct >= 4,
                                  });
                                }}
                                className="px-4 py-1.5 rounded bg-violet-500 hover:bg-violet-400 disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs cursor-pointer"
                              >
                                ส่งคำตอบห้องปริศนา
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Execute Rebirth */}
                    {(() => {
                      const hasPassedQuiz = quizResult.passed || Boolean(self.rebirthQuizPassed);
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="text-xs text-rose-300">
                            {!check.ok
                              ? check.reason
                              : !hasPassedQuiz
                                ? 'กรุณาทำบททดสอบห้องปริศนาให้ผ่านก่อนทำพิธี'
                                : `พร้อมประกอบพิธีจุติรอบที่ ${check.nextRound} (หักค่าธรรมเนียม ${check.fee.toLocaleString()} G)`}
                          </div>
                          <button
                            type="button"
                            disabled={!check.ok || !hasPassedQuiz || !onCharacterRebirth}
                            onClick={() => {
                              if (!onCharacterRebirth) return;
                              onCharacterRebirth(rebirthMode, hasPassedQuiz);
                              setQuizSeed((s) => s + 2);
                              setQuizAnswers({});
                              setShadowAnswers({});
                              setQuizResult({ submitted: false, score: 0, passed: false });
                            }}
                            className={`px-5 py-2.5 rounded-md font-bold text-xs cursor-pointer shrink-0 ${
                              nextRule.auraColor === 'red'
                                ? 'bg-red-500 hover:bg-red-400 text-white'
                                : 'bg-sky-400 hover:bg-sky-300 text-stone-950'
                            } disabled:bg-stone-800 disabled:text-stone-500`}
                          >
                            ประกอบพิธีจุติรอบที่ {nextRule.round}
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="p-4 rounded-md bg-red-950/35 border border-red-500/70 text-center space-y-1">
                    <div className="text-sm font-bold text-red-300">ตัวละครของคุณจุติครบ 6 รอบสูงสุดแล้ว!</div>
                    <p className="text-xs text-stone-300">
                      ได้รับโบนัสถาวรครบ +{CHARACTER_REBIRTH_MAX * CHARACTER_REBIRTH_BONUS_PER_ROUND} PT พร้อมออร่าสายฟ้าสีแดงเพลิงและสิทธิ์สวมใส่อุปกรณ์ (จุติ6) ทุกระดับ
                    </p>
                  </div>
                )}

                {/* 6-Tier Overview Table */}
                <div className="space-y-2">
                  <div className="text-xs font-bold text-amber-200">ตารางลำดับการจุติ 1–6 รอบ</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {CHARACTER_REBIRTH_TIERS.map((tier) => {
                      const done = curRebirth >= tier.round;
                      const isNext = curRebirth + 1 === tier.round;
                      return (
                        <div
                          key={tier.round}
                          className={`p-3 rounded-md border text-xs space-y-1 ${
                            done
                              ? 'bg-emerald-950/25 border-emerald-600/60'
                              : isNext
                                ? 'bg-sky-950/30 border-sky-400/70'
                                : 'bg-[#0e1119] border-stone-800'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-amber-100">รอบที่ {tier.round}</span>
                            <span className={`text-[10px] font-bold ${tier.auraColor === 'red' ? 'text-red-400' : 'text-sky-300'}`}>
                              {done ? 'สำเร็จแล้ว ✓' : tier.auraColor === 'red' ? 'สายฟ้าแดง' : 'สายฟ้าฟ้า'}
                            </span>
                          </div>
                          <div className="font-mono-num text-[11px] text-amber-300">
                            โบนัสสะสม +{tier.totalBonusPoints} PT · EXP -{tier.expPenaltyPct}%
                          </div>
                          <div className="font-mono-num text-[10px] text-stone-400">
                            เควส {tier.questFee.toLocaleString()} G · บิลล่า {tier.billaFee.toLocaleString()} G
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 4. SOUL GEMS */}
          {tab === 'gems' && (
            <div className="space-y-4">
              {slotSelector}
              {activeEquip && activeEquipDef ? (() => {
                const slotType = activeEquip.gemSlotType;
                const slotLv = activeEquip.gemSlotLevel ?? 0;
                const soulGemCount = countOf('wiki_10987');
                const matchingOptions = SOUL_GEM_OPTIONS.filter((o) => o.type === (slotType ?? gemTypePick));
                const pickedOpt = matchingOptions[gemStatIdx] ?? matchingOptions[0];
                const gemItemCount = pickedOpt ? countOf(pickedOpt.gemItemId) : 0;

                return (
                  <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AsuraItemIcon
                          itemId={activeEquip.itemId}
                          wikiId={activeEquipDef.wikiId}
                          size={34}
                          alt={activeEquipDef.name}
                          className="rounded border border-amber-500/40 bg-[#141824]"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-amber-200 truncate">{activeEquipDef.name}</div>
                          <div className="text-xs text-stone-300">
                            สถานะช่องมณี:{' '}
                            {slotType ? (
                              <strong className="text-violet-300">
                                สาย {slotType} (ระดับ R{slotLv})
                              </strong>
                            ) : (
                              <span className="text-stone-400">ยังไม่เจาะช่อง</span>
                            )}
                            {activeEquip.socketedGem && (
                              <span className="ml-2 text-emerald-300">
                                · ฝังอยู่: +{activeEquip.socketedGem.value} {activeEquip.socketedGem.label} (R{activeEquip.socketedGem.rank})
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono-num text-violet-300 inline-flex items-center gap-1.5">
                        <AsuraItemIcon itemId="wiki_10987" size={20} alt="มณีวิญญาณ" />
                        มณีวิญญาณ (เจาะ/อัปเกรด): {soulGemCount}
                      </span>
                    </div>

                    {/* Step 1: Drill / Upgrade Slot */}
                    <div className="p-3 rounded bg-[#141926] border border-stone-800 space-y-2">
                      <div className="text-xs font-bold text-stone-200">1. เจาะช่อง / ยกระดับช่องมณี</div>
                      <div className="flex flex-wrap items-center gap-2">
                        {(['attack', 'defense', 'support'] as const).map((gt) => (
                          <button
                            key={gt}
                            type="button"
                            onClick={() => {
                              setGemTypePick(gt);
                              setGemStatIdx(0);
                            }}
                            className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${
                              gemTypePick === gt
                                ? 'bg-violet-600 border-violet-300 text-white font-bold'
                                : 'bg-[#0e1119] border-stone-700 text-stone-300'
                            }`}
                          >
                            {gt === 'attack' ? 'สายโจมตี' : gt === 'defense' ? 'สายป้องกัน' : 'สายสนับสนุน'}
                          </button>
                        ))}
                        <button
                          type="button"
                          disabled={soulGemCount < 1 || self.gold < 250}
                          onClick={() => onGemSlot({ slot: selectedSlot, action: 'drill', gemType: gemTypePick })}
                          className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          เจาะ/เปลี่ยนสายช่อง (มณี×1 + 250G)
                        </button>
                        {slotType && slotLv < 3 && (
                          <button
                            type="button"
                            disabled={soulGemCount < 2 || self.gold < 500}
                            onClick={() => onGemSlot({ slot: selectedSlot, action: 'upgrade_slot' })}
                            className="px-3 py-1 rounded bg-emerald-500 hover:bg-emerald-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                          >
                            อัปเกรดช่อง R{slotLv} → R{slotLv + 1} (มณี×2 + 500G)
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Step 2: Socket Gem */}
                    {slotType && (
                      <div className="p-3 rounded bg-[#141926] border border-stone-800 space-y-2">
                        <div className="text-xs font-bold text-stone-200">
                          2. ฝังมณีวิญญาณสาย {slotType} (มีมณีสายนี้ในกระเป๋า: {gemItemCount} เม็ด)
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {matchingOptions.map((opt, i) => (
                            <button
                              key={opt.name}
                              type="button"
                              onClick={() => setGemStatIdx(i)}
                              className={`text-left p-2.5 rounded border text-xs cursor-pointer flex items-center gap-2 ${
                                gemStatIdx === i
                                  ? 'bg-violet-950/40 border-violet-400'
                                  : 'bg-[#0e1119] border-stone-800'
                              }`}
                            >
                              <AsuraItemIcon itemId={opt.gemItemId} size={26} alt={opt.name} />
                              <div className="min-w-0">
                                <div className="font-bold text-violet-200 truncate">{opt.name}</div>
                                <div className="font-mono-num text-[11px] text-emerald-300">
                                  +{opt.valuesByRank[(slotLv || 1) - 1]} {opt.label} (R{slotLv || 1})
                                </div>
                              </div>
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          disabled={gemItemCount < 1}
                          onClick={() =>
                            onGemSlot({
                              slot: selectedSlot,
                              action: 'socket',
                              gemType: slotType,
                              rank: (slotLv || 1) as 1 | 2 | 3,
                              gemStatIndex: gemStatIdx,
                            })
                          }
                          className="px-4 py-2 rounded-md bg-violet-500 hover:bg-violet-400 disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs cursor-pointer"
                        >
                          ฝังมณีลงอุปกรณ์
                        </button>
                      </div>
                    )}

                    {/* Step 3: Modify Socketed Gem (Rank Up / Chaos / Alteration / Remove) */}
                    {activeEquip.socketedGem && (() => {
                      const gem = activeEquip.socketedGem;
                      const gIdx = Math.max(0, Math.min(2, gem.rank - 1));
                      const gemOpt = SOUL_GEM_OPTIONS.find((o) => o.type === gem.type && o.stat === gem.stat);
                      const [minR, maxR] = gemOpt ? gemOpt.minMaxByRank[gIdx] : [gem.value, gem.value];

                      const rankMain = gem.rank < 3 ? GEM_MODIFY_COSTS.RANK_MAIN_BY_RANK[gem.rank] : 0;
                      const rankSpirit = gem.rank < 3 ? GEM_MODIFY_COSTS.RANK_SPIRIT_BY_RANK[gem.rank] : 0;
                      const canRankUp =
                        gem.rank < 3 &&
                        slotLv >= gem.rank + 1 &&
                        countOf('wiki_10988') >= rankMain &&
                        soulGemCount >= rankSpirit &&
                        self.gold >= 400;

                      const chaosMain = GEM_MODIFY_COSTS.CHAOS_MAIN_BY_RANK[gIdx];
                      const chaosSpirit = GEM_MODIFY_COSTS.CHAOS_SPIRIT_BY_RANK[gIdx];
                      const canChaos =
                        countOf('wiki_10989') >= chaosMain && soulGemCount >= chaosSpirit && self.gold >= 300;

                      const altMain = GEM_MODIFY_COSTS.ALTERATION_MAIN_BY_RANK[gIdx];
                      const altSpirit = GEM_MODIFY_COSTS.ALTERATION_SPIRIT_BY_RANK[gIdx];
                      const canAlt =
                        countOf('wiki_10990') >= altMain && soulGemCount >= altSpirit && self.gold >= 250;

                      const remMain = GEM_MODIFY_COSTS.REMOVE_MAIN_BY_RANK[gIdx];
                      const remSpirit = GEM_MODIFY_COSTS.REMOVE_SPIRIT_BY_RANK[gIdx];
                      const canRem =
                        countOf('wiki_10991') >= remMain && soulGemCount >= remSpirit && self.gold >= 250;

                      return (
                        <div className="p-3 rounded bg-[#141926] border border-violet-700/50 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-violet-200">
                              3. ปรับแต่งมณีที่ฝังอยู่: +{gem.value} {gem.label} (R{gem.rank})
                            </span>
                            <span className="font-mono-num text-[11px] text-stone-400">
                              ช่วงค่าพลัง R{gem.rank}: {minR}–{maxR}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono-num text-stone-300 flex flex-wrap gap-3">
                            <span>ความเป็นไปได้: {countOf('wiki_10988')}</span>
                            <span>ความยุ่งเหยิง: {countOf('wiki_10989')}</span>
                            <span>เปลี่ยนแปลง: {countOf('wiki_10990')}</span>
                            <span>คงรูป: {countOf('wiki_10991')}</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={!canRankUp}
                              onClick={() => onGemSlot({ slot: selectedSlot, action: 'rank_up' })}
                              className="px-3 py-2 rounded bg-emerald-500 hover:bg-emerald-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer text-left"
                            >
                              {gem.rank >= 3
                                ? 'มณีอยู่ระดับสูงสุด R3 แล้ว'
                                : slotLv < gem.rank + 1
                                  ? `ต้องอัปเกรดช่องเป็น R${gem.rank + 1} ก่อนเลื่อนขั้น`
                                  : `เลื่อนขั้น R${gem.rank} → R${gem.rank + 1} (ความเป็นไปได้×${rankMain} + มณี×${rankSpirit} + 400G)`}
                            </button>
                            <button
                              type="button"
                              disabled={!canChaos}
                              onClick={() => onGemSlot({ slot: selectedSlot, action: 'chaos' })}
                              className="px-3 py-2 rounded bg-fuchsia-500 hover:bg-fuchsia-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer text-left"
                            >
                              เปลี่ยนชนิดค่าพลัง (ยุ่งเหยิง×{chaosMain} + มณี×{chaosSpirit} + 300G)
                            </button>
                            <button
                              type="button"
                              disabled={!canAlt}
                              onClick={() => onGemSlot({ slot: selectedSlot, action: 'alteration' })}
                              className="px-3 py-2 rounded bg-sky-500 hover:bg-sky-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer text-left"
                            >
                              สุ่มตัวเลขใหม่ ({minR}–{maxR}) (เปลี่ยนแปลง×{altMain} + มณี×{altSpirit} + 250G)
                            </button>
                            <button
                              type="button"
                              disabled={!canRem}
                              onClick={() => onGemSlot({ slot: selectedSlot, action: 'remove' })}
                              className="px-3 py-2 rounded bg-rose-500 hover:bg-rose-400 disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs cursor-pointer text-left"
                            >
                              ถอดมณีคืนกระเป๋า (คงรูป×{remMain} + มณี×{remSpirit} + 250G)
                            </button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })() : (
                <p className="text-xs text-stone-400 text-center py-6">กรุณาเลือกช่องที่สวมใส่อุปกรณ์แล้ว</p>
              )}
            </div>
          )}

          {/* 4.5 RESET (ลบล้างคุณสมบัติ) */}
          {tab === 'reset' && (
            <div className="space-y-4">
              {slotSelector}
              {activeEquip && activeEquipDef ? (
                <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AsuraItemIcon
                        itemId={activeEquip.itemId}
                        wikiId={activeEquipDef.wikiId}
                        size={32}
                        alt={activeEquipDef.name}
                        className="rounded border border-amber-500/40 bg-[#141824]"
                      />
                      <div className="text-sm font-bold text-amber-200 truncate">ลบล้างคุณสมบัติ: {activeEquipDef.name}</div>
                    </div>
                    <span className="text-xs font-mono-num text-amber-300 shrink-0">ค่าบริการ 300 G / รายการ</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-3 rounded bg-[#141926] border border-stone-800 space-y-2">
                      <div className="text-xs font-bold text-sky-200">ลบล้างยกระดับ (Enhance)</div>
                      <div className="text-[11px] font-mono-num text-stone-400">
                        ปัจจุบัน: ระดับ {activeEquip.enhanceTier ?? 0} ขั้น {activeEquip.enhanceStep ?? 0}
                      </div>
                      <button
                        type="button"
                        disabled={
                          self.gold < 300 ||
                          ((activeEquip.enhanceTier ?? 0) === 0 && (activeEquip.enhanceStep ?? 0) === 0) ||
                          !onResetSlot
                        }
                        onClick={() => onResetSlot?.(selectedSlot, 'enhance')}
                        className="w-full px-3 py-1.5 rounded bg-rose-500 hover:bg-rose-400 disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs cursor-pointer"
                      >
                        รีเซ็ตยกระดับ (300G)
                      </button>
                    </div>

                    <div className="p-3 rounded bg-[#141926] border border-stone-800 space-y-2">
                      <div className="text-xs font-bold text-orange-200">ลบล้างตีบวก & สีดีเบียม</div>
                      <div className="text-[11px] font-mono-num text-stone-400">
                        ปัจจุบัน: +{activeEquip.plusLevel ?? 0} {activeEquip.debiumColor ? `(${activeEquip.debiumColor})` : ''}
                      </div>
                      <button
                        type="button"
                        disabled={
                          self.gold < 300 ||
                          ((activeEquip.plusLevel ?? 0) === 0 && !activeEquip.debiumColor) ||
                          !onResetSlot
                        }
                        onClick={() => onResetSlot?.(selectedSlot, 'refine')}
                        className="w-full px-3 py-1.5 rounded bg-rose-500 hover:bg-rose-400 disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs cursor-pointer"
                      >
                        รีเซ็ตตีบวก (300G)
                      </button>
                    </div>

                    <div className="p-3 rounded bg-[#141926] border border-stone-800 space-y-2">
                      <div className="text-xs font-bold text-fuchsia-200">ลบล้างออปชันฟิวชัน</div>
                      <div className="text-[11px] font-mono-num text-stone-400">
                        ปัจจุบัน: {activeEquip.fusionOptions?.length ?? 0} แถว
                      </div>
                      <button
                        type="button"
                        disabled={
                          self.gold < 300 ||
                          !activeEquip.fusionOptions?.length ||
                          !onResetSlot
                        }
                        onClick={() => onResetSlot?.(selectedSlot, 'fusion')}
                        className="w-full px-3 py-1.5 rounded bg-rose-500 hover:bg-rose-400 disabled:bg-stone-800 disabled:text-stone-500 text-white font-bold text-xs cursor-pointer"
                      >
                        ล้างฟิวชัน (300G)
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-stone-400 text-center py-6">กรุณาเลือกช่องที่สวมใส่อุปกรณ์แล้ว</p>
              )}
            </div>
          )}

          {/* 5. PETS (ผอบ) */}
          {tab === 'pets' && (
            <div className="space-y-4">
              {self.activePet ? (() => {
                const pet = self.activePet;
                const petDef = ASURA_PETS.find((p) => p.id === pet.petId);
                const bonus = getPetBonusSummary(pet, self.level);
                const expNeed = petExpRequired(pet.level);
                const expPct = Math.min(100, Math.round((pet.exp / expNeed) * 100));
                const petSkills = pet.skills ?? [];
                const effLv = Math.min(pet.level, self.level);
                const isPassive = pet.controlMode === 'passive';
                return (
                  <div className="p-4 rounded-md bg-[#121827] border border-pink-500/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-16 h-16 rounded-md bg-[#0b0e15] border border-pink-400/50 flex items-center justify-center overflow-hidden shrink-0">
                          <img
                            src={toProxiedMonsterUrl(pet.imgUrl) ?? pet.imgUrl}
                            alt={pet.name}
                            referrerPolicy="no-referrer"
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-pink-200">
                              {pet.name} <span className="font-mono-num text-amber-300">Lv.{pet.level}</span>
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-pink-950/70 border border-pink-500/40 text-[10px] text-pink-200">
                              {pet.line}
                            </span>
                            {pet.morphName && (
                              <span className="px-1.5 py-0.5 rounded bg-purple-950/70 border border-purple-400/50 text-[10px] text-purple-200">
                                จำแลง: {pet.morphName}
                              </span>
                            )}
                            {pet.isRental && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-950/70 border border-amber-500/40 text-[10px] text-amber-300">
                                ผอบเช่า
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono-num text-stone-300">
                            EXP {pet.exp}/{expNeed} ({expPct}%) · ความอิ่ม {pet.hunger}% · ทักษะ {bonus.unlockedSkills}/3 (Lv.21/41/61)
                            {pet.level > self.level ? ` · ระดับแสดงผลถูกจำกัดที่ Lv.${effLv} (เท่าเจ้าของ)` : ''}
                          </div>
                          <div className="w-full max-w-sm h-1.5 bg-stone-950 rounded-full overflow-hidden border border-stone-700/70">
                            <div className="h-full bg-gradient-to-r from-pink-500 to-amber-400" style={{ width: `${expPct}%` }} />
                          </div>
                          <div className="text-[11px] font-mono-num text-emerald-300 flex flex-wrap gap-x-2">
                            <span>+{bonus.maxHp} HP</span>
                            <span>+{bonus.atk} ATK</span>
                            <span>+{bonus.matk} MATK</span>
                            <span>+{bonus.def} DEF</span>
                            <span>+{bonus.hit} HIT</span>
                            <span>+{bonus.flee} FLEE</span>
                            {bonus.hpRegen > 0 && <span className="text-sky-300">+{bonus.hpRegen} HP/MP Regen</span>}
                            {bonus.critPct > 0 && <span className="text-amber-300">+{bonus.critPct}% โป๊ะเชะ</span>}
                            {bonus.dropRatePct > 0 && <span className="text-purple-300">+{bonus.dropRatePct}% ดรอป</span>}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {onTogglePetControl && (
                          <button
                            type="button"
                            onClick={onTogglePetControl}
                            title="คำสั่ง #30103 ควบคุมคู่หู"
                            className={`flex items-center gap-1.5 px-3 py-2 rounded-md border font-bold text-xs cursor-pointer ${
                              isPassive
                                ? 'bg-stone-900 border-stone-600 text-stone-300 hover:border-stone-400'
                                : 'bg-emerald-950/70 border-emerald-500/70 text-emerald-200 hover:bg-emerald-900/70'
                            }`}
                          >
                            <AsuraSkillIcon skillId="30103" size={18} />
                            <span>{isPassive ? 'โหมดสนับสนุนอย่างเดียว' : 'โหมดช่วยโจมตี'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={self.gold < 100}
                          onClick={() => onFeedPet()}
                          className="px-4 py-2 rounded-md bg-pink-500 hover:bg-pink-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          ให้อาหาร (+55 EXP · 100G)
                        </button>
                      </div>
                    </div>

                    {petDef && petDef.foods.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-stone-800/80">
                        <span className="text-[11px] text-stone-400">อาหารโปรด (+220 EXP):</span>
                        {petDef.foods.map((food) => {
                          const ownedFood = countOf(food.itemId);
                          return (
                            <button
                              key={food.itemId}
                              type="button"
                              disabled={ownedFood <= 0}
                              onClick={() => onFeedPet(food.itemId)}
                              className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#0b0e15] border border-stone-700 hover:border-pink-400 disabled:opacity-50 text-[11px] text-stone-200 cursor-pointer disabled:cursor-default"
                            >
                              <AsuraItemIcon itemId={food.itemId} wikiId={food.wikiId} size={18} />
                              <span>{food.name}</span>
                              <span className="font-mono-num text-amber-300">×{ownedFood}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* 3 Pet Skill Slots (Lv.21 / Lv.41 / Lv.61) */}
                    <div className="pt-2 border-t border-stone-800/80 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-bold text-amber-200">
                          ช่องสุ่มทักษะคู่หู 3 ช่อง (ปลดล็อกอัตโนมัติที่ Lv.21 / Lv.41 / Lv.61)
                        </div>
                        {onRerollPetSkills && bonus.unlockedSkills > 0 && (
                          <button
                            type="button"
                            disabled={self.gold < 500 * bonus.unlockedSkills}
                            onClick={() => onRerollPetSkills()}
                            className="px-2.5 py-1 rounded bg-purple-600/80 hover:bg-purple-500 disabled:bg-stone-800 disabled:text-stone-500 text-white font-semibold text-[11px] cursor-pointer"
                          >
                            รีสุ่มทั้งหมด ({(500 * bonus.unlockedSkills).toLocaleString()}G)
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        {PET_SKILL_UNLOCK_LEVELS.map((reqLv, idx) => {
                          const unlocked = pet.level >= reqLv;
                          const sid = petSkills[idx];
                          const sDef = sid ? getPetSkillDef(sid) : undefined;
                          return (
                            <div
                              key={reqLv}
                              className={`p-2.5 rounded-md border flex flex-col justify-between gap-2 ${
                                unlocked && sDef
                                  ? 'bg-[#0d1322] border-amber-500/50'
                                  : 'bg-[#0b0e15] border-stone-800/80 opacity-75'
                              }`}
                            >
                              <div className="flex items-start gap-2.5">
                                {unlocked && sDef ? (
                                  <AsuraSkillIcon
                                    skillId={String(sDef.id)}
                                    size={32}
                                    alt={sDef.name}
                                    className="rounded border border-amber-400/50 bg-[#141824] shrink-0"
                                  />
                                ) : (
                                  <div className="w-8 h-8 rounded border border-stone-700 bg-stone-900 flex items-center justify-center text-[10px] font-mono-num text-stone-500 shrink-0">
                                    Lv.{reqLv}
                                  </div>
                                )}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-xs font-bold text-amber-200 truncate">
                                      {unlocked && sDef ? sDef.name : `ช่องที่ ${idx + 1} (ล็อก)`}
                                    </span>
                                    <span className="text-[10px] font-mono-num text-stone-400 shrink-0">Lv.{reqLv}</span>
                                  </div>
                                  <div className="text-[10px] text-sky-300 truncate">
                                    {unlocked && sDef ? sDef.category : `เก็บเลเวลคู่หูถึง Lv.${reqLv} เพื่อสุ่ม 1 สกิล`}
                                  </div>
                                  {unlocked && sDef && (
                                    <p className="text-[10px] text-stone-300 mt-1 leading-relaxed">{sDef.description}</p>
                                  )}
                                </div>
                              </div>
                              {unlocked && onRerollPetSkills && (
                                <button
                                  type="button"
                                  disabled={self.gold < 500}
                                  onClick={() => onRerollPetSkills(idx)}
                                  className="self-end px-2 py-0.5 rounded bg-stone-800 hover:bg-purple-700/80 border border-stone-600 text-[10px] text-stone-200 cursor-pointer disabled:opacity-40"
                                >
                                  สุ่มช่องนี้ใหม่ (500G)
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })() : (
                <div className="p-3 rounded-md bg-[#0e1119] border border-stone-800 text-xs text-stone-300">
                  ยังไม่มีคู่หู (ผอบ) ที่เรียกใช้อยู่ · รับเลี้ยง <strong>ผอบวุ้นองครักษ์</strong> ได้ทันทีด้านล่าง (1,500 G), เช่าผอบสายโซลพร้อมสกิลทันที, หรือแลกผอบจากเหรียญมอนสเตอร์ที่แท็บแลกของ
                </div>
              )}

              {/* Soul Money Rental Pets */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-amber-200">
                  ผอบเช่า (ร้านโซลมันนี่ · เช่า Lv.15 / 40 / 65 / 90 พร้อมสุ่มสกิลทันที)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ASURA_RENTAL_PETS.map((rental) => (
                    <div key={rental.id} className="p-3 rounded-md bg-[#0e1119] border border-amber-500/35 space-y-2">
                      <div className="flex items-start gap-2.5">
                        <div className="w-12 h-12 rounded bg-[#141824] border border-amber-500/40 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src={toProxiedMonsterUrl(rental.imgUrl) ?? rental.imgUrl}
                            alt={rental.name}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="max-w-full max-h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-amber-200 truncate">{rental.name}</div>
                          <div className="text-[10px] text-pink-300">{rental.roleSummary}</div>
                          <div className="text-[10px] text-stone-400 line-clamp-2">{rental.feature}</div>
                        </div>
                      </div>
                      {onRentPet && (
                        <div className="grid grid-cols-2 gap-1.5">
                          {rental.tiers.map((tier) => (
                            <button
                              key={tier.level}
                              type="button"
                              disabled={self.gold < tier.goldCost}
                              onClick={() => onRentPet(rental.id, tier.level)}
                              className="px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/40 disabled:opacity-40 text-[10px] text-amber-200 font-semibold cursor-pointer text-left"
                            >
                              Lv.{tier.level} · {tier.goldCost.toLocaleString()}G
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* All 21 Collectible Pets */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-pink-200">ทำเนียบผอบสะสมทั้งหมด 21 ตัว (Asura Wiki)</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ASURA_PETS.map((pet) => {
                    const owned = countOf(`wiki_${pet.id}`);
                    const isActive = self.activePet?.petId === pet.id;
                    const canAdopt = owned > 0 || (pet.id === 40023 && self.gold >= 1500);
                    return (
                      <div key={pet.id} className="p-3 rounded-md bg-[#0e1119] border border-stone-800 space-y-2">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 rounded bg-[#141824] border border-stone-700 flex items-center justify-center shrink-0 overflow-hidden">
                            <img
                              src={toProxiedMonsterUrl(pet.imgUrl) ?? pet.imgUrl}
                              alt={pet.name}
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className="max-w-full max-h-full object-contain"
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="text-xs font-bold text-pink-100 truncate">{pet.name}</div>
                            <div className="text-[10px] text-amber-300">
                              {pet.line} {owned > 0 ? `· มีในกระเป๋า ${owned}` : ''}
                            </div>
                            <div className="text-[10px] text-stone-400 truncate" title={pet.source}>
                              {pet.source}
                            </div>
                            <button
                              type="button"
                              disabled={isActive || !canAdopt}
                              onClick={() => onAdoptPet(pet.id)}
                              className="px-2.5 py-1 rounded bg-pink-500 hover:bg-pink-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-[10px] cursor-pointer"
                            >
                              {isActive ? 'กำลังเรียกใช้' : owned > 0 ? 'เรียกคู่หู' : pet.id === 40023 ? 'รับเลี้ยง 1,500G' : 'ต้องมีผอบ'}
                            </button>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1 pt-1 border-t border-stone-800/70">
                          {pet.foods.map((f) => (
                            <span
                              key={f.itemId}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#141824] border border-stone-700/80 text-[10px] text-stone-300"
                              title={f.name}
                            >
                              <AsuraItemIcon itemId={f.itemId} wikiId={f.wikiId} size={14} />
                              <span className="truncate max-w-[95px]">{f.name}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 21 Pet Skill Compendium */}
              <div className="space-y-2 pt-2 border-t border-stone-800">
                <div className="text-xs font-bold text-sky-200">
                  ทำเนียบทักษะคู่หูทั้ง 21 ทักษะ (สุ่ม 1 สกิลที่ Lv.21 / สกิล 2 ที่ Lv.41 / สกิล 3 ที่ Lv.61)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ASURA_PET_SKILLS.map((sk) => (
                    <div key={sk.id} className="p-2.5 rounded-md bg-[#0b0e15] border border-stone-800 flex items-start gap-2.5">
                      <AsuraSkillIcon
                        skillId={String(sk.id)}
                        size={28}
                        alt={sk.name}
                        className="rounded border border-stone-700 bg-[#141824] shrink-0 mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-amber-200 truncate">{sk.name}</span>
                          <span className="text-[10px] font-mono-num text-stone-500 shrink-0">#{sk.id}</span>
                        </div>
                        <div className="text-[10px] text-sky-300/90">{sk.category}</div>
                        <p className="text-[10px] text-stone-400 mt-0.5 leading-snug">{sk.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 6. MOUNTS */}
          {tab === 'mounts' && (() => {
            const curRank = self.mountRank ?? 0;
            const equippedMount = getFashionItem('mount', self.fashion.mountId);
            const curTier = MOUNT_EVOLUTION_TIERS.find((t) => t.toRank === curRank);
            const nextTier = MOUNT_EVOLUTION_TIERS.find((t) => t.fromRank === curRank);
            const powB = countOf('wiki_10941');
            const powA = countOf('wiki_10942');
            const powS = countOf('wiki_10943');
            const canEvolve =
              Boolean(self.fashion.mountId) &&
              Boolean(nextTier) &&
              powB >= (nextTier?.powderB ?? 0) &&
              powA >= (nextTier?.powderA ?? 0) &&
              powS >= (nextTier?.powderS ?? 0);

            return (
              <div className="space-y-4">
                <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {equippedMount && (
                        <MountSpriteThumb
                          mount={equippedMount}
                          rank={curRank}
                          preferSprite
                          moving
                          size={60}
                          className="border-pink-500/60"
                        />
                      )}
                      <div>
                        <div className="text-sm font-bold text-amber-200">
                          พัฒนาร่างสัตว์ขี่ — ปัจจุบัน: {curTier ? curTier.label : 'ร่าง 0 (พื้นฐาน)'}
                        </div>
                        <div className="text-xs text-stone-300">
                          {equippedMount
                            ? `${equippedMount.name} (#${equippedMount.id}) · โบนัสปัจจุบัน: +${curTier?.speedBonus ?? 0} ความเร็ว, +${curTier?.statBonusPct ?? 0}% พลัง`
                            : 'ยังไม่ได้สวมใส่สัตว์ขี่ — ไปสวมใส่ได้ที่ห้องลองชุด [F] ก่อนพัฒนาร่าง'}
                        </div>
                      </div>
                    </div>
                    {!self.fashion.mountId && onOpenModal && (
                      <button
                        type="button"
                        onClick={() => onOpenModal('dressroom')}
                        className="px-3 py-1.5 rounded bg-pink-500 hover:bg-pink-400 text-stone-950 font-bold text-xs cursor-pointer"
                      >
                        เปิดห้องลองชุด [F]
                      </button>
                    )}
                  </div>

                  {equippedMount && (
                    <div className="grid grid-cols-5 gap-2 pt-1">
                      {[0, 1, 2, 3, 4].map((rk) => {
                        const isCur = curRank === rk;
                        const unlocked = curRank >= rk;
                        return (
                          <div
                            key={rk}
                            className={`p-2 rounded border flex flex-col items-center gap-1 ${
                              isCur
                                ? 'bg-pink-950/35 border-pink-400'
                                : unlocked
                                  ? 'bg-[#141926] border-emerald-700/60'
                                  : 'bg-[#141926]/70 border-stone-800 opacity-75'
                            }`}
                          >
                            <MountSpriteThumb mount={equippedMount} rank={rk} preferSprite size={48} />
                            <span className="text-[10px] font-bold text-stone-200">
                              ร่าง {rk} {isCur ? '★' : ''}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="text-xs font-mono-num text-stone-300 pt-1">
                    ผงตะโก้ในกระเป๋า: เกรด B = <strong>{powB}</strong> · เกรด A = <strong>{powA}</strong> · เกรด S ={' '}
                    <strong>{powS}</strong>
                  </div>

                  {nextTier ? (
                    <div className="p-3 rounded bg-[#141926] border border-stone-800 space-y-2">
                      <div className="text-xs font-bold text-emerald-300">
                        เป้าหมายถัดไป: {nextTier.label} (+{nextTier.speedBonus} ความเร็ว, +{nextTier.statBonusPct}% ATK/MATK/DEF/HP)
                      </div>
                      <div className="text-xs font-mono-num text-stone-300">
                        ใช้ผงตะโก้: B ×{nextTier.powderB} · A ×{nextTier.powderA} · S ×{nextTier.powderS}
                      </div>
                      <button
                        type="button"
                        disabled={!canEvolve}
                        onClick={onEvolveMount}
                        className="px-5 py-2 rounded-md bg-pink-500 hover:bg-pink-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                      >
                        พัฒนาร่างสัตว์ขี่
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs font-bold text-amber-300">สัตว์ขี่พัฒนาร่างถึงขั้นสูงสุด (ร่าง 4 ตำนานเทวะ) แล้ว!</p>
                  )}
                </div>

                {/* Snack to Tako Powder */}
                <div className="p-4 rounded-md bg-[#0e1119] border border-stone-700 space-y-3">
                  <div>
                    <div className="text-sm font-bold text-pink-200">ย่อยขนมตะโก้จำแลงคู่หู → ผงตะโก้ (B / A / S)</div>
                    <p className="text-xs text-stone-400">
                      เปลี่ยนขนมจำแลงคู่หูในกระเป๋าเป็นผงตะโก้เกรด B, A หรือ S สำหรับใช้อัปเกรดร่างสัตว์ขี่
                    </p>
                  </div>
                  {(() => {
                    const snackItems = self.inventory
                      .map((inv) => ({ inv, conv: getPowderForSnackItemId(inv.itemId), def: getItemDef(inv.itemId) }))
                      .filter((x) => x.conv !== null);
                    if (snackItems.length === 0) {
                      return (
                        <p className="text-xs text-stone-500 py-2">
                          ยังไม่มีขนมตะโก้จำแลงคู่หูในกระเป๋า · สามารถแลกผงตะโก้ได้โดยตรงในแท็บ แลกของ
                        </p>
                      );
                    }
                    return (
                      <div className="space-y-2">
                        {snackItems.map(({ inv, conv, def }) => (
                          <div
                            key={inv.uid}
                            className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded bg-[#141926] border border-stone-800"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <AsuraItemIcon itemId={inv.itemId} wikiId={def?.wikiId} size={30} alt={def?.name ?? inv.itemId} />
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-stone-100 truncate">
                                  {def?.name ?? inv.itemId} <span className="font-mono-num text-amber-300">(×{inv.quantity})</span>
                                </div>
                                <div className="text-[11px] font-mono-num text-pink-300">
                                  ย่อยได้: ผงตะโก้เกรด {conv!.grade} ×{conv!.qty} ต่อชิ้น
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={!onPowderSnack}
                                onClick={() => onPowderSnack?.(inv.uid, 1)}
                                className="px-3 py-1 rounded bg-pink-500 hover:bg-pink-400 disabled:bg-stone-800 text-stone-950 font-bold text-xs cursor-pointer"
                              >
                                ย่อย ×1
                              </button>
                              {inv.quantity > 1 && (
                                <button
                                  type="button"
                                  disabled={!onPowderSnack}
                                  onClick={() => onPowderSnack?.(inv.uid, inv.quantity)}
                                  className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 text-stone-950 font-bold text-xs cursor-pointer"
                                >
                                  ทั้งหมด ×{inv.quantity}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })()}

          {/* 7. EXCHANGE */}
          {tab === 'exchange' && (
            <div className="space-y-3">
              {npcContext?.exchangeGroup === 'parvel' && npcContext.npcId && onNpcAction && (
                <div className="p-3.5 rounded-md bg-amber-950/25 border border-amber-500/50 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-xs font-bold text-amber-200">
                      ระบบอาจารย์-ศิษย์ พาเวลล์ (ค่าชื่อเสียงปัจจุบัน:{' '}
                      <span className="font-mono-num text-emerald-300">{self.mentorFame ?? 0} แต้ม</span>)
                    </div>
                    <div className="text-[11px] text-stone-300">
                      จับปาร์ตี้ 2 คนกับคาเดท Lv.1–21 เพื่อสะสมค่าชื่อเสียง · ใช้ 5 แต้มแลกดีเบียมสีแดง + โพชั่น หรือรับพรฟรี!
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNpcAction(npcContext.npcId!, 'parvel_blessing')}
                    className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer shrink-0"
                  >
                    {(self.mentorFame ?? 0) >= 5
                      ? 'แลก 5 ชื่อเสียง → ดีเบียม + โพชั่น + พร'
                      : 'รับพรอาจารย์-ศิษย์ & ฟื้นพลัง (ฟรี)'}
                  </button>
                </div>
              )}

              {npcContext?.exchangeGroup === 'marvel' && npcContext.npcId && onNpcAction && (() => {
                const nowMs = Date.now();
                const marvelRemSec =
                  self.marvelBuffUntil && self.marvelBuffUntil > nowMs
                    ? Math.ceil((self.marvelBuffUntil - nowMs) / 1000)
                    : 0;
                const prestige = self.mentorPrestige ?? 0;
                return (
                  <div className="p-3.5 rounded-md bg-sky-950/25 border border-sky-500/50 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-sky-200">
                          พรสายบารมี มาเวลล์ (ค่าบารมีปัจจุบัน:{' '}
                          <span className="font-mono-num text-amber-300">{prestige} แต้ม</span>)
                        </div>
                        <div className="text-[11px] text-stone-300">
                          ผู้เล่น Lv.61+ จับตี้ 2 คนพา Lv.21–60 ฟาร์มรับค่าบารมี หรือใช้เงินบิลล่าแลกบัฟได้ทันที
                        </div>
                      </div>
                      {marvelRemSec > 0 && (
                        <span className="text-xs font-mono-num font-bold text-emerald-300">
                          บัฟมาเวลล์ทำงานอยู่: {marvelRemSec}s
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {MARVEL_BLESSINGS.map((m) => {
                        const usePrestige = prestige >= m.prestigeCost;
                        const canPay = usePrestige || self.gold >= m.goldFallback;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            disabled={!canPay}
                            onClick={() => onNpcAction(npcContext.npcId!, 'marvel_buff', m.id)}
                            className="p-2.5 rounded bg-[#0e1119] border border-sky-500/40 hover:border-sky-300 disabled:opacity-50 text-left cursor-pointer"
                          >
                            <div className="text-xs font-bold text-sky-200">{m.name}</div>
                            <div className="text-[11px] text-stone-300 mt-0.5">{m.effectLabel}</div>
                            <div className="text-[11px] font-mono-num text-amber-300 mt-1 font-semibold">
                              {usePrestige ? `ใช้ ${m.prestigeCost} บารมี` : `ใช้ ${m.goldFallback} G`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'upgrade', label: 'มณี / จุติ / ฟิวชัน' },
                  { id: 'pet', label: 'คู่หู (ผอบ)' },
                  { id: 'mount', label: 'ผงตะโก้สัตว์ขี่' },
                  { id: 'gear', label: 'กล่องอุปกรณ์' },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setExchangeCat(c.id)}
                    className={`px-3 py-1 rounded text-xs font-semibold border cursor-pointer ${
                      exchangeCat === c.id
                        ? 'bg-amber-500 border-amber-300 text-stone-950 font-bold'
                        : 'bg-[#0e1119] border-stone-700 text-stone-300'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {ASURA_EXCHANGE_OFFERS.filter((o) => exchangeCat === 'all' || o.category === exchangeCat).map((offer) => {
                  const owned = countOf(offer.costItemId);
                  const costDef = getItemDef(offer.costItemId);
                  const rewardDef = getItemDef(offer.rewardItemId);
                  const costName = costDef?.name ?? offer.costItemId;
                  const canEx = owned >= offer.costQty;
                  return (
                    <div
                      key={offer.id}
                      className="p-3 rounded-md bg-[#0e1119] border border-stone-800 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AsuraItemIcon
                          itemId={offer.rewardItemId}
                          wikiId={rewardDef?.wikiId}
                          size={34}
                          alt={offer.title}
                          className="rounded border border-stone-700 bg-[#141824]"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-amber-100 truncate">{offer.title}</div>
                          <div className="text-[11px] text-stone-400">{offer.desc}</div>
                          <div className="text-[11px] font-mono-num mt-1 inline-flex items-center gap-1 flex-wrap">
                            <AsuraItemIcon itemId={offer.costItemId} wikiId={costDef?.wikiId} size={16} alt={costName} />
                            <span>
                              ต้องใช้: <strong className={canEx ? 'text-emerald-300' : 'text-rose-400'}>{costName} ({owned}/{offer.costQty})</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!canEx}
                        onClick={() => onExchangeItem(offer.id)}
                        className="px-3.5 py-2 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs shrink-0 cursor-pointer"
                      >
                        แลก
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 8. ARCHIVE SYSTEMS FROM IMPORTED DATA */}
          {tab === 'archives' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0e1119] border border-stone-800 rounded-md p-2.5">
                <div className="text-xs text-stone-300">
                  ข้อมูลจริงจากคลังไฟล์อสุรา (.dat):{' '}
                  {dpackCatalog ? (
                    <span className="text-amber-300 font-mono-num">
                      ดันเจี้ยน {dpackCatalog.counts.dungeons} · กิจกรรม {dpackCatalog.counts.events} · ห้องสมุด {dpackCatalog.counts.libraries} · พาส {dpackCatalog.counts.passes} · อาวุธ {dpackCatalog.counts.weapons} · ตรากิลด์ {dpackCatalog.counts.guildIcons}
                    </span>
                  ) : (
                    'กำลังโหลด...'
                  )}
                </div>
                {onOpenModal && (
                  <button
                    type="button"
                    onClick={() => onOpenModal('events')}
                    className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    เปิดหน้าต่างร่วมกิจกรรม & เทศกาล [V]
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {([
                  { id: 'dungeon', label: `ดันเจี้ยน (${dpackCatalog?.counts.dungeons ?? 14})` },
                  { id: 'event', label: `กิจกรรมอสุรา (${dpackCatalog?.counts.events ?? 22})` },
                  { id: 'library', label: `ห้องสมุด (${dpackCatalog?.counts.libraries ?? 9})` },
                  { id: 'pass', label: `พาส & แพ็กเกจ (${dpackCatalog?.counts.passes ?? 35})` },
                  { id: 'story', label: `เนื้อเรื่อง (${dpackCatalog?.counts.stories ?? 8})` },
                  { id: 'prof', label: `สายอาชีพเสริม (${dpackCatalog?.counts.professions ?? 13})` },
                  { id: 'weapon', label: `คลังอาวุธ (${dpackCatalog?.counts.weapons ?? 33})` },
                  { id: 'guildicon', label: `ตรากิลด์ (${dpackCatalog?.counts.guildIcons ?? 313})` },
                ] as const).map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      setArchiveSubTab(sub.id);
                      setGuildIconPage(0);
                    }}
                    className={`px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer ${
                      archiveSubTab === sub.id
                        ? 'bg-amber-500 border-amber-300 text-stone-950 font-bold'
                        : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              {!dpackCatalog ? (
                <div className="text-center text-xs text-stone-400 py-10">กำลังถอดรหัสข้อมูลคลังเกม...</div>
              ) : archiveSubTab === 'guildicon' ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-stone-300">
                    <span>ตรากิลด์ทั้งหมด {dpackCatalog.counts.guildIcons} แบบ</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={guildIconPage === 0}
                        onClick={() => setGuildIconPage((p) => Math.max(0, p - 1))}
                        className="px-2 py-1 rounded bg-stone-800 disabled:opacity-40 text-stone-200 cursor-pointer"
                      >
                        ก่อนหน้า
                      </button>
                      <span className="font-mono-num">
                        หน้า {guildIconPage + 1}/{Math.max(1, Math.ceil(dpackCatalog.counts.guildIcons / 60))}
                      </span>
                      <button
                        type="button"
                        disabled={(guildIconPage + 1) * 60 >= dpackCatalog.counts.guildIcons}
                        onClick={() => setGuildIconPage((p) => p + 1)}
                        className="px-2 py-1 rounded bg-stone-800 disabled:opacity-40 text-stone-200 cursor-pointer"
                      >
                        ถัดไป
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-6 sm:grid-cols-10 md:grid-cols-12 gap-2">
                    {Array.from(
                      { length: Math.min(60, Math.max(0, dpackCatalog.counts.guildIcons - guildIconPage * 60)) },
                      (_, i) => guildIconPage * 60 + i,
                    ).map((gid) => (
                      <div
                        key={gid}
                        className="flex flex-col items-center justify-center p-1.5 rounded bg-[#0e1119] border border-stone-800"
                        title={`ตรากิลด์ #${gid + 1}`}
                      >
                        <img
                          src={`/api/asura-pack/guildicon/${gid}.png`}
                          alt={`ตรากิลด์ #${gid + 1}`}
                          loading="lazy"
                          className="w-8 h-8 object-contain"
                        />
                        <span className="text-[9px] font-mono-num text-stone-400 mt-0.5">#{gid + 1}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {(archiveSubTab === 'dungeon'
                    ? dpackCatalog.dungeons
                    : archiveSubTab === 'event'
                      ? dpackCatalog.events
                      : archiveSubTab === 'library'
                        ? dpackCatalog.libraries
                        : archiveSubTab === 'pass'
                          ? dpackCatalog.passes
                          : archiveSubTab === 'story'
                            ? dpackCatalog.stories
                            : archiveSubTab === 'prof'
                              ? dpackCatalog.professions
                              : dpackCatalog.weapons
                  ).map((entry) => (
                    <div
                      key={entry.name}
                      className="p-2.5 rounded-md bg-[#0e1119] border border-stone-800 flex items-center gap-3"
                    >
                      <div className="w-20 h-16 rounded bg-[#090c14] border border-stone-700/80 flex items-center justify-center overflow-hidden shrink-0 p-1">
                        <img
                          src={`/api/asura-pack/preview/${archiveSubTab}/${encodeURIComponent(entry.name)}.png`}
                          alt={entry.title}
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-amber-100 truncate">{entry.title}</div>
                        <div className="text-[10px] font-mono-num text-stone-400 truncate">{entry.name}</div>
                        <div className="text-[10px] font-mono-num text-stone-500 mt-0.5">
                          {entry.width}×{entry.height} px · {entry.frameCount} เฟรม
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 11. ASURA SIMULATOR & SYSTEM AUDIT */}
          {tab === 'simulator' && (() => {
            const activeJobSkills = getJobActiveSkills(simConfig.jobId);
            const liveSim = simResult ?? simulateCombatEncounter(simConfig);
            const statKeys: StatKey[] = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
            const buffChoices: Array<{ id: '' | BuffProfileId; label: string }> = [
              { id: '', label: 'ไม่มีบัฟ' },
              { id: 'rally', label: getBuffProfileLabel('rally') },
              { id: 'berserk', label: getBuffProfileLabel('berserk') },
              { id: 'aspd', label: getBuffProfileLabel('aspd') },
              { id: 'precision', label: getBuffProfileLabel('precision') },
              { id: 'guard', label: getBuffProfileLabel('guard') },
              { id: 'magic_shield', label: getBuffProfileLabel('magic_shield') },
              { id: 'stealth', label: getBuffProfileLabel('stealth') },
              { id: 'c3_overdrive', label: getBuffProfileLabel('c3_overdrive') },
            ];

            return (
              <div className="space-y-4">
                {/* Action Header */}
                <div className="p-3.5 rounded-md bg-[#0e1119] border border-stone-700 flex flex-wrap items-center justify-between gap-2.5">
                  <div>
                    <div className="text-sm font-bold text-amber-200 flex items-center gap-2">
                      <Activity className="w-4 h-4 text-sky-400" />
                      ห้องจำลองการต่อสู้และตรวจสอบระบบอสุรา (Asura Simulator)
                    </div>
                    <div className="text-[11px] text-stone-300 mt-0.5">
                      คำนวณตาราง 8 ธาตุ (รวมกฎฮีลธาตุเดียวกัน) · ดีเบียม 7 สี · เพดาน ASPD 216 · ลดร่ายสูงสุด 50% · เฟสบอส 2-3
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const next = buildSimConfigFromPlayer(self, simConfig.monsterId);
                        setSimConfig(next);
                        setSimResult(simulateCombatEncounter(next));
                      }}
                      className="px-3 py-1.5 rounded border border-stone-600 bg-[#141926] hover:border-sky-400 text-xs font-bold text-sky-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      ดึงค่าตัวละครปัจจุบัน
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimResult(simulateCombatEncounter(simConfig))}
                      className="px-3.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      จำลองการต่อสู้
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuditReport(runAsuraSystemAudit())}
                      className="px-3 py-1.5 rounded border border-emerald-500/70 bg-emerald-950/50 hover:bg-emerald-900/60 text-xs font-bold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      ตรวจสอบระบบเกม (Audit)
                    </button>
                  </div>
                </div>

                {/* Same-Element Heal Alert */}
                {liveSim.sameElementHealWarning && (
                  <div className="p-3 rounded-md bg-rose-950/60 border border-rose-500/80 flex items-center gap-2.5 text-xs text-rose-100">
                    <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" />
                    <span>
                      <strong>คำเตือนธาตุเดียวกัน!</strong> การโจมตีด้วย <strong>{liveSim.effectiveAttackElement}</strong> ใส่{' '}
                      <strong>{liveSim.monsterName} ({liveSim.monsterElement})</strong> จะกลายเป็นการฟื้นฟูเลือดให้เป้าหมาย +50% (ตัวเลขสีชมพู-แดง)
                    </span>
                  </div>
                )}

                {/* Configuration Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {/* Left: Build & Gear */}
                  <div className="p-3.5 rounded-md bg-[#0e1119] border border-stone-800 space-y-3">
                    <div className="text-xs font-bold text-amber-200">1. ตั้งค่าสายอาชีพ สเตตัส และอุปกรณ์</div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <label className="text-[11px] text-stone-300 space-y-1 col-span-2 sm:col-span-1">
                        <span>อาชีพ (22 อาชีพ)</span>
                        <select
                          value={simConfig.jobId}
                          onChange={(e) => {
                            const jobId = e.target.value as JobId;
                            setSimConfig((prev) => ({
                              ...prev,
                              jobId,
                              weaponItemId: JOBS[jobId]?.starterWeaponId,
                              skillId: null,
                            }));
                          }}
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs text-stone-100"
                        >
                          {JOB_ORDER.map((jid) => (
                            <option key={jid} value={jid}>
                              {JOBS[jid].name} ({JOBS[jid].race === 'human' ? 'มนุษย์' : 'อสุรา'})
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-[11px] text-stone-300 space-y-1">
                        <span>เลเวล (1-99)</span>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={simConfig.level}
                          onChange={(e) =>
                            setSimConfig((prev) => ({ ...prev, level: Math.max(1, Math.min(99, Number(e.target.value) || 1)) }))
                          }
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs font-mono-num text-stone-100"
                        />
                      </label>

                      <label className="text-[11px] text-stone-300 space-y-1">
                        <span>จุติตัวละคร (0-6)</span>
                        <input
                          type="number"
                          min={0}
                          max={6}
                          value={simConfig.rebirthCount ?? 0}
                          onChange={(e) =>
                            setSimConfig((prev) => ({ ...prev, rebirthCount: Math.max(0, Math.min(6, Number(e.target.value) || 0)) }))
                          }
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs font-mono-num text-stone-100"
                        />
                      </label>
                    </div>

                    {/* 6 Base Stats */}
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {statKeys.map((sk) => (
                        <label key={sk} className="text-[10px] text-stone-400 space-y-0.5 uppercase">
                          <span>{sk}</span>
                          <input
                            type="number"
                            min={1}
                            max={199}
                            value={simConfig.baseStats[sk] ?? 5}
                            onChange={(e) => {
                              const val = Math.max(1, Math.min(199, Number(e.target.value) || 1));
                              setSimConfig((prev) => ({
                                ...prev,
                                baseStats: { ...prev.baseStats, [sk]: val },
                              }));
                            }}
                            className="w-full px-1.5 py-1 rounded bg-[#141926] border border-stone-700 text-xs font-mono-num text-amber-200"
                          />
                        </label>
                      ))}
                    </div>

                    {/* Debium + Element + C3 */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <label className="text-[11px] text-stone-300 space-y-1">
                        <span>ตีบวกอาวุธ/เกราะ (+0..16)</span>
                        <input
                          type="number"
                          min={0}
                          max={16}
                          value={simConfig.weaponPlus}
                          onChange={(e) => {
                            const plus = Math.max(0, Math.min(16, Number(e.target.value) || 0));
                            setSimConfig((prev) => ({ ...prev, weaponPlus: plus, armorPlus: plus }));
                          }}
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs font-mono-num text-orange-300"
                        />
                      </label>

                      <label className="text-[11px] text-stone-300 space-y-1">
                        <span>ดีเบียม (7 สี)</span>
                        <select
                          value={simConfig.weaponDebiumColor ?? 'red'}
                          onChange={(e) => {
                            const c = e.target.value as DebiumColorId;
                            setSimConfig((prev) => ({ ...prev, weaponDebiumColor: c, armorDebiumColor: c }));
                          }}
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs text-stone-100"
                        >
                          {DEBIUM_COLOR_STONES.map((st) => (
                            <option key={st.colorId} value={st.colorId}>
                              {st.name.replace(' แห่ง', ' · ')}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-[11px] text-stone-300 space-y-1">
                        <span>ธาตุโจมตี</span>
                        <select
                          value={simConfig.weaponElement}
                          onChange={(e) =>
                            setSimConfig((prev) => ({ ...prev, weaponElement: e.target.value as WeaponElement }))
                          }
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs text-stone-100"
                        >
                          {ELEMENT_OPTIONS.map((el) => (
                            <option key={el} value={el}>
                              {el}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="text-[11px] text-stone-300 space-y-1">
                        <span>ธาตุชุดเกราะ (ป้องกัน)</span>
                        <select
                          value={simConfig.armorElement}
                          onChange={(e) =>
                            setSimConfig((prev) => ({ ...prev, armorElement: e.target.value as WeaponElement }))
                          }
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs text-stone-100"
                        >
                          {ELEMENT_OPTIONS.map((el) => (
                            <option key={el} value={el}>
                              {el}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <label className="inline-flex items-center gap-2 text-xs text-stone-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(simConfig.c3Awakened)}
                          onChange={(e) => setSimConfig((prev) => ({ ...prev, c3Awakened: e.target.checked }))}
                          className="accent-fuchsia-500"
                        />
                        <span>ปลุกพลัง คลาส 3 (Awakened C3)</span>
                      </label>
                      <span className="text-[10px] font-mono-num text-stone-400">
                        {DEBIUM_COLOR_STONES.find((s) => s.colorId === simConfig.weaponDebiumColor)?.statSummary}
                      </span>
                    </div>
                  </div>

                  {/* Right: Skill, Buff, Target Monster */}
                  <div className="p-3.5 rounded-md bg-[#0e1119] border border-stone-800 space-y-3">
                    <div className="text-xs font-bold text-sky-200">2. เลือกสกิล บัฟ และเป้าหมายมอนสเตอร์/บอส</div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <label className="text-[11px] text-stone-300 space-y-1">
                        <span>การโจมตี / สกิล</span>
                        <select
                          value={simConfig.skillId ?? ''}
                          onChange={(e) =>
                            setSimConfig((prev) => ({ ...prev, skillId: e.target.value || null }))
                          }
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs text-stone-100"
                        >
                          <option value="">โจมตีปกติ (Basic Attack)</option>
                          {activeJobSkills
                            .filter((sk) => sk.kind === 'damage' || sk.kind === 'dash')
                            .map((sk) => (
                              <option key={sk.id} value={sk.id}>
                                {sk.name} (×{sk.multiplier}{sk.isC3 ? ' · C3' : ''})
                              </option>
                            ))}
                        </select>
                      </label>

                      <label className="text-[11px] text-stone-300 space-y-1">
                        <span>บัฟจำลอง</span>
                        <select
                          value={simConfig.buffProfile ?? ''}
                          onChange={(e) =>
                            setSimConfig((prev) => ({
                              ...prev,
                              buffProfile: (e.target.value || null) as BuffProfileId | null,
                            }))
                          }
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs text-stone-100"
                        >
                          {buffChoices.map((b) => (
                            <option key={b.id || 'none'} value={b.id}>
                              {b.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <label className="text-[11px] text-stone-300 space-y-1">
                        <span>ค้นหามอนสเตอร์ / บอส</span>
                        <input
                          type="text"
                          value={simMonsterFilter}
                          onChange={(e) => setSimMonsterFilter(e.target.value)}
                          placeholder="พิมพ์ชื่อ หรือ ธาตุ..."
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs text-stone-100"
                        />
                      </label>
                      <label className="text-[11px] text-stone-300 space-y-1 sm:col-span-2">
                        <span>เป้าหมาย ({Object.keys(MONSTERS).length} ชนิด)</span>
                        <select
                          value={simConfig.monsterId}
                          onChange={(e) => setSimConfig((prev) => ({ ...prev, monsterId: e.target.value }))}
                          className="w-full px-2 py-1.5 rounded bg-[#141926] border border-stone-700 text-xs text-stone-100"
                        >
                          {simMonsterOptions.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.isBoss ? '[BOSS] ' : ''}Lv.{m.level} {m.name} ({m.element || 'ปกติ'} · HP {m.maxHp.toLocaleString()})
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {/* Derived Stats Preview */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 pt-1 text-[11px] font-mono-num bg-[#141926] border border-stone-800 rounded p-2">
                      <div>ATK: <strong className="text-amber-200">{liveSim.derived.atk}</strong></div>
                      <div>MATK: <strong className="text-violet-300">{liveSim.derived.matk}</strong></div>
                      <div>DEF/MDEF: <strong className="text-emerald-300">{liveSim.derived.def}/{liveSim.derived.mdef}</strong></div>
                      <div>HIT/FLEE: <strong className="text-stone-100">{liveSim.derived.hit}/{liveSim.derived.flee}</strong></div>
                      <div>ASPD: <strong className="text-sky-300">{liveSim.derived.aspdScore ?? 150}/216</strong></div>
                      <div>CRIT: <strong className="text-amber-300">{Math.round(liveSim.derived.critChance * 100)}%</strong></div>
                      <div>ลดร่าย: <strong className="text-cyan-300">-{liveSim.derived.castSpeedPct ?? 0}%</strong></div>
                      <div>Block: <strong className="text-orange-300">{liveSim.derived.blockChancePct ?? 0}%</strong></div>
                      <div>ต้านคริ: <strong className="text-lime-300">{liveSim.derived.critResistPct ?? 0}%</strong></div>
                      <div>ตัวคูณธาตุ: <strong className={
                        liveSim.elementRelation === 'weak' ? 'text-sky-300' :
                        liveSim.elementRelation === 'heal' ? 'text-rose-400' :
                        liveSim.elementRelation === 'resist' ? 'text-amber-500' : 'text-stone-200'
                      }>
                        {liveSim.elementRelation === 'heal' ? 'HEAL +50%' : `×${liveSim.elementMultiplier}`}
                      </strong></div>
                    </div>
                  </div>
                </div>

                {/* Simulation Results */}
                <div className="p-3.5 rounded-md bg-[#0e1119] border border-stone-700 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-stone-100 flex items-center gap-2">
                      <span>ผลการจำลอง: {liveSim.jobName} vs {liveSim.monsterName}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                          liveSim.outcome === 'victory'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                            : liveSim.outcome === 'defeat'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                        }`}
                      >
                        {liveSim.outcome === 'victory' ? 'ชนะ (VICTORY)' : liveSim.outcome === 'defeat' ? 'พ่ายแพ้ (DEFEAT)' : 'หมดเวลา (TIMEOUT)'}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-num text-stone-400">
                      ระยะเวลา: {liveSim.durationSec} วินาที · เหลือ HP ผู้เล่น {liveSim.remainingPlayerHp.toLocaleString()}/{liveSim.derived.maxHp.toLocaleString()}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs font-mono-num">
                    <div className="p-2 rounded bg-[#141926] border border-stone-800">
                      <div className="text-[10px] text-stone-400">Player DPS</div>
                      <div className="font-bold text-amber-300">{liveSim.playerDps.toLocaleString()}/s</div>
                    </div>
                    <div className="p-2 rounded bg-[#141926] border border-stone-800">
                      <div className="text-[10px] text-stone-400">Monster DPS</div>
                      <div className="font-bold text-rose-300">{liveSim.monsterDps.toLocaleString()}/s</div>
                    </div>
                    <div className="p-2 rounded bg-[#141926] border border-stone-800">
                      <div className="text-[10px] text-stone-400">ความแม่นยำ (HIT)</div>
                      <div className="font-bold text-sky-300">{liveSim.hitRatePct}%</div>
                    </div>
                    <div className="p-2 rounded bg-[#141926] border border-stone-800">
                      <div className="text-[10px] text-stone-400">ติดคริ (CRIT)</div>
                      <div className="font-bold text-yellow-300">{liveSim.critRatePct}%</div>
                    </div>
                    <div className="p-2 rounded bg-[#141926] border border-stone-800">
                      <div className="text-[10px] text-stone-400">หลบหลีก (EVADE)</div>
                      <div className="font-bold text-emerald-300">{liveSim.evadeRatePct}%</div>
                    </div>
                    <div className="p-2 rounded bg-[#141926] border border-stone-800">
                      <div className="text-[10px] text-stone-400">ดาเมจรวมที่ทำได้</div>
                      <div className="font-bold text-stone-100">{liveSim.totalDamageDealt.toLocaleString()}</div>
                    </div>
                  </div>

                  {/* Combat Log */}
                  <div className="max-h-48 overflow-y-auto rpg-scroll rounded bg-[#090c14] border border-stone-800 p-2.5 space-y-1 text-[11px] font-mono-num">
                    {liveSim.logs.map((entry, idx) => (
                      <div
                        key={idx}
                        className={
                          entry.tone === 'crit'
                            ? 'text-amber-300 font-bold'
                            : entry.tone === 'weak'
                              ? 'text-sky-300 font-semibold'
                              : entry.tone === 'resist'
                                ? 'text-amber-500'
                                : entry.tone === 'heal'
                                  ? 'text-rose-400 font-semibold'
                                  : entry.tone === 'boss'
                                    ? 'text-fuchsia-300 font-bold'
                                    : entry.tone === 'danger'
                                      ? 'text-red-400'
                                      : entry.tone === 'miss'
                                        ? 'text-stone-500'
                                        : 'text-stone-300'
                        }
                      >
                        [{entry.timeSec.toFixed(2)}s] {entry.text}
                      </div>
                    ))}
                  </div>
                </div>

                {/* System Audit Report */}
                {auditReport && (
                  <div className="p-3.5 rounded-md bg-[#0e1119] border border-emerald-700/60 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        รายงานตรวจสอบความถูกต้องของระบบอสุรา (System Audit)
                      </span>
                      <span className="font-mono-num font-bold text-emerald-200">
                        ผ่าน {auditReport.passedChecks}/{auditReport.totalChecks} รายการ
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {auditReport.checks.map((chk) => (
                        <div
                          key={chk.id}
                          className={`p-2 rounded border text-xs flex flex-wrap items-center justify-between gap-2 ${
                            chk.passed ? 'bg-emerald-950/25 border-emerald-800/60' : 'bg-rose-950/40 border-rose-700'
                          }`}
                        >
                          <div>
                            <div className="font-bold text-stone-100">{chk.title}</div>
                            <div className="text-[11px] font-mono-num text-stone-400">{chk.detail}</div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono-num ${
                              chk.passed ? 'bg-emerald-500 text-stone-950' : 'bg-rose-500 text-white'
                            }`}
                          >
                            {chk.passed ? 'PASS' : 'FAIL'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
