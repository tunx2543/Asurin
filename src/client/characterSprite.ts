import { getFashionItem } from '../shared/fashionData';
import { JOBS } from '../shared/gameData';
import type { DebiumColorId, FashionLoadout, JobId, RaceId } from '../shared/types';
import { buildCharacterRenderPlan, type DrawLayerItem } from './asuraDressEngine';
import {
  ASURA_FX_TICK_MS,
  drawAsuraEffect,
  getAsuraEffectAnchors,
  getLoadedAsuraEffect,
  parseAuraEffectName,
} from './asuraAuraEngine';
import { getShadowSpriteImage } from './itemSpriteCache';
import {
  getMountGifImage,
  getMountScaleForWorld,
  getResolvedMountFrame,
  resolveMountRideName,
} from './mountSpriteEngine';

export interface CharacterSpriteParams {
  x: number;
  y: number;
  scale?: number;
  bob?: number;
  dirX: number;
  dirY: number;
  isMoving?: boolean;
  maxMountHeight?: number;
  race: RaceId;
  classId: JobId;
  fashion: FashionLoadout;
  weaponPlus?: number;
  weaponColor?: DebiumColorId;
  mountRank?: number;
  lastSwingAt?: number;
  buffActive?: boolean;
  rebirthCount?: number;
  nowEpoch: number;
  nowPerf: number;
}

