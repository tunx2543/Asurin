import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  MapPin,
  Search,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';
import { ASURA_DUNGEONS } from '../shared/asuraDungeonsData';
import { MAP_ORDER, MAPS, MONSTERS } from '../shared/gameData';
import { getItemDef } from '../shared/rules';
import type { BossSkillPattern, BossStatusEntry, DungeonRunView, MapId, PlayerState } from '../shared/types';
import { AsuraItemIcon } from './AsuraItemIcon';

interface BossModalProps {
  self: PlayerState;
  bossStatuses: BossStatusEntry[];
  dungeonRun?: DungeonRunView | null;
  onClose: () => void;
  onWarpMap: (mapId: MapId) => void;
  onDungeonAction?: (action: 'enter' | 'next_stage' | 'leave', dungeonId?: string) => void;
}

type ModalMode = 'dungeons' | 'world_bosses';
type BossRankFilter = 'all' | 'บอส' | 'มินิบอส';

const SHAPE_LABELS: Record<BossSkillPattern['shape'], string> = {
  aoe: 'วงเวท AOE',
  charge: 'พุ่งทะลวงเส้นตรง',
  cross: 'กากบาท 4 ทิศ',
  nova: 'วงแหวนระเบิด',
  orb: 'บอลเวทพิฆาต',
};

