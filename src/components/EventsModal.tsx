import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarHeart,
  CheckCircle2,
  Compass,
  Flame,
  Gift,
  HeartHandshake,
  RotateCcw,
  Search,
  Sparkles,
  Swords,
  Ticket,
  Trophy,
  X,
} from 'lucide-react';
import {
  ASURA_EVENTS,
  ASURA_EVENT_EXCHANGE_OFFERS,
  EVENT_CURRENCY_ITEMS,
  EVENT_TITLES,
  RANDOM_RIDE_MOUNT_POOL,
  getAsuraEventById,
  getSeasonalEventForDate,
  type AsuraEventDef,
} from '../shared/asuraEventsData';
import { getFashionItem } from '../shared/fashionData';
import { CLASSES, MAPS } from '../shared/gameData';
import { getItemDef } from '../shared/rules';
import type { PlayerState, ServerEventStateView } from '../shared/types';
import { AsuraItemIcon } from './AsuraItemIcon';
import { MountSpriteThumb } from './MountSpriteThumb';

export type EventsModalActionPayload = {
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
};

interface EventsModalProps {
  self: PlayerState;
  eventWorld?: ServerEventStateView | null;
  onClose: () => void;
  onEventAction: (payload: EventsModalActionPayload) => void;
}

type EventTabId = 'seasonal' | 'all' | 'exchange' | 'minigames';

interface MatchCardTile {
  uid: number;
  pairId: string;
  label: string;
  wikiId: number;
  flipped: boolean;
  matched: boolean;
}

const MATCH_CARD_PAIRS: Array<{ pairId: string; label: string; wikiId: number }> = [
  { pairId: 'coin', label: 'เหรียญกิจกรรม', wikiId: 30112 },
  { pairId: 'ticket', label: 'ตั๋วแลกรางวัล', wikiId: 2039 },
  { pairId: 'angpao', label: 'อั่งเปาตรุษจีน', wikiId: 20185 },
  { pairId: 'choco', label: 'ช็อคโกแลตวาเลนไทน์', wikiId: 20016 },
  { pairId: 'krathong', label: 'กระทงอสุรา', wikiId: 10445 },
  { pairId: 'orb', label: 'ชิ้นส่วนลูกแก้ว', wikiId: 6537 },
];

function buildShuffledDeck(): MatchCardTile[] {
  const raw = [...MATCH_CARD_PAIRS, ...MATCH_CARD_PAIRS].map((p, idx) => ({
    uid: idx + 1,
    pairId: p.pairId,
    label: p.label,
    wikiId: p.wikiId,
    flipped: false,
    matched: false,
  }));
  for (let i = raw.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = raw[i];
    raw[i] = raw[j];
    raw[j] = tmp;
  }
  return raw;
}

