import { getFashionItem } from '../shared/fashionData';
import { JOBS } from '../shared/gameData';
import type { FashionLoadout, JobId, RaceId } from '../shared/types';

export interface CharacterSpriteParams {
  x: number;
  y: number;
  scale?: number;
  bob?: number;
  dirX: number;
  dirY: number;
  race: RaceId;
  classId: JobId;
  fashion: FashionLoadout;
  weaponPlus?: number;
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

  const rideLift = mount ? 8 : 0;
  const charY = -bob - rideLift;

  ctx.save();
  ctx.translate(p.x, p.y);
  if (scale !== 1) ctx.scale(scale, scale);

  // 1. Ground Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 16, mount ? 22 : 15, mount ? 8 : 6, 0, 0, Math.PI * 2);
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

  // 3. Fashion Mount (behind rider)
  if (mount) {
    const bounce = Math.sin(p.nowPerf * 0.008) * 1.5;
    ctx.save();
    ctx.translate(0, 8 + bounce);
    ctx.fillStyle = mount.primaryColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    if (mount.motif === 'mech_mount') {
      ctx.beginPath();
      ctx.roundRect(-19, -4, 38, 15, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = mount.secondaryColor;
      ctx.beginPath();
      ctx.arc(-11, 9, 5, 0, Math.PI * 2);
      ctx.arc(11, 9, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Beast / Dragon mount
      ctx.beginPath();
      ctx.ellipse(0, 2, 20, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Mount head facing dirX
      const faceSign = (p.dirX || 1) >= 0 ? 1 : -1;
      ctx.fillStyle = mount.secondaryColor;
      ctx.beginPath();
      ctx.arc(faceSign * 16, -4, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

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

  // 10. Weapon + Swing animation + +N aura
  const wPlus = p.weaponPlus ?? 0;
  const lastSwing = p.lastSwingAt ?? 0;
  const swingProgress = Math.min(1, (p.nowEpoch - lastSwing) / 220);
  const swingAngle = swingProgress < 1 ? Math.sin(swingProgress * Math.PI) * 1.15 : 0;
  const facingAngle = Math.atan2(p.dirY || 1, p.dirX || 0);
  const wLen = job.attackRange >= 200 ? 18 : 23;
  const handX = Math.cos(facingAngle) * 7 - Math.sin(facingAngle) * 11;
  const handY = charY - 2 + Math.sin(facingAngle) * 3 + Math.cos(facingAngle) * 4;
  const idleTilt = swingProgress >= 1 && Math.abs(p.dirX) < 0.25 && p.dirY > 0 ? -0.38 : 0;

  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(facingAngle + idleTilt + swingAngle);
  if (wPlus >= 1) {
    ctx.strokeStyle =
      wPlus >= 14
        ? 'rgba(244,63,94,0.7)'
        : wPlus >= 10
          ? 'rgba(168,85,247,0.6)'
          : wPlus >= 6
            ? 'rgba(249,115,22,0.55)'
            : wPlus >= 4
              ? 'rgba(251,191,36,0.45)'
              : 'rgba(56,189,248,0.45)';
    ctx.lineWidth = wPlus >= 12 ? 10 : 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(wLen, 0);
    ctx.stroke();
  }
  ctx.strokeStyle =
    wPlus >= 14
      ? '#fda4af'
      : wPlus >= 10
        ? '#e9d5ff'
        : wPlus >= 4
          ? '#fde047'
          : job.isMagicBasic
            ? job.accentColor
            : '#e2e8f0';
  ctx.lineWidth = job.isMagicBasic ? 3 : 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(wLen, 0);
  ctx.stroke();
  if (job.isMagicBasic) {
    ctx.fillStyle = job.accentColor;
    ctx.beginPath();
    ctx.arc(wLen, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  ctx.restore();
}
