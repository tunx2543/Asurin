import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../client/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'settings';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState<'ios' | 'browser' | null>(null);

  if (isInstalled) {
    if (variant === 'settings') {
      return (
        <div className="p-3 rounded-md bg-emerald-950/30 border border-emerald-500/45 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Smartphone className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-xs font-bold text-emerald-200">ติดตั้งแอปลงหน้าจอแล้ว</div>
              <div className="text-[11px] text-emerald-300/80">กำลังเปิดใช้งานในโหมดแอปเต็มหน้าจอ (Standalone PWA)</div>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded bg-emerald-900/70 text-emerald-200 text-[10px] font-bold">ใช้งานอยู่</span>
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(isIOS ? 'ios' : 'browser');
  };

  const renderModal = () => {
    if (!showGuideModal) return null;
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
        <div className="w-full max-w-sm rounded-lg bg-[#151924] border border-amber-500/70 p-5 shadow-2xl text-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <Smartphone className="w-4 h-4" />
              {showGuideModal === 'ios' ? 'ติดตั้งลงหน้าจอ iPhone / iPad' : 'ติดตั้งอสุรินทร์ ออนไลน์ลงหน้าจอ'}
            </h3>
            <button
              type="button"
              onClick={() => setShowGuideModal(null)}
              className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label="ปิดคำแนะนำการติดตั้ง"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {showGuideModal === 'ios' ? (
            <ol className="text-xs text-slate-200 space-y-2 list-decimal pl-4 leading-relaxed">
              <li>เปิดเกมนี้ผ่านเบราว์เซอร์ <strong>Safari</strong></li>
              <li>แตะปุ่ม <strong>แชร์ (Share)</strong> ที่แถบเครื่องมือด้านล่าง/ด้านบน</li>
              <li>เลื่อนลงแล้วเลือก <strong>เพิ่มไปยังหน้าจอโฮม (Add to Home Screen)</strong></li>
              <li>กด <strong>เพิ่ม (Add)</strong> เพื่อสร้างไอคอนเกมบนหน้าจอ</li>
            </ol>
          ) : (
            <ol className="text-xs text-slate-200 space-y-2 list-decimal pl-4 leading-relaxed">
              <li>หากเปิดอยู่ในหน้าต่างย่อย ให้เปิด URL ของเกมในแท็บหลักของเบราว์เซอร์ <strong>Chrome / Edge</strong></li>
              <li>บนคอมพิวเตอร์: กดไอคอน <strong>ติดตั้ง (Install)</strong> ที่มุมขวาของแถบที่อยู่ด้านบน</li>
              <li>บนมือถือ Android: กดเมนู <strong>⋮</strong> มุมขวาบน แล้วเลือก <strong>ติดตั้งแอป (Install app)</strong> หรือ <strong>เพิ่มลงหน้าจอหลัก</strong></li>
            </ol>
          )}

          <button
            type="button"
            onClick={() => setShowGuideModal(null)}
            className="w-full py-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs cursor-pointer"
          >
            เข้าใจแล้ว
          </button>
        </div>
      </div>
    );
  };

  if (variant === 'settings') {
    return (
      <>
        <div className="p-3 rounded-md bg-[#0e111a] border border-amber-500/45 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Download className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-bold text-amber-200">ติดตั้งเกมลงหน้าจอ (PWA App)</div>
              <div className="text-[11px] text-stone-400">
                {isInstallable
                  ? 'พร้อมติดตั้งเป็นแอปบนหน้าจอหลักสำหรับเปิดเล่นเต็มจอได้ทันที'
                  : isIOS
                    ? 'รองรับการเพิ่มไอคอนเกมลงหน้าจอโฮมผ่าน Safari'
                    : 'ติดตั้งไอคอนแอปลงหน้าจอหลักบนมือถือหรือคอมพิวเตอร์'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleClick()}
            className="px-3.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isInstallable ? 'ติดตั้งลงหน้าจอ' : isIOS ? 'วิธีติดตั้ง iOS' : 'วิธีติดตั้งแอป'}</span>
          </button>
        </div>
        {renderModal()}
      </>
    );
  }

  // Header compact button: shown in TitleScreen when installable or on iOS, or always accessible cleanly
  if (!isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 border border-emerald-300/70 text-white text-xs font-bold shadow-lg cursor-pointer whitespace-nowrap shrink-0"
        title="ติดตั้งอสุรินทร์ ออนไลน์ลงหน้าจอ"
      >
        <Download className="w-3.5 h-3.5" />
        <span>{isIOS ? 'ติดตั้ง iOS' : 'ติดตั้งลงหน้าจอ'}</span>
      </button>
      {renderModal()}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-50 flex items-center gap-2 rounded-lg bg-amber-600/95 border border-amber-300/60 px-3 py-1.5 text-xs font-bold text-stone-950 shadow-xl pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>ออฟไลน์ — กำลังใช้ข้อมูลแคชในเครื่อง</span>
    </div>
  );
};