function getTodayDateKeyClient(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const EventsModal: React.FC<EventsModalProps> = ({
  self,
  eventWorld,
  onClose,
  onEventAction,
}) => {
  const fallbackSeason = useMemo(() => getSeasonalEventForDate(Date.now()), []);
  const activeEventId = eventWorld?.activeEventId ?? fallbackSeason.id;
  const activeEvent = useMemo(
    () => getAsuraEventById(activeEventId) ?? fallbackSeason,
    [activeEventId, fallbackSeason],
  );

  const [tab, setTab] = useState<EventTabId>('seasonal');
  const [selectedEventId, setSelectedEventId] = useState<string>(activeEvent.id);
  const [searchText, setSearchText] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'seasonal' | 'special'>('all');
  const [exchangeFilterEventId, setExchangeFilterEventId] = useState<string>('all');
  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  // Match-Card Minigame local board state
  const [mcDeck, setMcDeck] = useState<MatchCardTile[]>([]);
  const [mcPickIndices, setMcPickIndices] = useState<number[]>([]);
  const [mcMoves, setMcMoves] = useState(0);
  const [mcPlaying, setMcPlaying] = useState(false);
  const [mcCompleted, setMcCompleted] = useState(false);
  const [mcLocked, setMcLocked] = useState(false);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const selectedEvent: AsuraEventDef = useMemo(
    () => getAsuraEventById(selectedEventId) ?? activeEvent,
    [selectedEventId, activeEvent],
  );

  const countInv = (itemId: string): number => {
    let sum = 0;
    for (const it of self.inventory) {
      if (it.itemId === itemId && !it.wrappedItem) sum += it.quantity;
    }
    return sum;
  };

  const coinsCount = countInv(EVENT_CURRENCY_ITEMS.COIN);
  const ticketsCount = countInv(EVENT_CURRENCY_ITEMS.TICKET);
  const premiumTicketsCount = countInv(EVENT_CURRENCY_ITEMS.PREMIUM_TICKET);
  const orbShardsCount = countInv(EVENT_CURRENCY_ITEMS.ORB_SHARD);

  const evState = self.eventState;
  const todayKey = evState?.dailyDateKey ?? getTodayDateKeyClient();
  const checkedInIds = evState?.dailyCheckinEventIds ?? [];
  const claimedMissions = evState?.claimedEventMissionIds ?? [];
  const eventKillsById = evState?.eventKillsById ?? {};
  const matchCardPlaysToday = evState?.matchCardPlaysToday ?? 0;
  const matchCardWinsTotal = evState?.matchCardWinsTotal ?? 0;
  const campfireRemainingSec =
    evState?.campfireBuffUntil && evState.campfireBuffUntil > nowTick
      ? Math.ceil((evState.campfireBuffUntil - nowTick) / 1000)
      : 0;
  const basicResetUsedToday = evState?.lastBasicResetDateKey === todayKey;

  const refundableStatPoints = useMemo(() => {
    const starter = CLASSES[self.classId]?.baseStats ?? CLASSES.cadet.baseStats;
    const keys: Array<'str' | 'agi' | 'vit' | 'int' | 'dex' | 'luk'> = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
    let total = 0;
    for (const k of keys) {
      const cur = self.baseStats[k] ?? 5;
      const baseMin = Math.min(cur, starter[k] ?? 5);
      total += Math.max(0, cur - baseMin);
    }
    return total;
  }, [self.baseStats, self.classId]);

  const seasonalEvents = useMemo(
    () => ASURA_EVENTS.filter((e) => e.category === 'seasonal'),
    [],
  );

  const filteredEvents = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return ASURA_EVENTS.filter((e) => {
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        e.name.toLowerCase().includes(q) ||
        e.shortName.toLowerCase().includes(q) ||
        e.seasonLabel.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, searchText]);

  const filteredOffers = useMemo(() => {
    return ASURA_EVENT_EXCHANGE_OFFERS.filter((offer) => {
      if (exchangeFilterEventId === 'all') return true;
      if (exchangeFilterEventId === 'fashion') return Boolean(offer.rewardFashionKey);
      return offer.eventId === exchangeFilterEventId;
    });
  }, [exchangeFilterEventId]);

  const getMissionProgress = (mission: AsuraEventDef['missions'][number]): number => {
    if (mission.kind === 'event_kills') return eventKillsById[mission.eventId] ?? 0;
    if (mission.kind === 'total_kills') return self.activityStats?.dailyKills ?? 0;
    if (mission.kind === 'boss_kills') return self.activityStats?.dailyBossKills ?? 0;
    if (mission.kind === 'matchcard_wins') return matchCardWinsTotal;
    if (mission.kind === 'daily_checkin') return checkedInIds.includes(mission.eventId) ? 1 : 0;
    return 0;
  };

  const handleStartMatchCard = () => {
    if (matchCardPlaysToday >= 5) return;
    setMcDeck(buildShuffledDeck());
    setMcPickIndices([]);
    setMcMoves(0);
    setMcCompleted(false);
    setMcLocked(false);
    setMcPlaying(true);
    onEventAction({ action: 'matchcard_start', eventId: 'event_matchcard' });
  };

  const handleFlipCard = (idx: number) => {
    if (!mcPlaying || mcLocked || mcCompleted) return;
    const target = mcDeck[idx];
    if (!target || target.flipped || target.matched) return;

    const nextDeck = mcDeck.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextPicks = [...mcPickIndices, idx];
    setMcDeck(nextDeck);

    if (nextPicks.length < 2) {
      setMcPickIndices(nextPicks);
      return;
    }

    const [aIdx, bIdx] = nextPicks;
    const nextMoves = mcMoves + 1;
    setMcMoves(nextMoves);
    setMcPickIndices([]);

    if (nextDeck[aIdx].pairId === nextDeck[bIdx].pairId) {
      const matchedDeck = nextDeck.map((c, i) =>
        i === aIdx || i === bIdx ? { ...c, matched: true, flipped: true } : c,
      );
      setMcDeck(matchedDeck);
      if (matchedDeck.every((c) => c.matched)) {
        setMcCompleted(true);
        setMcPlaying(false);
        onEventAction({ action: 'matchcard_complete', eventId: 'event_matchcard', moves: nextMoves });
      }
    } else {
      setMcLocked(true);
      window.setTimeout(() => {
        setMcDeck((prev) =>
          prev.map((c, i) => (i === aIdx || i === bIdx ? { ...c, flipped: false } : c)),
        );
        setMcLocked(false);
      }, 620);
    }
  };

  const renderEventDetailCard = (ev: AsuraEventDef) => {
    const isActive = ev.id === activeEvent.id;
    const isCheckedIn = checkedInIds.includes(ev.id);
    const hubMapName = MAPS[ev.hubMapId]?.name ?? ev.hubMapId;
    const battleMapName = MAPS[ev.battleMapId]?.name ?? ev.battleMapId;
    const evTitle = EVENT_TITLES[ev.id];
    const hasTitle = Boolean(evTitle && self.unlockedTitles?.includes(evTitle));

    return (
      <div className="bg-[#0e1119] border border-slate-700/80 rounded-lg p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: ev.themeColor }}
              />
              <h3 className="text-base font-bold text-amber-300">{ev.name}</h3>
              {isActive ? (
                <span className="px-2 py-0.5 rounded bg-emerald-950/90 border border-emerald-500/60 text-emerald-300 text-[10px] font-bold">
                  กำลังเปิดใช้งานในโลกอสุรา
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px]">
                  {ev.seasonLabel}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-300 mt-1">{ev.description}</p>
            <p className="text-[11px] text-slate-400 mt-0.5 italic">{ev.storyLore}</p>
          </div>
          {!isActive && (
            <button
              type="button"
              onClick={() => onEventAction({ action: 'activate', eventId: ev.id })}
              className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs transition shrink-0"
            >
              เปิดใช้งานเทศกาลนี้
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div className="rounded border border-slate-800 bg-slate-950/60 p-2.5">
            <div className="text-[10px] uppercase tracking-wider text-amber-400 font-semibold mb-1">
              บัฟประจำกิจกรรม
            </div>
            <div className="text-xs text-emerald-300 font-medium">{ev.buffSummary}</div>
            {evTitle && (
              <div className="mt-1.5 text-[11px] text-slate-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>ฉายาประจำเทศกาล:</span>
                <span className={hasTitle ? 'text-amber-300 font-semibold' : 'text-slate-300'}>
                  {evTitle} {hasTitle ? '(ปลดล็อกแล้ว)' : ''}
                </span>
              </div>
            )}
          </div>

          <div className="rounded border border-slate-800 bg-slate-950/60 p-2.5 flex flex-col justify-between gap-2">
            <div className="text-[10px] uppercase tracking-wider text-sky-400 font-semibold">
              สถานที่จัดงาน & สนามกิจกรรม
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onEventAction({ action: 'warp_event', eventId: ev.id, offerId: 'hub' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] text-sky-200 transition"
              >
                <Compass className="w-3.5 h-3.5" />
                จุดรวมพล: {hubMapName}
              </button>
              <button
                type="button"
                onClick={() => onEventAction({ action: 'warp_event', eventId: ev.id, offerId: 'battle' })}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] text-rose-200 transition"
              >
                <Swords className="w-3.5 h-3.5" />
                สนามกิจกรรม: {battleMapName}
              </button>
              {ev.waveMonsterIds && ev.waveMonsterIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onEventAction({ action: 'spawn_wave', eventId: ev.id })}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-900/70 hover:bg-rose-800 border border-rose-500/60 text-[11px] text-rose-100 font-semibold transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  ปล่อยเวฟมอนสเตอร์เทศกาล
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Daily Check-in Reward */}
        <div className="rounded border border-amber-500/35 bg-amber-950/20 p-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Gift className="w-4 h-4" />
              เช็กอินรับของขวัญประจำวัน ({ev.shortName})
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-200">
              <span className="text-amber-300 font-semibold">+{ev.dailyCheckinReward.gold.toLocaleString()} G</span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/80 border border-slate-700">
                <AsuraItemIcon itemId={EVENT_CURRENCY_ITEMS.COIN} size={16} />
                เหรียญกิจกรรม ×{ev.dailyCheckinReward.coins}
              </span>
              {ev.dailyCheckinReward.items.map((it) => {
                const def = getItemDef(it.itemId);
                return (
                  <span
                    key={it.itemId}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/80 border border-slate-700"
                  >
                    <AsuraItemIcon itemId={it.itemId} size={16} />
                    {def?.name ?? it.itemId} ×{it.qty}
                  </span>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            disabled={isCheckedIn}
            onClick={() => onEventAction({ action: 'checkin', eventId: ev.id })}
            className={`px-3.5 py-1.5 rounded text-xs font-bold transition shrink-0 ${
              isCheckedIn
                ? 'bg-emerald-950/70 border border-emerald-700 text-emerald-400 cursor-default'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            {isCheckedIn ? 'รับของขวัญวันนี้แล้ว' : 'เช็กอินรับรางวัล'}
          </button>
        </div>

        {/* Special Mechanic Quick Launcher */}
        {ev.specialMechanic && (
          <div className="rounded border border-cyan-500/40 bg-cyan-950/20 p-2.5 flex items-center justify-between gap-3">
            <span className="text-xs text-cyan-200">
              กิจกรรมนี้มีระบบมินิเกม/สิทธิ์พิเศษประจำกิจกรรมพร้อมใช้งานทันที
            </span>
            <button
              type="button"
              onClick={() => setTab('minigames')}
              className="px-3 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-xs font-bold shrink-0"
            >
              เปิดมินิเกม & กิจกรรมพิเศษ
            </button>
          </div>
        )}

        {/* Missions List */}
        <div>
          <div className="text-xs font-bold text-slate-200 mb-2 flex items-center justify-between">
            <span>ภารกิจประจำกิจกรรม ({ev.missions.length} รายการ)</span>
            <button
              type="button"
              onClick={() => {
                setExchangeFilterEventId(ev.id);
                setTab('exchange');
              }}
              className="text-[11px] text-amber-300 hover:text-amber-200 underline"
            >
              ดูของรางวัลแลกเหรียญของกิจกรรมนี้
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {ev.missions.map((m) => {
              const claimKey = `${todayKey}::${m.id}`;
              const isClaimed = claimedMissions.includes(claimKey);
              const prog = getMissionProgress(m);
              const pct = Math.min(100, Math.round((prog / Math.max(1, m.target)) * 100));
              const canClaim = !isClaimed && prog >= m.target;
              return (
                <div
                  key={m.id}
                  className="rounded border border-slate-800 bg-slate-950/70 p-2.5 flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-100">{m.title}</div>
                    <div className="text-[11px] text-slate-400">{m.description}</div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-800 rounded overflow-hidden max-w-[200px]">
                        <div
                          className={`h-full transition-all ${canClaim || isClaimed ? 'bg-emerald-500' : 'bg-amber-500'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-slate-300">
                        {Math.min(prog, m.target)}/{m.target}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-amber-300">
                      <span>+{m.rewardGold.toLocaleString()} G</span>
                      <span>เหรียญกิจกรรม ×{m.rewardCoins}</span>
                      {m.rewardTickets ? <span>ตั๋วแลกรางวัล ×{m.rewardTickets}</span> : null}
                      {m.rewardItems?.map((ri) => (
                        <span key={ri.itemId} className="text-sky-300">
                          {getItemDef(ri.itemId)?.name ?? ri.itemId} ×{ri.qty}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!canClaim}
                    onClick={() => onEventAction({ action: 'claim_mission', missionId: m.id, eventId: ev.id })}
                    className={`px-3 py-1.5 rounded text-xs font-bold transition shrink-0 ${
                      isClaimed
                        ? 'bg-emerald-950/60 border border-emerald-700/60 text-emerald-400 cursor-default'
                        : canClaim
                          ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 border border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isClaimed ? 'รับแล้ว' : canClaim ? 'รับรางวัล' : 'ยังไม่ครบ'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div className="w-full max-w-5xl max-h-[90vh] bg-[#151924] border border-amber-500/70 rounded-lg shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-[#0e1119] border-b border-amber-500/40 shrink-0">
          <div className="flex items-center gap-2.5">
            <CalendarHeart className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold text-amber-300 leading-tight">
                ระบบกิจกรรม & เทศกาลอสุรา (Asura Events & Festivals)
              </h2>
              <p className="text-[11px] text-slate-400">
                รวมกิจกรรมทั้ง 25 รายการ เทศกาลตามฤดูกาล ร้านแลกแฟชั่น และมินิเกมประจำเซิร์ฟเวอร์
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            aria-label="ปิดหน้าต่างกิจกรรม"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Festival Banner & Currency Wallet */}
        <div className="px-4 py-2.5 bg-gradient-to-r from-[#1b1f2e] via-[#171c2b] to-[#1a1526] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] font-bold">
                กิจกรรมที่เปิดใช้อยู่
              </span>
              <span className="text-sm font-bold text-white">{activeEvent.name}</span>
              {eventWorld?.activeWaveAliveCount ? (
                <span className="px-2 py-0.5 rounded bg-rose-950/90 border border-rose-500/60 text-rose-200 text-[10px] font-semibold">
                  เวฟบุก {MAPS[eventWorld.activeWaveMapId ?? activeEvent.battleMapId]?.name}: เหลือ {eventWorld.activeWaveAliveCount} ตัว
                </span>
              ) : null}
              {campfireRemainingSec > 0 && (
                <span className="px-2 py-0.5 rounded bg-orange-950/90 border border-orange-500/60 text-orange-200 text-[10px] font-semibold">
                  บัฟแคมป์ไฟ {Math.floor(campfireRemainingSec / 60)}:{String(campfireRemainingSec % 60).padStart(2, '0')}
                </span>
              )}
            </div>
            <div className="text-[11px] text-emerald-300">{activeEvent.buffSummary}</div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0e1119] border border-slate-700/80">
              <AsuraItemIcon itemId={EVENT_CURRENCY_ITEMS.COIN} size={18} />
              <span className="text-slate-300">เหรียญ:</span>
              <span className="font-bold text-amber-300">{coinsCount}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0e1119] border border-slate-700/80">
              <AsuraItemIcon itemId={EVENT_CURRENCY_ITEMS.TICKET} size={18} />
              <span className="text-slate-300">ตั๋ว:</span>
              <span className="font-bold text-sky-300">{ticketsCount}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0e1119] border border-slate-700/80">
              <AsuraItemIcon itemId={EVENT_CURRENCY_ITEMS.PREMIUM_TICKET} size={18} />
              <span className="text-slate-300">พรีเมี่ยม:</span>
              <span className="font-bold text-fuchsia-300">{premiumTicketsCount}</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#0e1119] border border-slate-700/80">
              <AsuraItemIcon itemId={EVENT_CURRENCY_ITEMS.ORB_SHARD} size={18} />
              <span className="text-slate-300">ลูกแก้ว:</span>
              <span className="font-bold text-emerald-300">{orbShardsCount}</span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 px-4 py-2 bg-[#111520] border-b border-slate-800 shrink-0">
          {(
            [
              { id: 'seasonal', label: `เทศกาลตามฤดูกาล (${seasonalEvents.length})` },
              { id: 'all', label: `กิจกรรมอสุราทั้งหมด (${ASURA_EVENTS.length})` },
              { id: 'exchange', label: `ร้านแลกเหรียญ & แฟชั่น (${ASURA_EVENT_EXCHANGE_OFFERS.length})` },
              { id: 'minigames', label: 'มินิเกม & กิจกรรมพิเศษ' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-amber-500 text-slate-950 font-bold'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto rpg-scroll p-4">
          {tab === 'seasonal' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 flex flex-col gap-2">
                {seasonalEvents.map((ev) => {
                  const isSel = selectedEvent.id === ev.id;
                  const isAct = activeEvent.id === ev.id;
                  const isCurSeason = fallbackSeason.id === ev.id;
                  const isChecked = checkedInIds.includes(ev.id);
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEventId(ev.id)}
                      className={`text-left rounded-lg border p-3 transition flex items-start justify-between gap-2 ${
                        isSel
                          ? 'bg-[#1d2334] border-amber-400/80 shadow'
                          : 'bg-[#0e1119] border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className="inline-block w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: ev.themeColor }}
                          />
                          <span className="text-xs font-bold text-slate-100">{ev.shortName}</span>
                          {isAct && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-900/80 text-emerald-300 text-[10px] font-bold">
                              เปิดอยู่
                            </span>
                          )}
                          {isCurSeason && (
                            <span className="px-1.5 py-0.2 rounded bg-amber-900/60 text-amber-300 text-[10px]">
                              ฤดูกาลนี้
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{ev.seasonLabel}</div>
                        <div className="text-[11px] text-emerald-300/90 mt-0.5 truncate">{ev.buffSummary}</div>
                      </div>
                      {isChecked ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <Gift className="w-4 h-4 text-amber-400/80 shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="lg:col-span-7">{renderEventDetailCard(selectedEvent)}</div>
            </div>
          )}

          {tab === 'all' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 flex flex-col gap-2.5">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      placeholder="ค้นหาชื่อกิจกรรม เทศกาล..."
                      className="w-full pl-8 pr-2.5 py-1.5 rounded bg-[#0e1119] border border-slate-700 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value as 'all' | 'seasonal' | 'special')}
                    className="px-2 py-1.5 rounded bg-[#0e1119] border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                  >
                    <option value="all">ทั้งหมด ({ASURA_EVENTS.length})</option>
                    <option value="seasonal">เทศกาล ({seasonalEvents.length})</option>
                    <option value="special">กิจกรรมพิเศษ ({ASURA_EVENTS.length - seasonalEvents.length})</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 max-h-[54vh] overflow-y-auto rpg-scroll pr-1">
                  {filteredEvents.map((ev) => {
                    const isSel = selectedEvent.id === ev.id;
                    const isAct = activeEvent.id === ev.id;
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEventId(ev.id)}
                        className={`text-left rounded border p-2.5 transition ${
                          isSel
                            ? 'bg-[#1d2334] border-amber-400/80'
                            : 'bg-[#0e1119] border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-100 truncate">{ev.name}</span>
                          {isAct && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-900/80 text-emerald-300 text-[10px] font-bold shrink-0">
                              เปิดอยู่
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 flex items-center justify-between gap-2">
                          <span>{ev.seasonLabel}</span>
                          <span className="text-emerald-300/90 truncate">{ev.buffSummary}</span>
                        </div>
                      </button>
                    );
                  })}
                  {filteredEvents.length === 0 && (
                    <div className="text-center py-6 text-xs text-slate-400">
                      ไม่พบกิจกรรมที่ตรงกับคำค้นหา
                    </div>
                  )}
                </div>
              </div>
              <div className="lg:col-span-7">{renderEventDetailCard(selectedEvent)}</div>
            </div>
          )}

          {tab === 'exchange' && (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0e1119] border border-slate-800 rounded-lg p-2.5">
                <div className="text-xs text-slate-300 flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-amber-400" />
                  <span>นำเหรียญกิจกรรม ตั๋วแลกรางวัล และชิ้นส่วนลูกแก้ว มาแลกแฟชั่นถาวร สัตว์ขี่ และไอเทมหายาก</span>
                </div>
                <select
                  value={exchangeFilterEventId}
                  onChange={(e) => setExchangeFilterEventId(e.target.value)}
                  className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                >
                  <option value="all">ของรางวัลทั้งหมด ({ASURA_EVENT_EXCHANGE_OFFERS.length})</option>
                  <option value="fashion">เฉพาะแฟชั่น & สัตว์ขี่ถาวร</option>
                  {ASURA_EVENTS.filter((ev) => ASURA_EVENT_EXCHANGE_OFFERS.some((o) => o.eventId === ev.id)).map(
                    (ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.shortName}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredOffers.map((offer) => {
                  const needCoins = offer.costCoins ?? 0;
                  const needTickets = offer.costTickets ?? 0;
                  const needOrbs = offer.costOrbs ?? 0;
                  const affordable =
                    coinsCount >= needCoins && ticketsCount >= needTickets && orbShardsCount >= needOrbs;
                  const alreadyOwned = Boolean(
                    offer.rewardFashionKey && self.ownedFashionKeys.includes(offer.rewardFashionKey),
                  );
                  const isMount = offer.rewardFashionKey?.startsWith('mount:');
                  const fashionNumId = offer.rewardFashionKey
                    ? Number(offer.rewardFashionKey.split(':')[1])
                    : null;
                  const itemWikiNum = offer.rewardItemId?.startsWith('wiki_')
                    ? Number(offer.rewardItemId.replace('wiki_', ''))
                    : null;

                  const mountDef = isMount && fashionNumId ? getFashionItem('mount', fashionNumId) : undefined;

                  return (
                    <div
                      key={offer.id}
                      className="rounded-lg border border-slate-800 bg-[#0e1119] p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                          {mountDef ? (
                            <MountSpriteThumb mount={mountDef} size={36} />
                          ) : offer.rewardItemId ? (
                            <AsuraItemIcon itemId={offer.rewardItemId} wikiId={itemWikiNum} size={32} />
                          ) : fashionNumId ? (
                            <AsuraItemIcon wikiId={fashionNumId} size={32} />
                          ) : (
                            <Gift className="w-5 h-5 text-amber-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-slate-100 truncate">{offer.title}</span>
                            {offer.tag && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-900/50 border border-amber-500/40 text-amber-300 text-[10px]">
                                {offer.tag}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 line-clamp-1">{offer.description}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                            <span className={coinsCount >= needCoins ? 'text-amber-300' : 'text-rose-400'}>
                              เหรียญ ×{needCoins}
                            </span>
                            {needTickets > 0 && (
                              <span className={ticketsCount >= needTickets ? 'text-sky-300' : 'text-rose-400'}>
                                ตั๋ว ×{needTickets}
                              </span>
                            )}
                            {needOrbs > 0 && (
                              <span className={orbShardsCount >= needOrbs ? 'text-emerald-300' : 'text-rose-400'}>
                                ชิ้นส่วนลูกแก้ว ×{needOrbs}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={alreadyOwned || !affordable}
                        onClick={() => onEventAction({ action: 'exchange', offerId: offer.id })}
                        className={`px-3 py-1.5 rounded text-xs font-bold transition shrink-0 ${
                          alreadyOwned
                            ? 'bg-emerald-950/60 border border-emerald-700 text-emerald-400 cursor-default'
                            : affordable
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-800 border border-slate-700 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {alreadyOwned ? 'มีแล้ว' : 'แลก'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'minigames' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* 1. Match-Card Minigame */}
              <div className="rounded-lg border border-amber-500/40 bg-[#0e1119] p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" />
                      กิจกรรมจับคู่การ์ดมหัศจรรย์ (Match Card)
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      จับคู่ไอเทมอสุรา 6 คู่ให้ไวที่สุด รับเหรียญกิจกรรม 8–15 เหรียญ + ตั๋วแลกรางวัล (เล่นได้ 5 รอบ/วัน)
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-slate-800 text-xs font-mono text-amber-300 shrink-0">
                    {matchCardPlaysToday}/5 วันนี้
                  </span>
                </div>

                {mcDeck.length > 0 ? (
                  <>
                    <div className="grid grid-cols-4 gap-2">
                      {mcDeck.map((card, idx) => {
                        const revealed = card.flipped || card.matched;
                        return (
                          <button
                            key={card.uid}
                            type="button"
                            disabled={!mcPlaying || revealed}
                            onClick={() => handleFlipCard(idx)}
                            className={`h-16 rounded-lg border flex flex-col items-center justify-center gap-1 transition ${
                              card.matched
                                ? 'bg-emerald-950/60 border-emerald-500/70'
                                : revealed
                                  ? 'bg-[#1c2436] border-amber-400/80'
                                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700'
                            }`}
                          >
                            {revealed ? (
                              <>
                                <AsuraItemIcon wikiId={card.wikiId} size={26} />
                                <span className="text-[9px] text-slate-200 truncate max-w-[90%]">
                                  {card.label}
                                </span>
                              </>
                            ) : (
                              <span className="text-base font-bold text-amber-500/70">?</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">
                        จำนวนครั้งที่เปิด: <strong className="text-amber-300">{mcMoves}</strong>{' '}
                        {mcCompleted ? '— จับคู่ครบแล้ว!' : ''}
                      </span>
                      <button
                        type="button"
                        disabled={matchCardPlaysToday >= 5}
                        onClick={handleStartMatchCard}
                        className="px-3 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs"
                      >
                        {mcCompleted ? 'เล่นรอบใหม่' : 'สับการ์ดใหม่'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="py-6 text-center bg-slate-950/50 rounded border border-slate-800 flex flex-col items-center gap-2">
                    <div className="text-xs text-slate-300">
                      ชนะสะสมทั้งหมด: <strong className="text-emerald-300">{matchCardWinsTotal}</strong> รอบ
                    </div>
                    <button
                      type="button"
                      disabled={matchCardPlaysToday >= 5}
                      onClick={handleStartMatchCard}
                      className="px-4 py-2 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs"
                    >
                      {matchCardPlaysToday >= 5 ? 'ครบ 5 รอบวันนี้แล้ว' : 'เริ่มจับคู่การ์ดทันที'}
                    </button>
                  </div>
                )}
              </div>

              {/* 2. Campfire + Basic Stat Reset + Random Ride */}
              <div className="flex flex-col gap-3">
                {/* Campfire */}
                <div className="rounded-lg border border-orange-500/40 bg-[#0e1119] p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-orange-300 flex items-center gap-1.5">
                      <Flame className="w-4 h-4" />
                      กิจกรรมแคมป์ไฟอสุรา (Campfire)
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      นั่งพักรอบกองไฟ ฟื้น HP/MP 100% + บัฟ EXP +10%, ATK/MATK +5%, Regen เร่งด่วน 10 นาที
                    </p>
                    {campfireRemainingSec > 0 && (
                      <div className="text-[11px] text-emerald-300 mt-1">
                        บัฟกำลังทำงาน: เหลืออีก {Math.floor(campfireRemainingSec / 60)} นาที {campfireRemainingSec % 60} วินาที
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onEventAction({ action: 'campfire_rest' })}
                    className="px-3.5 py-2 rounded bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold text-xs shrink-0"
                  >
                    พักรอบกองไฟ
                  </button>
                </div>

                {/* Free Basic Stat Reset */}
                <div className="rounded-lg border border-cyan-500/40 bg-[#0e1119] p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                      <RotateCcw className="w-4 h-4" />
                      รีเซ็ตค่าสเตตัสพื้นฐานฟรี (วันละ 1 ครั้ง)
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      คืนแต้มสเตตัสที่อัปไว้ทั้งหมดกลับเป็นแต้มอิสระฟรี ({refundableStatPoints} แต้มพร้อมคืน)
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={basicResetUsedToday || refundableStatPoints <= 0}
                    onClick={() => onEventAction({ action: 'basic_stat_reset' })}
                    className={`px-3.5 py-2 rounded font-bold text-xs shrink-0 transition ${
                      basicResetUsedToday || refundableStatPoints <= 0
                        ? 'bg-slate-800 border border-slate-700 text-slate-500 cursor-not-allowed'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    }`}
                  >
                    {basicResetUsedToday ? 'ใช้สิทธิ์วันนี้แล้ว' : 'รีเซ็ตฟรี'}
                  </button>
                </div>

                {/* Random Ride Roll */}
                <div className="rounded-lg border border-fuchsia-500/40 bg-[#0e1119] p-3.5 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-fuchsia-300 flex items-center gap-1.5">
                        <HeartHandshake className="w-4 h-4" />
                        สุ่มสัตว์ขี่นำโชค (Random Ride Event)
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        ใช้ เหรียญกิจกรรม ×20 สุ่มรับสัตว์ขี่เทศกาลถาวร (หากซ้ำคืน 10 เหรียญ + 1,800 G)
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={coinsCount < 20}
                      onClick={() => onEventAction({ action: 'random_ride_roll' })}
                      className="px-3.5 py-2 rounded bg-fuchsia-500 hover:bg-fuchsia-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs shrink-0"
                    >
                      สุ่ม (20 เหรียญ)
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {RANDOM_RIDE_MOUNT_POOL.map((m) => {
                      const mountId = Number(m.fashionKey.split(':')[1]);
                      const mountDef = getFashionItem('mount', mountId);
                      const owned = self.ownedFashionKeys.includes(m.fashionKey);
                      return (
                        <div
                          key={m.fashionKey}
                          className={`rounded border p-1.5 flex flex-col items-center text-center gap-1 ${
                            owned ? 'bg-emerald-950/35 border-emerald-600/50' : 'bg-slate-950/70 border-slate-800'
                          }`}
                        >
                          {mountDef ? (
                            <MountSpriteThumb mount={mountDef} size={30} />
                          ) : (
                            <Sparkles className="w-5 h-5 text-fuchsia-300" />
                          )}
                          <span className="text-[9px] text-slate-200 line-clamp-1">{m.name}</span>
                          {owned && <span className="text-[8px] text-emerald-400 font-bold">มีแล้ว</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
