import React, { useRef, useState } from 'react';
import { Backpack, FlaskConical, Hand, ShieldAlert, Swords } from 'lucide-react';
import { CLASSES } from '../shared/gameData';
import type { PlayerState } from '../shared/types';
import { AsuraItemIcon, AsuraSkillIcon } from './AsuraItemIcon';

interface MobileControlsProps {
  self: PlayerState;
  autoHunt: boolean;
  interactLabel: string;
  onJoystickMove: (sx: number, sy: number) => void;
  onBasicAttack: () => void;
  onTriggerSkill: (slotIndex: number) => void;
  onUseQuickItem: (kind: 'pot_hp' | 'pot_mp' | 'scroll_town') => void;
  onInteractOrPickup: () => void;
  onToggleAutoHunt: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  self,
  autoHunt,
  interactLabel,
  onJoystickMove,
  onBasicAttack,
  onTriggerSkill,
  onUseQuickItem,
  onInteractOrPickup,
  onToggleAutoHunt,
}) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const activePointerRef = useRef<number | null>(null);

  const cls = CLASSES[self.classId] ?? CLASSES.cadet;
  const maxRadius = 42;

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 4) {
      setKnobOffset({ x: 0, y: 0 });
      onJoystickMove(0, 0);
      return;
    }
    const clamped = Math.min(maxRadius, dist);
    const nx = dx / dist;
    const ny = dy / dist;
    setKnobOffset({ x: nx * clamped, y: ny * clamped });
    // Snap smoothly toward 8-way or analog vector
    const mag = Math.min(1, dist / maxRadius);
    onJoystickMove(nx * mag, ny * mag);
  };

  const resetStick = () => {
    activePointerRef.current = null;
    setDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const countItem = (itemId: string) =>
    self.inventory.reduce((sum, it) => (it.itemId === itemId ? sum + it.quantity : sum), 0);
  const hpCount = countItem('pot_hp_small') + countItem('pot_hp_med');
  const mpCount = countItem('pot_mp_small');
  const now = Date.now();

  return (
    <div className="fixed inset-x-0 bottom-4 z-25 pointer-events-none flex items-end justify-between px-4 sm:px-6 select-none">
      {/* Left Virtual 8-Way Joystick */}
      <div className="pointer-events-auto flex flex-col items-center gap-2">
        <div
          ref={baseRef}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            activePointerRef.current = e.pointerId;
            setDragging(true);
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!dragging || activePointerRef.current !== e.pointerId) return;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (activePointerRef.current === e.pointerId) resetStick();
          }}
          onPointerCancel={(e) => {
            if (activePointerRef.current === e.pointerId) resetStick();
          }}
          aria-label="จอยสติ๊กควบคุมทิศทาง"
          className="relative w-32 h-32 rounded-full bg-[#121622]/70 border-2 border-amber-500/45 shadow-2xl backdrop-blur-xs touch-none flex items-center justify-center"
        >
          {/* 8-way tick indicators */}
          <div className="absolute inset-2 rounded-full border border-amber-400/20 pointer-events-none" />
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-amber-300/40" />
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-amber-300/40" />
          <div className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-300/40" />
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-amber-300/40" />

          {/* Knob */}
          <div
            className={`w-13 h-13 rounded-full border-2 shadow-lg transition-transform duration-75 ${
              dragging
                ? 'bg-amber-400/90 border-amber-100 scale-105'
                : 'bg-amber-600/75 border-amber-300/80'
            }`}
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Right Action Pad (Skills, Potions, Interact, Attack) */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        {/* Contextual Interact + Quick Potions + Auto-Hunt */}
        <div className="flex items-center gap-2">
          {interactLabel && (
            <button
              type="button"
              onClick={onInteractOrPickup}
              className="min-h-[44px] px-3.5 rounded-full bg-amber-500 active:scale-95 text-stone-950 font-bold text-xs shadow-lg flex items-center gap-1.5 border border-amber-200 cursor-pointer"
            >
              <Hand className="w-4 h-4" />
              <span>{interactLabel.replace(' [E]', '')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAutoHunt}
            className={`min-w-[44px] min-h-[44px] px-2.5 rounded-full border font-bold text-[11px] flex items-center gap-1 cursor-pointer active:scale-95 ${
              autoHunt
                ? 'bg-emerald-500 border-emerald-200 text-stone-950'
                : 'bg-[#141722]/85 border-stone-600 text-emerald-300'
            }`}
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{autoHunt ? 'บอท ON' : 'ออโต้'}</span>
          </button>
          <button
            type="button"
            onClick={() => onUseQuickItem('pot_hp')}
            className="relative w-11 h-11 rounded-full bg-[#141722]/85 border border-red-500/70 flex items-center justify-center active:scale-95 cursor-pointer"
            title="ใช้ยา HP"
          >
            <AsuraItemIcon itemId="pot_hp_small" size={22} alt="HP" />
            <span className="absolute -bottom-1 right-0 px-1 rounded bg-stone-950 text-[9px] font-mono-num font-bold text-white border border-stone-700">
              {hpCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onUseQuickItem('pot_mp')}
            className="relative w-11 h-11 rounded-full bg-[#141722]/85 border border-blue-500/70 flex items-center justify-center active:scale-95 cursor-pointer"
            title="ใช้ยา MP"
          >
            <FlaskConical className="w-4 h-4 text-sky-300" />
            <span className="absolute -bottom-1 right-0 px-1 rounded bg-stone-950 text-[9px] font-mono-num font-bold text-white border border-stone-700">
              {mpCount}
            </span>
          </button>
        </div>

        {/* 4-Skill Arc + Big Basic Attack Button */}
        <div className="flex items-end gap-2">
          <div className="grid grid-cols-3 gap-1.5">
            {cls.skills.slice(0, 5).map((skill, idx) => {
              const cdRem = Math.max(0, (self.skillCooldowns[skill.id] ?? 0) - now);
              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => onTriggerSkill(idx)}
                  className="relative w-12 h-12 rounded-xl bg-[#141722]/90 border border-amber-500/60 flex flex-col items-center justify-center overflow-hidden active:scale-95 cursor-pointer shadow-md"
                >
                  <AsuraSkillIcon skillId={skill.id} size={22} alt={skill.name} />
                  <span className="text-[8px] font-semibold text-stone-100 truncate max-w-[42px] leading-tight">
                    {skill.name}
                  </span>
                  {cdRem > 0 && (
                    <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-[11px] font-mono-num font-bold text-amber-300">
                      {(cdRem / 1000).toFixed(1)}
                    </div>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onUseQuickItem('scroll_town')}
              className="w-12 h-12 rounded-xl bg-[#141722]/90 border border-sky-500/60 flex flex-col items-center justify-center active:scale-95 cursor-pointer"
            >
              <Backpack className="w-4 h-4 text-sky-300" />
              <span className="text-[8px] text-sky-200 font-semibold">กลับเมือง</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onBasicAttack}
            className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 border-2 border-amber-200 shadow-[0_4px_20px_rgba(245,158,11,0.45)] flex flex-col items-center justify-center text-stone-950 font-bold active:scale-95 cursor-pointer"
          >
            <Swords className="w-6 h-6" />
            <span className="text-[10px]">โจมตี</span>
          </button>
        </div>
      </div>
    </div>
  );
};
