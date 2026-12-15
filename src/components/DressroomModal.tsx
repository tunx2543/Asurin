import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, RotateCw, Search, Shirt, X } from 'lucide-react';
import {
  FASHION_AURAS,
  FASHION_COSTUMES,
  FASHION_HELMETS,
  FASHION_MASKS,
  FASHION_MOUNTS,
  FASHION_WINGS,
  HAIR_COLORS,
  HAIR_STYLE_MAX,
  getFashionItem,
} from '../shared/fashionData';
import type { FashionCategory, FashionItemDef, FashionLoadout, PlayerState } from '../shared/types';
import { AsuraEffectThumb } from './AsuraEffectThumb';
import { AsuraItemIcon } from './AsuraItemIcon';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';
import { MountSpriteThumb } from './MountSpriteThumb';

interface DressroomModalProps {
  self: PlayerState;
  onClose: () => void;
  onEquipFashion: (patch: Partial<FashionLoadout>) => void;
  onBuyFashion: (category: FashionCategory, itemId: number | string, equipNow?: boolean) => void;
}

const CATEGORIES: Array<{ id: FashionCategory; label: string; items: FashionItemDef[] }> = [
  { id: 'costume', label: 'ชุดแฟชั่น', items: FASHION_COSTUMES },
  { id: 'helmet', label: 'หมวก', items: FASHION_HELMETS },
  { id: 'mask', label: 'หน้ากาก', items: FASHION_MASKS },
  { id: 'wing', label: 'ปีก/หลัง', items: FASHION_WINGS },
  { id: 'mount', label: 'สัตว์ขี่', items: FASHION_MOUNTS },
  { id: 'aura', label: 'ออร่าเซ็ต', items: FASHION_AURAS },
];

const PAGE_SIZE = 36;