function blitLayer(
  ctx: CanvasRenderingContext2D,
  item: DrawLayerItem,
  originX: number,
  originY: number,
) {
  const r = item.rec;
  const u = item.whole ? 0 : r.x;
  const v = item.whole ? 0 : r.y;
  const sx = originX + item.sx;
  const sy = originY + item.sy;
  const dx = item.mirror ? sx + (r.cw - r.ox - r.w) : sx + r.ox;
  const dy = sy + r.oy;

  if (item.mirror) {
    ctx.save();
    ctx.translate(2 * dx + r.w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(item.img, u, v, r.w, r.h, dx, dy, r.w, r.h);
    ctx.restore();
  } else {
    ctx.drawImage(item.img, u, v, r.w, r.h, dx, dy, r.w, r.h);
  }
}

export function drawCharacterSprite(ctx: CanvasRenderingContext2D, p: CharacterSpriteParams) {
  const job = JOBS[p.classId] ?? JOBS.cadet;
  const scale = p.scale ?? 1;
  const isMoving = Boolean(p.isMoving);

  const mount = getFashionItem('mount', p.fashion.mountId);
  const aura = getFashionItem('aura', p.fashion.auraId);
  const rideName = mount ? resolveMountRideName(mount, p.mountRank ?? 0) : null;

  const plan = buildCharacterRenderPlan({
    classId: p.classId,
    gender: p.fashion.gender,
    hairStyle: p.fashion.hairStyle,
    hairColor: p.fashion.hairColor || '#1f2430',
    costumeId: p.fashion.costumeId,
    helmetId: p.fashion.helmetId,
    maskId: p.fashion.maskId,
    wingId: p.fashion.wingId,
    mountRideName: rideName,
    dirX: p.dirX,
    dirY: p.dirY,
    isMoving,
    nowPerf: p.nowPerf,
  });

  // Fallback check if mount hasn't loaded into core sheet yet
  const mountFrame = mount && !plan?.mounted
    ? getResolvedMountFrame(mount, p.mountRank ?? 0, p.dirX, p.dirY, isMoving, p.nowPerf)
    : null;
  const fallbackMountGif = mount && !plan?.mounted && !mountFrame ? getMountGifImage(mount.imgUrl) : null;

  const groundY = 12;

  // Determine proportional scale for huge mounts so they stay within maxMountHeight
  let spriteScale = 1.08;
  const rideLayer = plan?.draws.find((d) => d.kind === 'ride');
  if (rideLayer) {
    const maxH = p.maxMountHeight ?? 132;
    if (rideLayer.rec.h > maxH) {
      spriteScale = Math.max(0.55, maxH / rideLayer.rec.h);
    }
  } else if (mountFrame) {
    spriteScale = getMountScaleForWorld(mountFrame.mountHeight, p.maxMountHeight ?? 132);
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  if (scale !== 1) ctx.scale(scale, scale);

  // 1. Authentic Asura Shadow PNG
  const shadowKind = mount ? 'medium' : 'player';
  const shadowImg = getShadowSpriteImage(shadowKind);
  if (shadowImg.complete && shadowImg.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (shadowKind === 'medium') {
      ctx.globalAlpha = 0.48;
      ctx.drawImage(shadowImg, -19, groundY - 8);
    } else {
      ctx.drawImage(shadowImg, -16, groundY - 8);
    }
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, groundY + 2, mount ? 22 : 14, mount ? 8 : 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const auraEffectName = parseAuraEffectName(aura?.id);
  const loadedAuraEff = getLoadedAsuraEffect(auraEffectName);
  const fxTick = Math.floor(p.nowPerf / ASURA_FX_TICK_MS);
  const fxAnchors = getAsuraEffectAnchors(mount ? [0, -14] : null);

  // 2. Fashion Aura (authentic Asura effect layer behind actor, or subtle ring while loading) or Buff Aura
  if (loadedAuraEff && loadedAuraEff.layer === 1) {
    drawAsuraEffect(ctx, loadedAuraEff, fxTick, 0, groundY, fxAnchors);
  } else if (aura && !loadedAuraEff) {
    ctx.strokeStyle = aura.primaryColor;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, groundY + 1, 22, 8.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (p.buffActive && !aura) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, groundY + 1, 23, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2b. Character Rebirth Lightning Aura (Blue 1-5, Red 6)
  const reb = p.rebirthCount ?? 0;
  if (reb > 0) {
    const isRed = reb >= 6;
    const pulse = 0.55 + 0.45 * Math.sin(p.nowPerf * 0.01);
    ctx.save();
    ctx.strokeStyle = isRed
      ? `rgba(239, 68, 68, ${0.48 + pulse * 0.36})`
      : `rgba(56, 189, 248, ${0.42 + pulse * 0.34})`;
    ctx.lineWidth = isRed ? 2.4 : 1.9;
    ctx.beginPath();
    ctx.ellipse(0, groundY, 26, 11, 0, 0, Math.PI * 2);
    ctx.stroke();

    const arcCount = Math.min(4, 1 + Math.ceil(reb / 2));
    const phase = Math.floor(p.nowPerf / 110);
    ctx.strokeStyle = isRed ? '#fca5a5' : '#bae6fd';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < arcCount; i += 1) {
      const ang = (phase * 1.3 + i * 2.1) % (Math.PI * 2);
      const sx = Math.cos(ang) * 19;
      const sy = groundY - 8 + Math.sin(ang) * 9;
      const mx = sx * 0.65 + ((i + phase) % 2 === 0 ? 1 : -1) * 5;
      const my = sy - 16;
      const ex = sx * 0.85;
      const ey = sy - 28;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(mx, my);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2c. Mount Rank Aura & Movement Dust
  if (mount) {
    const mRank = Math.max(0, Math.min(4, p.mountRank ?? 0));
    if (mRank >= 1) {
      const rankColors = [
        '',
        'rgba(56,189,248,0.55)',
        'rgba(168,85,247,0.62)',
        'rgba(245,158,11,0.72)',
        'rgba(253,224,71,0.88)',
      ];
      ctx.save();
      ctx.strokeStyle = rankColors[mRank];
      ctx.lineWidth = 1.6 + mRank * 0.35;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 2, 24 + mRank * 2, 9.5 + mRank * 0.9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (isMoving) {
      const len = Math.hypot(p.dirX, p.dirY) || 1;
      const backX = -p.dirX / len;
      const backY = -p.dirY / len;
      ctx.save();
      for (let i = 0; i < 3; i += 1) {
        const phase = (p.nowPerf * 0.005 + i * 0.33) % 1;
        const px = backX * (14 + phase * 18) + Math.sin(i * 2.4 + p.nowPerf * 0.01) * 4;
        const py = groundY + backY * (6 + phase * 8) - phase * 5;
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - phase) * 0.38})`;
        ctx.beginPath();
        ctx.arc(px, py, 2 + phase * 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 3. Draw Full Asura Sprite Stack (Ride, Body/Costume, Hair, Mask, Wing, Helmet, Ride Overlay)
  let weaponX = p.dirX >= 0 ? 9 : -9;
  let weaponY = groundY - 22;

  if (plan && plan.draws.length > 0) {
    ctx.save();
    ctx.translate(0, groundY);
    if (spriteScale !== 1) ctx.scale(spriteScale, spriteScale);
    ctx.imageSmoothingEnabled = false;

    const swingElapsed = p.nowEpoch - (p.lastSwingAt ?? 0);
    const swingTilt = swingElapsed >= 0 && swingElapsed < 180 ? Math.sin((swingElapsed / 180) * Math.PI) * 0.08 : 0;
    if (swingTilt !== 0) {
      ctx.rotate((p.dirX < 0 ? -1 : 1) * swingTilt);
    }

    for (const layer of plan.draws) {
      blitLayer(ctx, layer, 0, 0);
    }
    ctx.restore();

    weaponX = plan.weaponAnchor[0] * spriteScale;
    weaponY = groundY + plan.weaponAnchor[1] * spriteScale;
  } else if (fallbackMountGif && fallbackMountGif.complete && fallbackMountGif.naturalWidth > 0) {
    const aspect = fallbackMountGif.naturalWidth / Math.max(1, fallbackMountGif.naturalHeight);
    const drawH = Math.min(68, Math.max(42, fallbackMountGif.naturalHeight));
    const drawW = Math.min(96, drawH * aspect);
    ctx.save();
    ctx.translate(0, groundY);
    if (p.dirX < 0) ctx.scale(-1, 1);
    ctx.drawImage(fallbackMountGif, -drawW / 2, -drawH + 4, drawW, drawH);
    ctx.restore();
  }

  // Foreground Asura Aura Effect (layer 0 or 2 renders in front of character)
  if (loadedAuraEff && loadedAuraEff.layer !== 1) {
    drawAsuraEffect(ctx, loadedAuraEff, fxTick, 0, groundY, fxAnchors);
  }

  // 4. Equipped Weapon + Swing + +1..+16 / Debium Color Glow anchored at character weapon hand
  const wPlus = p.weaponPlus ?? 0;
  const lastSwing = p.lastSwingAt ?? 0;
  const swingProgress = Math.min(1, (p.nowEpoch - lastSwing) / 220);
  const swingAngle = swingProgress < 1 ? Math.sin(swingProgress * Math.PI) * 1.15 : 0;
  const facingAngle = Math.atan2(p.dirY || 1, p.dirX || 0);
  const wLen = job.attackRange >= 200 ? 15 : 19;
  const idleTilt = swingProgress >= 1 && Math.abs(p.dirX) < 0.25 && p.dirY > 0 ? -0.35 : 0;

  let debiumAura: string | null = null;
  let debiumBlade: string | null = null;
  if (p.weaponColor === 'rainbow') {
    const hue = (p.nowPerf * 0.16) % 360;
    debiumAura = `hsla(${hue}, 92%, 58%, 0.72)`;
    debiumBlade = `hsl(${hue}, 95%, 82%)`;
  } else if (p.weaponColor === 'red') {
    debiumAura = 'rgba(239, 68, 68, 0.72)';
    debiumBlade = '#fca5a5';
  } else if (p.weaponColor === 'purple') {
    debiumAura = 'rgba(168, 85, 247, 0.72)';
    debiumBlade = '#e9d5ff';
  } else if (p.weaponColor === 'blue') {
    debiumAura = 'rgba(56, 189, 248, 0.72)';
    debiumBlade = '#bae6fd';
  } else if (p.weaponColor === 'green') {
    debiumAura = 'rgba(34, 197, 94, 0.72)';
    debiumBlade = '#bbf7d0';
  } else if (p.weaponColor === 'yellow') {
    debiumAura = 'rgba(234, 179, 8, 0.72)';
    debiumBlade = '#fef08a';
  } else if (p.weaponColor === 'orange') {
    debiumAura = 'rgba(249, 115, 22, 0.72)';
    debiumBlade = '#fed7aa';
  }

  // Only draw weapon overlay during swing or when upgraded (+1..+16 / Debium glow) so idle sprites look authentic
  if (swingProgress < 1 || wPlus >= 1 || p.weaponColor) {
    ctx.save();
    ctx.translate(weaponX, weaponY);
    ctx.rotate(facingAngle + idleTilt + swingAngle);
    if (wPlus >= 1 || debiumAura) {
      ctx.strokeStyle =
        debiumAura ??
        (wPlus >= 14
          ? 'rgba(244,63,94,0.72)'
          : wPlus >= 10
            ? 'rgba(168,85,247,0.62)'
            : wPlus >= 6
              ? 'rgba(249,115,22,0.55)'
              : wPlus >= 4
                ? 'rgba(251,191,36,0.45)'
                : 'rgba(56,189,248,0.45)');
      ctx.lineWidth = wPlus >= 12 ? 9 : 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(wLen, 0);
      ctx.stroke();

      if (wPlus >= 7 || p.weaponColor === 'rainbow') {
        const sparkOffset = (p.nowPerf * 0.03) % wLen;
        ctx.fillStyle = debiumBlade ?? '#fde047';
        ctx.beginPath();
        ctx.arc(sparkOffset, -2.5, 1.6, 0, Math.PI * 2);
        ctx.arc(wLen - sparkOffset * 0.6, 2.5, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (swingProgress < 1) {
      ctx.strokeStyle =
        debiumBlade ??
        (wPlus >= 14
          ? '#fda4af'
          : wPlus >= 10
            ? '#e9d5ff'
            : wPlus >= 4
              ? '#fde047'
              : job.isMagicBasic
                ? job.accentColor
                : '#e2e8f0');
      ctx.lineWidth = job.isMagicBasic ? 2.5 : 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(wLen, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}
