import { getFashionItem } from '../shared/fashionData';
import { JOBS } from '../shared/gameData';
import { getItemDef, getWeaponVisualKind } from '../shared/rules';
import type {
  BuffProfileId,
  DebiumColorId,
  FashionLoadout,
  JobId,
  RaceId,
  SkillVfxStyle,
  WeaponVisualKind,
} from '../shared/types';
import {
  ASURA_FX_TICK_MS,
  drawAsuraEffect,
  getAsuraEffectAnchors,
  getLoadedAsuraEffect,
  parseAuraEffectName,
} from './asuraAuraEngine';
import { buildCharacterRenderPlan, type DrawLayerItem } from './asuraDressEngine';
import { getHeldWeaponSprite, getShadowSpriteImage, type HeldWeaponSprite } from './itemSpriteCache';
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

function easeOutCubic(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - (1 - clamped) ** 3;
}

function drawHeldWeaponSprite(
  ctx: CanvasRenderingContext2D,
  sprite: HeldWeaponSprite,
  kind: WeaponVisualKind,
  debiumAura: string | null,
  debiumBlade: string | null,
  handColor: string | null | undefined,
  behindBody: boolean,
  wPlus: number,
  swingProgress: number,
  animAngle: number,
  nowPerf: number,
) {
  const glowColor =
    debiumAura ??
    (wPlus >= 14
      ? 'rgba(244,63,94,0.82)'
      : wPlus >= 10
        ? 'rgba(168,85,247,0.75)'
        : wPlus >= 6
          ? 'rgba(249,115,22,0.68)'
          : wPlus >= 4
            ? 'rgba(251,191,36,0.58)'
            : wPlus >= 1
              ? 'rgba(56,189,248,0.52)'
              : null);

  ctx.save();
  if (sprite.isOrb) {
    const floatY = -3 + Math.sin(nowPerf * 0.0065) * 2.0;
    ctx.translate(0, floatY);
  } else {
    ctx.rotate(animAngle);
    // Keep asymmetric weapons upright when facing left
    if (Math.cos(animAngle) < 0) {
      ctx.scale(1, -1);
    }
    ctx.rotate(-sprite.naturalTipAngle);
  }

  ctx.imageSmoothingEnabled = false;
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = wPlus >= 10 ? 9 : 5;
  }

  const s = sprite.scale;
  ctx.drawImage(
    sprite.canvas,
    -sprite.gripX * s,
    -sprite.gripY * s,
    sprite.width * s,
    sprite.height * s,
  );
  ctx.shadowBlur = 0;

  // Draw crisp closed-fist / finger clasp right over (0, 0) grip so the hilt sits inside the hand
  if (!sprite.isOrb && !behindBody && kind !== 'knuckle' && handColor) {
    ctx.save();
    // Undo sprite naturalTipAngle rotation so fingers align cleanly perpendicular to animAngle shaft
    ctx.rotate(sprite.naturalTipAngle);
    ctx.fillStyle = 'rgba(24, 18, 22, 0.72)';
    ctx.fillRect(-1.4, -1.6, 2.8, 3.2);
    ctx.fillStyle = handColor;
    ctx.fillRect(-1.0, -1.2, 2.0, 2.4);
    ctx.restore();
  }

  // Muzzle flash or bow draw gleam synced to real sprite tip
  if (kind === 'gun' && swingProgress < 0.30) {
    const flashT = 1 - swingProgress / 0.30;
    const tipX = Math.cos(sprite.naturalTipAngle) * sprite.reachPx;
    const tipY = Math.sin(sprite.naturalTipAngle) * sprite.reachPx;
    ctx.fillStyle = `rgba(254, 240, 138, ${flashT * 0.92})`;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 2 + flashT * 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'bow' && swingProgress < 0.45) {
    const drawT = Math.sin((swingProgress / 0.45) * Math.PI);
    const tipX = Math.cos(sprite.naturalTipAngle) * (sprite.reachPx + 3);
    const tipY = Math.sin(sprite.naturalTipAngle) * (sprite.reachPx + 3);
    ctx.strokeStyle = debiumBlade ?? '#fef08a';
    ctx.lineWidth = 1.6;
    ctx.globalAlpha *= 0.85 * drawT;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }

  // +7..+16 / Debium color sparks along weapon blade/head
  if (wPlus >= 7 || debiumAura?.includes('hsl')) {
    const reach = Math.max(8, sprite.reachPx);
    const t = ((nowPerf * 0.025) % reach) / reach;
    const tx = Math.cos(sprite.naturalTipAngle);
    const ty = Math.sin(sprite.naturalTipAngle);
    const px = -ty;
    const py = tx;
    ctx.fillStyle = debiumBlade ?? '#fde047';
    ctx.beginPath();
    ctx.arc(tx * reach * t + px * 2.2, ty * reach * t + py * 2.2, 1.35, 0, Math.PI * 2);
    ctx.arc(tx * reach * (1 - t * 0.65) - px * 2, ty * reach * (1 - t * 0.65) - py * 2, 1.15, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawCharacterSprite(ctx: CanvasRenderingContext2D, p: CharacterSpriteParams) {
  const job = JOBS[p.classId] ?? JOBS.cadet;
  const scale = p.scale ?? 1;
  const isMoving = Boolean(p.isMoving);
  const swingElapsed = p.nowEpoch - (p.lastSwingAt ?? 0);
  const inCombat = swingElapsed >= 0 && swingElapsed < 2200;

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
    inCombat,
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

  const isDead = p.hp !== undefined && p.hp <= 0;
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

  // 3. Prepare Real Held Weapon Sprite + Balanced Swing Timing
  const isStealthed = Boolean(p.buffActive && p.buffProfile === 'stealth');
  const weaponDef = p.weaponItemId ? getItemDef(p.weaponItemId) : undefined;
  const weaponKind = getWeaponVisualKind(p.weaponItemId, p.classId);
  const weaponSprite = p.weaponItemId
    ? getHeldWeaponSprite(p.weaponItemId, weaponDef?.wikiId, weaponKind)
    : null;
  const wPlus = p.weaponPlus ?? 0;

  const swingDuration =
    weaponKind === 'dagger' || weaponKind === 'knuckle'
      ? 275
      : weaponKind === 'bow' || weaponKind === 'gun'
        ? 300
        : weaponKind === 'greatsword' || weaponKind === 'axe' || weaponKind === 'spear'
          ? 380
          : 330;
  const swingProgress = swingElapsed >= 0 ? Math.min(1, swingElapsed / swingDuration) : 1;

  const dLen = Math.hypot(p.dirX, p.dirY);
  const nx = dLen >= 0.05 ? p.dirX / dLen : 0;
  const ny = dLen >= 0.05 ? p.dirY / dLen : 1;
  const facingAngle = Math.atan2(ny, nx);
  const swingSign = nx < -0.15 ? -1 : 1;

  let debiumAura: string | null = null;
  let debiumBlade: string | null = null;
  if (p.weaponColor === 'rainbow') {
    const hue = (p.nowPerf * 0.16) % 360;
    debiumAura = `hsla(${hue}, 92%, 58%, 0.78)`;
    debiumBlade = `hsl(${hue}, 95%, 82%)`;
  } else if (p.weaponColor === 'red') {
    debiumAura = 'rgba(239, 68, 68, 0.78)';
    debiumBlade = '#fca5a5';
  } else if (p.weaponColor === 'purple') {
    debiumAura = 'rgba(168, 85, 247, 0.78)';
    debiumBlade = '#e9d5ff';
  } else if (p.weaponColor === 'blue') {
    debiumAura = 'rgba(56, 189, 248, 0.78)';
    debiumBlade = '#bae6fd';
  } else if (p.weaponColor === 'green') {
    debiumAura = 'rgba(34, 197, 94, 0.78)';
    debiumBlade = '#bbf7d0';
  } else if (p.weaponColor === 'yellow') {
    debiumAura = 'rgba(234, 179, 8, 0.78)';
    debiumBlade = '#fef08a';
  } else if (p.weaponColor === 'orange') {
    debiumAura = 'rgba(249, 115, 22, 0.78)';
    debiumBlade = '#fed7aa';
  }

  // Natural rest angle extending cleanly outward from the weapon hand (never crossing torso/face)
  const wSide = plan?.weaponSide ?? (Math.abs(nx) > 0.28 ? (nx > 0 ? 'east' : 'west') : ny < -0.35 ? 'back' : 'front');
  let restAngle: number;
  if (weaponKind === 'bow' || weaponKind === 'gun') {
    if (wSide === 'west') {
      restAngle = nx < -0.1 ? Math.atan2(ny * 0.45, nx) : Math.PI - 0.22;
    } else if (wSide === 'east') {
      restAngle = nx > 0.1 ? Math.atan2(ny * 0.45, nx) : 0.22;
    } else if (wSide === 'back') {
      restAngle = -Math.PI * 0.34;
    } else {
      restAngle = Math.PI * 0.22;
    }
  } else if (weaponKind === 'staff' || weaponKind === 'mace' || weaponKind === 'spear') {
    if (wSide === 'west') {
      restAngle = -Math.PI * 0.66 - ny * 0.14;
    } else if (wSide === 'east') {
      restAngle = -Math.PI * 0.34 + ny * 0.14;
    } else if (wSide === 'back') {
      restAngle = -Math.PI * 0.36;
    } else {
      restAngle = -Math.PI * 0.34;
    }
  } else if (weaponKind === 'orb') {
    restAngle = 0;
  } else {
    // Sword, Greatsword, Axe, Dagger, Knuckle, Whip
    if (wSide === 'west') {
      restAngle = Math.PI - 0.42 - ny * 0.20;
    } else if (wSide === 'east') {
      restAngle = 0.42 + ny * 0.20;
    } else if (wSide === 'back') {
      restAngle = -0.68;
    } else {
      restAngle = 0.52;
    }
  }

  const walkBobAngle = isMoving && swingProgress >= 1 ? Math.sin(p.nowPerf * 0.011) * 0.11 : 0;
  let animAngle = restAngle + walkBobAngle;
  let lungeOffset = 0;

  if (swingProgress < 1) {
    if (weaponKind === 'spear') {
      if (swingProgress < 0.22) {
        const t = easeOutCubic(swingProgress / 0.22);
        lungeOffset = -4.5 * t;
      } else if (swingProgress < 0.62) {
        const t = easeOutCubic((swingProgress - 0.22) / 0.40);
        lungeOffset = -4.5 + t * 17.5;
      } else {
        const t = easeOutCubic((swingProgress - 0.62) / 0.38);
        lungeOffset = 13 * (1 - t);
      }
      const blend = swingProgress > 0.72 ? easeOutCubic((swingProgress - 0.72) / 0.28) : 0;
      animAngle = facingAngle + (restAngle - facingAngle) * blend;
    } else if (weaponKind === 'dagger' || weaponKind === 'knuckle') {
      const wave = Math.sin(swingProgress * Math.PI * 2);
      lungeOffset = Math.sin(swingProgress * Math.PI) * 8.5;
      const strikeAngle = facingAngle + swingSign * wave * 0.82;
      const blend = swingProgress > 0.76 ? easeOutCubic((swingProgress - 0.76) / 0.24) : 0;
      animAngle = strikeAngle + (restAngle - strikeAngle) * blend;
    } else if (weaponKind === 'bow') {
      lungeOffset = swingProgress < 0.42 ? -2.2 * easeOutCubic(swingProgress / 0.42) : 2.2 * (1 - (swingProgress - 0.42) / 0.58);
      const blend = swingProgress > 0.74 ? easeOutCubic((swingProgress - 0.74) / 0.26) : 0;
      animAngle = facingAngle + (restAngle - facingAngle) * blend;
    } else if (weaponKind === 'gun') {
      const recoil = swingProgress < 0.28 ? 1 - swingProgress / 0.28 : 0;
      lungeOffset = -4.2 * recoil;
      const aimAngle = facingAngle - swingSign * 0.16 * recoil;
      const blend = swingProgress > 0.70 ? easeOutCubic((swingProgress - 0.70) / 0.30) : 0;
      animAngle = aimAngle + (restAngle - aimAngle) * blend;
    } else if (weaponKind === 'staff' || weaponKind === 'orb') {
      const raise = Math.sin(swingProgress * Math.PI);
      lungeOffset = raise * 4.5;
      const castAngle = facingAngle - swingSign * (0.48 - raise * 0.45);
      const blend = swingProgress > 0.74 ? easeOutCubic((swingProgress - 0.74) / 0.26) : 0;
      animAngle = castAngle + (restAngle - castAngle) * blend;
    } else {
      // Sword, Greatsword, Axe, Mace, Whip: crisp 20% windup -> 36% cleave -> 44% follow-through back to rest
      let slashOffset: number;
      if (swingProgress < 0.20) {
        slashOffset = -swingSign * 1.15 * easeOutCubic(swingProgress / 0.20);
      } else if (swingProgress < 0.58) {
        const t = easeOutCubic((swingProgress - 0.20) / 0.38);
        slashOffset = swingSign * (-1.15 + t * 2.35);
      } else {
        const t = easeOutCubic((swingProgress - 0.58) / 0.42);
        const endAngle = facingAngle + swingSign * 1.20;
        animAngle = endAngle + (restAngle - endAngle) * t;
        slashOffset = 0;
      }
      if (swingProgress < 0.58) {
        animAngle = facingAngle + slashOffset;
      }
      lungeOffset = Math.sin(swingProgress * Math.PI) * 5;
    }
  }

  // 4. Draw Full Asura Sprite Stack + Depth-Interleaved Real Weapon Sprite
  let trailOriginX = p.dirX >= 0 ? 10 : -10;
  let trailOriginY = groundY - 12;

  const drawWeaponInLocalPlan = (hx: number, hy: number) => {
    if (!weaponSprite) return;
    const lx = hx + (nx * lungeOffset) / spriteScale;
    const ly = hy + (ny * lungeOffset) / spriteScale;
    ctx.save();
    if (isStealthed) ctx.globalAlpha = 0.65;
    ctx.translate(lx, ly);
    drawHeldWeaponSprite(
      ctx,
      weaponSprite,
      weaponKind,
      debiumAura,
      debiumBlade,
      plan?.weaponHandColor,
      Boolean(plan?.weaponBehindBody),
      wPlus,
      swingProgress,
      animAngle,
      p.nowPerf,
    );
    ctx.restore();
  };

  if (plan && plan.draws.length > 0) {
    const bodyTiltMax = plan.mounted ? 0.022 : 0.048;
    const tiltDur = Math.min(240, swingDuration * 0.72);
    const hasTilt = swingElapsed >= 0 && swingElapsed < tiltDur;
    const bodyTilt = hasTilt ? (nx < -0.15 ? -1 : 1) * Math.sin((swingElapsed / tiltDur) * Math.PI) * bodyTiltMax : 0;

    ctx.save();
    if (isStealthed) ctx.globalAlpha = 0.56;
    ctx.translate(0, groundY);
    if (spriteScale !== 1) ctx.scale(spriteScale, spriteScale);
    ctx.imageSmoothingEnabled = false;
    if (isHurtFlash) {
      ctx.filter = 'brightness(1.9) sepia(0.45) hue-rotate(-35deg)';
    }
    if (bodyTilt !== 0) ctx.rotate(bodyTilt);

    const [hx, hy] = plan.weaponAnchor;
    let weaponDrawn = false;

    for (const layer of plan.draws) {
      if (!weaponDrawn && plan.weaponBehindBody && layer.kind !== 'ride') {
        drawWeaponInLocalPlan(hx, hy);
        weaponDrawn = true;
      }
      if (!weaponDrawn && !plan.weaponBehindBody && layer.kind === 'ride_over') {
        drawWeaponInLocalPlan(hx, hy);
        weaponDrawn = true;
      }
      blitLayer(ctx, layer, 0, 0);
    }
    if (!weaponDrawn) {
      drawWeaponInLocalPlan(hx, hy);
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

    trailOriginX = (hx * spriteScale) + nx * lungeOffset;
    trailOriginY = groundY + (hy * spriteScale) + ny * lungeOffset;
  } else if (fallbackMountGif && fallbackMountGif.complete && fallbackMountGif.naturalWidth > 0) {
    const aspect = fallbackMountGif.naturalWidth / Math.max(1, fallbackMountGif.naturalHeight);
    const drawH = Math.min(68, Math.max(42, fallbackMountGif.naturalHeight));
    const drawW = Math.min(96, drawH * aspect);
    ctx.save();
    if (isStealthed) ctx.globalAlpha = 0.56;
    ctx.translate(0, groundY);
    if (p.dirX < 0) ctx.scale(-1, 1);
    ctx.drawImage(fallbackMountGif, -drawW / 2, -drawH + 4, drawW, drawH);
    ctx.restore();

    if (weaponSprite) {
      const wx = (nx >= 0 ? 8 : -8) + nx * lungeOffset;
      const wy = groundY - 14 + ny * lungeOffset;
      ctx.save();
      if (isStealthed) ctx.globalAlpha = 0.65;
      ctx.translate(wx, wy);
      drawHeldWeaponSprite(ctx, weaponSprite, weaponKind, debiumAura, debiumBlade, null, false, wPlus, swingProgress, animAngle, p.nowPerf);
      ctx.restore();
      trailOriginX = wx;
      trailOriginY = wy;
    }
  }

  // 5. Weapon swing trail overlay (synced to real weapon reach & facing swing direction)
  const wpnColor = weaponDef?.color ?? job.accentColor;
  if (swingProgress < 0.85) {
    const trailAlpha = Math.max(0, 1 - swingProgress / 0.85);
    const trailColor = debiumBlade ?? wpnColor ?? job.accentColor;
    const weaponReach = Math.max(16, Math.min(34, (weaponSprite?.reachPx ?? 20) * spriteScale * 1.12));
    const cosF = nx;
    const sinF = ny;
    ctx.save();
    ctx.globalAlpha = trailAlpha * 0.82;
    if (weaponKind === 'sword' || weaponKind === 'greatsword' || weaponKind === 'axe') {
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = weaponKind === 'greatsword' || weaponKind === 'axe' ? 5.2 : 3.4;
      ctx.lineCap = 'round';
      const arcSweep = Math.min(1, swingProgress / 0.62);
      const aStart = facingAngle - swingSign * 1.15;
      const aEnd = aStart + swingSign * arcSweep * 2.3;
      ctx.beginPath();
      ctx.arc(trailOriginX, trailOriginY, weaponReach, aStart, aEnd, swingSign < 0);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(trailOriginX, trailOriginY, weaponReach * 0.88, aStart + swingSign * 0.25, aEnd, swingSign < 0);
      ctx.stroke();
    } else if (weaponKind === 'mace') {
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = 4.6;
      ctx.lineCap = 'round';
      const arcSweep = Math.min(1, swingProgress / 0.58);
      const aStart = facingAngle - swingSign * 1.05;
      const aEnd = aStart + swingSign * arcSweep * 2.05;
      ctx.beginPath();
      ctx.arc(trailOriginX, trailOriginY, weaponReach * 0.92, aStart, aEnd, swingSign < 0);
      ctx.stroke();
      const tipX = trailOriginX + Math.cos(aEnd) * weaponReach * 0.92;
      const tipY = trailOriginY + Math.sin(aEnd) * weaponReach * 0.92;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(tipX, tipY, 3.8 * trailAlpha, 0, Math.PI * 2);
      ctx.fill();
    } else if (weaponKind === 'whip') {
      const lashLen = weaponReach + 16;
      const px = -sinF;
      const py = cosF;
      const wave = Math.sin(swingProgress * Math.PI * 4) * 11;
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(trailOriginX, trailOriginY);
      ctx.bezierCurveTo(
        trailOriginX + cosF * (lashLen * 0.35) + px * wave,
        trailOriginY + sinF * (lashLen * 0.35) + py * wave,
        trailOriginX + cosF * (lashLen * 0.72) - px * wave,
        trailOriginY + sinF * (lashLen * 0.72) - py * wave,
        trailOriginX + cosF * lashLen,
        trailOriginY + sinF * lashLen,
      );
      ctx.stroke();
    } else if (weaponKind === 'spear') {
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(trailOriginX + cosF * 6, trailOriginY + sinF * 6);
      ctx.lineTo(trailOriginX + cosF * (weaponReach + 14), trailOriginY + sinF * (weaponReach + 14));
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(trailOriginX + cosF * 12, trailOriginY + sinF * 12);
      ctx.lineTo(trailOriginX + cosF * (weaponReach + 12), trailOriginY + sinF * (weaponReach + 12));
      ctx.stroke();
    } else if (weaponKind === 'dagger' || weaponKind === 'knuckle') {
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(trailOriginX + cosF * 7, trailOriginY + sinF * 7, Math.min(18, weaponReach * 0.75), facingAngle - 0.85, facingAngle + 0.85);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(trailOriginX + cosF * 9, trailOriginY + sinF * 9, Math.min(14, weaponReach * 0.58), facingAngle - 0.55, facingAngle + 0.55);
      ctx.stroke();
    } else if (weaponKind === 'gun') {
      const mx = trailOriginX + cosF * 18;
      const my = trailOriginY + sinF * 18;
      if (swingProgress < 0.45) {
        const flashR = (1 - swingProgress / 0.45) * 9 + 3;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(mx, my, flashR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + cosF * 14, my + sinF * 14);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(mx + cosF * (8 + swingProgress * 10), my + sinF * (8 + swingProgress * 10), 4 + swingProgress * 7, 0, Math.PI * 2);
      ctx.stroke();
    } else if (weaponKind === 'bow') {
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(trailOriginX + cosF * 8, trailOriginY + sinF * 8);
      ctx.lineTo(trailOriginX + cosF * (20 + swingProgress * 12), trailOriginY + sinF * (20 + swingProgress * 12));
      ctx.stroke();
    } else if (weaponKind === 'staff' || weaponKind === 'orb') {
      ctx.strokeStyle = trailColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(trailOriginX + cosF * 14, trailOriginY + sinF * 14, 7 + swingProgress * 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(trailOriginX + cosF * 14, trailOriginY + sinF * 14, 4 + swingProgress * 4, swingProgress * 6, swingProgress * 6 + Math.PI * 1.2);
      ctx.stroke();
    }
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
