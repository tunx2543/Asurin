import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Hammer, Search, Sparkles, Wrench, X } from 'lucide-react';
import { ASURA_CRAFT_RECIPES, ASURA_PROFESSIONS, type CraftRecipeDef } from '../shared/professionsData';
import { getItemDef, professionExpRequired } from '../shared/rules';
import type { PlayerState } from '../shared/types';
import { AsuraItemIcon } from './AsuraItemIcon';

export interface ProfessionsNpcContext {
  name: string;
  badgeLabel: string;
  serviceSummary: string;
  focusProfId?: number;
}

interface ProfessionsModalProps {
  self: PlayerState;
  npcContext?: ProfessionsNpcContext | null;
  onClose: () => void;
  onCraftRecipe: (recipeId: number, count?: number) => void;
}

const CRAFT_PROFESSIONS = ASURA_PROFESSIONS.filter((p) => p.group !== 0);
const PAGE_SIZE = 32;

export const ProfessionsModal: React.FC<ProfessionsModalProps> = ({
  self,
  npcContext = null,
  onClose,
  onCraftRecipe,
}) => {
  const [view, setView] = useState<'craft' | 'skills'>('craft');
  const [profFilter, setProfFilter] = useState<number>(npcContext?.focusProfId ?? 0);
  const [search, setSearch] = useState('');
  const [onlyCraftable, setOnlyCraftable] = useState(false);
  const [page, setPage] = useState(0);
  const [selectedRecipeId, setSelectedRecipeId] = useState<number>(ASURA_CRAFT_RECIPES[0]?.id ?? 0);

  const inventoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const it of self.inventory) {
      map.set(it.itemId, (map.get(it.itemId) ?? 0) + it.quantity);
    }
    return map;
  }, [self.inventory]);

  const getCount = (itemId: string) => inventoryCounts.get(itemId) ?? 0;

  const isRecipeCraftable = (recipe: CraftRecipeDef, count = 1) => {
    const profLv = self.professions?.[recipe.profId]?.level ?? 1;
    if (profLv < recipe.reqLevel) return false;
    if (self.gold < recipe.fee * count) return false;
    return recipe.ingredients.every((ing) => getCount(`wiki_${ing.key}`) >= ing.qty * count);
  };

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ASURA_CRAFT_RECIPES.filter((r) => {
      if (profFilter !== 0 && r.profId !== profFilter) return false;
      if (onlyCraftable && !isRecipeCraftable(r, 1)) return false;
      if (!q) return true;
      const outName = (getItemDef(`wiki_${r.outputKey}`)?.name ?? r.outputKey).toLowerCase();
      if (outName.includes(q) || r.outputKey.toLowerCase().includes(q)) return true;
      return r.ingredients.some((ing) =>
        (getItemDef(`wiki_${ing.key}`)?.name ?? ing.key).toLowerCase().includes(q),
      );
    });
  }, [profFilter, search, onlyCraftable, inventoryCounts, self.gold, self.professions]);

  const totalPages = Math.max(1, Math.ceil(filteredRecipes.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageRecipes = filteredRecipes.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const selectedRecipe =
    ASURA_CRAFT_RECIPES.find((r) => r.id === selectedRecipeId) ?? pageRecipes[0] ?? filteredRecipes[0] ?? null;

  const recipeByOutputKey = useMemo(() => {
    const map = new Map<string, CraftRecipeDef>();
    for (const r of ASURA_CRAFT_RECIPES) {
      if (!map.has(r.outputKey)) map.set(r.outputKey, r);
    }
    return map;
  }, []);

  const profGroups = [
    { group: 0, title: 'สายหาวัตถุดิบ (Gathering · Lv.1–5)' },
    { group: 1, title: 'สายแปรรูป (Processing · Lv.1–16)' },
    { group: 2, title: 'สายผลิตอุปกรณ์ & ของใช้ (Crafting · Lv.1–16)' },
  ];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="การงานและโรงผลิตอสุรา"
        className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#151924] border border-[#a17c42] rounded-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#1d212f] border-b border-stone-700">
          <div>
            <h2 className="text-base font-bold text-amber-200 flex items-center gap-2">
              <Hammer className="w-4 h-4 text-emerald-400" />
              {npcContext
                ? `${npcContext.name} · ${npcContext.badgeLabel}`
                : 'การงาน 20 สาย & โรงคราฟต์ (Asura Professions)'}
            </h2>
            <p className="text-xs text-stone-300">
              {npcContext
                ? npcContext.serviceSummary
                : `เก็บวัตถุดิบจากจุดเก็บเกี่ยวตามแผนที่ · ล่า/ลอกหนังจากมอนสเตอร์ · ผลิตไอเทมจริงครบ ${ASURA_CRAFT_RECIPES.length} สูตร`}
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

        {/* Top Switcher */}
        <div className="px-4 sm:px-5 py-2.5 bg-[#121621] border-b border-stone-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setView('craft')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                view === 'craft'
                  ? 'bg-emerald-500 border-emerald-300 text-stone-950'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              โรงผลิต ({ASURA_CRAFT_RECIPES.length} สูตร)
            </button>
            <button
              type="button"
              onClick={() => setView('skills')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                view === 'skills'
                  ? 'bg-amber-500 border-amber-300 text-stone-950'
                  : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              ระดับการงานทั้ง 20 สาย
            </button>
          </div>

          {view === 'craft' && (
            <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
              <div className="relative min-w-[180px] max-w-[240px] flex-1">
                <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                  placeholder="ค้นหาชื่อไอเทม / วัตถุดิบ..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded bg-[#0e1119] border border-stone-700 text-xs text-stone-100 focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <select
                value={profFilter}
                onChange={(e) => {
                  setProfFilter(Number(e.target.value));
                  setPage(0);
                }}
                className="px-2.5 py-1.5 rounded bg-[#0e1119] border border-stone-700 text-xs text-stone-200 focus:outline-none"
              >
                <option value={0}>ทุกสายงาน ({ASURA_CRAFT_RECIPES.length})</option>
                {CRAFT_PROFESSIONS.map((p) => {
                  const myLv = self.professions?.[p.id]?.level ?? 1;
                  return (
                    <option key={p.id} value={p.id}>
                      {p.name} (Lv.{myLv})
                    </option>
                  );
                })}
              </select>
              <label className="flex items-center gap-1.5 text-xs text-emerald-300 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={onlyCraftable}
                  onChange={(e) => {
                    setOnlyCraftable(e.target.checked);
                    setPage(0);
                  }}
                  className="accent-emerald-500 cursor-pointer"
                />
                คราฟต์ได้ทันที
              </label>
            </div>
          )}
        </div>

        {/* Body */}
        {view === 'skills' ? (
          <div className="flex-1 overflow-y-auto rpg-scroll p-4 sm:p-5 space-y-5">
            {profGroups.map((grp) => (
              <div key={grp.group} className="space-y-2">
                <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wide">{grp.title}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {ASURA_PROFESSIONS.filter((p) => p.group === grp.group).map((prof) => {
                    const prog = self.professions?.[prof.id] ?? { level: 1, exp: 0 };
                    const need = professionExpRequired(prog.level);
                    const pct = prog.level >= prof.maxLevel ? 100 : Math.min(100, Math.round((prog.exp / need) * 100));
                    return (
                      <div key={prof.id} className="p-3 rounded-md bg-[#0e1119] border border-stone-800 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-stone-100">{prof.name}</span>
                          <span className="font-mono-num text-xs font-bold text-emerald-300">
                            Lv.{prog.level}/{prof.maxLevel}
                          </span>
                        </div>
                        <div className="h-1.5 bg-stone-900 rounded overflow-hidden">
                          <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="text-[11px] text-stone-400 line-clamp-2">{prof.desc}</p>
                        {prof.group !== 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setProfFilter(prof.id);
                              setPage(0);
                              setView('craft');
                            }}
                            className="text-[11px] font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                          >
                            เปิดสูตรสาย{prof.name} →
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
            {/* Recipe List */}
            <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-stone-800 flex flex-col min-h-[260px]">
              <div className="flex-1 overflow-y-auto rpg-scroll p-3 space-y-1.5">
                {pageRecipes.length === 0 ? (
                  <p className="text-xs text-stone-500 text-center py-8">ไม่พบสูตรคราฟต์ที่ตรงเงื่อนไข</p>
                ) : (
                  pageRecipes.map((r) => {
                    const outDef = getItemDef(`wiki_${r.outputKey}`);
                    const prof = ASURA_PROFESSIONS.find((p) => p.id === r.profId);
                    const craftable = isRecipeCraftable(r, 1);
                    const active = selectedRecipe?.id === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedRecipeId(r.id)}
                        className={`w-full text-left p-2.5 rounded-md border flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                          active
                            ? 'bg-emerald-950/40 border-emerald-400'
                            : 'bg-[#0e1119] border-stone-800 hover:border-stone-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <AsuraItemIcon
                            itemId={`wiki_${r.outputKey}`}
                            wikiId={outDef?.wikiId}
                            size={30}
                            alt={outDef?.name}
                            className="rounded border border-stone-700 bg-[#141824]"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-amber-100 truncate">
                              {outDef?.name ?? `ไอเทม #${r.outputKey}`}
                            </div>
                            <div className="text-[11px] text-stone-400 truncate">
                              {prof?.name ?? 'คราฟต์'} Lv.{r.reqLevel} · ค่าผลิต {r.fee}G
                            </div>
                          </div>
                        </div>
                        {craftable ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold shrink-0">
                            ผลิตได้
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono-num text-stone-500 shrink-0">
                            {r.ingredients.length} วัตถุดิบ
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between px-3 py-2 bg-[#121621] border-t border-stone-800 text-[11px] text-stone-300">
                <span>พบ {filteredRecipes.length} สูตร</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePage === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="p-1 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-num px-1.5">
                    {safePage + 1}/{totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages - 1}
                    onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                    className="p-1 rounded bg-stone-800 hover:bg-stone-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Selected Recipe Inspector */}
            <div className="md:col-span-6 p-4 overflow-y-auto rpg-scroll space-y-3">
              {selectedRecipe ? (() => {
                const outId = `wiki_${selectedRecipe.outputKey}`;
                const outDef = getItemDef(outId);
                const prof = ASURA_PROFESSIONS.find((p) => p.id === selectedRecipe.profId);
                const myProfLv = self.professions?.[selectedRecipe.profId]?.level ?? 1;
                const can1 = isRecipeCraftable(selectedRecipe, 1);
                const can5 = isRecipeCraftable(selectedRecipe, 5);
                const levelOk = myProfLv >= selectedRecipe.reqLevel;

                return (
                  <>
                    <div className="p-3.5 rounded-md bg-[#0e1119] border border-stone-700 flex items-start gap-3">
                      <AsuraItemIcon
                        itemId={outId}
                        wikiId={outDef?.wikiId}
                        size={38}
                        alt={outDef?.name}
                        className="rounded border border-amber-500/40 bg-[#141824] mt-0.5"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-amber-200 truncate">{outDef?.name ?? outId}</h3>
                          <span className="text-[11px] font-mono-num text-stone-400 shrink-0">สูตร #{selectedRecipe.id}</span>
                        </div>
                        <p className="text-xs text-stone-300">{outDef?.description ?? 'ไอเทมผลิตจากระบบการงานอสุรา'}</p>
                        <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] font-mono-num">
                          <span className={levelOk ? 'text-emerald-300' : 'text-rose-400'}>
                            สายงาน: {prof?.name} (ต้องการ Lv.{selectedRecipe.reqLevel} · มี Lv.{myProfLv})
                          </span>
                          <span className="text-amber-300">ค่าผลิต: {selectedRecipe.fee} G</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-stone-200">วัตถุดิบที่ต้องใช้ (Ingredients)</h4>
                      {selectedRecipe.ingredients.map((ing) => {
                        const ingId = `wiki_${ing.key}`;
                        const ingDef = getItemDef(ingId);
                        const owned = getCount(ingId);
                        const ok = owned >= ing.qty;
                        const subRecipe = recipeByOutputKey.get(ing.key);

                        return (
                          <div
                            key={ing.key}
                            className="flex items-center justify-between gap-2 p-2.5 rounded bg-[#0e1119] border border-stone-800"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <AsuraItemIcon
                                itemId={ingId}
                                wikiId={ingDef?.wikiId}
                                size={28}
                                alt={ingDef?.name}
                                className="rounded border border-stone-700 bg-[#141824]"
                              />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold text-stone-100 truncate">
                                  {ingDef?.name ?? `วัตถุดิบ #${ing.key}`}
                                </div>
                                {subRecipe && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setProfFilter(0);
                                      setSelectedRecipeId(subRecipe.id);
                                    }}
                                    className="text-[10px] text-sky-300 hover:underline cursor-pointer"
                                  >
                                    ดูสูตรคราฟต์วัตถุดิบนี้ →
                                  </button>
                                )}
                              </div>
                            </div>
                            <span
                              className={`text-xs font-mono-num font-bold shrink-0 ${
                                ok ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {owned} / {ing.qty}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        disabled={!can1}
                        onClick={() => onCraftRecipe(selectedRecipe.id, 1)}
                        className="flex-1 py-2.5 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        ผลิต ×1
                      </button>
                      <button
                        type="button"
                        disabled={!can5}
                        onClick={() => onCraftRecipe(selectedRecipe.id, 5)}
                        className="px-4 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                      >
                        ผลิต ×5
                      </button>
                    </div>
                  </>
                );
              })() : (
                <p className="text-xs text-stone-500 text-center py-10">เลือกสูตรทางซ้ายเพื่อดูรายละเอียดและผลิต</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
