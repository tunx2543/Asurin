import {
  resolveItemSpriteRect,
  resolveSkillSpriteRect,
  toProxiedMapBigUrl,
  toProxiedNpcUrl,
} from '../shared/asuraAssetsCatalog';
import type { WeaponVisualKind } from '../shared/types';

const itemSheets = new Map<number, HTMLImageElement>();
let buffSheet: HTMLImageElement | null = null;
const npcImages = new Map<string, HTMLImageElement>();
const mapImages = new Map<string, HTMLImageElement>();
const shadowImages = new Map<'player' | 'medium', HTMLImageElement>();

export interface HeldWeaponSprite {
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  gripX: number;
  gripY: number;
  naturalTipAngle: number;
  reachPx: number;
  scale: number;
  isOrb: boolean;
}

interface WeaponGripSpec {
  gripX: number; // normalized [0..1] on trimmed sprite width
  gripY: number; // normalized [0..1] on trimmed sprite height
  tipAngleRad: number; // canvas-space angle from grip toward tip/muzzle/cast-head
  scale?: number;
  isOrb?: boolean;
}

// Pixel-verified grip & tip angles on drop-shadow-cleaned small_0.png weapon icons
const WEAPON_GRIP_CALIBRATION: Record<number, WeaponGripSpec> = {
  // Swords & Blades
  42000: { gripX: 0.22, gripY: 0.78, tipAngleRad: -Math.PI / 4, scale: 0.96 },
  42001: { gripX: 0.22, gripY: 0.78, tipAngleRad: -Math.PI / 4, scale: 0.96 },
  42002: { gripX: 0.22, gripY: 0.78, tipAngleRad: -Math.PI / 4, scale: 0.96 },
  42003: { gripX: 0.15, gripY: 0.38, tipAngleRad: -0.08, scale: 0.96 }, // ดาบเหล็กปลายแหลม (curved falchion)
  42008: { gripX: 0.26, gripY: 0.78, tipAngleRad: -0.92, scale: 0.98 }, // ดาบโค้งพิเศษ / แห่งเขี้ยวทมิฬ
  50101: { gripX: 0.22, gripY: 0.78, tipAngleRad: -Math.PI / 4, scale: 0.95 },
  50102: { gripX: 0.22, gripY: 0.78, tipAngleRad: -Math.PI / 4, scale: 0.98 },
  50149: { gripX: 0.22, gripY: 0.78, tipAngleRad: -Math.PI / 4, scale: 1.04 }, // กระบี่มังกรคลั่ง
  50700: { gripX: 0.24, gripY: 0.76, tipAngleRad: -Math.PI / 4, scale: 1.08 }, // ดาบราชันย์เขี้ยวอัคคี
  // Knuckles & Daggers
  43706: { gripX: 0.58, gripY: 0.65, tipAngleRad: -2.25, scale: 0.72 }, // สนับมือลงอาคม
  50404: { gripX: 0.22, gripY: 0.78, tipAngleRad: -Math.PI / 4, scale: 0.80 },
  50413: { gripX: 0.26, gripY: 0.80, tipAngleRad: -0.82, scale: 0.80 }, // มีดสั้นพยัคฆ์คำราม
  // Staffs, Maces, Orbs
  42100: { gripX: 0.36, gripY: 0.66, tipAngleRad: -Math.PI / 4, scale: 0.95 }, // คทาสำหรับฝึก / คทาแสงแห่งลูซิส
  50618: { gripX: 0.58, gripY: 0.58, tipAngleRad: -2.356, scale: 1.00 }, // ไม้เท้าหัววุ้น / แห่งแคสเตอร์
  50631: { gripX: 0.42, gripY: 0.58, tipAngleRad: -Math.PI / 4, scale: 1.02 }, // ไม้เท้าประกายแห่งเพลิง
  50673: { gripX: 0.50, gripY: 0.50, tipAngleRad: 0, scale: 0.68, isOrb: true }, // ลูกแก้วไสยเวท
  50737: { gripX: 0.62, gripY: 0.62, tipAngleRad: -2.356, scale: 1.00 }, // คฑาสุดขั้วจอมเวทมนตร์
  // Spears
  50336: { gripX: 0.32, gripY: 0.68, tipAngleRad: -Math.PI / 4, scale: 1.12 }, // หอกทลายสวรรค์
  // Bows & Guns
  50505: { gripX: 0.14, gripY: 0.50, tipAngleRad: -2.65, scale: 0.94 }, // ธนูฝึกหัดชั้น 1
  50507: { gripX: 0.32, gripY: 0.48, tipAngleRad: -2.65, scale: 0.95 }, // คันศรล่องนภา
  50573: { gripX: 0.48, gripY: 0.52, tipAngleRad: Math.PI, scale: 0.95 }, // คันศรผู้พิชิต
  50901: { gripX: 0.34, gripY: 0.62, tipAngleRad: -0.72, scale: 0.96 }, // ปืนไรเฟิลจู่โจม
  50933: { gripX: 0.34, gripY: 0.62, tipAngleRad: -0.18, scale: 0.88 }, // ปืนพกทลายมิติ
};

