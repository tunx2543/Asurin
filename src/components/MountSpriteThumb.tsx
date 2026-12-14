import React, { useEffect, useRef, useState } from 'react';
import type { FashionItemDef } from '../shared/types';
import { getResolvedMountFrame } from '../client/mountSpriteEngine';

interface MountSpriteThumbProps {
  mount: FashionItemDef;
  rank?: number;
  moving?: boolean;
  size?: number;
  preferSprite?: boolean;
  className?: string;
}

export const MountSpriteThumb: React.FC<MountSpriteThumbProps> = ({
  mount,
  rank = 0,
  moving = false,
  size = 44,
  preferSprite = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const useGif = Boolean(!preferSprite && mount.imgUrl && !imgFailed);

  useEffect(() => {
    setImgFailed(false);
  }, [mount.id, mount.imgUrl]);

  useEffect(() => {
    if (useGif) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(size * dpr);
    canvas.height = Math.floor(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastDraw = 0;
    const minInterval = navigator.webdriver ? 120 : 30;

    const draw = (now: number) => {
      if (now - lastDraw >= minInterval) {
        lastDraw = now;
        ctx.clearRect(0, 0, size, size);

        const resolved = getResolvedMountFrame(mount, rank, 0.7, 0.7, moving, now);
        if (resolved) {
          const r = resolved.baseRec;
          const ov = resolved.overlayRec;
          const minX = Math.min(r.ox, ov ? ov.ox : r.ox);
          const minY = Math.min(r.oy, ov ? ov.oy : r.oy);
          const maxX = Math.max(r.ox + r.w, ov ? ov.ox + ov.w : r.ox + r.w);
          const maxY = Math.max(r.oy + r.h, ov ? ov.oy + ov.h : r.oy + r.h);
          const boxW = Math.max(1, maxX - minX);
          const boxH = Math.max(1, maxY - minY);
          const fitScale = Math.min((size - 6) / boxW, (size - 6) / boxH, 1.35);

          let bobY = 0;
          let sx = 1;
          let sy = 1;
          if (resolved.needsSynthAnim) {
            if (moving) {
              bobY = -Math.abs(Math.sin(now * 0.015)) * 2.5;
              sx = 1 + Math.cos(now * 0.03) * 0.04;
              sy = 1 - Math.cos(now * 0.03) * 0.04;
            } else {
              bobY = Math.sin(now * 0.005) * 1.2;
              sx = 1 + Math.sin(now * 0.005) * 0.025;
              sy = 1 - Math.sin(now * 0.005) * 0.025;
            }
          }

          const cx = size / 2;
          const cy = size / 2 + bobY;
          const originX = minX + boxW / 2;
          const originY = minY + boxH / 2;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(fitScale * sx, fitScale * sy);
          ctx.drawImage(
            resolved.baseImg,
            r.x,
            r.y,
            r.w,
            r.h,
            r.ox - originX,
            r.oy - originY,
            r.w,
            r.h,
          );
          if (ov && resolved.overlayImg) {
            ctx.drawImage(
              resolved.overlayImg,
              ov.x,
              ov.y,
              ov.w,
              ov.h,
              ov.ox - originX,
              ov.oy - originY,
              ov.w,
              ov.h,
            );
          }
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [mount, moving, rank, size, useGif]);

  return (
    <span
      className={`rounded shrink-0 border border-stone-700 bg-[#0b0e15] flex items-center justify-center overflow-hidden ${className}`}
      style={{ width: size, height: size }}
    >
      {useGif ? (
        <img
          src={mount.imgUrl}
          alt={mount.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="max-w-full max-h-full object-contain"
        />
      ) : (
        <canvas
          ref={canvasRef}
          style={{ width: size, height: size }}
          aria-label={mount.name}
          className="block select-none"
        />
      )}
    </span>
  );
};
