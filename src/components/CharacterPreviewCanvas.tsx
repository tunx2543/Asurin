import React, { useEffect, useRef } from 'react';
import { getFashionItem } from '../shared/fashionData';
import type { BuffProfileId, DebiumColorId, FashionLoadout, JobId, RaceId } from '../shared/types';
import { drawCharacterSprite } from '../client/characterSprite';
import { getMountScaleForWorld, getResolvedMountFrame } from '../client/mountSpriteEngine';

interface CharacterPreviewCanvasProps {
  race: RaceId;
  classId: JobId;
  fashion: FashionLoadout;
  weaponItemId?: string;
  weaponPlus?: number;
  weaponColor?: DebiumColorId;
  mountRank?: number;
  rebirthCount?: number;
  buffActive?: boolean;
  buffProfile?: BuffProfileId | null;
  c3Awakened?: boolean;
  c3DyeRow?: number;
  lastSwingAt?: number;
  dirAngle?: number; // radians
  isMoving?: boolean;
  inCombat?: boolean;
  width?: number;
  height?: number;
  scale?: number;
}

export const CharacterPreviewCanvas: React.FC<CharacterPreviewCanvasProps> = ({
  race,
  classId,
  fashion,
  weaponItemId,
  weaponPlus = 0,
  weaponColor,
  mountRank = 0,
  rebirthCount = 0,
  buffActive = false,
  buffProfile = null,
  c3Awakened = false,
  c3DyeRow = 0,
  lastSwingAt = 0,
  dirAngle = Math.PI / 2,
  isMoving = false,
  inCombat = false,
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

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    let lastDraw = 0;
    const minInterval = navigator.webdriver ? 120 : 25;
    const dirX = Math.cos(dirAngle);
    const dirY = Math.sin(dirAngle);
    const mount = getFashionItem('mount', fashion.mountId);

    const draw = (now: number) => {
      if (now - lastDraw >= minInterval) {
        lastDraw = now;
        ctx.clearRect(0, 0, width, height);

        let effectiveScale = scale;
        let anchorY = height * 0.72;

        if (mount) {
          const resolved = getResolvedMountFrame(mount, mountRank, dirX, dirY, isMoving, now);
          const maxMountH = 104;
          const mScale = resolved ? getMountScaleForWorld(resolved.mountHeight, maxMountH) : 1;
          const spriteH = resolved ? resolved.mountHeight * mScale : 60;
          const seatTop = resolved ? -resolved.seat[1] * mScale + 36 : 70;
          const totalSpan = Math.max(82, Math.max(spriteH + 18, seatTop + 22));
          effectiveScale = Math.min(scale, (height * 0.72) / totalSpan);
          anchorY = height * 0.76;
        } else {
          effectiveScale = Math.min(scale, (height * 0.72) / 76);
        }

        // Pedestal glow
        ctx.fillStyle = 'rgba(217, 119, 6, 0.14)';
        ctx.beginPath();
        ctx.ellipse(width / 2, mount ? height * 0.86 : height * 0.82, 52, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        drawCharacterSprite(ctx, {
          x: width / 2,
          y: anchorY,
          scale: effectiveScale,
          bob: isMoving ? Math.abs(Math.sin(now * 0.008)) * 2 : Math.abs(Math.sin(now * 0.003)) * 1.5,
          dirX,
          dirY,
          isMoving,
          inCombat,
          maxMountHeight: 104,
          race,
          classId,
          fashion,
          weaponItemId,
          weaponPlus,
          weaponColor,
          mountRank,
          rebirthCount,
          lastSwingAt,
          buffActive,
          buffProfile,
          c3Awakened,
          c3DyeRow,
          nowEpoch: Date.now(),
          nowPerf: now,
        });
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [buffActive, buffProfile, c3Awakened, c3DyeRow, classId, dirAngle, fashion, height, inCombat, isMoving, lastSwingAt, mountRank, race, rebirthCount, scale, weaponColor, weaponItemId, weaponPlus, width]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      aria-label="ตัวอย่างตัวละคร"
      className="block mx-auto select-none"
    />
  );
};
