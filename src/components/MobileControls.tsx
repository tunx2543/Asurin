import React, { useRef, useState } from 'react';
import { Backpack, FlaskConical, Hand, ShieldAlert, Swords } from 'lucide-react';
import { CLASSES } from '../shared/gameData';
import type { PlayerState } from '../shared/types';
import { AsuraItemIcon, AsuraSkillIcon } from './AsuraItemIcon';

interface MobileControlsProps {
  self: PlayerState;
  autoHunt: boolean;
  interactLabel: string;
  isShortLandscape: boolean;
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
  isShortLandscape,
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
  const maxRadius = isShortLandscape ? 32 : 38;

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
  const hasContextualInteract = interactLabel && interactLabel !== 'โต้ตอบ';

  return (
    <div className="fixed inset-x-0 bottom-0 z-25 pointer-events-none flex items-end justify-between touch-safe-inset select-none">
      {/* Left Compact Translucent 8-Way Virtual Joystick */}
      <div className="pointer-events-auto flex flex-col items-center">
        <div
          ref={baseRef}
          onPointerDown={(e) => {
            e.preventDefault();
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore unsupported pointer capture
            }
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
          onLostPointerCapture={(e) => {
            if (activePointerRef.current === e.pointerId) resetStick();
          }}
          aria-label="จอยสติ๊กควบคุมทิศทาง"
          className={`relative rounded-full border transition-opacity touch-none flex items-center justify-center ${
            isShortLandscape ? 'w-24 h-24' : 'w-28 h-28'
          } ${
            dragging
              ? 'bg-[#0d111a]/65 border-amber-400/75 opacity-100'
              : 'bg-[#0d111a]/38 border-amber-500/35 opacity-80'
          }`}
        >
          <div className="absolute inset-2 rounded-full border border-amber-400/15 pointer-events-none" />
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-amber-300/35" />
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-amber-300/35" />
          <div className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-amber-300/35" />
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-amber-300/35" />

          {/* Knob */}
          <div
            className={`rounded-full border-2 shadow-md transition-transform duration-75 ${
              isShortLandscape ? 'w-10 h-10' : 'w-11 h-11'
            } ${
              dragging
                ? 'bg-amber-400/90 border-amber-100 scale-105'
                : 'bg-amber-600/65 border-amber-300/70'
            }`}
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
      </div>

      {/* Right Compact Translucent Combat Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5">
        {/* Compact Quick Bar: Contextual Interact + Auto + HP/MP */}
        <div className="flex items-center gap-1.5">
          {hasContextualInteract && (
            <button
              type="button"
              onClick={onInteractOrPickup}
              className="h-8 px-2.5 rounded-full bg-amber-500/92 active:scale-95 text-stone-950 font-bold text-[11px] shadow-md flex items-center gap-1 border border-amber-200 cursor-pointer"
            >
              <Hand className="w-3.5 h-3.5" />
              <span className="max-w-[96px] truncate">{interactLabel.replace(' [E]', '')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleAutoHunt}
            className={`h-8 px-2 rounded-full border font-bold text-[10px] flex items-center gap-1 cursor-pointer active:scale-95 ${
              autoHunt
                ? 'bg-emerald-500/92 border-emerald-200 text-stone-950'
                : 'bg-[#0d111a]/58 border-stone-600/70 text-emerald-300'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>{autoHunt ? 'ON' : 'ออโต้'}</span>
          </button>
          <button
            type="button"
            onClick={() => onUseQuickItem('pot_hp')}
            className="relative w-8 h-8 rounded-full bg-[#0d111a]/58 border border-red-500/65 flex items-center justify-center active:scale-95 cursor-pointer"
            title="ใช้ยา HP"
          >
            <AsuraItemIcon itemId="pot_hp_small" size={18} alt="HP" />
            <span className="absolute -bottom-1 -right-0.5 px-1 rounded bg-stone-950/90 text-[8px] font-mono-num font-bold text-white border border-stone-700 leading-tight">
              {hpCount}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onUseQuickItem('pot_mp')}
            className="relative w-8 h-8 rounded-full bg-[#0d111a]/58 border border-blue-500/65 flex items-center justify-center active:scale-95 cursor-pointer"
            title="ใช้ยา MP"
          >
            <FlaskConical className="w-3.5 h-3.5 text-sky-300" />
            <span className="absolute -bottom-1 -right-0.5 px-1 rounded bg-stone-950/90 text-[8px] font-mono-num font-bold text-white border border-stone-700 leading-tight">
              {mpCount}
            </span>
          </button>
        </div>

        {/* Compact Skill Grid + Primary Attack Thumb Button */}
        <div className="flex items-end gap-1.5">
          <div className="grid grid-cols-3 gap-1">
            {cls.skills.slice(0, 5).map((skill, idx) => {
              const cdRem = Math.max(0, (self.skillCooldowns[skill.id] ?? 0) - now);
              return (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => onTriggerSkill(idx)}
                  className={`relative ${
                    isShortLandscape ? 'w-10 h-10 rounded-lg' : 'w-11 h-11 rounded-xl'
                  } bg-[#0d111a]/60 border border-amber-500/50 flex flex-col items-center justify-center overflow-hidden active:scale-95 cursor-pointer shadow`}
                >
                  <AsuraSkillIcon skillId={skill.id} size={isShortLandscape ? 19 : 21} alt={skill.name} />
                  <span className="text-[7px] font-semibold text-stone-100 truncate max-w-[36px] leading-tight">
                    {skill.name}
                  </span>
                  {cdRem > 0 && (
                    <div className="absolute inset-0 bg-black/75 flex items-center justify-center text-[10px] font-mono-num font-bold text-amber-300">
                      {(cdRem / 1000).toFixed(1)}
                    </div>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onUseQuickItem('scroll_town')}
              className={`${
                isShortLandscape ? 'w-10 h-10 rounded-lg' : 'w-11 h-11 rounded-xl'
              } bg-[#0d111a]/60 border border-sky-500/50 flex flex-col items-center justify-center active:scale-95 cursor-pointer`}
            >
              <Backpack className="w-3.5 h-3.5 text-sky-300" />
              <span className="text-[7px] text-sky-200 font-semibold leading-tight mt-0.5">กลับเมือง</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onBasicAttack}
            className={`${
              isShortLandscape ? 'w-14 h-14' : 'w-15 h-15'
            } rounded-full bg-gradient-to-br from-amber-500/90 to-orange-600/90 border-2 border-amber-200/85 shadow-[0_4px_16px_rgba(245,158,11,0.38)] flex flex-col items-center justify-center text-stone-950 font-bold active:scale-95 cursor-pointer`}
          >
            <Swords className="w-5 h-5" />
            <span className="text-[9px] leading-none mt-0.5">โจมตี</span>
          </button>
        </div>
      </div>
    </div>
  );
};
