import React, { useEffect, useRef } from 'react';
import {
  ASURA_FX_TICK_MS,
  drawAsuraEffect,
  loadAsuraEffect,
  parseAuraEffectName,
} from '../client/asuraAuraEngine';

interface AsuraEffectThumbProps {
  auraId: string;
  size?: number;
  primaryColor?: string;
  secondaryColor?: string;
  className?: string;
}

export const AsuraEffectThumb: React.FC<AsuraEffectThumbProps> = ({
  auraId,
  size = 40,
  primaryColor = '#38bdf8',
  secondaryColor = '#a855f7',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const effectName = parseAuraEffectName(auraId);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !effectName) return;
    let cancelled = false;
    let rafId = 0;

    loadAsuraEffect(effectName).then((eff) => {
      if (cancelled || !eff) return;
      const ctx = cv.getContext('2d');
      if (!ctx) return;

      const t0 = performance.now();
      let lastTick = -1;

      const drawStaticRef = () => {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(64, 92, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      };

      const renderFrame = (now: number) => {
        if (cancelled) return;
        const tick = Math.floor((now - t0) / ASURA_FX_TICK_MS);
        if (tick !== lastTick) {
          lastTick = tick;
          ctx.clearRect(0, 0, 128, 128);
          if (eff.layer === 1) {
            drawAsuraEffect(ctx, eff, tick, 64, 92);
            drawStaticRef();
          } else {
            drawStaticRef();
            drawAsuraEffect(ctx, eff, tick, 64, 92);
          }
        }
        rafId = requestAnimationFrame(renderFrame);
      };

      rafId = requestAnimationFrame(renderFrame);
    });

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [effectName]);

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded border border-white/15 bg-[#090d16] overflow-hidden shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        boxShadow: `inset 0 0 10px ${primaryColor}33, inset 0 0 18px ${secondaryColor}22`,
      }}
    >
      <canvas ref={canvasRef} width={128} height={128} className="w-full h-full object-contain" />
    </span>
  );
};