export const BossModal: React.FC<BossModalProps> = ({
  self,
  bossStatuses,
  dungeonRun = null,
  onClose,
  onWarpMap,
  onDungeonAction,
}) => {
  const [mode, setMode] = useState<ModalMode>('dungeons');
  const [rankFilter, setRankFilter] = useState<BossRankFilter>('all');
  const [search, setSearch] = useState('');
  const [brokenPreviewIds, setBrokenPreviewIds] = useState<Record<string, boolean>>({});

  const counts = useMemo(() => {
    const aliveWorld = bossStatuses.filter((b) => b.rank === 'บอส' && b.alive).length;
    const totalWorld = bossStatuses.filter((b) => b.rank === 'บอส').length;
    const aliveMini = bossStatuses.filter((b) => b.rank !== 'บอส' && b.alive).length;
    const totalMini = bossStatuses.filter((b) => b.rank !== 'บอส').length;
    return { aliveWorld, totalWorld, aliveMini, totalMini };
  }, [bossStatuses]);

  const filteredBosses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bossStatuses.filter((b) => {
      if (rankFilter === 'บอส' && b.rank !== 'บอส') return false;
      if (rankFilter === 'มินิบอส' && b.rank === 'บอส') return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.mapName.toLowerCase().includes(q) ||
        b.element.toLowerCase().includes(q) ||
        (b.race ?? '').toLowerCase().includes(q) ||
        (b.mvpDrops ?? []).some((d) => d.toLowerCase().includes(q))
      );
    });
  }, [bossStatuses, rankFilter, search]);

  const clearedIds = useMemo(
    () => new Set(self.activityStats?.dungeonClearedIds ?? []),
    [self.activityStats?.dungeonClearedIds],
  );
  const dailyEntriesById = self.activityStats?.dailyDungeonEntriesById ?? {};

  const handleWarp = (mapId: MapId) => {
    onWarpMap(mapId);
    onClose();
  };

  const handleEnterDungeon = (dungeonId: string) => {
    onDungeonAction?.('enter', dungeonId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/72 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ดันเจี้ยนอสุราแท้ & เรดาร์มหาบอสโลก"
        className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#151924] border border-red-700/70 rounded-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-gradient-to-r from-[#23131b] to-[#1a1d2b] border-b border-red-900/60">
          <div>
            <h2 className="text-base font-bold text-amber-200 flex items-center gap-2">
              <Skull className="w-4 h-4 text-red-400" />
              ดันเจี้ยนอสุราแท้ & เรดาร์มหาบอสโลก
            </h2>
            <p className="text-xs text-stone-300 mt-0.5">
              ดันเจี้ยนทั้งหมด{' '}
              <strong className="font-mono-num text-amber-300">{ASURA_DUNGEONS.length}</strong> แห่ง · พิชิตแล้ว{' '}
              <strong className="font-mono-num text-emerald-300">
                {clearedIds.size}/{ASURA_DUNGEONS.length}
              </strong>{' '}
              · บอสโลกพร้อมล่า{' '}
              <strong className="font-mono-num text-emerald-300">
                {counts.aliveWorld}/{counts.totalWorld}
              </strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-stone-700 bg-[#0d111a] p-0.5">
              <button
                type="button"
                onClick={() => setMode('dungeons')}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer transition-colors ${
                  mode === 'dungeons'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                ดันเจี้ยนอสุรา ({ASURA_DUNGEONS.length})
              </button>
              <button
                type="button"
                onClick={() => setMode('world_bosses')}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer transition-colors ${
                  mode === 'world_bosses'
                    ? 'bg-red-600 text-white'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                เรดาร์บอสโลก ({bossStatuses.length})
              </button>
            </div>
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

        {mode === 'dungeons' ? (
          <div className="flex-1 overflow-y-auto rpg-scroll p-4 sm:p-5 space-y-4">
            {/* Active Dungeon Status Strip */}
            {dungeonRun && (
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-[#1c1622] border border-amber-500/75">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-amber-200">
                    กำลังลงดันเจี้ยน: {dungeonRun.dungeonName} · ชั้น {dungeonRun.stage}/{dungeonRun.totalStages}
                  </div>
                  <div className="text-[11px] text-stone-300 font-mono-num">
                    {dungeonRun.stageTitle} · มอนสเตอร์เหลือ {dungeonRun.remainingMobs}/{dungeonRun.totalMobs}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {dungeonRun.status === 'stage_cleared' && (
                    <button
                      type="button"
                      onClick={() => {
                        onDungeonAction?.('next_stage');
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      ไปด่านถัดไป
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onDungeonAction?.('leave');
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-200 font-semibold text-xs cursor-pointer"
                  >
                    ออกจากดันเจี้ยน
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {ASURA_DUNGEONS.map((d) => {
                const bossDef = MONSTERS[d.bossMonsterId];
                const minReqLv = Math.max(1, d.recommendedLevel - 12);
                const entriesUsed = dailyEntriesById[d.id] ?? 0;
                const remainingEntries = Math.max(0, d.dailyLimit - entriesUsed);
                const isClearedOnce = clearedIds.has(d.id);
                const firstClearDef = d.firstClearItem ? getItemDef(d.firstClearItem.itemId) : undefined;
                const levelBlocked = self.level < minReqLv;
                const limitReached = remainingEntries <= 0;
                const previewKey = d.dpackPreviewName ?? 'dungeon_ancienttomb';
                const previewBroken = brokenPreviewIds[previewKey];
                const previewUrl = `/api/asura-pack/preview/dungeons/${previewKey}.png`;

                return (
                  <div
                    key={d.id}
                    className="flex flex-col justify-between gap-3 p-3.5 rounded-lg bg-[#111521] border border-stone-700/80 hover:border-amber-500/70 transition-colors"
                  >
                    {/* Top: Banner + Dungeon Title */}
                    <div className="flex items-start gap-3">
                      <div className="w-24 h-20 rounded-md bg-[#0a0d14] border border-stone-700 shrink-0 overflow-hidden flex items-center justify-center">
                        {!previewBroken ? (
                          <img
                            src={previewUrl}
                            alt={d.name}
                            onError={() =>
                              setBrokenPreviewIds((prev) => ({ ...prev, [previewKey]: true }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : bossDef?.wikiImgUrl ? (
                          <img
                            src={toProxiedMonsterUrl(bossDef.wikiImgUrl) ?? bossDef.wikiImgUrl}
                            alt={bossDef.name}
                            referrerPolicy="no-referrer"
                            className="max-w-full max-h-full object-contain p-1"
                          />
                        ) : (
                          <Skull className="w-7 h-7 text-amber-400" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-amber-100 leading-snug">{d.name}</h3>
                          {isClearedOnce && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 shrink-0">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              พิชิตแล้ว
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-stone-300 leading-relaxed">{d.subtitle}</p>
                        <div className="text-[11px] font-mono-num text-stone-300">
                          Lv.<strong className="text-amber-300">{d.recommendedLevel}</strong>–{d.maxLevelHint} ·{' '}
                          <span className="text-sky-300">{d.elementHint}</span> ({d.weaknessHint}) · {d.stages.length} ชั้น ·{' '}
                          {Math.round(d.timeLimitSec / 60)} นาที
                        </div>
                      </div>
                    </div>

                    {/* Boss Signature Telegraphs / Mechanics */}
                    <div className="rounded-md bg-[#0b0e16] border border-stone-800 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-red-300 flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          บอสประจำดันเจี้ยน: {bossDef?.name ?? d.bossMonsterId} (Lv.{bossDef?.level ?? d.recommendedLevel})
                        </span>
                        <span className="text-[10px] text-stone-400 font-mono-num">
                          เฟส 2 เกราะ · เฟส 3 คลั่ง
                        </span>
                      </div>
                      <div className="space-y-1">
                        {d.bossSignatureSkills.map((sk) => (
                          <div key={sk.id} className="text-[11px] leading-snug text-stone-300">
                            <span className="font-bold text-amber-200">{sk.name}</span>{' '}
                            <span className="text-sky-300 font-mono-num">[{SHAPE_LABELS[sk.shape]} · {sk.element}]</span>
                            <span className="text-stone-400"> — {sk.description}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Rewards Strip */}
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-mono-num text-stone-200">
                        <span className="text-amber-300 font-bold">รางวัลเคลียร์:</span>
                        <span className="text-amber-200">+{d.rewardGold.toLocaleString()} G</span>
                        <span className="text-stone-500">·</span>
                        <span className="text-emerald-300">+{d.rewardExp.toLocaleString()} EXP</span>
                        <span className="text-stone-500">·</span>
                        <span className="text-sky-300">+{d.rewardCashGems} โซล</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {d.rewardItems.map((ri) => {
                          const def = getItemDef(ri.itemId);
                          return (
                            <div
                              key={ri.itemId}
                              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-[#0c1019] border border-stone-800 text-[10.5px] text-stone-200"
                            >
                              {def && (
                                <AsuraItemIcon
                                  itemId={def.id}
                                  wikiId={def.wikiId}
                                  size={14}
                                  alt={def.name}
                                />
                              )}
                              <span>
                                {def?.name ?? ri.itemId} <strong className="font-mono-num text-amber-300">×{ri.qty}</strong>
                              </span>
                            </div>
                          );
                        })}
                        {!isClearedOnce && firstClearDef && d.firstClearItem && (
                          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-amber-950/60 border border-amber-600/60 text-[10.5px] text-amber-200">
                            <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
                            <span>
                              ครั้งแรก: {firstClearDef.name} ×{d.firstClearItem.qty}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Action */}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-800">
                      <div className="text-[11px] font-mono-num text-stone-300 flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>
                          โควตาวันนี้:{' '}
                          <strong className={remainingEntries > 0 ? 'text-emerald-300' : 'text-red-400'}>
                            {remainingEntries}/{d.dailyLimit}
                          </strong>
                          {levelBlocked ? ` · ต้องมี Lv.${minReqLv}+` : ''}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={levelBlocked || limitReached}
                        onClick={() => handleEnterDungeon(d.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md font-bold text-xs transition-colors shrink-0 ${
                          levelBlocked || limitReached
                            ? 'bg-stone-800 text-stone-500 border border-stone-700 cursor-not-allowed'
                            : 'bg-amber-500 hover:bg-amber-400 text-stone-950 cursor-pointer'
                        }`}
                      >
                        <Swords className="w-3.5 h-3.5" />
                        <span>
                          {levelBlocked
                            ? `ต้องการ Lv.${minReqLv}`
                            : limitReached
                              ? 'ครบโควตาวันนี้'
                              : 'เข้าดันเจี้ยน (เดี่ยว/ปาร์ตี้)'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* Quick 7-Map World Warp Bar */}
            <div className="px-4 sm:px-5 py-2.5 bg-[#10131d] border-b border-stone-800 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
                <Compass className="w-3.5 h-3.5" />
                วาร์ปด่วน 7 ดินแดนอสุราออนไลน์
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MAP_ORDER.map((mId) => {
                  const mp = MAPS[mId];
                  const isCurrent = self.mapId === mId;
                  return (
                    <button
                      key={mId}
                      type="button"
                      onClick={() => handleWarp(mId)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer transition-colors flex items-center gap-1.5 ${
                        isCurrent
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-[#171b28] border-stone-700 text-stone-200 hover:border-amber-400 hover:text-amber-200'
                      }`}
                    >
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>{mp.name}</span>
                      <span className="text-[10px] font-mono-num text-stone-400">({mp.recommendedLevel})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="px-4 sm:px-5 py-2.5 bg-[#121621] border-b border-stone-800 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                {([
                  { id: 'all', label: `ทั้งหมด (${bossStatuses.length})` },
                  { id: 'บอส', label: `มหาบอสโลก (${counts.totalWorld})` },
                  { id: 'มินิบอส', label: `มินิบอส (${counts.totalMini})` },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRankFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-bold border cursor-pointer ${
                      rankFilter === tab.id
                        ? 'bg-red-600 border-red-400 text-white'
                        : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ค้นหาชื่อบอส แผนที่ ธาตุ เผ่า หรือของดรอป MVP..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-md bg-[#0e1119] border border-stone-700 focus:border-red-400 focus:outline-none text-xs text-stone-100"
                />
              </div>
            </div>

            {/* Boss Cards Grid */}
            <div className="flex-1 overflow-y-auto rpg-scroll p-4 sm:p-5">
              {filteredBosses.length === 0 ? (
                <div className="text-center text-xs text-stone-400 py-10">
                  ไม่พบบอสที่ตรงกับคำค้นหา
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredBosses.map((boss) => {
                    const isWorldBoss = boss.rank === 'บอส';
                    const respawnSec = Math.max(1, Math.ceil(boss.respawnRemainingMs / 1000));

                    return (
                      <div
                        key={`${boss.mapId}:${boss.monsterId}`}
                        className={`flex flex-col justify-between gap-2.5 p-3 rounded-lg border transition-colors ${
                          boss.alive
                            ? isWorldBoss
                              ? 'bg-[#17111a] border-red-800/70 hover:border-red-500/80'
                              : 'bg-[#131622] border-amber-800/50 hover:border-amber-500/70'
                            : 'bg-[#0e1119]/80 border-stone-800 opacity-80'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="w-16 h-16 rounded-md bg-[#0b0e15] border border-stone-700 flex items-center justify-center shrink-0 overflow-hidden p-1">
                            {boss.wikiImgUrl ? (
                              <img
                                src={toProxiedMonsterUrl(boss.wikiImgUrl) ?? boss.wikiImgUrl}
                                alt={boss.name}
                                referrerPolicy="no-referrer"
                                className="max-w-full max-h-full object-contain"
                              />
                            ) : (
                              <Skull className="w-7 h-7 text-red-400" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0">
                                {isWorldBoss && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                                <span className="text-sm font-bold text-amber-100 truncate">
                                  {boss.name}
                                </span>
                              </div>
                              <span
                                className={`text-[10px] font-bold shrink-0 ${
                                  isWorldBoss ? 'text-red-300' : 'text-orange-300'
                                }`}
                              >
                                {boss.rank}
                              </span>
                            </div>

                            <div className="text-[11px] text-stone-300 font-mono-num">
                              <strong className="text-amber-300">Lv.{boss.level}</strong> ·{' '}
                              <span className="text-sky-300">{boss.element}</span>
                              {boss.race ? ` · ${boss.race}` : ''}
                            </div>

                            <div className="text-[11px] text-sky-300 flex items-center gap-1 truncate">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">
                                {boss.mapName}
                                {boss.spawnMapLabel ? ` · อ้างอิง: ${boss.spawnMapLabel}` : ''}
                              </span>
                            </div>
                          </div>
                        </div>

                        {boss.mvpDrops && boss.mvpDrops.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10.5px] text-amber-200">
                            <span className="text-amber-300/90 inline-flex items-center gap-0.5">
                              <Sparkles className="w-3 h-3" /> MVP:
                            </span>
                            <span>{boss.mvpDrops.slice(0, 4).join(' · ')}</span>
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-800/80">
                          {boss.alive ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                              <Flame className="w-3.5 h-3.5" />
                              เกิดแล้ว — พร้อมล่า
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-mono-num font-semibold text-amber-300">
                              <Timer className="w-3.5 h-3.5" />
                              เกิดใหม่ใน {respawnSec} วิ
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleWarp(boss.mapId)}
                            className={`px-3 py-1.5 rounded-md font-bold text-xs cursor-pointer transition-colors shrink-0 ${
                              self.mapId === boss.mapId
                                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                                : 'bg-amber-500 hover:bg-amber-400 text-stone-950'
                            }`}
                          >
                            {self.mapId === boss.mapId ? 'อยู่ในแมพนี้แล้ว' : 'วาร์ปไปล่าบอส'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
