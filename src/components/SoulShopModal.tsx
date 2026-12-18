import React, { useMemo, useState } from 'react';
import {
  Coins,
  Gem,
  Minus,
  Plus,
  RotateCw,
  Search,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  PREMIUM_SHOP_ITEMS,
  SOUL_SHOP_CATEGORIES,
  SOUL_SHOP_HOT_IDS,
  type PremiumShopOffer,
  type SoulShopCategory,
} from '../shared/asuraSystemsData';
import { getItemDef } from '../shared/rules';
import type { FashionLoadout, PlayerState } from '../shared/types';
import { AsuraItemIcon } from './AsuraItemIcon';
import { CharacterPreviewCanvas } from './CharacterPreviewCanvas';

interface SoulShopModalProps {
  self: PlayerState;
  onBuyPremium: (offerId: string, quantity?: number, useNow?: boolean) => void;
  onOpenGacha?: () => void;
}

export const SoulShopModal: React.FC<SoulShopModalProps> = ({
  self,
  onBuyPremium,
  onOpenGacha,
}) => {
  const [activeCat, setActiveCat] = useState<SoulShopCategory>('hot');
  const [searchText, setSearchText] = useState('');
  const [selectedId, setSelectedId] = useState<string>(PREMIUM_SHOP_ITEMS[0]?.id ?? 'prem_gems_exchange');
  const [quantity, setQuantity] = useState<number>(1);
  const [previewAngle, setPreviewAngle] = useState<number>(Math.PI / 2);

  const filteredOffers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return PREMIUM_SHOP_ITEMS.filter((offer) => {
      if (q) {
        return (
          offer.title.toLowerCase().includes(q) ||
          offer.desc.toLowerCase().includes(q) ||
          (offer.longDesc ?? '').toLowerCase().includes(q)
        );
      }
      if (activeCat === 'hot') {
        return offer.category === 'hot' || SOUL_SHOP_HOT_IDS.has(offer.id);
      }
      return offer.category === activeCat;
    });
  }, [activeCat, searchText]);

  const selectedOffer: PremiumShopOffer | undefined = useMemo(
    () =>
      filteredOffers.find((o) => o.id === selectedId) ??
      PREMIUM_SHOP_ITEMS.find((o) => o.id === selectedId) ??
      filteredOffers[0] ??
      PREMIUM_SHOP_ITEMS[0],
    [filteredOffers, selectedId],
  );

  const selectedDef =
    selectedOffer && selectedOffer.itemId !== '__gems_100__'
      ? getItemDef(selectedOffer.itemId)
      : undefined;

  const previewFashionLoadout: FashionLoadout | null = useMemo(() => {
    if (!selectedOffer) return null;
    const fCat = selectedOffer.previewFashion?.category ?? selectedDef?.fashionCategory;
    const fId = selectedOffer.previewFashion?.id ?? selectedDef?.fashionId;
    if (!fCat || fId === undefined) return null;
    return {
      ...self.fashion,
      ...(fCat === 'costume' ? { costumeId: Number(fId) } : {}),
      ...(fCat === 'helmet' ? { helmetId: Number(fId) } : {}),
      ...(fCat === 'mask' ? { maskId: Number(fId) } : {}),
      ...(fCat === 'wing' ? { wingId: Number(fId) } : {}),
      ...(fCat === 'mount' ? { mountId: Number(fId) } : {}),
    };
  }, [selectedOffer, selectedDef, self.fashion]);

  const isFashionEquippable = Boolean(selectedDef?.fashionCategory && selectedDef.fashionId !== undefined);
  const totalCost = (selectedOffer?.price ?? 0) * quantity;
  const canAfford = selectedOffer
    ? selectedOffer.currency === 'gold'
      ? self.gold >= totalCost
      : (self.cashGems ?? 0) >= totalCost
    : false;

  const categoryLabel =
    SOUL_SHOP_CATEGORIES.find((c) => c.id === (selectedOffer?.category ?? 'hot'))?.label ?? 'สินค้าแนะนำ';

  return (
    <div className="space-y-3 text-slate-100">
      {/* Asura Online Currency & Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 bg-[#101a2e] border border-[#3a5585] rounded px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 bg-[#0b1220] border border-[#2f4975] rounded px-2.5 py-1">
            <Gem className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="text-slate-300">โซล:</span>
            <strong className="text-sky-300 font-mono-num text-sm">
              {(self.cashGems ?? 0).toLocaleString()}
            </strong>
          </div>
          <div className="flex items-center gap-1.5 bg-[#0b1220] border border-[#2f4975] rounded px-2.5 py-1">
            <Coins className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-slate-300">บิลล่า:</span>
            <strong className="text-amber-300 font-mono-num text-sm">
              {self.gold.toLocaleString()} G
            </strong>
          </div>
          <button
            type="button"
            onClick={() => onBuyPremium('prem_gems_exchange', 1)}
            disabled={self.gold < 15000}
            className="px-2.5 py-1 rounded bg-[#1d3154] hover:bg-[#27406d] disabled:opacity-45 border border-[#c49a45]/75 text-[#f6d97a] text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            +100 โซล (15,000 G)
          </button>
          {onOpenGacha && (
            <button
              type="button"
              onClick={onOpenGacha}
              className="px-2.5 py-1 rounded bg-[#23193b] hover:bg-[#312352] border border-fuchsia-400/50 text-fuchsia-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3 h-3" />
              ตู้กาชาปอง
            </button>
          )}
        </div>

        <div className="relative flex-1 min-w-[170px] max-w-[240px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="ค้นหาสินค้าในร้านโซล..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded bg-[#0a101d] border border-[#3a5585] focus:border-[#c49a45] focus:outline-none text-xs text-slate-100 placeholder:text-slate-500"
          />
        </div>
      </div>

      {/* Authentic Asura Cash Shop Tab Bar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[#344d78] rpg-scroll">
        {SOUL_SHOP_CATEGORIES.map((cat) => {
          const isActive = !searchText.trim() && activeCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSearchText('');
                setActiveCat(cat.id);
                setQuantity(1);
                const firstInCat = PREMIUM_SHOP_ITEMS.find((it) =>
                  cat.id === 'hot' ? it.category === 'hot' || SOUL_SHOP_HOT_IDS.has(it.id) : it.category === cat.id,
                );
                if (firstInCat) setSelectedId(firstInCat.id);
              }}
              className={`px-3 py-1.5 rounded-t text-xs font-bold border border-b-0 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                isActive
                  ? 'bg-[#1f3254] border-[#c49a45] text-[#f6d97a]'
                  : 'bg-[#0e1729] hover:bg-[#172540] border-[#2d446e] text-slate-300'
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Main Asura 2-Column Storefront: Catalog Grid + Detail & Try-on Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left: Item Slots Grid */}
        <div className="lg:col-span-7 bg-[#0c1424] border border-[#334c78] rounded p-2.5">
          {filteredOffers.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              ไม่พบสินค้าที่ตรงกับคำค้น "{searchText}"
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[410px] overflow-y-auto rpg-scroll pr-1">
              {filteredOffers.map((offer) => {
                const def = offer.itemId !== '__gems_100__' ? getItemDef(offer.itemId) : undefined;
                const isSelected = selectedOffer?.id === offer.id;
                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(offer.id);
                      setQuantity(1);
                    }}
                    className={`flex items-start gap-2.5 p-2 rounded border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#1b2d4d] border-[#e0b653]'
                        : 'bg-[#111c32] hover:bg-[#162542] border-[#2b426b]'
                    }`}
                  >
                    <div className="relative w-11 h-11 rounded bg-[#0a101d] border border-[#49699e] flex items-center justify-center shrink-0">
                      <AsuraItemIcon
                        itemId={offer.itemId === '__gems_100__' ? 'gem_sapphire' : offer.itemId}
                        wikiId={offer.itemId === '__gems_100__' ? 10987 : def?.wikiId}
                        size={34}
                        alt={offer.title}
                      />
                      {offer.qty > 1 && offer.itemId !== '__gems_100__' && (
                        <span className="absolute bottom-0 right-0 px-1 bg-black/85 text-[9px] font-mono-num font-bold text-amber-200 leading-tight">
                          ×{offer.qty}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-xs font-bold text-slate-100 line-clamp-1">
                          {offer.title}
                        </span>
                        {offer.badgeText && (
                          <span className="px-1 py-0.5 rounded-sm bg-[#7c2d12] border border-[#d97706]/70 text-[#fde68a] text-[9px] font-bold whitespace-nowrap shrink-0 leading-none">
                            {offer.badgeText}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                        {offer.desc}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-xs font-mono-num">
                        <span className={offer.currency === 'gold' ? 'text-amber-300 font-bold' : 'text-sky-300 font-bold'}>
                          {offer.price.toLocaleString()} {offer.currency === 'gold' ? 'G' : 'โซล'}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {isSelected ? 'กำลังเลือก' : 'ดูรายละเอียด'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Selected Item Detail + Live Character Try-on Preview */}
        {selectedOffer && (
          <div className="lg:col-span-5 bg-[#10192d] border border-[#446399] rounded p-3 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              {/* Preview Stage */}
              <div className="relative bg-[#090f1c] border border-[#2f4975] rounded p-3 flex flex-col items-center justify-center min-h-[172px]">
                <div className="absolute top-2 left-2 text-[10px] font-semibold text-[#f6d97a] bg-[#162238] border border-[#3a5585] px-1.5 py-0.5 rounded-sm">
                  {categoryLabel}
                </div>
                {previewFashionLoadout ? (
                  <>
                    <CharacterPreviewCanvas
                      race={self.race}
                      classId={self.classId}
                      fashion={previewFashionLoadout}
                      weaponItemId={self.equipped.weapon?.itemId}
                      weaponPlus={self.equipped.weapon?.plusLevel ?? 0}
                      weaponColor={self.equipped.weapon?.debiumColor}
                      mountRank={Math.max(1, self.mountRank ?? 0)}
                      rebirthCount={self.rebirthCount ?? 0}
                      dirAngle={previewAngle}
                      width={150}
                      height={144}
                      scale={2.05}
                    />
                    <button
                      type="button"
                      onClick={() => setPreviewAngle((a) => (a + Math.PI / 4) % (Math.PI * 2))}
                      className="absolute bottom-2 right-2 px-2 py-1 rounded bg-[#182742] hover:bg-[#22365a] border border-[#4a6a9c] text-[10px] text-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" />
                      หมุนตัว
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 py-2">
                    <div className="w-20 h-20 rounded bg-[#131f37] border-2 border-[#c49a45]/75 flex items-center justify-center shadow-inner">
                      <AsuraItemIcon
                        itemId={selectedOffer.itemId === '__gems_100__' ? 'gem_sapphire' : selectedOffer.itemId}
                        wikiId={selectedOffer.itemId === '__gems_100__' ? 10987 : selectedDef?.wikiId}
                        size={56}
                        alt={selectedOffer.title}
                      />
                    </div>
                    <span className="text-[11px] font-mono-num text-slate-300">
                      ได้รับต่อชุด: ×{selectedOffer.qty.toLocaleString()} {selectedOffer.itemId === '__gems_100__' ? 'โซล' : 'ชิ้น'}
                    </span>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <h3 className="text-sm font-bold text-[#f6d97a] leading-snug">
                  {selectedOffer.title}
                </h3>
                <p className="text-xs text-slate-200 mt-1.5 leading-relaxed">
                  {selectedOffer.longDesc ?? selectedOffer.desc}
                </p>
              </div>
            </div>

            {/* Quantity & Purchase Controls */}
            <div className="space-y-2.5 pt-2.5 border-t border-[#2c436b]">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-300 font-semibold">จำนวนที่ซื้อ:</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="ลดจำนวน"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-7 h-7 rounded bg-[#16233d] hover:bg-[#1f3254] border border-[#3a5585] flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-10 text-center font-mono-num font-bold text-slate-100">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    aria-label="เพิ่มจำนวน"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    className="w-7 h-7 rounded bg-[#16233d] hover:bg-[#1f3254] border border-[#3a5585] flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  {([1, 5, 10] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuantity(preset)}
                      className={`px-2 py-1 rounded text-[11px] font-mono-num font-bold border cursor-pointer ${
                        quantity === preset
                          ? 'bg-[#c49a45] border-[#f6d97a] text-stone-950'
                          : 'bg-[#121d33] hover:bg-[#1b2b4a] border-[#35507d] text-slate-300'
                      }`}
                    >
                      ×{preset}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs bg-[#0b1220] border border-[#2b426b] rounded px-3 py-2">
                <span className="text-slate-300">ยอดชำระรวม</span>
                <strong
                  className={`font-mono-num text-sm ${
                    canAfford
                      ? selectedOffer.currency === 'gold'
                        ? 'text-amber-300'
                        : 'text-sky-300'
                      : 'text-rose-400'
                  }`}
                >
                  {totalCost.toLocaleString()} {selectedOffer.currency === 'gold' ? 'G' : 'โซล'}
                </strong>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyPremium(selectedOffer.id, quantity, false)}
                  className="flex-1 py-2.5 px-3 rounded bg-gradient-to-b from-[#e1b955] to-[#b58425] hover:from-[#ecc564] hover:to-[#c4922f] disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-stone-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{canAfford ? 'ซื้อสินค้าเข้ากระเป๋า' : 'ยอดคงเหลือไม่พอ'}</span>
                </button>
                {isFashionEquippable && (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuyPremium(selectedOffer.id, quantity, true)}
                    className="py-2.5 px-3 rounded bg-[#1b3a5e] hover:bg-[#234a78] disabled:bg-slate-800 disabled:text-slate-500 border border-sky-400/60 text-sky-200 font-bold text-xs cursor-pointer whitespace-nowrap"
                  >
                    ซื้อ & ใส่ทันที
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