const heldWeaponCache = new Map<string, HeldWeaponSprite>();

function isPedestalCandidateId(wikiId: number | null | undefined): boolean {
  if (!wikiId) return false;
  return (wikiId >= 60500 && wikiId <= 60549) || wikiId === 50800 || wikiId === 50900;
}

function analyzeGenericWeaponGeometry(
  data: Uint8ClampedArray,
  cw: number,
  ch: number,
  weaponKind: WeaponVisualKind,
): { gripX: number; gripY: number; tipAngleRad: number; scale: number; isOrb: boolean } {
  if (weaponKind === 'orb') {
    return { gripX: cw * 0.5, gripY: ch * 0.5, tipAngleRad: 0, scale: 0.76, isOrb: true };
  }

  let count = 0;
  let sumX = 0;
  let sumY = 0;
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      if (data[(y * cw + x) * 4 + 3] >= 185) {
        count += 1;
        sumX += x;
        sumY += y;
      }
    }
  }
  if (count === 0) {
    return { gripX: cw * 0.25, gripY: ch * 0.75, tipAngleRad: -Math.PI / 4, scale: 0.95, isOrb: false };
  }

  const mx = sumX / count;
  const my = sumY / count;
  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      if (data[(y * cw + x) * 4 + 3] >= 185) {
        const dx = x - mx;
        const dy = y - my;
        cxx += dx * dx;
        cyy += dy * dy;
        cxy += dx * dy;
      }
    }
  }

  let axisAngle = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
  let ux = Math.cos(axisAngle);
  let uy = Math.sin(axisAngle);
  // Convention: initial axis tends toward upper half (tip/head usually sits higher than hilt/butt)
  if (uy > 0.15 || (Math.abs(uy) <= 0.15 && ux < 0)) {
    ux = -ux;
    uy = -uy;
    axisAngle = Math.atan2(uy, ux);
  }

  let minProj = Infinity;
  let maxProj = -Infinity;
  const pxList: Array<{ x: number; y: number; t: number }> = [];
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      if (data[(y * cw + x) * 4 + 3] >= 185) {
        const t = (x - mx) * ux + (y - my) * uy;
        if (t < minProj) minProj = t;
        if (t > maxProj) maxProj = t;
        pxList.push({ x, y, t });
      }
    }
  }
  const span = Math.max(1, maxProj - minProj);

  if (weaponKind === 'bow') {
    // Bow stave sits on one side of centroid perpendicular to stave endpoints; shoots away from string chord
    const nx = -uy;
    const ny = ux;
    let avgPerp = 0;
    let minPerp = Infinity;
    let maxPerp = -Infinity;
    for (const pt of pxList) {
      const p = (pt.x - mx) * nx + (pt.y - my) * ny;
      avgPerp += p;
      if (p < minPerp) minPerp = p;
      if (p > maxPerp) maxPerp = p;
    }
    avgPerp /= pxList.length;
    // Center of curved bow is usually shifted toward stave belly vs string; shoot outward away from the flatter side
    const bellySign = Math.abs(maxPerp - avgPerp) > Math.abs(avgPerp - minPerp) ? -1 : 1;
    const shootAngle = Math.atan2(ny * bellySign, nx * bellySign);
    const staveOffset = (bellySign > 0 ? maxPerp : minPerp) * 0.55;
    return {
      gripX: Math.max(2, Math.min(cw - 2, mx + nx * staveOffset)),
      gripY: Math.max(2, Math.min(ch - 2, my + ny * staveOffset)),
      tipAngleRad: shootAngle,
      scale: 0.94,
      isOrb: false,
    };
  }

  if (weaponKind === 'knuckle') {
    return {
      gripX: cw * 0.55,
      gripY: ch * 0.60,
      tipAngleRad: -Math.PI * 0.72,
      scale: 0.76,
      isOrb: false,
    };
  }

  // Compare pixel density in top/positive end vs bottom/negative end
  let countNeg = 0;
  let countPos = 0;
  for (const pt of pxList) {
    const f = (pt.t - minProj) / span;
    if (f < 0.28) countNeg += 1;
    else if (f > 0.72) countPos += 1;
  }

  // For staffs, maces, axes, spears: ornate head/blade is at top (maxProj), butt is at bottom (minProj)
  // Unless somehow inverted (only when butt pixel mass > 2.2x head pixel mass)
  let tipAtPos = true;
  if (weaponKind === 'staff' || weaponKind === 'mace' || weaponKind === 'axe' || weaponKind === 'spear') {
    tipAtPos = countPos >= countNeg * 0.55;
  } else {
    // For swords/daggers/guns: usually blade/muzzle extends toward upper end; flip only if extreme tip at top is wider than bottom
    let extremeNeg = 0;
    let extremePos = 0;
    for (const pt of pxList) {
      const f = (pt.t - minProj) / span;
      if (f < 0.12) extremeNeg += 1;
      else if (f > 0.88) extremePos += 1;
    }
    if (extremePos > extremeNeg * 2.2 && countPos > countNeg * 1.4 && uy > -0.25) {
      tipAtPos = false;
    }
  }

  const tipAngleRad = tipAtPos ? axisAngle : Math.atan2(-uy, -ux);
  const buttT = tipAtPos ? minProj : maxProj;
  const dirStep = tipAtPos ? 1 : -1;
  const gripFrac =
    weaponKind === 'spear' || weaponKind === 'staff' || weaponKind === 'mace'
      ? 0.36
      : weaponKind === 'gun'
        ? 0.30
        : 0.20;
  const gripT = buttT + dirStep * span * gripFrac;
  const gripX = Math.max(1, Math.min(cw - 1, mx + ux * gripT));
  const gripY = Math.max(1, Math.min(ch - 1, my + uy * gripT));
  const scale =
    weaponKind === 'spear'
      ? 1.1
      : weaponKind === 'greatsword' || weaponKind === 'axe'
        ? 1.05
        : weaponKind === 'dagger'
          ? 0.84
          : weaponKind === 'gun'
            ? 0.9
            : 0.96;

  return { gripX, gripY, tipAngleRad, scale, isOrb: false };
}

