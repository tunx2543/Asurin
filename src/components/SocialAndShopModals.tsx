import React, { useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Gem,
  Lock,
  Package,
  Save,
  Settings,
  Shield,
  Sparkles,
  Store,
  Terminal,
  Users,
  X,
} from 'lucide-react';
import { GACHA_BANNERS } from '../shared/asuraSystemsData';
import { JOBS, MAPS } from '../shared/gameData';
import { getItemDef } from '../shared/rules';
import type {
  ClientSettings,
  GachaRewardResult,
  GmPlayerOverview,
  GuildInfo,
  PartyInfo,
  PlayerState,
  PublicPlayer,
  StorageVaultView,
  TradeSessionView,
} from '../shared/types';
import { AsuraItemIcon } from './AsuraItemIcon';
import { PWAInstallButton } from './PWAInstallButton';
import { SoulShopModal } from './SoulShopModal';

export type SocialModalId =
  | 'storage'
  | 'gacha'
  | 'premiumshop'
  | 'party'
  | 'guild'
  | 'trade'
  | 'settings';

export interface SocialNpcContext {
  name: string;
  badgeLabel: string;
  serviceSummary: string;
}

interface SocialAndShopModalsProps {
  modal: SocialModalId;
  npcContext?: SocialNpcContext | null;
  self: PlayerState;
  players: PublicPlayer[];
  gmPlayers?: GmPlayerOverview[];
  party?: PartyInfo | null;
  guild?: GuildInfo | null;
  storage?: StorageVaultView;
  trade?: TradeSessionView | null;
  gachaResults: GachaRewardResult[] | null;
  settings: ClientSettings;
  onUpdateSettings: (patch: Partial<ClientSettings>) => void;
  onResetKeybinds: () => void;
  onSaveCharacter: () => void;
  onClose: () => void;
  onStorageAction: (payload: {
    action: 'deposit_item' | 'withdraw_item' | 'deposit_gold' | 'withdraw_gold';
    itemUid?: string;
    goldAmount?: number;
  }) => void;
  onGachaRoll: (bannerId: 'normal' | 'premium', count: 1 | 5) => void;
  onOpenGacha?: () => void;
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
}

const RARITY_STYLE: Record<GachaRewardResult['rarity'], string> = {
  common: 'border-stone-600 bg-[#0d111a] text-stone-200',
  rare: 'border-sky-500/70 bg-sky-950/30 text-sky-200',
  epic: 'border-violet-500/80 bg-violet-950/40 text-violet-200',
  legend: 'border-amber-400 bg-amber-950/45 text-amber-200',
};

