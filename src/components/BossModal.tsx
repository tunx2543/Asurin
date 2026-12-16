import React, { useMemo, useState } from 'react';
import { Compass, Crown, Flame, MapPin, Search, Skull, Sparkles, Timer, X } from 'lucide-react';
import { toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';
import { MAP_ORDER, MAPS } from '../shared/gameData';
import type { BossStatusEntry, MapId, PlayerState } from '../shared/types';

interface BossModalProps {
  self: PlayerState;
  bossStatuses: BossStatusEntry[];
  onClose: () => void;
  onWarpMap: (mapId: MapId) => void;
}

type BossRankFilter = 'all' | 'บอส' | 'มินิบอส';

const ELEMENT_BADGE_COLORS: Record<string, string> = {
  'ธาตุไฟ': 'bg-red-950/90 text-red-300 border-red-700/60',
  'ธาตุน้ำ': 'bg-sky-950/90 text-sky-300 border-sky-700/60',
  'ธาตุดิน': 'bg-amber-950/90 text-amber-300 border-amber-700/60',
  'ธาตุลม': 'bg-emerald-950/90 text-emerald-300 border-emerald-700/60',
  'ธาตุแสง': 'bg-yellow-950/90 text-yellow-200 border-yellow-600/60',
  'ธาตุมืด': 'bg-purple-950/90 text-purple-300 border-purple-700/60',
};

export const BossModal: React.FC<BossModalProps> = ({
  self,
  bossStatuses,
  onClose,
  onWarpMap,
}) => {
  const [rankFilter, setRankFilter] = useState<BossRankFilter>('all');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => {
    const aliveWorld = bossStatuses.filter((b) => b.rank === 'บอส' && b.alive).length;
    const totalWorld = bossStatuses.filter((b) => b.rank === 'บอส').length;
    const aliveMini = bossStatuses.filter((b) => b.rank !== 'บอส' && b.alive).length;
    const totalMini = bossStatuses.filter((b) => b.rank !== 'บอส').length;
    return { aliveWorld, totalWorld, aliveMini, totalMini };
  }, [bossStatuses]);

  const filtered = useMemo(() => {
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

  const handleWarp = (mapId: MapId) => {
    onWarpMap(mapId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="เรดาร์มหาบอสโลก & วาร์ปข้ามดินแดน"
        className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#151924] border border-red-700/70 rounded-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-gradient-to-r from-[#23131b] to-[#1a1d2b] border-b border-red-900/60">
          <div>
            <h2 className="text-base font-bold text-amber-200 flex items-center gap-2">
              <Skull className="w-4 h-4 text-red-400" />
              เรดาร์มหาบอสโลก & มินิบอสอสุรา (World Boss Tracker)
            </h2>
            <p className="text-xs text-stone-300 mt-0.5">
              บอสโลกพร้อมล่า{' '}
              <strong className="font-mono-num text-emerald-300">
                {counts.aliveWorld}/{counts.totalWorld}
              </strong>{' '}
              ตัว · มินิบอสพร้อมล่า{' '}
              <strong className="font-mono-num text-amber-300">
                {counts.aliveMini}/{counts.totalMini}
              </strong>{' '}
              ตัว · กดวาร์ปเพื่อเดินทางทันที
            </p>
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
          {filtered.length === 0 ? (
            <div className="text-center text-xs text-stone-400 py-10">
              ไม่พบบอสที่ตรงกับคำค้นหา
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filtered.map((boss) => {
                const isWorldBoss = boss.rank === 'บอส';
                const elemStyle =
                  ELEMENT_BADGE_COLORS[boss.element] ??
                  'bg-stone-800 text-stone-300 border-stone-700';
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
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0 ${
                              isWorldBoss
                                ? 'bg-red-950 text-red-300 border-red-600/70'
                                : 'bg-orange-950 text-orange-300 border-orange-600/70'
                            }`}
                          >
                            {boss.rank}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="font-mono-num font-bold text-amber-300">
                            Lv.{boss.level}
                          </span>
                          <span className={`px-1.5 py-0.2 rounded border text-[10px] ${elemStyle}`}>
                            {boss.element}
                          </span>
                          {boss.race && (
                            <span className="px-1.5 py-0.2 rounded bg-stone-800 text-stone-300 text-[10px]">
                              {boss.race}
                            </span>
                          )}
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
                      <div className="flex flex-wrap items-center gap-1 pt-0.5">
                        <span className="text-[10px] text-amber-300/90 flex items-center gap-0.5 mr-0.5">
                          <Sparkles className="w-3 h-3" /> MVP:
                        </span>
                        {boss.mvpDrops.slice(0, 4).map((drop, i) => (
                          <span
                            key={i}
                            className="px-1.5 py-0.5 rounded bg-amber-950/60 border border-amber-700/40 text-[10px] text-amber-200"
                          >
                            {drop}
                          </span>
                        ))}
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
      </div>
    </div>
  );
};