export function getHeldWeaponSprite(
  itemId: string | undefined | null,
  wikiId: number | undefined | null,
  weaponKind: WeaponVisualKind,
): HeldWeaponSprite | null {
  if (!itemId && wikiId == null) return null;
  const rect = resolveItemSpriteRect(itemId, wikiId);
  if (!rect) return null;
  const [atlasIdx, sx, sy, sw, sh] = rect;
  const sheet = getItemAtlasImage(atlasIdx);
  if (!sheet.complete || sheet.naturalWidth === 0) return null;

  let resolvedWikiId = typeof wikiId === 'number' && Number.isFinite(wikiId) ? wikiId : undefined;
  if (resolvedWikiId == null && typeof itemId === 'string' && itemId.startsWith('wiki_')) {
    const n = Number(itemId.slice(5).split('|')[0]);
    if (Number.isFinite(n)) resolvedWikiId = n;
  }

  const cacheKey = `${atlasIdx}:${sx},${sy},${sw},${sh}:${resolvedWikiId ?? 0}:${weaponKind}`;
  const cached = heldWeaponCache.get(cacheKey);
  if (cached) return cached;

  const tmp = document.createElement('canvas');
  tmp.width = sw;
  tmp.height = sh;
  const tctx = tmp.getContext('2d');
  if (!tctx) return null;
  tctx.drawImage(sheet, sx, sy, sw, sh, 0, 0, sw, sh);

  const imgData = tctx.getImageData(0, 0, sw, sh);
  const px = imgData.data;

  // Strip drop shadow (alpha < 185); if item happens to be translucent crystal, keep >= 90
  let solidCount = 0;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] >= 185) solidCount += 1;
  }
  const alphaThreshold = solidCount >= 6 ? 185 : 90;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] < alphaThreshold) {
      px[i + 3] = 0;
    }
  }

  // Strip grey oval pedestal on pedestal-style wiki_605xx / 50800 / 50900 icons when drawing in hand
  if (isPedestalCandidateId(resolvedWikiId) && sh >= 12) {
    for (let y = sh - 1; y >= sh - 5; y -= 1) {
      let rowGrey = 0;
      let rowOpaque = 0;
      for (let x = 0; x < sw; x += 1) {
        const idx = (y * sw + x) * 4;
        if (px[idx + 3] > 0) {
          rowOpaque += 1;
          const maxC = Math.max(px[idx], px[idx + 1], px[idx + 2]);
          const minC = Math.min(px[idx], px[idx + 1], px[idx + 2]);
          if (maxC - minC <= 26) rowGrey += 1;
        }
      }
      if (rowOpaque >= Math.max(9, sw * 0.42) && rowGrey >= rowOpaque * 0.72) {
        for (let x = 0; x < sw; x += 1) {
          px[(y * sw + x) * 4 + 3] = 0;
        }
      }
    }
  }

  tctx.putImageData(imgData, 0, 0);

  let minX = sw;
  let maxX = -1;
  let minY = sh;
  let maxY = -1;
  for (let y = 0; y < sh; y += 1) {
    for (let x = 0; x < sw; x += 1) {
      if (px[(y * sw + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const trimmed = document.createElement('canvas');
  trimmed.width = cw;
  trimmed.height = ch;
  const cctx = trimmed.getContext('2d');
  if (!cctx) return null;
  cctx.drawImage(tmp, minX, minY, cw, ch, 0, 0, cw, ch);

  const trimmedData = cctx.getImageData(0, 0, cw, ch).data;
  const calib = resolvedWikiId ? WEAPON_GRIP_CALIBRATION[resolvedWikiId] : undefined;

  let gripX: number;
  let gripY: number;
  let naturalTipAngle: number;
  let scale: number;
  let isOrb: boolean;

  if (calib) {
    gripX = calib.gripX * cw;
    gripY = calib.gripY * ch;
    naturalTipAngle = calib.tipAngleRad;
    scale = calib.scale ?? 0.96;
    isOrb = Boolean(calib.isOrb);
  } else {
    const geom = analyzeGenericWeaponGeometry(trimmedData, cw, ch, weaponKind);
    gripX = geom.gripX;
    gripY = geom.gripY;
    naturalTipAngle = geom.tipAngleRad;
    scale = geom.scale;
    isOrb = geom.isOrb;
  }

  let reachPx = 12;
  const tipDirX = Math.cos(naturalTipAngle);
  const tipDirY = Math.sin(naturalTipAngle);
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      if (trimmedData[(y * cw + x) * 4 + 3] > 0) {
        const proj = (x - gripX) * tipDirX + (y - gripY) * tipDirY;
        if (proj > reachPx) reachPx = proj;
      }
    }
  }

  const entry: HeldWeaponSprite = {
    canvas: trimmed,
    width: cw,
    height: ch,
    gripX,
    gripY,
    naturalTipAngle,
    reachPx: reachPx * scale,
    scale,
    isOrb,
  };
  if (heldWeaponCache.size >= 400) {
    heldWeaponCache.clear();
  }
  heldWeaponCache.set(cacheKey, entry);
  return entry;
}

export function getItemAtlasImage(atlasIdx = 0): HTMLImageElement {
  const existing = itemSheets.get(atlasIdx);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = `/api/asura-dress/item-sheet/small_${atlasIdx}.png`;
  itemSheets.set(atlasIdx, img);
  return img;
}

export function getBuffAtlasImage(): HTMLImageElement {
  if (buffSheet) return buffSheet;
  const img = new Image();
  img.decoding = 'async';
  img.src = '/api/asura-dress/buff-sheet/buff_0.png';
  buffSheet = img;
  return img;
}

export function getShadowSpriteImage(kind: 'player' | 'medium'): HTMLImageElement {
  const existing = shadowImages.get(kind);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = `/api/asura-dress/shadow/${kind}.png`;
  shadowImages.set(kind, img);
  return img;
}

export function getNpcSpriteImage(url?: string): HTMLImageElement | null {
  const proxied = toProxiedNpcUrl(url);
  if (!proxied) return null;
  const existing = npcImages.get(proxied);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = proxied;
  npcImages.set(proxied, img);
  return img;
}

export const PORTAL_SHEET_META = {
  src: '/assets/portal_spritesheet.png',
  cols: 6,
  rows: 4,
  totalFrames: 24,
  cellW: 128,
  cellH: 104,
  fps: 18,
} as const;

let portalSpritesheetImg: HTMLImageElement | null = null;

export function getPortalSpritesheetImage(): HTMLImageElement {
  if (!portalSpritesheetImg) {
    portalSpritesheetImg = new Image();
    portalSpritesheetImg.decoding = 'async';
    portalSpritesheetImg.src = PORTAL_SHEET_META.src;
  }
  return portalSpritesheetImg;
}

export function getMapBigSpriteImage(mapId: string): HTMLImageElement {
  const existing = mapImages.get(mapId);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = toProxiedMapBigUrl(mapId);
  mapImages.set(mapId, img);
  return img;
}

export function drawAsuraItemOnCanvas(
  ctx: CanvasRenderingContext2D,
  itemId: string | number | null | undefined,
  wikiId: number | null | undefined,
  centerX: number,
  centerY: number,
  boxSize = 28,
): boolean {
  const rect = resolveItemSpriteRect(itemId, wikiId);
  if (!rect) return false;
  const [atlasIdx, x, y, w, h, ox, oy] = rect;
  const sheet = getItemAtlasImage(atlasIdx);
  if (!sheet.complete || sheet.naturalWidth === 0) return false;

  const scale = boxSize / 32;
  const left = centerX - boxSize / 2 + ox * scale;
  const top = centerY - boxSize / 2 + oy * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, x, y, w, h, left, top, w * scale, h * scale);
  ctx.restore();
  return true;
}

export function drawAsuraSkillOnCanvas(
  ctx: CanvasRenderingContext2D,
  skillId: string,
  centerX: number,
  centerY: number,
  size = 28,
): boolean {
  const rect = resolveSkillSpriteRect(skillId);
  if (!rect) return false;
  const [x, y, w, h] = rect;
  const sheet = getBuffAtlasImage();
  if (!sheet.complete || sheet.naturalWidth === 0) return false;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, x, y, w, h, centerX - size / 2, centerY - size / 2, size, size);
  ctx.restore();
  return true;
}
