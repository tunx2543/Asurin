import { getFashionItem } from '../shared/fashionData';
import { JOBS } from '../shared/gameData';
import type { DebiumColorId, FashionLoadout, JobId, RaceId } from '../shared/types';
import {
  getMountGifImage,
  getMountScaleForWorld,
  getResolvedMountFrame,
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

export function drawCharacterSprite(ctx: CanvasRenderingContext2D, p: CharacterSpriteParams) {
  const job = JOBS[p.classId] ?? JOBS.cadet;
  const scale = p.scale ?? 1;
  const bob = p.bob ?? 0;

  const costume = getFashionItem('costume', p.fashion.costumeId);
  const helmet = getFashionItem('helmet', p.fashion.helmetId);
  const mask = getFashionItem('mask', p.fashion.maskId);
  const wing = getFashionItem('wing', p.fashion.wingId);
  const mount = getFashionItem('mount', p.fashion.mountId);
  const aura = getFashionItem('aura', p.fashion.auraId);

  const isMoving = Boolean(p.isMoving);
  const mountFrame = mount
    ? getResolvedMountFrame(mount, p.mountRank ?? 0, p.dirX, p.dirY, isMoving, p.nowPerf)
    : null;
  const fallbackMountGif = mount && !mountFrame ? getMountGifImage(mount.imgUrl) : null;

  const mountGroundY = 12;
  const mountScale = mountFrame
    ? getMountScaleForWorld(mountFrame.mountHeight, p.maxMountHeight ?? 132)
    : 1;

  let synthBobY = 0;
  let synthSX = 1;
  let synthSY = 1;
  let synthRot = 0;
  if (mount && (mountFrame?.needsSynthAnim || !mountFrame)) {
    if (isMoving) {
      synthBobY = -Math.abs(Math.sin(p.nowPerf * 0.015)) * 3.4;
      synthSX = 1 + Math.cos(p.nowPerf * 0.03) * 0.04;
      synthSY = 1 - Math.cos(p.nowPerf * 0.03) * 0.04;
      const flipSign = mountFrame ? (mountFrame.mirror ? -1 : 1) : (p.dirX < 0 ? -1 : 1);
      synthRot = Math.sin(p.nowPerf * 0.015) * 0.05 * flipSign;
    } else {
      synthBobY = Math.sin(p.nowPerf * 0.005) * 1.5;
      synthSX = 1 + Math.sin(p.nowPerf * 0.005) * 0.024;
      synthSY = 1 - Math.sin(p.nowPerf * 0.005) * 0.024;
    }
  }

  let riderOffsetX = 0;
  let charY = -bob;
  if (mountFrame) {
    const sx = (mountFrame.mirror ? -mountFrame.seat[0] : mountFrame.seat[0]) * mountScale;
    const sy = mountGroundY + mountFrame.seat[1] * mountScale + synthBobY;
    riderOffsetX = sx;
    charY = sy - 12;
  } else if (mount) {
    charY = -16 + synthBobY;
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  if (scale !== 1) ctx.scale(scale, scale);

  // 1. Ground Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 16, mount ? 24 : 15, mount ? 9 : 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // 2. Fashion Aura or Buff Aura
  if (aura) {
    const rot = p.nowPerf * 0.0025;
    ctx.strokeStyle = aura.primaryColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 14, 26, 11, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Orbiting aura particles (zero allocation)
    for (let i = 0; i < 4; i += 1) {
      const a = rot + (i * Math.PI) / 2;
      const ox = Math.cos(a) * 24;
      const oy = 10 + Math.sin(a) * 9;
      ctx.fillStyle = i % 2 === 0 ? aura.secondaryColor : aura.primaryColor;
      ctx.beginPath();
      ctx.arc(ox, oy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.buffActive) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, 14, 24, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 2b. Character Rebirth Lightning Aura (Blue for 1-5, Red for 6)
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
    ctx.ellipse(0, 13, 27, 11.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Crackling lightning arcs around the character
    const arcCount = Math.min(4, 1 + Math.ceil(reb / 2));
    const phase = Math.floor(p.nowPerf / 110);
    ctx.strokeStyle = isRed ? '#fca5a5' : '#bae6fd';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < arcCount; i += 1) {
      const ang = ((phase * 1.3 + i * 2.1) % (Math.PI * 2));
      const sx = Math.cos(ang) * 20;
      const sy = charY + 2 + Math.sin(ang) * 10;
      const mx = sx * 0.65 + (((i + phase) % 2 === 0 ? 1 : -1) * 5);
      const my = sy - 14;
      const ex = sx * 0.85;
      const ey = sy - 26;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(mx, my);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Real Mount Sprite (from Asura Wiki dress-atlas) + Rank Aura + Synthesized Animation when single-frame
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
      ctx.ellipse(0, 15, 25 + mRank * 2, 10 + mRank * 0.9, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (mRank >= 3) {
        for (let i = 0; i < mRank; i += 1) {
          const ang = p.nowPerf * 0.003 + (i * Math.PI * 2) / mRank;
          ctx.fillStyle = mRank >= 4 ? '#fef08a' : '#fbbf24';
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * (24 + mRank * 2), 13 + Math.sin(ang) * 8, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    if (isMoving) {
      const len = Math.hypot(p.dirX, p.dirY) || 1;
      const backX = -p.dirX / len;
      const backY = -p.dirY / len;
      ctx.save();
      for (let i = 0; i < 3; i += 1) {
        const phase = ((p.nowPerf * 0.005 + i * 0.33) % 1);
        const px = backX * (14 + phase * 18) + Math.sin(i * 2.4 + p.nowPerf * 0.01) * 4;
        const py = 14 + backY * (6 + phase * 8) - phase * 5;
        ctx.fillStyle = `rgba(226, 232, 240, ${(1 - phase) * 0.38})`;
        ctx.beginPath();
        ctx.arc(px, py, 2.2 + phase * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (mountFrame) {
      const r = mountFrame.baseRec;
      ctx.save();
      ctx.translate(0, mountGroundY + synthBobY);
      if (mountFrame.mirror) ctx.scale(-1, 1);
      if (synthRot !== 0) ctx.rotate(synthRot);
      ctx.scale(mountScale * synthSX, mountScale * synthSY);
      ctx.drawImage(
        mountFrame.baseImg,
        r.x,
        r.y,
        r.w,
        r.h,
        r.ox - mountFrame.refx,
        r.oy - mountFrame.refy,
        r.w,
        r.h,
      );
      ctx.restore();
    } else if (fallbackMountGif && fallbackMountGif.complete && fallbackMountGif.naturalWidth > 0) {
      const aspect = fallbackMountGif.naturalWidth / Math.max(1, fallbackMountGif.naturalHeight);
      const drawH = Math.min(68, Math.max(42, fallbackMountGif.naturalHeight));
      const drawW = Math.min(96, drawH * aspect);
      ctx.save();
      ctx.translate(0, mountGroundY + synthBobY);
      if (p.dirX < 0) ctx.scale(-1, 1);
      if (synthRot !== 0) ctx.rotate(synthRot);
      ctx.scale(synthSX, synthSY);
      ctx.drawImage(fallbackMountGif, -drawW / 2, -drawH + 6, drawW, drawH);
      ctx.restore();
    }
  }

  // Rider layer (anchored on mount seat when mounted)
  ctx.save();
  if (riderOffsetX !== 0) ctx.translate(riderOffsetX, 0);

  // 4. Wings / Back Item (drawn behind body)
  if (wing) {
    const flap = Math.sin(p.nowPerf * 0.007) * 0.12;
    ctx.save();
    ctx.translate(0, charY - 2);
    if (wing.motif === 'balloon') {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8, -2);
      ctx.lineTo(14, -30);
      ctx.stroke();
      ctx.fillStyle = wing.primaryColor;
      ctx.beginPath();
      ctx.arc(15, -36, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = wing.secondaryColor;
      ctx.stroke();
    } else if (wing.motif === 'backpack') {
      ctx.fillStyle = wing.primaryColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-14, -10, 28, 16, 4);
      ctx.fill();
      ctx.stroke();
    } else if (wing.motif === 'holo_wing') {
      ctx.strokeStyle = wing.primaryColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -4, 21, 0.2, Math.PI * 2 - 0.2);
      ctx.stroke();
      ctx.strokeStyle = wing.secondaryColor;
      ctx.beginPath();
      ctx.moveTo(-24, -12);
      ctx.lineTo(-10, -2);
      ctx.lineTo(-22, 6);
      ctx.moveTo(24, -12);
      ctx.lineTo(10, -2);
      ctx.lineTo(22, 6);
      ctx.stroke();
    } else {
      // Feathered / Bat / Butterfly / Peacock wings
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.rotate(flap);
        ctx.fillStyle = wing.primaryColor;
        ctx.strokeStyle = wing.secondaryColor;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (wing.motif === 'bat_wing') {
          ctx.moveTo(6, -6);
          ctx.lineTo(28, -20);
          ctx.lineTo(24, -4);
          ctx.lineTo(27, 4);
          ctx.lineTo(10, 5);
        } else if (wing.motif === 'butterfly_wing') {
          ctx.ellipse(17, -10, 12, 8, -0.35, 0, Math.PI * 2);
          ctx.ellipse(15, 2, 9, 6, 0.35, 0, Math.PI * 2);
        } else {
          // angel_wing / peacock_wing
          ctx.moveTo(6, -5);
          ctx.quadraticCurveTo(26, -24, 28, -8);
          ctx.quadraticCurveTo(24, 4, 9, 7);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // 5. Body / Costume
  const bodyColor = costume ? costume.primaryColor : job.cloakColor;
  const trimColor = costume ? costume.secondaryColor : job.accentColor;

  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (p.fashion.gender === 'f' || costume?.motif === 'kimono') {
    // Slightly flared tunic/robe silhouette
    ctx.moveTo(-11, charY - 10);
    ctx.lineTo(11, charY - 10);
    ctx.lineTo(14, charY + 14);
    ctx.lineTo(-14, charY + 14);
    ctx.closePath();
  } else {
    ctx.roundRect(-12, charY - 10, 24, 24, 6);
  }
  ctx.fill();
  ctx.stroke();

  // Costume motif / T2 trim
  ctx.fillStyle = trimColor;
  ctx.fillRect(-10, charY - 4, 20, 5);
  if (costume?.motif === 'royal_thai') {
    // Golden shoulder sabai sash
    ctx.beginPath();
    ctx.moveTo(-11, charY - 9);
    ctx.lineTo(10, charY + 11);
    ctx.lineTo(6, charY + 13);
    ctx.lineTo(-12, charY - 4);
    ctx.closePath();
    ctx.fill();
  } else if (job.tier === 'T2') {
    // T2 golden shoulder pauldrons
    ctx.fillRect(-14, charY - 11, 5, 6);
    ctx.fillRect(9, charY - 11, 5, 6);
  }

  // 6. Head (Race skin tone: Human warm peach vs Asura pale-violet/jade mystical tint)
  ctx.fillStyle = p.race === 'asura' ? '#e2d4f0' : '#f5cfa0';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, charY - 18, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Asura clan small horns (unless wearing full cap)
  if (p.race === 'asura' && (!helmet || helmet.motif === 'halo' || helmet.motif === 'headband')) {
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(-8, charY - 25);
    ctx.lineTo(-12, charY - 33);
    ctx.lineTo(-4, charY - 27);
    ctx.moveTo(8, charY - 25);
    ctx.lineTo(12, charY - 33);
    ctx.lineTo(4, charY - 27);
    ctx.fill();
  }

  // 7. Hair (Gender + Style + Hair Color)
  const hairVariant = p.fashion.hairStyle % 5;
  ctx.fillStyle = p.fashion.hairColor || '#1f2430';
  ctx.beginPath();
  ctx.arc(0, charY - 20, 10.8, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();
  if (p.fashion.gender === 'f') {
    // Side locks / long hair
    ctx.fillRect(-11.5, charY - 20, 4, 15);
    ctx.fillRect(7.5, charY - 20, 4, 15);
    if (hairVariant >= 3) {
      // Twin-tails flare
      ctx.beginPath();
      ctx.ellipse(-13, charY - 14, 3.5, 8, 0.3, 0, Math.PI * 2);
      ctx.ellipse(13, charY - 14, 3.5, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (hairVariant === 1 || hairVariant === 3) {
    // Spiky anime hair crest
    ctx.beginPath();
    ctx.moveTo(-7, charY - 27);
    ctx.lineTo(-2, charY - 35);
    ctx.lineTo(2, charY - 28);
    ctx.lineTo(6, charY - 34);
    ctx.lineTo(9, charY - 26);
    ctx.fill();
  }

  // Eyes facing direction
  const eyeOffX = Math.max(-3, Math.min(3, (p.dirX || 0) * 3));
  ctx.fillStyle = p.race === 'asura' ? '#be123c' : '#1e293b';
  ctx.beginPath();
  ctx.arc(-3.5 + eyeOffX, charY - 17, 1.6, 0, Math.PI * 2);
  ctx.arc(3.5 + eyeOffX, charY - 17, 1.6, 0, Math.PI * 2);
  ctx.fill();

  // 8. Mask / Face Accessory
  if (mask) {
    if (mask.motif === 'glasses') {
      ctx.fillStyle = mask.primaryColor;
      ctx.fillRect(-8 + eyeOffX, charY - 19.5, 6.5, 4);
      ctx.fillRect(1.5 + eyeOffX, charY - 19.5, 6.5, 4);
      ctx.fillRect(-1.5 + eyeOffX, charY - 18.5, 3, 1.2);
    } else if (mask.motif === 'rose') {
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(2, charY - 12);
      ctx.lineTo(10, charY - 9);
      ctx.stroke();
      ctx.fillStyle = mask.primaryColor;
      ctx.beginPath();
      ctx.arc(10.5, charY - 9, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (mask.motif === 'oni_mask') {
      ctx.fillStyle = mask.primaryColor;
      ctx.beginPath();
      ctx.roundRect(-8, charY - 16, 16, 8, 3);
      ctx.fill();
      ctx.fillStyle = mask.secondaryColor;
      ctx.fillRect(-5, charY - 13, 2, 3);
      ctx.fillRect(3, charY - 13, 2, 3);
    } else {
      // blindfold / ear_wing
      ctx.fillStyle = mask.primaryColor;
      ctx.fillRect(-9, charY - 19, 18, 3.5);
    }
  }

  // 9. Helmet / Headgear (or Class Tier Emblem)
  if (helmet) {
    ctx.fillStyle = helmet.primaryColor;
    ctx.strokeStyle = helmet.secondaryColor;
    ctx.lineWidth = 1.6;
    if (helmet.motif === 'halo') {
      ctx.strokeStyle = helmet.primaryColor === '#1f2430' ? '#fde047' : helmet.primaryColor;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, charY - 33, 10, 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (helmet.motif === 'bunny') {
      ctx.beginPath();
      ctx.ellipse(-5, charY - 34, 3.2, 9, -0.15, 0, Math.PI * 2);
      ctx.ellipse(5, charY - 34, 3.2, 9, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (helmet.motif === 'animal_ears') {
      ctx.beginPath();
      ctx.moveTo(-10, charY - 24);
      ctx.lineTo(-7, charY - 34);
      ctx.lineTo(-2, charY - 26);
      ctx.moveTo(10, charY - 24);
      ctx.lineTo(7, charY - 34);
      ctx.lineTo(2, charY - 26);
      ctx.fill();
      ctx.stroke();
    } else if (helmet.motif === 'crown') {
      ctx.beginPath();
      ctx.moveTo(-9, charY - 25);
      ctx.lineTo(-8, charY - 34);
      ctx.lineTo(-3, charY - 29);
      ctx.lineTo(0, charY - 37);
      ctx.lineTo(3, charY - 29);
      ctx.lineTo(8, charY - 34);
      ctx.lineTo(9, charY - 25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (helmet.motif === 'headband') {
      ctx.fillRect(-10.5, charY - 25, 21, 4.5);
    } else {
      // Wizard/hat/cap dome
      ctx.beginPath();
      ctx.moveTo(-13, charY - 24);
      ctx.lineTo(0, charY - 39);
      ctx.lineTo(13, charY - 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Subtle job headwear indicator when no helmet equipped
    ctx.fillStyle = job.accentColor;
    if (job.isMagicBasic) {
      ctx.beginPath();
      ctx.moveTo(-12, charY - 24);
      ctx.lineTo(0, charY - 38);
      ctx.lineTo(12, charY - 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (job.tier === 'T2') {
      // T2 circlet gem
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, charY - 27, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 10. Weapon + Swing animation + +N Debium color aura
  const wPlus = p.weaponPlus ?? 0;
  const lastSwing = p.lastSwingAt ?? 0;
  const swingProgress = Math.min(1, (p.nowEpoch - lastSwing) / 220);
  const swingAngle = swingProgress < 1 ? Math.sin(swingProgress * Math.PI) * 1.15 : 0;
  const facingAngle = Math.atan2(p.dirY || 1, p.dirX || 0);
  const wLen = job.attackRange >= 200 ? 18 : 23;
  const handX = Math.cos(facingAngle) * 7 - Math.sin(facingAngle) * 11;
  const handY = charY - 2 + Math.sin(facingAngle) * 3 + Math.cos(facingAngle) * 4;
  const idleTilt = swingProgress >= 1 && Math.abs(p.dirX) < 0.25 && p.dirY > 0 ? -0.38 : 0;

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

  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(facingAngle + idleTilt + swingAngle);
  if (wPlus >= 1) {
    ctx.strokeStyle =
      debiumAura ??
      (wPlus >= 14
        ? 'rgba(244,63,94,0.7)'
        : wPlus >= 10
          ? 'rgba(168,85,247,0.6)'
          : wPlus >= 6
            ? 'rgba(249,115,22,0.55)'
            : wPlus >= 4
              ? 'rgba(251,191,36,0.45)'
              : 'rgba(56,189,248,0.45)');
    ctx.lineWidth = wPlus >= 12 ? 10 : 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(wLen, 0);
    ctx.stroke();

    if (wPlus >= 7 || p.weaponColor === 'rainbow') {
      const sparkOffset = ((p.nowPerf * 0.03) % wLen);
      ctx.fillStyle = debiumBlade ?? '#fde047';
      ctx.beginPath();
      ctx.arc(sparkOffset, -3, 1.8, 0, Math.PI * 2);
      ctx.arc(wLen - sparkOffset * 0.6, 3, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle =
    (wPlus >= 1 ? debiumBlade : null) ??
    (wPlus >= 14
      ? '#fda4af'
      : wPlus >= 10
        ? '#e9d5ff'
        : wPlus >= 4
          ? '#fde047'
          : job.isMagicBasic
            ? job.accentColor
            : '#e2e8f0');
  ctx.lineWidth = job.isMagicBasic ? 3 : 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(wLen, 0);
  ctx.stroke();
  if (job.isMagicBasic) {
    ctx.fillStyle = (wPlus >= 1 && debiumBlade) ? debiumBlade : job.accentColor;
    ctx.beginPath();
    ctx.arc(wLen, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // End rider layer
  ctx.restore();

  // 11. Mount Foreground Overlay (head/cockpit/wings overlapping rider)
  if (mountFrame?.overlayRec && mountFrame.overlayImg) {
    const ov = mountFrame.overlayRec;
    ctx.save();
    ctx.translate(0, mountGroundY + synthBobY);
    if (mountFrame.mirror) ctx.scale(-1, 1);
    if (synthRot !== 0) ctx.rotate(synthRot);
    ctx.scale(mountScale * synthSX, mountScale * synthSY);
    ctx.drawImage(
      mountFrame.overlayImg,
      ov.x,
      ov.y,
      ov.w,
      ov.h,
      ov.ox - mountFrame.refx,
      ov.oy - mountFrame.refy,
      ov.w,
      ov.h,
    );
    ctx.restore();
  }

  ctx.restore();
}
