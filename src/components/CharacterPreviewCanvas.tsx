import React, { useEffect, useRef } from 'react';
import { drawCharacterSprite } from '../client/characterSprite';
import type { FashionLoadout, JobId, RaceId } from '../shared/types';

interface CharacterPreviewCanvasProps {
  race: RaceId;
  classId: JobId;
  fashion: FashionLoadout;
  weaponPlus?: number;
  rebirthCount?: number;
  dirAngle?: number; // radians
  width?: number;
  height?: number;
  scale?: number;
}

export const CharacterPreviewCanvas: React.FC<CharacterPreviewCanvasProps> = ({
  race,
  classId,
  fashion,
  weaponPlus = 0,
  rebirthCount = 0,
  dirAngle = Math.PI / 2,
  width = 180,
  height = 180,
  scale = 2.2,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastDraw = 0;
    const minInterval = navigator.webdriver ? 120 : 40;

    const draw = (now: number) => {
      if (now - lastDraw >= minInterval) {
        lastDraw = now;
        ctx.clearRect(0, 0, width, height);
        // Pedestal glow
        ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
        ctx.beginPath();
        ctx.ellipse(width / 2, height * 0.78, 52, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        drawCharacterSprite(ctx, {
          x: width / 2,
          y: height * 0.64,
          scale,
          bob: Math.abs(Math.sin(now * 0.003)) * 1.5,
          dirX: Math.cos(dirAngle),
          dirY: Math.sin(dirAngle),
          race,
          classId,
          fashion,
          weaponPlus,
          rebirthCount,
          lastSwingAt: 0,
          buffActive: false,
          nowEpoch: Date.now(),
          nowPerf: now,
        });
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [classId, dirAngle, fashion, height, race, rebirthCount, scale, weaponPlus, width]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      aria-label="ตัวอย่างตัวละคร"
      className="block mx-auto select-none"
    />
  );
};
