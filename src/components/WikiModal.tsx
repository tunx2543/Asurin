import React, { useMemo, useState } from 'react';
import { BookMarked, ChevronLeft, ChevronRight, Flame, Globe, Hammer, MapPin, Package, Search, Skull, X } from 'lucide-react';
import {
  DEBIUM_UPGRADE_TABLE,
  WIKI_BUFFS,
  WIKI_ITEMS,
  WIKI_MONSTERS,
} from '../shared/wikiCatalog';
import { WIKI_MAP_DIRECTORY } from '../shared/worldMapData';

interface WikiModalProps {
  onClose: () => void;
  onOpenWorldMap?: (slug?: string) => void;
}

type WikiTab = 'monsters' | 'maps' | 'items' | 'buffs' | 'debium';

const PAGE_SIZE = 36;

export const WikiModal: React.FC<WikiModalProps> = ({ onClose, onOpenWorldMap }) => {
  const [tab, setTab] = useState<WikiTab>('monsters');
  const [search, setSearch] = useState('');
  const [rankFilter, setRankFilter] = useState<string>('all');
  const [itemCatFilter, setItemCatFilter] = useState<string>('all');
  const [page, setPage] = useState(0);

  const itemCategories = useMemo(() => {
    const set = new Set<string>();
    for (const it of WIKI_ITEMS) {
      if (it.category) set.add(it.category);
    }
    return ['all', ...Array.from(set)];
  }, []);

  const filteredMonsters = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WIKI_MONSTERS.filter((m) => {
      if (rankFilter !== 'all' && m.rank !== rankFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.element.toLowerCase().includes(q) ||
        (m.race ?? '').toLowerCase().includes(q) ||
        (m.spawnMaps ?? '').toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q)
      );
    });
  }, [rankFilter, search]);

  const filteredMaps = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return WIKI_MAP_DIRECTORY;
    return WIKI_MAP_DIRECTORY.filter(
      (m) =>
        m.nameTh.toLowerCase().includes(q) ||
        m.nameEn.toLowerCase().includes(q) ||
        m.zoneName.toLowerCase().includes(q) ||
        m.slug.toLowerCase().includes(q),
    );
  }, [search]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WIKI_ITEMS.filter((it) => {
      if (itemCatFilter !== 'all' && it.category !== itemCatFilter) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.itemType.toLowerCase().includes(q) ||
        String(it.id).includes(q)
      );
    });
  }, [itemCatFilter, search]);

  const filteredBuffs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return WIKI_BUFFS;
    return WIKI_BUFFS.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        b.id.includes(q),
    );
  }, [search]);

  const activeListCount =
    tab === 'monsters'
      ? filteredMonsters.length
      : tab === 'maps'
        ? filteredMaps.length
        : tab === 'items'
          ? filteredItems.length
          : tab === 'buffs'
            ? filteredBuffs.length
            : DEBIUM_UPGRADE_TABLE.length;

  const totalPages = Math.max(1, Math.ceil(activeListCount / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const startIdx = safePage * PAGE_SIZE;
  const endIdx = startIdx + PAGE_SIZE;

  const switchTab = (next: WikiTab) => {
    setTab(next);
    setPage(0);
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="สารานุกรมข้อมูลอสุราออนไลน์"
        className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#151924] border border-[#a17c42] rounded-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#1d212f] border-b border-stone-700">
          <div>
            <h2 className="text-base font-bold text-amber-200 flex items-center gap-2">
              <BookMarked className="w-4 h-4 text-sky-400" />
              สารานุกรมข้อมูลโลกอสุรา (Asura Wiki Compendium)
            </h2>
            <p className="text-xs text-stone-300">
              เชื่อมต่อฐานข้อมูลจริงจาก Asura Wiki · มอนสเตอร์ {WIKI_MONSTERS.length} · แผนที่ {WIKI_MAP_DIRECTORY.length} · ไอเท็ม{' '}
              {WIKI_ITEMS.length} · บัฟ {WIKI_BUFFS.length} · ดีเบียม +1 ถึง +16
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

        {/* Navigation & Filters */}
        <div className="px-4 sm:px-5 pt-3 pb-2 bg-[#121621] border-b border-stone-800 space-y-2.5">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => switchTab('monsters')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                tab === 'monsters'
                  ? 'bg-red-600 border-red-400 text-white'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Skull className="w-3.5 h-3.5" />
              มอนสเตอร์ ({WIKI_MONSTERS.length})
            </button>
            <button
              type="button"
              onClick={() => switchTab('maps')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                tab === 'maps'
                  ? 'bg-emerald-600 border-emerald-400 text-stone-950'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              แผนที่ ({WIKI_MAP_DIRECTORY.length})
            </button>
            <button
              type="button"
              onClick={() => switchTab('items')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                tab === 'items'
                  ? 'bg-amber-500 border-amber-300 text-stone-950'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              ไอเท็ม ({WIKI_ITEMS.length})
            </button>
            <button
              type="button"
              onClick={() => switchTab('buffs')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                tab === 'buffs'
                  ? 'bg-violet-600 border-violet-400 text-white'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              บัฟ & ดีบัฟ ({WIKI_BUFFS.length})
            </button>
            <button
              type="button"
              onClick={() => switchTab('debium')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                tab === 'debium'
                  ? 'bg-orange-500 border-orange-300 text-stone-950'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Hammer className="w-3.5 h-3.5" />
              ระบบดีเบียม (+1..+16)
            </button>
          </div>

          {tab !== 'debium' && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                  placeholder="ค้นหาชื่อ รหัส ธาตุ หรือคำอธิบาย..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-md bg-[#0e1119] border border-stone-700 focus:border-sky-400 focus:outline-none text-xs text-stone-100"
                />
              </div>

              {tab === 'monsters' && (
                <div className="flex items-center gap-1">
                  {(['all', 'บอส', 'มินิบอส', 'ทั่วไป'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setRankFilter(r);
                        setPage(0);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                        rankFilter === r
                          ? 'bg-red-700/80 border-red-400 text-white'
                          : 'bg-[#0e1119] border-stone-700 text-stone-300'
                      }`}
                    >
                      {r === 'all' ? 'ทุกระดับ' : r}
                    </button>
                  ))}
                </div>
              )}

              {tab === 'items' && (
                <select
                  value={itemCatFilter}
                  onChange={(e) => {
                    setItemCatFilter(e.target.value);
                    setPage(0);
                  }}
                  className="px-2.5 py-1.5 rounded-md bg-[#0e1119] border border-stone-700 text-xs text-stone-200 focus:outline-none"
                >
                  {itemCategories.map((c) => (
                    <option key={c} value={c}>
                      {c === 'all' ? 'ทุกหมวดหมู่' : c}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto rpg-scroll p-4 sm:p-5">
          {tab === 'monsters' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredMonsters.slice(startIdx, endIdx).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center gap-3 p-2.5 rounded-md bg-[#0e1119] border border-stone-800 hover:border-stone-600"
                >
                  <div className="w-12 h-12 rounded bg-[#141824] border border-stone-700 flex items-center justify-center shrink-0 overflow-hidden">
                    <img
                      src={m.imgUrl}
                      alt={m.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                      className="max-w-full max-h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-amber-100 truncate">{m.name}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                          m.rank === 'บอส'
                            ? 'bg-red-950 text-red-300 border border-red-700/60'
                            : m.rank === 'มินิบอส'
                              ? 'bg-orange-950 text-orange-300 border border-orange-700/60'
                              : 'bg-stone-800 text-stone-300'
                        }`}
                      >
                        {m.rank}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono-num text-stone-300 mt-0.5">
                      Lv.{m.level} · {m.element}
                      {m.race ? ` · ${m.race}` : ''}
                    </div>
                    <div className="text-[10px] text-stone-400 truncate">
                      #{m.id} · ดรอป {m.dropCount} รายการ
                      {m.mvpDrops && m.mvpDrops.length > 0 ? ` · MVP: ${m.mvpDrops.slice(0, 2).join(', ')}` : ''}
                    </div>
                    {m.spawnMaps && (
                      <div className="text-[10px] text-sky-300/85 truncate" title={m.spawnMaps}>
                        แผนที่: {m.spawnMaps}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'maps' && (
            <div className="space-y-3">
              {onOpenWorldMap && (
                <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-md bg-[#0e1420] border border-sky-700/60 text-xs">
                  <span className="text-sky-200">
                    เปิดดูผัง <strong>แผนที่โลกอสุรา (236 ช่อง · 52 เส้นทางเชื่อม)</strong> และวาร์ปเข้าสู่โซนที่เชื่อมโยงได้ทันที
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenWorldMap()}
                    className="px-3 py-1.5 rounded bg-sky-500 hover:bg-sky-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    เปิดแผนที่โลก [G]
                  </button>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredMaps.slice(startIdx, endIdx).map((mp) => (
                  <button
                    key={mp.slug}
                    type="button"
                    onClick={() => onOpenWorldMap?.(mp.slug)}
                    className="text-left flex items-center gap-3 p-2.5 rounded-md bg-[#0e1119] border border-stone-800 hover:border-sky-500/80 cursor-pointer transition-colors"
                  >
                    <div className="w-12 h-12 rounded bg-[#141824] border border-stone-700 shrink-0 overflow-hidden">
                      <img
                        src={`https://asura-wiki.online/assets/img/maps/minimap_${mp.slug}.png`}
                        alt={mp.nameTh}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="text-xs font-bold text-emerald-200 truncate">{mp.nameTh}</div>
                      <div className="text-[10px] text-stone-400 truncate">
                        {mp.zoneName} · {mp.nameEn}
                      </div>
                      <div className="text-[10px] font-mono-num text-amber-300/90 flex flex-wrap gap-1.5">
                        {mp.levelMin != null && <span>Lv.{mp.levelMin}-{mp.levelMax ?? mp.levelMin}</span>}
                        <span>NPC {mp.npcCount}</span>
                        <span>มอน {mp.monsterCount}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === 'items' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredItems.slice(startIdx, endIdx).map((it) => {
                const displayName = (it.name || it.itemType).replace(/\s*#\d+$/, '');
                const reqLv = it.level ?? (Number.isFinite(Number(it.jobs)) ? Number(it.jobs) : 0);
                return (
                  <div
                    key={`${it.category}_${it.id}`}
                    className="p-2.5 rounded-md bg-[#0e1119] border border-stone-800 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-amber-100 truncate">{displayName}</span>
                      <span className="text-[10px] font-mono-num text-stone-500 shrink-0">#{it.id}</span>
                    </div>
                    <div className="text-[11px] text-sky-300 truncate">
                      {it.category} · Lv.{reqLv}
                    </div>
                    <div className="text-[10px] text-stone-400 truncate">
                      {it.weight && it.weight !== '0.0' ? it.weight : 'ไอเทมทั่วไปจาก Asura Wiki'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'buffs' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {filteredBuffs.slice(startIdx, endIdx).map((bf) => (
                <div
                  key={bf.id}
                  className="p-2.5 rounded-md bg-[#0e1119] border border-stone-800 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-violet-200">{bf.name}</span>
                    <span className="text-[10px] font-mono-num text-stone-500">#{bf.id}</span>
                  </div>
                  <p className="text-[11px] text-stone-300 leading-relaxed">{bf.description}</p>
                </div>
              ))}
            </div>
          )}

          {tab === 'debium' && (
            <div className="space-y-3">
              <p className="text-xs text-stone-300">
                ตารางอัตราสำเร็จการตีบวกด้วยแร่ดีเบียมตั้งแต่ <strong className="text-amber-300">+1 (ทาส)</strong> จนถึง{' '}
                <strong className="text-rose-300">+16 (เทพ)</strong> อ้างอิงจากข้อมูลระบบดีเบียม Asura Wiki
              </p>
              <div className="overflow-x-auto rounded-lg border border-stone-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#0e1119] text-amber-200 border-b border-stone-800">
                    <tr>
                      <th className="px-3 py-2">ระดับ</th>
                      <th className="px-3 py-2">ยศดีเบียม</th>
                      <th className="px-3 py-2">ใช้ดีเบียม</th>
                      <th className="px-3 py-2">อำพันประกัน</th>
                      <th className="px-3 py-2">โอกาสสำเร็จ</th>
                      <th className="px-3 py-2">ค่าตีบวก</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-800/70 bg-[#111520]">
                    {DEBIUM_UPGRADE_TABLE.map((row) => (
                      <tr key={row.toPlus} className="hover:bg-stone-800/40">
                        <td className="px-3 py-2 font-mono-num font-bold text-amber-300">
                          +{row.fromPlus} → +{row.toPlus}
                        </td>
                        <td className="px-3 py-2 font-semibold text-stone-100">{row.rank}</td>
                        <td className="px-3 py-2 font-mono-num text-stone-300">{row.stonesRequired} ก้อน</td>
                        <td className="px-3 py-2 font-mono-num text-amber-200">{row.amberInsurance}</td>
                        <td className="px-3 py-2 font-mono-num">
                          <span
                            className={
                              row.successRatePct >= 90
                                ? 'text-emerald-400 font-bold'
                                : row.successRatePct >= 35
                                  ? 'text-amber-300 font-bold'
                                  : 'text-rose-400 font-bold'
                            }
                          >
                            {row.successRatePct}%
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono-num text-stone-300">{row.billaCost} G</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Pagination Footer */}
        {tab !== 'debium' && (
          <div className="flex items-center justify-between px-5 py-2.5 bg-[#121621] border-t border-stone-800 text-xs text-stone-300">
            <span>
              แสดง {activeListCount === 0 ? 0 : startIdx + 1}-{Math.min(activeListCount, endIdx)} จาก {activeListCount}{' '}
              รายการ
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1.5 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 cursor-pointer"
                aria-label="หน้าก่อนหน้า"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="font-mono-num px-2">
                {safePage + 1} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="p-1.5 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 cursor-pointer"
                aria-label="หน้าถัดไป"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