export const DressroomModal: React.FC<DressroomModalProps> = ({
  self,
  onClose,
  onEquipFashion,
  onBuyFashion,
}) => {
  const [category, setCategory] = useState<FashionCategory>('costume');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [dirAngle, setDirAngle] = useState(Math.PI / 2);
  const [previewMoving, setPreviewMoving] = useState(false);
  const [previewMountRank, setPreviewMountRank] = useState<number | null>(null);
  const [previewOverride, setPreviewOverride] = useState<Partial<FashionLoadout>>({});

  const effectiveFashion: FashionLoadout = {
    ...self.fashion,
    ...previewOverride,
  };
  const effectiveMountRank = previewMountRank ?? (self.mountRank ?? 0);

  const maxHairIndex =
    self.race === 'human'
      ? effectiveFashion.gender === 'm'
        ? HAIR_STYLE_MAX.hm
        : HAIR_STYLE_MAX.hf
      : effectiveFashion.gender === 'm'
        ? HAIR_STYLE_MAX.am
        : HAIR_STYLE_MAX.af;

  const activeCat = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];
  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeCat.items;
    return activeCat.items.filter((it) => it.name.toLowerCase().includes(q));
  }, [activeCat.items, search]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const visibleItems = filteredItems.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const getEquippedIdForCat = (f: FashionLoadout, cat: FashionCategory): number | string | null => {
    if (cat === 'costume') return f.costumeId;
    if (cat === 'helmet') return f.helmetId;
    if (cat === 'mask') return f.maskId;
    if (cat === 'wing') return f.wingId;
    if (cat === 'mount') return f.mountId;
    return f.auraId;
  };

  const setPreviewSlot = (cat: FashionCategory, val: number | string | null) => {
    setPreviewOverride((prev) => {
      const next = { ...prev };
      if (cat === 'costume') next.costumeId = val === null ? null : Number(val);
      else if (cat === 'helmet') next.helmetId = val === null ? null : Number(val);
      else if (cat === 'mask') next.maskId = val === null ? null : Number(val);
      else if (cat === 'wing') next.wingId = val === null ? null : Number(val);
      else if (cat === 'mount') next.mountId = val === null ? null : Number(val);
      else next.auraId = val === null ? null : String(val);
      return next;
    });
  };

  const equippedNowId = getEquippedIdForCat(self.fashion, category);
  const previewNowId = getEquippedIdForCat(effectiveFashion, category);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="ห้องลองชุดและแฟชั่น"
        className="w-full max-w-5xl max-h-[90vh] flex flex-col bg-[#151924] border border-[#a17c42] rounded-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#1d212f] border-b border-stone-700">
          <div>
            <h2 className="text-base font-bold text-amber-200 flex items-center gap-2">
              <Shirt className="w-4 h-4 text-pink-400" />
              ห้องลองชุด & แฟชั่นอสุรินทร์ (
              {(
                FASHION_COSTUMES.length +
                FASHION_HELMETS.length +
                FASHION_MASKS.length +
                FASHION_WINGS.length +
                FASHION_MOUNTS.length
              ).toLocaleString()}{' '}
              ชิ้น + {FASHION_AURAS.length} ออร่า จาก Asura Wiki)
            </h2>
            <p className="text-xs text-stone-300">
              ลองแต่งตัวฟรีได้ทุกชุด หรือปลดล็อกด้วยทองเพื่อสวมใส่ให้ผู้เล่นอื่นเห็นในแผนที่จริง · ทองคงเหลือ:{' '}
              <strong className="font-mono-num text-amber-300">{self.gold.toLocaleString()} G</strong>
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto rpg-scroll p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Stage: Live Preview + Hair & Gender */}
          <div className="lg:col-span-4 space-y-3">
            <div className="bg-[#0e1119] border border-stone-700 rounded-lg p-3 text-center space-y-2">
              <CharacterPreviewCanvas
                race={self.race}
                classId={self.classId}
                fashion={effectiveFashion}
                weaponItemId={self.equipped.weapon?.itemId}
                weaponPlus={self.equipped.weapon?.plusLevel ?? 0}
                weaponColor={self.equipped.weapon?.debiumColor}
                mountRank={effectiveMountRank}
                rebirthCount={self.rebirthCount ?? 0}
                buffActive={self.buffUntil > Date.now()}
                buffProfile={self.activeBuffProfile ?? null}
                dirAngle={dirAngle}
                isMoving={previewMoving}
                width={200}
                height={180}
                scale={2.35}
              />

              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  aria-label="หมุนตัวละครซ้าย"
                  onClick={() => setDirAngle((a) => a - Math.PI / 2)}
                  className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> หมุนซ้าย
                </button>
                <button
                  type="button"
                  aria-label="หมุนตัวละครขวา"
                  onClick={() => setDirAngle((a) => a + Math.PI / 2)}
                  className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs flex items-center gap-1 cursor-pointer"
                >
                  หมุนขวา <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMoving((v) => !v)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                    previewMoving
                      ? 'bg-emerald-500 text-stone-950'
                      : 'bg-stone-800 hover:bg-stone-700 text-stone-200'
                  }`}
                >
                  {previewMoving ? 'ท่าวิ่ง/ขี่เคลื่อนที่' : 'ท่ายืน'}
                </button>
              </div>

              {effectiveFashion.mountId && (
                <div className="pt-1 flex flex-wrap items-center justify-center gap-1">
                  <span className="text-[10px] text-stone-400 mr-1">ดูร่าง:</span>
                  {[0, 1, 2, 3, 4].map((rk) => (
                    <button
                      key={rk}
                      type="button"
                      onClick={() => setPreviewMountRank(rk)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                        effectiveMountRank === rk
                          ? 'bg-pink-500 text-stone-950'
                          : 'bg-stone-800 hover:bg-stone-700 text-stone-300'
                      }`}
                    >
                      ร่าง {rk}
                    </button>
                  ))}
                </div>
              )}

              {(Object.keys(previewOverride).length > 0 || previewMountRank !== null) && (
                <div className="pt-1 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewOverride({});
                      setPreviewMountRank(null);
                    }}
                    className="px-2.5 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 text-[11px] cursor-pointer"
                  >
                    คืนค่าที่สวมใส่อยู่
                  </button>
                </div>
              )}
            </div>

            {/* Gender, Hair Style, Hair Color (Instant Free Equip) */}
            <div className="bg-[#0e1119] border border-stone-800 rounded-lg p-3 space-y-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewOverride((p) => ({ ...p, gender: 'm' }));
                    onEquipFashion({ gender: 'm' });
                  }}
                  className={`flex-1 py-1.5 rounded text-xs font-bold border cursor-pointer ${
                    effectiveFashion.gender === 'm'
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-stone-900 border-stone-700 text-stone-300'
                  }`}
                >
                  เพศชาย
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewOverride((p) => ({ ...p, gender: 'f' }));
                    onEquipFashion({ gender: 'f' });
                  }}
                  className={`flex-1 py-1.5 rounded text-xs font-bold border cursor-pointer ${
                    effectiveFashion.gender === 'f'
                      ? 'bg-pink-600 border-pink-400 text-white'
                      : 'bg-stone-900 border-stone-700 text-stone-300'
                  }`}
                >
                  เพศหญิง
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-stone-300 mb-1.5">
                  <span>ทรงผม ({effectiveFashion.hairStyle}/{maxHairIndex})</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const next = (effectiveFashion.hairStyle + maxHairIndex) % (maxHairIndex + 1);
                        onEquipFashion({ hairStyle: next });
                      }}
                      className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 cursor-pointer"
                    >
                      ก่อนหน้า
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const next = (effectiveFashion.hairStyle + 1) % (maxHairIndex + 1);
                        onEquipFashion({ hairStyle: next });
                      }}
                      className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 cursor-pointer"
                    >
                      ถัดไป
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <div className="text-xs text-stone-300 mb-1.5">สีผม</div>
                <div className="flex flex-wrap gap-1.5">
                  {HAIR_COLORS.map((hc) => (
                    <button
                      key={hc.hex}
                      type="button"
                      title={hc.name}
                      aria-label={`สีผม ${hc.name}`}
                      onClick={() => onEquipFashion({ hairColor: hc.hex })}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        effectiveFashion.hairColor === hc.hex ? 'border-amber-300 scale-110' : 'border-stone-700'
                      }`}
                      style={{ backgroundColor: hc.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Active Fashion Summary */}
            <div className="bg-[#0e1119] border border-stone-800 rounded-lg p-3 space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-200">แฟชั่นที่สวมใส่อยู่</span>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewOverride({});
                    onEquipFashion({
                      costumeId: null,
                      helmetId: null,
                      maskId: null,
                      wingId: null,
                      mountId: null,
                      auraId: null,
                    });
                  }}
                  className="text-rose-300 hover:text-rose-200 cursor-pointer"
                >
                  ถอดแฟชั่นทั้งหมด
                </button>
              </div>
              {CATEGORIES.map((c) => {
                const eqId = getEquippedIdForCat(self.fashion, c.id);
                const def = getFashionItem(c.id, eqId);
                return (
                  <div key={c.id} className="flex items-center justify-between gap-2 text-stone-300">
                    <span className="text-stone-400">{c.label}:</span>
                    <span className="truncate text-right text-stone-100">{def ? def.name : '—'}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Fashion Catalog Browser */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            {/* Category Tabs */}
            <div className="flex flex-wrap gap-1.5">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setCategory(c.id);
                    setPage(0);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-bold border cursor-pointer transition-colors ${
                    category === c.id
                      ? 'bg-pink-600 border-pink-400 text-white'
                      : 'bg-[#0e1119] border-stone-700 text-stone-300 hover:border-stone-500'
                  }`}
                >
                  {c.label} ({c.items.length})
                </button>
              ))}
            </div>

            {/* Search & Unequip Current Slot */}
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
                  placeholder={`ค้นหาในหมวด${activeCat.label}...`}
                  className="w-full pl-8 pr-3 py-2 rounded-md bg-[#0e1119] border border-stone-700 focus:border-pink-400 focus:outline-none text-xs text-stone-100"
                />
              </div>
              {equippedNowId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setPreviewSlot(category, null);
                    if (category === 'costume') onEquipFashion({ costumeId: null });
                    else if (category === 'helmet') onEquipFashion({ helmetId: null });
                    else if (category === 'mask') onEquipFashion({ maskId: null });
                    else if (category === 'wing') onEquipFashion({ wingId: null });
                    else if (category === 'mount') onEquipFashion({ mountId: null });
                    else onEquipFashion({ auraId: null });
                  }}
                  className="px-3 py-2 rounded-md bg-stone-800 hover:bg-stone-700 text-rose-300 text-xs font-semibold cursor-pointer"
                >
                  ถอด{activeCat.label}
                </button>
              )}
            </div>

            {/* Items Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-[400px] overflow-y-auto rpg-scroll pr-1">
              {visibleItems.map((item) => {
                const key = `${item.category}:${item.id}`;
                const owned = item.price === 0 || self.ownedFashionKeys.includes(key);
                const equipped = String(equippedNowId) === String(item.id);
                const previewing = String(previewNowId) === String(item.id);

                return (
                  <div
                    key={key}
                    className={`p-2.5 rounded-md border flex flex-col justify-between gap-2 transition-colors ${
                      equipped
                        ? 'bg-emerald-950/35 border-emerald-500/70'
                        : previewing
                          ? 'bg-pink-950/30 border-pink-400/70'
                          : 'bg-[#0e1119] border-stone-800 hover:border-stone-600'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {item.category === 'mount' ? (
                        <MountSpriteThumb mount={item} rank={effectiveMountRank} moving={previewMoving} size={44} />
                      ) : item.category === 'aura' ? (
                        <AsuraEffectThumb
                          auraId={String(item.id)}
                          size={40}
                          primaryColor={item.primaryColor}
                          secondaryColor={item.secondaryColor}
                        />
                      ) : (
                        <AsuraItemIcon
                          wikiId={Number(item.id)}
                          size={36}
                          colorHint={item.primaryColor}
                          alt={item.name}
                          className="rounded border border-white/15 bg-[#121622]"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-stone-100 leading-snug line-clamp-2">{item.name}</div>
                        <div className="text-[10px] text-stone-400 truncate">
                          #{item.id}
                          {item.spec ? ` · ${item.spec}` : ''}
                        </div>
                        <div className="text-[10px] font-mono-num text-amber-300 mt-0.5">
                          {equipped
                            ? 'สวมใส่อยู่'
                            : owned
                              ? 'ปลดล็อกแล้ว (ฟรี)'
                              : `${item.price} G`}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewSlot(category, item.id)}
                        className="flex-1 py-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-[11px] font-semibold cursor-pointer"
                      >
                        ลองใส่
                      </button>
                      <button
                        type="button"
                        disabled={equipped || (!owned && self.gold < item.price)}
                        onClick={() => {
                          setPreviewOverride({});
                          onBuyFashion(category, item.id, true);
                        }}
                        className="flex-1 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-[11px] font-bold cursor-pointer"
                      >
                        {equipped ? 'ใส่อยู่' : owned ? 'สวมใส่' : `ซื้อ ${item.price}G`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between text-xs text-stone-300 pt-1">
              <span>
                แสดง {filteredItems.length === 0 ? 0 : safePage * PAGE_SIZE + 1}-
                {Math.min(filteredItems.length, (safePage + 1) * PAGE_SIZE)} จาก {filteredItems.length} ชิ้น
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
          </div>
        </div>
      </div>
    </div>
  );
};
