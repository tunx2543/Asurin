import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Flame,
  Globe,
  Hammer,
  Heart,
  MapPin,
  Package,
  Search,
  Skull,
  Wrench,
  X,
} from 'lucide-react';
import { toProxiedMinimapUrl, toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';
import { getFashionItem } from '../shared/fashionData';
import { ASURA_PETS, ASURA_PET_SKILLS, ASURA_RENTAL_PETS } from '../shared/petsData';
import { ASURA_CRAFT_RECIPES, ASURA_PROFESSIONS } from '../shared/professionsData';
import { getItemDef } from '../shared/rules';
import { AsuraItemIcon, AsuraSkillIcon } from './AsuraItemIcon';
import { MountSpriteThumb } from './MountSpriteThumb';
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

type WikiTab = 'monsters' | 'maps' | 'items' | 'professions' | 'pets' | 'buffs' | 'debium';

const PAGE_SIZE = 36;

export const WikiModal: React.FC<WikiModalProps> = ({ onClose, onOpenWorldMap }) => {
  const [tab, setTab] = useState<WikiTab>('monsters');
  const [search, setSearch] = useState('');
  const [rankFilter, setRankFilter] = useState<string>('all');
  const [itemCatFilter, setItemCatFilter] = useState<string>('all');
  const [profFilter, setProfFilter] = useState<string>('all');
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
        it.category.toLowerCase().includes(q) ||
        (it.jobs ?? '').toLowerCase().includes(q) ||
        String(it.id).includes(q)
      );
    });
  }, [itemCatFilter, search]);

  const profMap = useMemo(() => {
    const m = new Map<number, (typeof ASURA_PROFESSIONS)[number]>();
    for (const p of ASURA_PROFESSIONS) m.set(p.id, p);
    return m;
  }, []);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ASURA_CRAFT_RECIPES.filter((r) => {
      if (profFilter !== 'all' && String(r.profId) !== profFilter) return false;
      if (!q) return true;
      const outName = getItemDef(`wiki_${r.outputKey}`)?.name?.toLowerCase() ?? '';
      const profName = profMap.get(r.profId)?.name?.toLowerCase() ?? '';
      return (
        outName.includes(q) ||
        profName.includes(q) ||
        r.outputKey.toLowerCase().includes(q) ||
        String(r.id).includes(q)
      );
    });
  }, [profFilter, profMap, search]);

  const filteredPets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ASURA_PETS;
    return ASURA_PETS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.line.toLowerCase().includes(q) ||
        p.source.toLowerCase().includes(q) ||
        p.food.toLowerCase().includes(q) ||
        String(p.id).includes(q),
    );
  }, [search]);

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
          : tab === 'professions'
            ? filteredRecipes.length
            : tab === 'pets'
              ? filteredPets.length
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
              {WIKI_ITEMS.length} · การงาน {ASURA_PROFESSIONS.length} ({ASURA_CRAFT_RECIPES.length} สูตร) · ผอบ {ASURA_PETS.length} · บัฟ{' '}
              {WIKI_BUFFS.length}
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
              onClick={() => switchTab('professions')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                tab === 'professions'
                  ? 'bg-sky-500 border-sky-300 text-stone-950'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              การงาน &amp; คราฟต์ ({ASURA_CRAFT_RECIPES.length})
            </button>
            <button
              type="button"
              onClick={() => switchTab('pets')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                tab === 'pets'
                  ? 'bg-pink-500 border-pink-300 text-stone-950'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Heart className="w-3.5 h-3.5" />
              คู่หู (ผอบ {ASURA_PETS.length})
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
              บัฟ &amp; ดีบัฟ ({WIKI_BUFFS.length})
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

              {tab === 'professions' && (
                <select
                  value={profFilter}
                  onChange={(e) => {
                    setProfFilter(e.target.value);
                    setPage(0);
                  }}
                  className="px-2.5 py-1.5 rounded-md bg-[#0e1119] border border-stone-700 text-xs text-stone-200 focus:outline-none"
                >
                  <option value="all">การงานทั้งหมด ({ASURA_PROFESSIONS.length} สาย)</option>
                  {ASURA_PROFESSIONS.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name} (สูงสุด Lv.{p.maxLevel})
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
                      src={toProxiedMonsterUrl(m.imgUrl) ?? m.imgUrl}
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
                        src={toProxiedMinimapUrl(mp.slug)}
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
                const reqLv = it.level ?? 0;
                const mountDef = it.category === 'สัตว์ขี่' ? getFashionItem('mount', it.id) : null;
                return (
                  <div
                    key={`${it.category}_${it.id}`}
                    className="p-2.5 rounded-md bg-[#0e1119] border border-stone-800 flex items-center gap-2.5"
                  >
                    {mountDef ? (
                      <MountSpriteThumb mount={mountDef} size={40} />
                    ) : (
                      <AsuraItemIcon
                        wikiId={Number(it.id)}
                        size={36}
                        alt={it.name}
                        className="rounded border border-stone-700 bg-[#141824]"
                      />
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-amber-100 truncate">{it.name}</span>
                        <span className="text-[10px] font-mono-num text-stone-500 shrink-0">#{it.id}</span>
                      </div>
                      <div className="text-[11px] text-sky-300 truncate">
                        {it.category} · {it.itemType}
                      </div>
                      <div className="text-[10px] text-stone-400 truncate">
                        Lv.{reqLv} · {it.jobs || 'ทุกอาชีพ'} · น้ำหนัก {it.weight || '—'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'professions' && (
            <div className="space-y-4">
              {safePage === 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                  {ASURA_PROFESSIONS.map((prof) => {
                    const selected = profFilter === String(prof.id);
                    const groupLabel = prof.group === 0 ? 'เก็บเกี่ยว' : prof.group === 1 ? 'แปรรูป' : 'คราฟต์';
                    return (
                      <button
                        key={prof.id}
                        type="button"
                        onClick={() => {
                          setProfFilter(selected ? 'all' : String(prof.id));
                          setPage(0);
                        }}
                        className={`text-left p-2 rounded-md border cursor-pointer transition-colors ${
                          selected
                            ? 'bg-sky-900/50 border-sky-400 text-sky-100'
                            : 'bg-[#0e1119] border-stone-800 hover:border-stone-600 text-stone-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold truncate">{prof.name}</span>
                          <span className="text-[10px] font-mono-num text-amber-300 shrink-0">
                            Lv.{prof.maxLevel}
                          </span>
                        </div>
                        <div className="text-[10px] text-stone-400 truncate">{groupLabel}</div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredRecipes.slice(startIdx, endIdx).map((r) => {
                  const outDef = getItemDef(`wiki_${r.outputKey}`);
                  const prof = profMap.get(r.profId);
                  return (
                    <div
                      key={r.id}
                      className="p-2.5 rounded-md bg-[#0e1119] border border-stone-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 min-w-0">
                          <AsuraItemIcon
                            itemId={`wiki_${r.outputKey}`}
                            wikiId={outDef?.wikiId}
                            size={28}
                            alt={outDef?.name}
                            className="rounded border border-stone-700 bg-[#141824]"
                          />
                          <span className="text-xs font-bold text-amber-200 truncate">
                            {outDef?.name ?? `ไอเทม #${r.outputKey}`}
                          </span>
                        </span>
                        <span className="text-[10px] font-mono-num text-stone-400 shrink-0">
                          #{r.id} · {prof?.name ?? r.profId} Lv.{r.reqLevel}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {r.ingredients.map((ing) => {
                          const ingDef = getItemDef(`wiki_${ing.key}`);
                          return (
                            <span
                              key={ing.key}
                              className="px-1.5 py-0.5 rounded bg-stone-900 border border-stone-700 text-[10px] text-stone-300"
                            >
                              {ingDef?.name ?? `#${ing.key}`} ×{ing.qty}
                            </span>
                          );
                        })}
                      </div>
                      <div className="text-[10px] font-mono-num text-stone-400 flex justify-between">
                        <span>ค่าแรงคราฟต์: {r.fee.toLocaleString()} G</span>
                        {r.isSecret && <span className="text-amber-400">สูตรลับ</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'pets' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredPets.slice(startIdx, endIdx).map((pet) => (
                  <div
                    key={pet.id}
                    className="p-2.5 rounded-md bg-[#0e1119] border border-stone-800 hover:border-pink-500/60 space-y-2"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded bg-[#141824] border border-stone-700 flex items-center justify-center shrink-0 overflow-hidden">
                        <img
                          src={toProxiedMonsterUrl(pet.imgUrl) ?? pet.imgUrl}
                          alt={pet.name}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-pink-200 truncate">{pet.name}</span>
                          <span className="text-[10px] font-mono-num text-stone-500 shrink-0">#{pet.id}</span>
                        </div>
                        <div className="text-[11px] font-semibold text-amber-300">{pet.line}</div>
                        <div className="text-[10px] text-sky-300/90 line-clamp-2" title={pet.source}>
                          ที่มา: {pet.source}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1 pt-1 border-t border-stone-800/70">
                      {pet.foods.map((f) => (
                        <span
                          key={f.itemId}
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#141824] border border-stone-700/80 text-[10px] text-stone-300"
                        >
                          <AsuraItemIcon itemId={f.itemId} wikiId={f.wikiId} size={14} />
                          <span>{f.name}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-stone-800">
                <div className="text-xs font-bold text-amber-200">
                  ผอบเช่า (ร้านโซลมันนี่ — Lv.15 / 40 / 65 / 90)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {ASURA_RENTAL_PETS.map((r) => (
                    <div key={r.id} className="p-2.5 rounded-md bg-[#0e1119] border border-amber-500/35 space-y-1">
                      <div className="flex items-center gap-2">
                        <img
                          src={toProxiedMonsterUrl(r.imgUrl) ?? r.imgUrl}
                          alt={r.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 object-contain shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-bold text-amber-200 truncate">{r.name}</div>
                          <div className="text-[10px] text-pink-300">{r.roleSummary}</div>
                        </div>
                      </div>
                      <p className="text-[10px] text-stone-400 leading-snug">{r.feature}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-stone-800">
                <div className="text-xs font-bold text-sky-200">
                  ทักษะคู่หูทั้งหมด 21 ทักษะ (สุ่มสกิลช่อง 1 ที่ Lv.21 · ช่อง 2 ที่ Lv.41 · ช่อง 3 ที่ Lv.61)
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ASURA_PET_SKILLS.map((sk) => (
                    <div key={sk.id} className="p-2 rounded-md bg-[#0e1119] border border-stone-800 flex items-start gap-2">
                      <AsuraSkillIcon
                        skillId={String(sk.id)}
                        size={26}
                        alt={sk.name}
                        className="rounded border border-stone-700 bg-[#141824] shrink-0 mt-0.5"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-amber-200 truncate">{sk.name}</span>
                          <span className="text-[9px] font-mono-num text-stone-500 shrink-0">#{sk.id}</span>
                        </div>
                        <div className="text-[10px] text-sky-300">{sk.category}</div>
                        <div className="text-[10px] text-stone-400 leading-snug">{sk.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'buffs' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {filteredBuffs.slice(startIdx, endIdx).map((bf) => (
                <div
                  key={bf.id}
                  className="p-2.5 rounded-md bg-[#0e1119] border border-stone-800 flex items-start gap-2.5"
                >
                  <AsuraSkillIcon
                    skillId={bf.id}
                    size={28}
                    alt={bf.name}
                    className="rounded border border-stone-700 bg-[#141824] mt-0.5"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-violet-200 truncate">{bf.name}</span>
                      <span className="text-[10px] font-mono-num text-stone-500 shrink-0">#{bf.id}</span>
                    </div>
                    <p className="text-[11px] text-stone-300 leading-relaxed">{bf.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'debium' && (
            <div className="space-y-4">
              <p className="text-xs text-stone-300">
                ตารางอัตราสำเร็จการตีบวกด้วยแร่ดีเบียมตั้งแต่ <strong className="text-amber-300">+1 (ทาส)</strong> จนถึง{' '}
                <strong className="text-rose-300">+16 (เทพ)</strong> พร้อมดีเบียม 7 สี ใบเพิ่มโอกาส และตัวช่วยปรับแต่งอุปกรณ์จาก{' '}
                <span className="text-sky-300">asura-wiki.online/modify</span>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                {[
                  { wikiId: 10214, name: 'ดีเบียมสีแดง (#10214)', hex: '#ef4444', note: 'ศาสตราเวท (ออร่าแดง)' },
                  { wikiId: 10215, name: 'ดีเบียมสีม่วง (#10215)', hex: '#a855f7', note: 'กาลเวลา (ออร่าม่วง)' },
                  { wikiId: 10216, name: 'ดีเบียมสีฟ้า (#10216)', hex: '#38bdf8', note: 'ความว่างเปล่า (ออร่าฟ้า)' },
                  { wikiId: 10217, name: 'ดีเบียมสีเขียว (#10217)', hex: '#22c55e', note: 'ความสมบูรณ์ (ออร่าเขียว)' },
                  { wikiId: 10218, name: 'ดีเบียมสีเหลือง (#10218)', hex: '#facc15', note: 'ความลวง (ออร่าเหลือง)' },
                  { wikiId: 10219, name: 'ดีเบียมสีส้ม (#10219)', hex: '#f97316', note: 'มหาโชค (ออร่าส้ม)' },
                  { wikiId: 10939, name: 'ดีเบียมสีรุ้ง (#10939)', hex: '#f472b6', note: 'แห่งแฟชั่น (ประกายสายรุ้ง 7 สี)' },
                  { wikiId: 10940, name: 'ดีเบียมทองคำขาว (#10940)', hex: '#e2e8f0', note: 'เสริมค่าพลังฟิวชัน 50%' },
                ].map((c) => (
                  <div key={c.name} className="p-2.5 rounded bg-[#0e1119] border border-stone-800 flex items-center gap-2.5">
                    <AsuraItemIcon
                      wikiId={c.wikiId}
                      size={28}
                      colorHint={c.hex}
                      alt={c.name}
                      className="rounded border border-white/15 bg-[#141824]"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-stone-100 truncate">{c.name}</div>
                      <div className="text-[10px] text-stone-400 truncate">{c.note}</div>
                    </div>
                  </div>
                ))}
              </div>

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