export const SocialAndShopModals: React.FC<SocialAndShopModalsProps> = ({
  modal,
  npcContext = null,
  self,
  players,
  gmPlayers = [],
  party,
  guild,
  storage,
  trade,
  gachaResults,
  settings,
  onUpdateSettings,
  onResetKeybinds,
  onSaveCharacter,
  onClose,
  onStorageAction,
  onGachaRoll,
  onOpenGacha,
  onBuyPremium,
  onPartyAction,
  onGuildAction,
  onTradeAction,
  onGmCommand,
}) => {
  const [goldInput, setGoldInput] = useState('500');
  const [gachaBanner, setGachaBanner] = useState<'normal' | 'premium'>('normal');
  const [guildName, setGuildName] = useState('');
  const [guildTag, setGuildTag] = useState('ASR');
  const [guildNotice, setGuildNotice] = useState(guild?.notice ?? '');
  const [tradeGold, setTradeGold] = useState('0');
  const [gmInput, setGmInput] = useState('');
  const [gmUnbanQuery, setGmUnbanQuery] = useState('');
  const [rebindingKey, setRebindingKey] = useState<string | null>(null);

  const peers = players.filter((p) => p.id !== self.id);

  const titleByModal: Record<SocialModalId, string> = {
    storage: 'คลังเก็บของประจำบัญชี (Storage Vault)',
    gacha: 'ตู้กาชาปองแห่งโชคชะตา (Gacha)',
    premiumshop: 'ร้านค้าโซลอสุรา (Asura Soul Shop)',
    party: 'ระบบปาร์ตี้ & ผู้เล่นใกล้เคียง (Party)',
    guild: 'สมาคมกิลด์ (Guild Hall)',
    trade: 'หน้าต่างแลกเปลี่ยนระหว่างผู้เล่น (Trade)',
    settings: self.isGm ? 'ตั้งค่าระบบเกม คีย์ลัด & GM Console' : 'ตั้งค่าระบบเกม & คีย์ลัด',
  };

  const handleKeyCapture = (e: React.KeyboardEvent, target: string, slotIdx?: number) => {
    e.preventDefault();
    e.stopPropagation();
    const code = e.code;
    if (code === 'Escape') {
      setRebindingKey(null);
      return;
    }
    const nextSlots = [...settings.keybinds.slots];
    if (slotIdx !== undefined) {
      nextSlots[slotIdx] = code;
      onUpdateSettings({ keybinds: { ...settings.keybinds, slots: nextSlots } });
    } else if (target === 'attack' || target === 'interact' || target === 'autoHunt') {
      onUpdateSettings({ keybinds: { ...settings.keybinds, [target]: code } });
    }
    setRebindingKey(null);
  };

  return (
    <div className="fixed inset-0 z-35 flex items-center justify-center bg-black/65 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={titleByModal[modal]}
        className={`w-full max-h-[90vh] flex flex-col rounded-lg shadow-2xl overflow-hidden border ${
          modal === 'premiumshop'
            ? 'max-w-5xl bg-[#162238] border-[#c49a45]'
            : modal === 'settings' && self.isGm
              ? 'max-w-4xl bg-[#141824] border-[#a17c42]'
              : 'max-w-3xl bg-[#141824] border-[#a17c42]'
        }`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-4 sm:px-5 py-3 border-b gap-3 ${
            modal === 'premiumshop'
              ? 'bg-[#1d2e4c] border-[#456396]'
              : 'bg-[#1d2232] border-stone-700'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {modal === 'storage' && <Package className="w-5 h-5 text-amber-300 shrink-0" />}
            {modal === 'gacha' && <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />}
            {modal === 'premiumshop' && <Store className="w-5 h-5 text-[#f6d97a] shrink-0" />}
            {modal === 'party' && <Users className="w-5 h-5 text-emerald-300 shrink-0" />}
            {modal === 'guild' && <Shield className="w-5 h-5 text-amber-300 shrink-0" />}
            {modal === 'trade' && <Coins className="w-5 h-5 text-amber-300 shrink-0" />}
            {modal === 'settings' && <Settings className="w-5 h-5 text-sky-300 shrink-0" />}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-amber-200 truncate">
                {npcContext ? `${npcContext.name} · ${npcContext.badgeLabel}` : titleByModal[modal]}
              </h2>
              {npcContext && (
                <p className="text-[11px] text-stone-300 truncate">{npcContext.serviceSummary}</p>
              )}
            </div>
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
        <div className="p-4 sm:p-5 overflow-y-auto rpg-scroll space-y-4">
          {/* STORAGE */}
          {modal === 'storage' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0e111a] border border-stone-700 rounded-md p-3 text-xs">
                <div className="space-y-0.5">
                  <div className="text-stone-300">
                    เงินในกระเป๋า: <strong className="text-amber-300 font-mono-num">{self.gold.toLocaleString()} G</strong>
                  </div>
                  <div className="text-stone-300">
                    เงินในคลัง: <strong className="text-emerald-300 font-mono-num">{(storage?.gold ?? 0).toLocaleString()} G</strong>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={1}
                    value={goldInput}
                    onChange={(e) => setGoldInput(e.target.value)}
                    className="w-24 px-2 py-1.5 rounded bg-stone-950 border border-stone-700 text-xs text-stone-100 font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={() => onStorageAction({ action: 'deposit_gold', goldAmount: Number(goldInput) || 0 })}
                    className="px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    ฝากทอง
                  </button>
                  <button
                    type="button"
                    onClick={() => onStorageAction({ action: 'withdraw_gold', goldAmount: Number(goldInput) || 0 })}
                    className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    ถอนทอง
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-xs font-bold text-amber-200 mb-2">
                    กระเป๋าตัวละคร ({self.inventory.length}/80)
                  </h3>
                  <div className="space-y-1.5 max-h-[320px] overflow-y-auto rpg-scroll pr-1">
                    {self.inventory.map((inv) => {
                      const def = getItemDef(inv.itemId);
                      return (
                        <div key={inv.uid} className="flex items-center justify-between gap-2 p-2 rounded bg-[#0e111a] border border-stone-800">
                          <div className="flex items-center gap-2 min-w-0">
                            <AsuraItemIcon itemId={inv.itemId} wikiId={def?.wikiId} size={28} alt={def?.name ?? inv.itemId} />
                            <div className="text-xs text-stone-100 truncate">
                              {def?.name ?? inv.itemId}
                              {inv.plusLevel > 0 ? ` +${inv.plusLevel}` : ''} (x{inv.quantity})
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onStorageAction({ action: 'deposit_item', itemUid: inv.uid })}
                            className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-[11px] shrink-0 cursor-pointer"
                          >
                            ฝาก
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-emerald-300 mb-2">
                    คลังเก็บของ ({storage?.items.length ?? 0}/{storage?.maxSlots ?? 120})
                  </h3>
                  <div className="space-y-1.5 max-h-[320px] overflow-y-auto rpg-scroll pr-1">
                    {(storage?.items ?? []).length === 0 ? (
                      <p className="text-xs text-stone-500 text-center py-6">คลังยังว่างเปล่า</p>
                    ) : (
                      (storage?.items ?? []).map((inv) => {
                        const def = getItemDef(inv.itemId);
                        return (
                          <div key={inv.uid} className="flex items-center justify-between gap-2 p-2 rounded bg-[#0e111a] border border-stone-800">
                            <div className="flex items-center gap-2 min-w-0">
                              <AsuraItemIcon itemId={inv.itemId} wikiId={def?.wikiId} size={28} alt={def?.name ?? inv.itemId} />
                              <div className="text-xs text-stone-100 truncate">
                                {def?.name ?? inv.itemId}
                                {inv.plusLevel > 0 ? ` +${inv.plusLevel}` : ''} (x{inv.quantity})
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onStorageAction({ action: 'withdraw_item', itemUid: inv.uid })}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-[11px] shrink-0 cursor-pointer"
                            >
                              ถอน
                            </button>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* GACHA */}
          {modal === 'gacha' && (() => {
            const banner = GACHA_BANNERS[gachaBanner];
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {(['normal', 'premium'] as const).map((bId) => (
                      <button
                        key={bId}
                        type="button"
                        onClick={() => setGachaBanner(bId)}
                        className={`px-3.5 py-1.5 rounded-md text-xs font-bold border cursor-pointer ${
                          gachaBanner === bId
                            ? 'bg-amber-500 border-amber-300 text-stone-950'
                            : 'bg-[#0e111a] border-stone-700 text-stone-300'
                        }`}
                      >
                        {bId === 'normal' ? 'ตู้บิลล่า (Gold)' : 'ตู้ตำนาน (เพชร)'}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-mono-num">
                    <span className="text-amber-300">{self.gold.toLocaleString()} G</span>
                    <span className="text-sky-300 flex items-center gap-1">
                      <Gem className="w-3.5 h-3.5" />
                      {(self.cashGems ?? 0).toLocaleString()} เพชร
                    </span>
                  </div>
                </div>

                <div className="rounded-lg bg-gradient-to-br from-[#1b1f30] to-[#111521] border border-amber-500/50 p-4 space-y-3">
                  <div>
                    <h3 className="text-base font-bold text-amber-200">{banner.title}</h3>
                    <p className="text-xs text-stone-300 mt-0.5">{banner.subtitle}</p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {banner.pool.map((entry, idx) => {
                      const def = getItemDef(entry.itemId);
                      return (
                        <div key={idx} className={`flex items-center gap-2 p-2 rounded border text-xs ${RARITY_STYLE[entry.rarity]}`}>
                          <AsuraItemIcon itemId={entry.itemId} wikiId={def?.wikiId} size={26} alt={def?.name ?? entry.itemId} />
                          <div className="min-w-0">
                            <div className="font-semibold truncate">{def?.name ?? entry.itemId}</div>
                            <div className="text-[10px] opacity-80">×{entry.qty} · {entry.rarity.toUpperCase()}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => onGachaRoll(gachaBanner, 1)}
                      className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
                    >
                      สุ่ม 1 ครั้ง ({banner.costOne.toLocaleString()} {banner.currency === 'gold' ? 'G' : 'เพชร'})
                    </button>
                    <button
                      type="button"
                      onClick={() => onGachaRoll(gachaBanner, 5)}
                      className="px-4 py-2 rounded-md bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-stone-950 font-bold text-xs cursor-pointer shadow-lg"
                    >
                      สุ่ม 5 ครั้งรวด! ({banner.costFive.toLocaleString()} {banner.currency === 'gold' ? 'G' : 'เพชร'})
                    </button>
                  </div>
                </div>

                {gachaResults && gachaResults.length > 0 && (
                  <div className="rounded-lg bg-[#0d111a] border border-amber-400/70 p-3.5 space-y-2">
                    <div className="text-xs font-bold text-amber-300">ผลรางวัลกาชาปองล่าสุด:</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {gachaResults.map((res, idx) => {
                        const def = getItemDef(res.itemId);
                        return (
                          <div key={idx} className={`flex items-center gap-2.5 p-2 rounded border ${RARITY_STYLE[res.rarity]}`}>
                            <AsuraItemIcon itemId={res.itemId} wikiId={def?.wikiId} size={30} alt={res.itemName} />
                            <div>
                              <div className="text-xs font-bold">{res.itemName} ×{res.quantity}</div>
                              <div className="text-[10px] uppercase tracking-wider opacity-80">{res.rarity}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* ASURA SOUL SHOP */}
          {modal === 'premiumshop' && (
            <SoulShopModal
              self={self}
              onBuyPremium={onBuyPremium}
              onOpenGacha={onOpenGacha}
            />
          )}

          {/* PARTY */}
          {modal === 'party' && (
            <div className="space-y-4">
              {!party ? (
                <div className="p-4 rounded-md bg-[#0e111a] border border-stone-700 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-amber-200">ยังไม่มีปาร์ตี้</div>
                    <div className="text-xs text-stone-400">
                      รวมทีมสูงสุด 5 คน รับโบนัส EXP +25% ต่อสมาชิกและแชร์ความคืบหน้าเควสในแมพเดียวกัน!
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onPartyAction('create')}
                    className="px-4 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs shrink-0 cursor-pointer"
                  >
                    สร้างปาร์ตี้
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 bg-[#0e111a] border border-emerald-600/50 rounded-md p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300">
                      สมาชิกปาร์ตี้ ({party.members.length}/5)
                    </span>
                    <button
                      type="button"
                      onClick={() => onPartyAction('leave')}
                      className="px-3 py-1 rounded bg-red-600/80 hover:bg-red-500 text-white text-[11px] font-bold cursor-pointer"
                    >
                      ออกจากปาร์ตี้
                    </button>
                  </div>
                  {party.members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2 p-2 rounded bg-[#141824] border border-stone-800 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        {m.id === party.leaderId && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                        <span className="font-bold text-stone-100 truncate">{m.name}</span>
                        <span className="text-amber-300 font-mono-num">Lv.{m.level}</span>
                        <span className="text-stone-400 truncate">
                          {JOBS[m.classId]?.name ?? m.classId} · {MAPS[m.mapId]?.name ?? m.mapId}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono-num text-emerald-300">
                          HP {Math.round(m.hp)}/{Math.round(m.maxHp)}
                        </span>
                        {party.leaderId === self.id && m.id !== self.id && (
                          <button
                            type="button"
                            onClick={() => onPartyAction('kick', m.id)}
                            className="px-2 py-0.5 rounded bg-stone-800 hover:bg-red-700 text-stone-300 text-[10px] cursor-pointer"
                          >
                            เตะ
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-xs font-bold text-amber-200">ผู้เล่นในแผนที่ปัจจุบัน ({peers.length} คน)</h3>
                {peers.length === 0 ? (
                  <p className="text-xs text-stone-500 py-4 text-center">ยังไม่มีผู้เล่นอื่นในแผนที่นี้</p>
                ) : (
                  peers.map((p) => (
                    <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded bg-[#0e111a] border border-stone-800 text-xs">
                      <div>
                        <span className="font-bold text-stone-100">{p.name}</span>{' '}
                        <span className="text-amber-300 font-mono-num">Lv.{p.level}</span>{' '}
                        <span className="text-stone-400">({JOBS[p.classId]?.name ?? p.classId})</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPartyAction('invite', p.id)}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                        >
                          ชวนปาร์ตี้
                        </button>
                        {guild && guild.leaderName === self.name && !p.guildId && (
                          <button
                            type="button"
                            onClick={() => onGuildAction({ action: 'invite', targetPlayerId: p.id })}
                            className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                          >
                            ชวนกิลด์
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onTradeAction({ action: 'request', targetPlayerId: p.id })}
                          className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-stone-950 font-bold text-[11px] cursor-pointer"
                        >
                          แลกเปลี่ยน
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* GUILD */}
          {modal === 'guild' && (
            <div className="space-y-4">
              {!guild ? (
                <div className="p-4 rounded-md bg-[#0e111a] border border-amber-600/50 space-y-3">
                  <div className="text-sm font-bold text-amber-200">จัดตั้งกิลด์ใหม่ (ค่าธรรมเนียม 5,000 G)</div>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_110px] gap-2">
                    <input
                      type="text"
                      maxLength={20}
                      value={guildName}
                      onChange={(e) => setGuildName(e.target.value)}
                      placeholder="ชื่อกิลด์ (2-20 ตัวอักษร)"
                      className="px-3 py-2 rounded bg-stone-950 border border-stone-700 text-xs text-stone-100"
                    />
                    <input
                      type="text"
                      maxLength={5}
                      value={guildTag}
                      onChange={(e) => setGuildTag(e.target.value)}
                      placeholder="ตัวย่อ (ASR)"
                      className="px-3 py-2 rounded bg-stone-950 border border-stone-700 text-xs text-stone-100 uppercase"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={self.gold < 5000}
                    onClick={() => onGuildAction({ action: 'create', name: guildName, tag: guildTag })}
                    className="px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs cursor-pointer"
                  >
                    จัดตั้งกิลด์ (5,000 G)
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-md bg-[#0e111a] border border-amber-600/50 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-base font-bold text-amber-200">
                          [{guild.tag}] {guild.name} · Lv.{guild.level}
                        </div>
                        <div className="text-xs text-stone-400">
                          หัวหน้ากิลด์: {guild.leaderName} · คลังกิลด์: {guild.treasuryGold.toLocaleString()} G
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onGuildAction({ action: 'deposit_gold', goldAmount: 1000 })}
                          className="px-3 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          บริจาค 1,000 G
                        </button>
                        <button
                          type="button"
                          onClick={() => onGuildAction({ action: 'leave' })}
                          className="px-3 py-1.5 rounded bg-red-600/80 hover:bg-red-500 text-white font-bold text-xs cursor-pointer"
                        >
                          ออกจากกิลด์
                        </button>
                      </div>
                    </div>
                    <div className="text-xs text-sky-200 bg-[#141824] rounded px-3 py-2 border border-stone-800">
                      ประกาศกิลด์: {guild.notice}
                    </div>
                    {guild.leaderName === self.name && (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={guildNotice}
                          onChange={(e) => setGuildNotice(e.target.value)}
                          placeholder="แก้ไขประกาศกิลด์..."
                          className="flex-1 px-2.5 py-1.5 rounded bg-stone-950 border border-stone-700 text-xs text-stone-100"
                        />
                        <button
                          type="button"
                          onClick={() => onGuildAction({ action: 'set_notice', notice: guildNotice })}
                          className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          บันทึกประกาศ
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="text-xs font-bold text-amber-200">รายชื่อสมาชิกกิลด์ ({guild.members.length} คน)</h3>
                    {guild.members.map((m, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 rounded bg-[#0e111a] border border-stone-800 text-xs">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${m.online ? 'bg-emerald-400' : 'bg-stone-600'}`} />
                          <span className="font-bold text-stone-100">{m.name}</span>
                          <span className="text-amber-300 font-mono-num">Lv.{m.level}</span>
                          <span className="text-stone-400">({JOBS[m.classId]?.name ?? m.classId})</span>
                        </div>
                        <span className="text-stone-400">
                          {m.role === 'leader' ? 'หัวหน้ากิลด์' : 'สมาชิก'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TRADE */}
          {modal === 'trade' && (
            <div className="space-y-4">
              {!trade ? (
                <p className="text-xs text-stone-400 text-center py-6">
                  ยังไม่มีการแลกเปลี่ยนที่เปิดอยู่ — คลิกผู้เล่นอื่นหรือไปที่หน้าต่าง [ปาร์ตี้/ผู้เล่น] เพื่อส่งคำขอแลกเปลี่ยน
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Self Offer */}
                    <div className="p-3 rounded-md bg-[#0e111a] border border-amber-500/60 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-amber-200">ข้อเสนอของฉัน ({trade.selfOffer.playerName})</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${trade.selfOffer.locked ? 'bg-emerald-600 text-stone-950' : 'bg-stone-800 text-stone-300'}`}>
                          {trade.selfOffer.confirmed ? 'ยืนยันแล้ว' : trade.selfOffer.locked ? 'ล็อกแล้ว' : 'ยังไม่ล็อก'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          disabled={trade.selfOffer.locked}
                          value={tradeGold}
                          onChange={(e) => setTradeGold(e.target.value)}
                          className="w-28 px-2 py-1 rounded bg-stone-950 border border-stone-700 text-xs text-amber-300 font-mono-num"
                        />
                        <button
                          type="button"
                          disabled={trade.selfOffer.locked}
                          onClick={() => onTradeAction({ action: 'set_gold', goldAmount: Number(tradeGold) || 0 })}
                          className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-500 disabled:bg-stone-800 text-stone-950 font-bold text-xs cursor-pointer"
                        >
                          ใส่ทอง ({trade.selfOffer.gold.toLocaleString()} G)
                        </button>
                      </div>
                      <div className="space-y-1 min-h-[90px]">
                        {trade.selfOffer.items.map((it) => {
                          const def = getItemDef(it.itemId);
                          return (
                            <div key={it.uid} className="flex items-center justify-between p-1.5 rounded bg-[#141824] text-xs">
                              <span className="truncate">{def?.name ?? it.itemId} ×{it.quantity}</span>
                              {!trade.selfOffer.locked && (
                                <button
                                  type="button"
                                  onClick={() => onTradeAction({ action: 'remove_item', itemUid: it.uid })}
                                  className="text-red-400 hover:text-red-300 text-[11px] cursor-pointer"
                                >
                                  นำออก
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Partner Offer */}
                    <div className="p-3 rounded-md bg-[#0e111a] border border-sky-500/60 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-sky-200">ข้อเสนอของ {trade.partnerOffer.playerName}</span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${trade.partnerOffer.locked ? 'bg-emerald-600 text-stone-950' : 'bg-stone-800 text-stone-300'}`}>
                          {trade.partnerOffer.confirmed ? 'ยืนยันแล้ว' : trade.partnerOffer.locked ? 'ล็อกแล้ว' : 'ยังไม่ล็อก'}
                        </span>
                      </div>
                      <div className="text-xs font-mono-num text-amber-300">
                        เงินที่เสนอ: {trade.partnerOffer.gold.toLocaleString()} G
                      </div>
                      <div className="space-y-1 min-h-[90px]">
                        {trade.partnerOffer.items.map((it) => {
                          const def = getItemDef(it.itemId);
                          return (
                            <div key={it.uid} className="flex items-center gap-2 p-1.5 rounded bg-[#141824] text-xs">
                              <AsuraItemIcon itemId={it.itemId} wikiId={def?.wikiId} size={20} alt={def?.name ?? it.itemId} />
                              <span className="truncate">{def?.name ?? it.itemId} ×{it.quantity}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Add from inventory */}
                  {!trade.selfOffer.locked && (
                    <div>
                      <div className="text-xs font-bold text-stone-300 mb-1.5">เลือกไอเทมจากกระเป๋าเพื่อเสนอแลกเปลี่ยน:</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[140px] overflow-y-auto rpg-scroll">
                        {self.inventory.map((inv) => {
                          const def = getItemDef(inv.itemId);
                          return (
                            <button
                              key={inv.uid}
                              type="button"
                              onClick={() => onTradeAction({ action: 'add_item', itemUid: inv.uid })}
                              className="flex items-center gap-2 p-1.5 rounded bg-[#0e111a] hover:bg-stone-800 border border-stone-800 text-left text-xs cursor-pointer"
                            >
                              <AsuraItemIcon itemId={inv.itemId} wikiId={def?.wikiId} size={22} alt={def?.name ?? inv.itemId} />
                              <span className="truncate">{def?.name ?? inv.itemId} ×{inv.quantity}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-800">
                    <button
                      type="button"
                      onClick={() => onTradeAction({ action: 'cancel' })}
                      className="px-3.5 py-2 rounded bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-bold cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="button"
                      onClick={() => onTradeAction({ action: 'lock' })}
                      className="px-3.5 py-2 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      {trade.selfOffer.locked ? 'ปลดล็อก' : 'ล็อกข้อเสนอ'}
                    </button>
                    <button
                      type="button"
                      disabled={!trade.selfOffer.locked || !trade.partnerOffer.locked}
                      onClick={() => onTradeAction({ action: 'confirm' })}
                      className="px-4 py-2 rounded bg-emerald-500 hover:bg-emerald-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      ยืนยันแลกเปลี่ยน
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* SETTINGS & GM CONSOLE */}
          {modal === 'settings' && (
            <div className="space-y-4">
              <PWAInstallButton variant="settings" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-md bg-[#0e111a] border border-stone-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-200">ระยะซูมกล้อง</span>
                    <span className="font-mono-num text-sky-300">{settings.cameraZoom.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.35}
                    max={2.0}
                    step={0.05}
                    value={settings.cameraZoom}
                    onChange={(e) => onUpdateSettings({ cameraZoom: Number(e.target.value) })}
                    className="w-full accent-amber-500"
                  />
                </div>

                <div className="p-3 rounded-md bg-[#0e111a] border border-stone-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-amber-200">ปุ่มจอยสติ๊กบนหน้าจอ (Mobile/Touch)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(['auto', 'on', 'off'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onUpdateSettings({ showTouchControls: mode })}
                        className={`py-1.5 rounded text-xs font-bold border cursor-pointer ${
                          settings.showTouchControls === mode
                            ? 'bg-amber-500 border-amber-300 text-stone-950'
                            : 'bg-stone-900 border-stone-700 text-stone-300'
                        }`}
                      >
                        {mode === 'auto' ? 'อัตโนมัติ' : mode === 'on' ? 'เปิดตลอด' : 'ปิด'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="flex items-center justify-between p-3 rounded-md bg-[#0e111a] border border-stone-800 cursor-pointer">
                  <span className="text-stone-200 font-semibold">แสดงตัวเลขความเสียหาย</span>
                  <input
                    type="checkbox"
                    checked={settings.showDamageNumbers}
                    onChange={(e) => onUpdateSettings({ showDamageNumbers: e.target.checked })}
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-md bg-[#0e111a] border border-stone-800 cursor-pointer">
                  <span className="text-stone-200 font-semibold">แสดงชื่อผู้เล่นอื่นและกิลด์</span>
                  <input
                    type="checkbox"
                    checked={settings.showOtherNames}
                    onChange={(e) => onUpdateSettings({ showOtherNames: e.target.checked })}
                    className="w-4 h-4 accent-amber-500"
                  />
                </label>
              </div>

              {/* Keybind Customization */}
              <div className="p-3 rounded-md bg-[#0e111a] border border-stone-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-200">ตั้งค่าคีย์ลัด (คลิกปุ่มแล้วกดคีย์ที่ต้องการ)</span>
                  <button
                    type="button"
                    onClick={onResetKeybinds}
                    className="text-[11px] text-sky-300 hover:text-sky-200 cursor-pointer"
                  >
                    รีเซ็ตค่าเริ่มต้น
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {(
                    [
                      ['attack', 'โจมตีปกติ', settings.keybinds.attack],
                      ['interact', 'เก็บของ/คุย NPC', settings.keybinds.interact],
                      ['autoHunt', 'เปิด/ปิดบอท', settings.keybinds.autoHunt],
                    ] as const
                  ).map(([kId, label, code]) => (
                    <button
                      key={kId}
                      type="button"
                      onClick={() => setRebindingKey(kId)}
                      onKeyDown={(e) => {
                        if (rebindingKey === kId) handleKeyCapture(e, kId);
                      }}
                      className={`p-2 rounded border text-left cursor-pointer ${
                        rebindingKey === kId
                          ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                          : 'border-stone-700 bg-stone-900 text-stone-200'
                      }`}
                    >
                      <div className="text-[10px] text-stone-400">{label}</div>
                      <div className="font-mono-num font-bold">
                        {rebindingKey === kId ? 'กดปุ่มใหม่...' : code.replace('Key', '').replace('Digit', '')}
                      </div>
                    </button>
                  ))}
                  {settings.keybinds.slots.map((code, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setRebindingKey(`slot_${idx}`)}
                      onKeyDown={(e) => {
                        if (rebindingKey === `slot_${idx}`) handleKeyCapture(e, 'slot', idx);
                      }}
                      className={`p-2 rounded border text-left cursor-pointer ${
                        rebindingKey === `slot_${idx}`
                          ? 'border-amber-400 bg-amber-950/50 text-amber-200'
                          : 'border-stone-700 bg-stone-900 text-stone-200'
                      }`}
                    >
                      <div className="text-[10px] text-stone-400">ช่องลัดที่ {idx + 1}</div>
                      <div className="font-mono-num font-bold">
                        {rebindingKey === `slot_${idx}` ? 'กดปุ่มใหม่...' : code.replace('Key', '').replace('Digit', '')}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Save & GM Console */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  className={`p-3 rounded-md bg-[#0e111a] border border-emerald-700/50 flex items-center justify-between gap-2 ${
                    self.isGm ? '' : 'sm:col-span-2'
                  }`}
                >
                  <div className="text-xs">
                    <div className="font-bold text-emerald-300">บันทึกข้อมูลตัวละคร</div>
                    <div className="text-[11px] text-stone-400">บันทึกลงฐานข้อมูลเซิร์ฟเวอร์ทันที</div>
                  </div>
                  <button
                    type="button"
                    onClick={onSaveCharacter}
                    className="px-3.5 py-2 rounded bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    บันทึกเซฟ
                  </button>
                </div>

                {self.isGm && (
                  <div className="sm:col-span-2 p-3.5 rounded-md bg-[#0e111a] border border-violet-600/60 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-violet-300 flex items-center gap-1.5">
                        <Terminal className="w-4 h-4" />
                        GM Console (ผู้ดูแลระบบ · ออนไลน์ {gmPlayers.length} คน)
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onGmCommand('heal')}
                          className="text-[10px] px-2 py-1 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          ฮีลตัวเอง
                        </button>
                        <button
                          type="button"
                          onClick={() => onGmCommand('gems 500')}
                          className="text-[10px] px-2 py-1 rounded bg-violet-700 hover:bg-violet-600 text-white font-bold cursor-pointer"
                        >
                          +500 โซล
                        </button>
                        <button
                          type="button"
                          onClick={() => onGmCommand('gold 100000')}
                          className="text-[10px] px-2 py-1 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-bold cursor-pointer"
                        >
                          +100k G
                        </button>
                        <button
                          type="button"
                          onClick={() => onGmCommand('banlist')}
                          className="text-[10px] px-2 py-1 rounded bg-rose-800 hover:bg-rose-700 text-white font-bold cursor-pointer"
                        >
                          รายชื่อแบน
                        </button>
                        <button
                          type="button"
                          onClick={() => onGmCommand('off')}
                          className="text-[10px] px-2 py-1 rounded bg-stone-700 hover:bg-stone-600 text-stone-200 font-bold cursor-pointer"
                        >
                          ปิดโหมด GM
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        type="text"
                        value={gmInput}
                        onChange={(e) => setGmInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && gmInput.trim()) {
                            onGmCommand(gmInput.trim());
                            setGmInput('');
                          }
                        }}
                        placeholder="คำสั่ง: kick <ชื่อ> | ban <ชื่อ> | mute <ชื่อ> 10 | goto <ชื่อ> | summon <ชื่อ> | giveplayer <ชื่อ> stone_upgrade 10"
                        className="flex-1 min-w-[240px] px-2.5 py-1.5 rounded bg-stone-950 border border-stone-700 text-xs text-stone-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (gmInput.trim()) {
                            onGmCommand(gmInput.trim());
                            setGmInput('');
                          }
                        }}
                        className="px-3 py-1.5 rounded bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs cursor-pointer"
                      >
                        รันคำสั่ง
                      </button>
                      <input
                        type="text"
                        value={gmUnbanQuery}
                        onChange={(e) => setGmUnbanQuery(e.target.value)}
                        placeholder="ชื่อที่ต้องการปลดแบน..."
                        className="w-40 px-2.5 py-1.5 rounded bg-stone-950 border border-stone-700 text-xs text-stone-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (gmUnbanQuery.trim()) {
                            onGmCommand(`unban "${gmUnbanQuery.trim()}"`);
                            setGmUnbanQuery('');
                          }
                        }}
                        className="px-2.5 py-1.5 rounded bg-sky-700 hover:bg-sky-600 text-white font-bold text-xs cursor-pointer"
                      >
                        ปลดแบน
                      </button>
                    </div>

                    {/* Live Cross-Map Online Players Control Table */}
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold text-stone-300">
                        จัดการผู้เล่นออนไลน์ทุกแผนที่ ({gmPlayers.length} คน)
                      </div>
                      <div className="max-h-[210px] overflow-y-auto rpg-scroll space-y-1.5 pr-1">
                        {gmPlayers.map((gp) => {
                          const isSelf = gp.id === self.id;
                          const isMuted = Boolean(gp.mutedUntil && gp.mutedUntil > Date.now());
                          const safeName = gp.name.replace(/"/g, '');
                          return (
                            <div
                              key={gp.id}
                              className="flex flex-wrap items-center justify-between gap-2 p-2 rounded bg-stone-950/90 border border-stone-800 text-[11px]"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 font-bold text-stone-100">
                                  {gp.isGm && <span className="text-violet-300">[GM]</span>}
                                  <span className="truncate">{gp.name}</span>
                                  <span className="font-mono-num text-amber-300">Lv.{gp.level}</span>
                                  {isMuted && <span className="text-rose-400">[ถูกใบ้]</span>}
                                </div>
                                <div className="text-[10px] text-stone-400 font-mono-num">
                                  {MAPS[gp.mapId]?.name ?? gp.mapId} · {JOBS[gp.classId]?.name ?? gp.classId} · {gp.gold.toLocaleString()} G · {gp.cashGems.toLocaleString()} โซล
                                </div>
                              </div>
                              {!isSelf && (
                                <div className="flex flex-wrap items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => onGmCommand(`goto "${safeName}"`)}
                                    className="px-2 py-0.5 rounded bg-sky-700 hover:bg-sky-600 text-white font-semibold cursor-pointer"
                                  >
                                    วาร์ปหา
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onGmCommand(`summon "${safeName}"`)}
                                    className="px-2 py-0.5 rounded bg-indigo-700 hover:bg-indigo-600 text-white font-semibold cursor-pointer"
                                  >
                                    ดึงมาหา
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onGmCommand(`healplayer "${safeName}"`)}
                                    className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-semibold cursor-pointer"
                                  >
                                    ฮีล
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onGmCommand(`givegems "${safeName}" 500`)}
                                    className="px-2 py-0.5 rounded bg-violet-700 hover:bg-violet-600 text-white font-semibold cursor-pointer"
                                  >
                                    +500 โซล
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onGmCommand(`giveplayer "${safeName}" stone_upgrade 10`)}
                                    className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-stone-950 font-semibold cursor-pointer"
                                  >
                                    หิน+×10
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onGmCommand(`${isMuted ? 'unmute' : 'mute'} "${safeName}"`)}
                                    className="px-2 py-0.5 rounded bg-stone-700 hover:bg-stone-600 text-amber-200 font-semibold cursor-pointer"
                                  >
                                    {isMuted ? 'ปลดใบ้' : 'ใบ้ 10น.'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onGmCommand(`kick "${safeName}" ถูกผู้ดูแลระบบเตะ`)}
                                    className="px-2 py-0.5 rounded bg-orange-700 hover:bg-orange-600 text-white font-semibold cursor-pointer"
                                  >
                                    เตะ
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onGmCommand(`ban "${safeName}" ละเมิดกฎเซิร์ฟเวอร์`)}
                                    className="px-2 py-0.5 rounded bg-red-700 hover:bg-red-600 text-white font-semibold cursor-pointer"
                                  >
                                    แบน
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="text-[10px] text-stone-400 leading-relaxed">
                      คำสั่งทั้งหมด: players | inspect &lt;ชื่อ&gt; | goto &lt;ชื่อ&gt; | summon &lt;ชื่อ&gt; | giveplayer &lt;ชื่อ&gt; &lt;itemId&gt; [qty] | givegold/givegems &lt;ชื่อ&gt; &lt;จำนวน&gt; | healplayer &lt;ชื่อ&gt; | setlv &lt;ชื่อ&gt; &lt;1-99&gt; | mute/unmute &lt;ชื่อ&gt; [นาที] | kick/ban &lt;ชื่อ&gt; [เหตุผล] | unban &lt;ชื่อ&gt; | banlist | announce &lt;ข้อความ&gt;
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
