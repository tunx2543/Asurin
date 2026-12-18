import { getFashionItem } from '../shared/fashionData';
import { getItemDef, getWeaponVisualKind } from '../shared/rules';
import type {
  BuffProfileId,
  DebiumColorId,
  FashionLoadout,
  JobId,
  RaceId,
  SkillVfxStyle,
} from '../shared/types';
import {
  ASURA_FX_TICK_MS,
  drawAsuraEffect,
  getAsuraEffectAnchors,
  getLoadedAsuraEffect,
  parseAuraEffectName,
} from './asuraAuraEngine';
import { buildCharacterRenderPlan, type DrawLayerItem } from './asuraDressEngine';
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
  inCombat?: boolean;
  maxMountHeight?: number;
  race: RaceId;
  classId: JobId;
  fashion: FashionLoadout;
  weaponItemId?: string;
  weaponPlus?: number;
  weaponColor?: DebiumColorId;
  mountRank?: number;
  lastSwingAt?: number;
  lastHurtAt?: number;
  lastCastAt?: number;
  hp?: number;
  armorItemId?: string;
  lastAttackVfx?: SkillVfxStyle;
  buffActive?: boolean;
  buffProfile?: BuffProfileId | null;
  c3Awakened?: boolean;
  c3DyeRow?: number;
  isInvuln?: boolean;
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

function drawBuffAuraBack(
  ctx: CanvasRenderingContext2D,
  profile: BuffProfileId | null | undefined,
  groundY: number,
  nowPerf: number,
) {
  const pulse = 0.5 + 0.5 * Math.sin(nowPerf * 0.008);
  const rot = nowPerf * 0.003;
  ctx.save();

  switch (profile) {
    case 'speed': {
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.48 + pulse * 0.3})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 25, 10, 0, rot, rot + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'aspd': {
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.55 + pulse * 0.3})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 23 + pulse * 3, 9 + pulse * 1.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'berserk': {
      const grad = ctx.createRadialGradient(0, groundY - 12, 4, 0, groundY - 12, 32);
      grad.addColorStop(0, 'rgba(239, 68, 68, 0.22)');
      grad.addColorStop(0.7, 'rgba(249, 115, 22, 0.14)');
      grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, groundY - 12, 32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(248, 113, 113, ${0.65 + pulse * 0.3})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 26, 10.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'guard': {
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.6 + pulse * 0.25})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 25, 10.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.6)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 21, 8.2, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'magic_shield': {
      ctx.strokeStyle = `rgba(129, 140, 248, ${0.6 + pulse * 0.3})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = rot + (i * Math.PI) / 3;
        const px = Math.cos(a) * 24;
        const py = groundY + Math.sin(a) * 10;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'stealth': {
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 22, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'precision': {
      ctx.strokeStyle = `rgba(163, 230, 53, ${0.6 + pulse * 0.3})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 24, 9.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'holy_ward': {
      const grad = ctx.createRadialGradient(0, groundY - 22, 4, 0, groundY - 22, 34);
      grad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
      grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, groundY - 22, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(253, 224, 71, ${0.68 + pulse * 0.25})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 26, 10.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'fountain': {
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.58 + pulse * 0.3})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 26, 10.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'elemental_field': {
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.55 + pulse * 0.3})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 26, 10.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'time_stop': {
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.72 + pulse * 0.25})`;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 27, 11, 0, rot * 1.4, rot * 1.4 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
    case 'c3_overdrive': {
      const grad = ctx.createRadialGradient(0, groundY - 14, 4, 0, groundY - 14, 36);
      grad.addColorStop(0, 'rgba(251, 191, 36, 0.26)');
      grad.addColorStop(0.65, 'rgba(244, 63, 94, 0.16)');
      grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, groundY - 14, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.75 + pulse * 0.25})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 28, 11.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    default: {
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.55 + pulse * 0.25})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, groundY + 1, 24, 9.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function drawBuffAuraFront(
  ctx: CanvasRenderingContext2D,
  profile: BuffProfileId | null | undefined,
  groundY: number,
  nowPerf: number,
) {
  const rot = nowPerf * 0.004;
  ctx.save();
  if (profile === 'guard' || profile === 'holy_ward') {
    const count = profile === 'holy_ward' ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      const a = rot + (i * Math.PI * 2) / count;
      const sx = Math.cos(a) * 20;
      const sy = groundY - 22 + Math.sin(a) * 7;
      ctx.fillStyle = profile === 'holy_ward' ? 'rgba(254, 249, 195, 0.9)' : 'rgba(125, 211, 252, 0.85)';
      ctx.strokeStyle = profile === 'holy_ward' ? '#eab308' : '#0284c7';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 5);
      ctx.lineTo(sx + 4, sy - 1);
      ctx.lineTo(sx, sy + 5);
      ctx.lineTo(sx - 4, sy - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (profile === 'magic_shield' || profile === 'elemental_field') {
    const orbColor = profile === 'elemental_field' ? '#fb923c' : '#a5b4fc';
    for (let i = 0; i < 3; i += 1) {
      const a = -rot * 1.2 + (i * Math.PI * 2) / 3;
      const ox = Math.cos(a) * 21;
      const oy = groundY - 24 + Math.sin(a) * 8;
      ctx.fillStyle = orbColor;
      ctx.beginPath();
      ctx.arc(ox, oy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (profile === 'berserk') {
    for (let i = 0; i < 4; i += 1) {
      const phase = ((nowPerf * 0.002 + i * 0.25) % 1);
      const fx = Math.sin(i * 2.1 + nowPerf * 0.01) * 16;
      const fy = groundY - 6 - phase * 34;
      ctx.fillStyle = `rgba(249, 115, 22, ${(1 - phase) * 0.85})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.4 * (1 - phase * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (profile === 'fountain') {
    for (let i = 0; i < 4; i += 1) {
      const phase = ((nowPerf * 0.0018 + i * 0.25) % 1);
      const fx = Math.cos(i * 1.6 + nowPerf * 0.006) * 17;
      const fy = groundY - 4 - phase * 32;
      ctx.fillStyle = `rgba(56, 189, 248, ${(1 - phase) * 0.85})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (profile === 'speed' || profile === 'aspd') {
    ctx.strokeStyle = profile === 'speed' ? 'rgba(125, 211, 252, 0.7)' : 'rgba(103, 232, 249, 0.75)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 2; i += 1) {
      const yOff = groundY - 14 - i * 14 + Math.sin(nowPerf * 0.02 + i) * 3;
      ctx.beginPath();
      ctx.moveTo(-16, yOff);
      ctx.quadraticCurveTo(0, yOff - 5, 16, yOff);
      ctx.stroke();
    }
  } else if (profile === 'precision') {
    ctx.strokeStyle = 'rgba(190, 242, 100, 0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, groundY - 38, 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCharacterSprite(ctx: CanvasRenderingContext2D, p: CharacterSpriteParams) {
  const scale = p.scale ?? 1;
  const isMoving = Boolean(p.isMoving);
  const isDead = p.hp !== undefined && p.hp <= 0;
  const swingElapsed = p.nowEpoch - (p.lastSwingAt ?? 0);
  const weaponKind = getWeaponVisualKind(p.weaponItemId, p.classId);
  const swingDuration =
    weaponKind === 'dagger' || weaponKind === 'knuckle'
      ? 275
      : weaponKind === 'bow' || weaponKind === 'gun'
        ? 300
        : weaponKind === 'greatsword' || weaponKind === 'axe' || weaponKind === 'spear'
          ? 360
          : 320;
  const inCombat = !isDead && (Boolean(p.inCombat) || (swingElapsed >= 0 && swingElapsed < 1100));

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
    c3DyeRow: p.c3DyeRow,
    dirX: p.dirX,
    dirY: p.dirY,
    isMoving,
    inCombat,
    attackElapsedMs: !isDead && swingElapsed >= 0 && swingElapsed < swingDuration ? swingElapsed : undefined,
    attackDurationMs: swingDuration,
    nowPerf: p.nowPerf,
  });

  const mountFrame = mount && !plan?.mounted
    ? getResolvedMountFrame(mount, p.mountRank ?? 0, p.dirX, p.dirY, isMoving, p.nowPerf)
    : null;
  const fallbackMountGif = mount && !plan?.mounted && !mountFrame ? getMountGifImage(mount.imgUrl) : null;

  const groundY = 12;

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

  const hurtElapsed = p.nowEpoch - (p.lastHurtAt ?? 0);
  const isHurtFlash = !isDead && hurtElapsed >= 0 && hurtElapsed < 200;
  const castElapsed = p.nowEpoch - (p.lastCastAt ?? 0);
  const isCasting = !isDead && castElapsed >= 0 && castElapsed < 420;

  ctx.save();
  ctx.translate(p.x, p.y);
  if (scale !== 1) ctx.scale(scale, scale);

  if (isHurtFlash) {
    const shakeX = Math.sin(p.nowPerf * 0.18) * 2.5;
    ctx.translate(shakeX, 0);
  }

  if (isDead) {
    ctx.translate(0, 8);
    ctx.rotate(-Math.PI * 0.44);
    ctx.globalAlpha = 0.62;
  }

  // 1. Authentic Asura Shadow PNG
  const shadowKind = mount ? 'medium' : 'player';
  const shadowImg = getShadowSpriteImage(shadowKind);
  if (shadowImg.complete && shadowImg.naturalWidth > 0) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = shadowKind === 'medium' ? 0.48 : 1;
    ctx.drawImage(shadowImg, shadowKind === 'medium' ? -19 : -16, groundY - 8);
    ctx.restore();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, groundY + 2, mount ? 22 : 14, mount ? 8 : 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isCasting) {
    const castT = castElapsed / 420;
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - castT) * 0.88})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, groundY + 2, 18 + castT * 18, 8 + castT * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const auraEffectName = parseAuraEffectName(aura?.id);
  const loadedAuraEff = getLoadedAsuraEffect(auraEffectName);
  const fxTick = Math.floor(p.nowPerf / ASURA_FX_TICK_MS);
  const fxAnchors = getAsuraEffectAnchors(mount ? [0, -14] : null);

  // 2. Fashion Aura or Tailored Buff Aura (Back)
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
  }
  if (p.c3Awakened && !isDead) {
    const pulse = 0.5 + 0.5 * Math.sin(p.nowPerf * 0.006);
    ctx.save();
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.42 + pulse * 0.28})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, groundY + 1.5, 22, 8.8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (p.isInvuln && !isDead) {
    const pulse = 0.5 + 0.5 * Math.sin(p.nowPerf * 0.012);
    ctx.save();
    ctx.strokeStyle = `rgba(125, 211, 252, ${0.65 + pulse * 0.3})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, groundY - 22, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (p.buffActive) {
    drawBuffAuraBack(ctx, p.buffProfile, groundY, p.nowPerf);
  }

  // 2b. Character Rebirth Lightning Aura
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

  // 3. Draw Full Asura Sprite Stack with Native Normal Attack Motion (no external hand weapon)
  const isStealthed = Boolean(p.buffActive && p.buffProfile === 'stealth');
  const swingProgress = !isDead && swingElapsed >= 0 && swingElapsed < swingDuration
    ? swingElapsed / swingDuration
    : 1;
  const dLen = Math.hypot(p.dirX, p.dirY);
  const nx = dLen >= 0.05 ? p.dirX / dLen : 0;
  const ny = dLen >= 0.05 ? p.dirY / dLen : 1;

  let strikeOffsetX = 0;
  let strikeOffsetY = 0;
  let bodyTilt = 0;
  if (swingProgress < 1) {
    const isRangedRecoil = weaponKind === 'bow' || weaponKind === 'gun';
    const impulse =
      swingProgress < 0.16
        ? -(swingProgress / 0.16) * 1.4
        : swingProgress < 0.52
          ? Math.sin(((swingProgress - 0.16) / 0.36) * Math.PI) * (isRangedRecoil ? -2.2 : 4.8)
          : (1 - (swingProgress - 0.52) / 0.48) * (isRangedRecoil ? -0.6 : 1.2);
    const moveScale = plan?.mounted ? 0.55 : 1;
    strikeOffsetX = nx * impulse * moveScale;
    strikeOffsetY = ny * impulse * moveScale * 0.55;
    const bodyTiltMax = plan?.mounted ? 0.018 : 0.036;
    bodyTilt = (nx < -0.15 ? -1 : 1) * Math.sin(swingProgress * Math.PI) * bodyTiltMax;
  }

  if (plan && plan.draws.length > 0) {
    ctx.save();
    if (isStealthed) ctx.globalAlpha = 0.56;
    ctx.translate(strikeOffsetX, groundY + strikeOffsetY);
    if (spriteScale !== 1) ctx.scale(spriteScale, spriteScale);
    ctx.imageSmoothingEnabled = false;
    if (isHurtFlash) {
      ctx.filter = 'brightness(1.9) sepia(0.45) hue-rotate(-35deg)';
    }
    if (bodyTilt !== 0) ctx.rotate(bodyTilt);

    for (const layer of plan.draws) {
      blitLayer(ctx, layer, 0, 0);
    }
    // Equipped armor shoulder/crest accent when wearing armor
    if (p.armorItemId && !isDead) {
      const armorDef = getItemDef(p.armorItemId);
      if (armorDef) {
        ctx.fillStyle = armorDef.color || '#60a5fa';
        ctx.globalAlpha = 0.85;
        ctx.fillRect(-5, -20, 3, 4);
        ctx.fillRect(2, -20, 3, 4);
      }
    }
    ctx.filter = 'none';
    ctx.restore();
  } else if (fallbackMountGif && fallbackMountGif.complete && fallbackMountGif.naturalWidth > 0) {
    const aspect = fallbackMountGif.naturalWidth / Math.max(1, fallbackMountGif.naturalHeight);
    const drawH = Math.min(68, Math.max(42, fallbackMountGif.naturalHeight));
    const drawW = Math.min(96, drawH * aspect);
    ctx.save();
    if (isStealthed) ctx.globalAlpha = 0.56;
    ctx.translate(strikeOffsetX, groundY + strikeOffsetY);
    if (p.dirX < 0) ctx.scale(-1, 1);
    ctx.drawImage(fallbackMountGif, -drawW / 2, -drawH + 4, drawW, drawH);
    ctx.restore();
  }

  // Foreground Asura Aura Effect
  if (loadedAuraEff && loadedAuraEff.layer !== 1) {
    drawAsuraEffect(ctx, loadedAuraEff, fxTick, 0, groundY, fxAnchors);
  }
  if (p.buffActive) {
    drawBuffAuraFront(ctx, p.buffProfile, groundY, p.nowPerf);
  }

  ctx.restore();
}
