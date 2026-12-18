import { ASURA_DRESS_JOBS } from '../shared/asuraAssetsCatalog';
import { C3_JOB_CONFIGS } from '../shared/class3AndSkillsData';
import { HAIR_COLORS } from '../shared/fashionData';
import type { JobId } from '../shared/types';
import {
  ASURA_ANIM_TICK_MS,
  type AtlasRec,
  type DressCoreData,
  type DressPaletteSet,
  ensureDressCore,
  getLoadedDressCore,
  isDrawnFullKey,
} from './mountSpriteEngine';

const ANGLES = ['10', '30', '50', '70', '00', '20', '40', '60'] as const;
const FALLBACK_ANGLES = ['50', '00', '30', '70', '10', '40', '20', '60'] as const;
const RIDE_SNAP = [0, 1, 2, 3, 3, 0, 2, 3] as const;
const DIR_LOOKUP = [3, 4, 0, 7, 6, 5, 2, 6, 1] as const;

const TIE_STAND: Record<string, number> = { body: 1, hair: 2, mask: 3, wing: 5, helmet: 6 };
const TIE_RIDE: Record<string, number> = { body: 1, hair: 2, mask: 3, helmet: 4, wing: 6 };

export type DressKind = 'body' | 'hair' | 'helmet' | 'mask' | 'wing' | 'ride';

export interface AtlasRecWithAnchor extends AtlasRec {
  anchors?: Array<[number, number]>;
  back?: string;
  layer?: number;
}

interface AnimTrack {
  frames?: number;
  dirs?: number;
  anim?: number[];
}

interface PartAnimTable {
  stand?: AnimTrack;
  walk?: AnimTrack;
  sit?: AnimTrack;
  attack?: AnimTrack;
  frames?: number;
  anim?: number[];
}

interface LoadedPart {
  recs: Record<string, AtlasRecWithAnchor>;
  anim?: PartAnimTable;
}

interface RawPixels {
  w: number;
  h: number;
  data: Uint8ClampedArray;
}

export interface DrawLayerItem {
  kind: DressKind | 'ride_over';
  rec: AtlasRecWithAnchor;
  img: CanvasImageSource;
  whole: boolean;
  sx: number;
  sy: number;
  mirror: boolean;
  layer: number;
  tie: number;
}

export interface CharacterRenderPlan {
  draws: DrawLayerItem[];
  mounted: boolean;
  isReadyPose: boolean;
  viewShiftX: number;
  viewShiftY: number;
}

const partCache = new Map<string, LoadedPart>();
const partInflight = new Map<string, Promise<LoadedPart | null>>();
const imgCache = new Map<string, HTMLImageElement>();
const pxCache = new Map<string, RawPixels>();
const pxInflight = new Map<string, Promise<RawPixels | null>>();
const tintCanvasCache = new Map<string, HTMLCanvasElement>();

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function encodePartUrl(kind: DressKind, name: string): string {
  const safeName = name.replace(/\//g, '__');
  return `/api/asura-dress/atlas/${kind}/${encodeURIComponent(safeName)}`;
}

function loadSheetImg(url: string): HTMLImageElement {
  const existing = imgCache.get(url);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  imgCache.set(url, img);
  return img;
}

function unfilterPng(raw: Uint8Array, w: number, h: number): Uint8ClampedArray {
  const row = w * 4;
  const out = new Uint8ClampedArray(row * h);
  let p = 0;
  if (raw.length !== (row + 1) * h) {
    throw new Error('Invalid PNG pixel length');
  }
  for (let y = 0; y < h; y += 1) {
    const type = raw[p++];
    const o = y * row;
    for (let i = 0; i < row; i += 1) {
      const a = i > 3 ? out[o + i - 4] : 0;
      const b = y ? out[o + i - row] : 0;
      const c = i > 3 && y ? out[o + i - row - 4] : 0;
      let add = 0;
      if (type === 1) add = a;
      else if (type === 2) add = b;
      else if (type === 3) add = (a + b) >> 1;
      else if (type === 4) {
        const pa = Math.abs(b - c);
        const pb = Math.abs(a - c);
        const pc = Math.abs(a + b - 2 * c);
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[o + i] = (raw[p++] + add) & 255;
    }
  }
  return out;
}

async function decodePngPixels(url: string): Promise<RawPixels | null> {
  try {
    if (typeof DecompressionStream !== 'undefined') {
      const res = await fetch(url);
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      const v = new DataView(buf);
      if (v.getUint32(0) === 0x89504e47 && v.getUint32(24) === 0x08060000 && v.getUint8(28) === 0) {
        const w = v.getUint32(16);
        const h = v.getUint32(20);
        const idat: Uint8Array[] = [];
        for (let at = 8; at + 8 <= buf.byteLength; at += 12 + v.getUint32(at)) {
          if (v.getUint32(at + 4) === 0x49444154) {
            idat.push(new Uint8Array(buf, at + 8, v.getUint32(at)));
          }
        }
        const z = new Blob(idat as BlobPart[]).stream().pipeThrough(new DecompressionStream('deflate'));
        const raw = await new Response(z).arrayBuffer();
        return { w, h, data: unfilterPng(new Uint8Array(raw), w, h) };
      }
    }
  } catch {
    // Fallback below
  }

  return new Promise((resolve) => {
    const img = loadSheetImg(url);
    const finish = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const cx = c.getContext('2d');
        if (!cx || c.width === 0 || c.height === 0) {
          resolve(null);
          return;
        }
        cx.drawImage(img, 0, 0);
        resolve({ w: c.width, h: c.height, data: cx.getImageData(0, 0, c.width, c.height).data });
      } catch {
        resolve(null);
      }
    };
    if (img.complete && img.naturalWidth > 0) finish();
    else {
      img.addEventListener('load', finish, { once: true });
      img.addEventListener('error', () => resolve(null), { once: true });
    }
  });
}

function ensureSheetPixels(url: string): RawPixels | null {
  const existing = pxCache.get(url);
  if (existing) return existing;
  if (!pxInflight.has(url)) {
    const p = decodePngPixels(url)
      .then((px) => {
        if (px) pxCache.set(url, px);
        return px;
      })
      .finally(() => {
        pxInflight.delete(url);
      });
    pxInflight.set(url, p);
  }
  return null;
}

function getRecoloredFrameCanvas(
  px: RawPixels,
  rec: AtlasRecWithAnchor,
  from: number[],
  to: number[],
  maxShades: number,
): HTMLCanvasElement | null {
  if (rec.w <= 0 || rec.h <= 0) return null;
  const key = `${rec.sheet}|${rec.x},${rec.y}|${rec.w}x${rec.h}|${maxShades}|${to.slice(0, maxShades).join(',')}`;
  const cached = tintCanvasCache.get(key);
  if (cached) return cached;

  if (tintCanvasCache.size >= 1200) {
    tintCanvasCache.clear();
  }

  const c = document.createElement('canvas');
  c.width = rec.w;
  c.height = rec.h;
  const cx = c.getContext('2d');
  if (!cx) return null;

  const out = cx.createImageData(rec.w, rec.h);
  const d = out.data;
  const colorMap = new Map<number, number>();
  const lim = Math.min(from.length, to.length, maxShades);
  for (let i = 0; i < lim; i += 1) {
    colorMap.set(from[i], to[i]);
  }

  for (let y = 0; y < rec.h; y += 1) {
    const srcOffset = ((rec.y + y) * px.w + rec.x) * 4;
    d.set(px.data.subarray(srcOffset, srcOffset + rec.w * 4), y * rec.w * 4);
  }
  for (let j = 0; j < d.length; j += 4) {
    if (d[j + 3] === 0) continue;
    const rgb = (d[j] << 16) | (d[j + 1] << 8) | d[j + 2];
    const rep = colorMap.get(rgb);
    if (rep !== undefined) {
      d[j] = (rep >> 16) & 255;
      d[j + 1] = (rep >> 8) & 255;
      d[j + 2] = rep & 255;
    }
  }
  cx.putImageData(out, 0, 0);
  tintCanvasCache.set(key, c);
  return c;
}

function ensurePartLoaded(kind: DressKind, name: string | null | undefined, needsPixels = false): LoadedPart | null {
  if (!name) return null;
  const id = `${kind}:${name}`;
  const core = getLoadedDressCore();
  if (!core) {
    void ensureDressCore();
    return null;
  }
  if (!core.sheets[id]) return null;

  const cached = partCache.get(id);
  if (cached) {
    if (needsPixels) {
      for (const r of Object.values(cached.recs)) {
        if (!r.empty) ensureSheetPixels(r.sheet);
      }
    }
    return cached;
  }

  if (!partInflight.has(id)) {
    const ver = encodeURIComponent(core.ver || '1');
    const base = encodePartUrl(kind, name);
    const p = fetch(`${base}.json?v=${ver}`)
      .then((r) => {
        if (!r.ok) throw new Error(`${id} ${r.status}`);
        return r.json() as Promise<{ recs?: Record<string, Omit<AtlasRecWithAnchor, 'sheet' | 'empty'>>; anim?: PartAnimTable }>;
      })
      .then((raw) => {
        const recs: Record<string, AtlasRecWithAnchor> = {};
        const sheetUrls = new Set<string>();
        for (const [k, r] of Object.entries(raw.recs ?? {})) {
          const sheet = `${base}.${r.g}.png?v=${ver}`;
          const empty = !r.ox && !r.oy && r.w === r.cw && r.h === r.ch && !isDrawnFullKey(k);
          recs[k] = { ...r, sheet, empty };
          if (!empty) sheetUrls.add(sheet);
        }
        for (const u of sheetUrls) {
          loadSheetImg(u);
          if (needsPixels) ensureSheetPixels(u);
        }
        const loaded: LoadedPart = { recs, anim: raw.anim };
        partCache.set(id, loaded);
        return loaded;
      })
      .catch(() => null)
      .finally(() => {
        partInflight.delete(id);
      });
    partInflight.set(id, p);
  }
  return null;
}

function getRecEntryWithFallback(
  recs: Record<string, AtlasRecWithAnchor>,
  kind: DressKind,
  name: string,
  action: string,
  angle: string,
  frameIdx = 0,
): { rec: AtlasRecWithAnchor; angle: string } | null {
  const fSuffix = frameIdx > 0 ? `:f${frameIdx}` : '';
  const exactKey = `${kind}:${name}:${action}${angle}${fSuffix}`;
  if (recs[exactKey]) return { rec: recs[exactKey], angle };
  if (frameIdx > 0) {
    const baseExact = `${kind}:${name}:${action}${angle}`;
    if (recs[baseExact]) return { rec: recs[baseExact], angle };
  }
  for (const ang of FALLBACK_ANGLES) {
    const k = `${kind}:${name}:${action}${ang}${fSuffix}`;
    if (recs[k]) return { rec: recs[k], angle: ang };
  }
  if (frameIdx > 0) {
    for (const ang of FALLBACK_ANGLES) {
      const k = `${kind}:${name}:${action}${ang}`;
      if (recs[k]) return { rec: recs[k], angle: ang };
    }
  }
  return null;
}

function getRecWithFallback(
  recs: Record<string, AtlasRecWithAnchor>,
  kind: DressKind,
  name: string,
  action: string,
  angle: string,
  frameIdx = 0,
): AtlasRecWithAnchor | null {
  return getRecEntryWithFallback(recs, kind, name, action, angle, frameIdx)?.rec ?? null;
}

function getFrameIndex(part: LoadedPart, kind: DressKind, action: 'stand' | 'walk' | 'sit' | 'ready' | 'attack', tick: number): number {
  const a = part.anim;
  if (!a) return 0;
  const track: AnimTrack | undefined =
    action === 'walk'
      ? a.walk
      : action === 'attack'
        ? a.attack
        : kind === 'ride'
          ? action === 'sit'
            ? a.sit
            : a.stand
          : a.stand ?? (Array.isArray(a.anim) ? { frames: a.frames, anim: a.anim } : undefined);
  if (!track?.anim?.length || !track.frames) return 0;
  return track.anim[((tick % track.anim.length) + track.anim.length) % track.anim.length] ?? 0;
}

export function dirIndexFromVector8(dirX: number, dirY: number): number {
  const len = Math.hypot(dirX, dirY);
  if (len < 0.05) return 6; // Front ('40') default when stationary
  const ang = Math.atan2(dirY, dirX); // radians (-PI..PI), 0 = East, PI/2 = South
  const oct = Math.round(ang / (Math.PI / 4));
  const vecs: Record<number, [number, number]> = {
    0: [1, 0],
    1: [1, 1],
    2: [0, 1],
    3: [-1, 1],
    4: [-1, 0],
    [-4]: [-1, 0],
    [-3]: [-1, -1],
    [-2]: [0, -1],
    [-1]: [1, -1],
  };
  const [sx, sy] = vecs[oct] ?? [0, 1];
  return DIR_LOOKUP[(sy + 1) * 3 + sx + 1] ?? 6;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  if (!Number.isFinite(n)) return [31, 36, 48];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function findBestHairPalRowIndex(pal: DressPaletteSet | undefined, hairColorHex: string): number {
  if (!pal?.rows?.length) return 0;
  const matchedOption = HAIR_COLORS.find((c) => c.hex.toLowerCase() === hairColorHex.toLowerCase());
  if (matchedOption?.palName) {
    const byNameIdx = pal.rows.findIndex(
      (r) => (r.name || '').trim().toLowerCase() === matchedOption.palName.toLowerCase(),
    );
    if (byNameIdx >= 0) return byNameIdx;
  }
  const [tr, tg, tb] = hexToRgb(hairColorHex);

  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < pal.rows.length; i += 1) {
    const cols = pal.rows[i]?.colors;
    if (!cols?.length) continue;
    const sample = cols[Math.min(2, cols.length - 1)];
    const r = (sample >> 16) & 255;
    const g = (sample >> 8) & 255;
    const b = sample & 255;
    const dist = (r - tr) * (r - tr) * 0.3 + (g - tg) * (g - tg) * 0.59 + (b - tb) * (b - tb) * 0.11;
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function getSuitDyeSwap(
  core: DressCoreData,
  costumeId: number | string | null,
  isAsuraRace: boolean,
  gender: 'm' | 'f',
): { from: number[]; to: number[] } | null {
  if (!costumeId) return null;
  const entry = core.meta.item_body_pal?.[String(costumeId)];
  if (!entry) return null;
  const pos = (isAsuraRace ? 2 : 0) + (gender === 'f' ? 1 : 0);
  const pair = entry[pos];
  if (!pair || !pair[0] || !pair[1]) return null;
  const pal = core.meta.palettes?.suit?.[String(pair[0])];
  const baseRow = pal?.rows?.[0]?.colors;
  const targetRow = pal?.rows?.[pair[1]]?.colors;
  if (!baseRow?.length || !targetRow?.length) return null;
  return { from: baseRow, to: targetRow };
}

function getC3BodyDyeSwap(
  core: DressCoreData,
  classId: JobId,
  gender: 'm' | 'f',
  bodyRec: AtlasRecWithAnchor,
  dyeRow?: number,
): { from: number[]; to: number[] } | null {
  if (!dyeRow || dyeRow <= 0) return null;
  const cfg = C3_JOB_CONFIGS[classId];
  if (!cfg) return null;
  const candidates =
    gender === 'm' ? [cfg.suitPalMale, cfg.suitPalFemale] : [cfg.suitPalFemale, cfg.suitPalMale];

  const px = ensureSheetPixels(bodyRec.sheet);
  if (px && bodyRec.w > 0 && bodyRec.h > 0) {
    let bestPal: DressPaletteSet | null = null;
    let bestHits = 0;
    for (const pid of candidates) {
      const pal = core.meta.palettes?.suit?.[String(pid)];
      const baseColors = pal?.rows?.[0]?.colors;
      const targetColors = pal?.rows?.[dyeRow]?.colors;
      if (!pal || !baseColors?.length || !targetColors?.length) continue;
      const baseSet = new Set(baseColors);
      let hits = 0;
      for (let y = 0; y < bodyRec.h; y += 1) {
        const rowOff = ((bodyRec.y + y) * px.w + bodyRec.x) * 4;
        for (let x = 0; x < bodyRec.w; x += 1) {
          const idx = rowOff + x * 4;
          if (px.data[idx + 3] < 128) continue;
          const rgb = (px.data[idx] << 16) | (px.data[idx + 1] << 8) | px.data[idx + 2];
          if (baseSet.has(rgb)) hits += 1;
        }
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestPal = pal;
      }
    }
    if (bestPal && bestHits > 0) {
      const from = bestPal.rows[0]?.colors;
      const to = bestPal.rows[dyeRow]?.colors;
      if (from?.length && to?.length) return { from, to };
    }
  }

  for (const pid of candidates) {
    const pal = core.meta.palettes?.suit?.[String(pid)];
    const from = pal?.rows?.[0]?.colors;
    const to = pal?.rows?.[dyeRow]?.colors;
    if (from?.length && to?.length) return { from, to };
  }
  return null;
}

export interface BuildCharacterPlanInput {
  classId: JobId;
  gender: 'm' | 'f';
  hairStyle: number;
  hairColor: string;
  costumeId: number | string | null;
  helmetId: number | string | null;
  maskId: number | string | null;
  wingId: number | string | null;
  mountRideName: string | null;
  c3DyeRow?: number;
  dirX: number;
  dirY: number;
  isMoving: boolean;
  inCombat?: boolean;
  attackElapsedMs?: number;
  attackDurationMs?: number;
  nowPerf: number;
}

export function buildCharacterRenderPlan(input: BuildCharacterPlanInput): CharacterRenderPlan | null {
  const core = getLoadedDressCore();
  if (!core) {
    void ensureDressCore();
    return null;
  }

  const jobEntry = ASURA_DRESS_JOBS[input.classId] ?? ASURA_DRESS_JOBS.cadet;
  const jobBodyName = jobEntry[input.gender];
  const isAsuraRace = jobBodyName.startsWith('asura_job');

  const costumeVec = input.costumeId != null ? core.meta.item_body?.[String(input.costumeId)] : null;
  const fashionPos = (isAsuraRace ? 2 : 0) + (input.gender === 'f' ? 1 : 0);
  const bodyName = costumeVec?.[fashionPos] || jobBodyName;
  const suitSwap = costumeVec?.[fashionPos] ? getSuitDyeSwap(core, input.costumeId, isAsuraRace, input.gender) : null;

  const hairIndex = Math.max(0, Math.min(isAsuraRace ? 35 : 18, Math.floor(input.hairStyle || 0)));
  const hairName = `${isAsuraRace ? 'asura_hair/hair_' : 'hair_'}${input.gender}_${pad2(hairIndex)}`;

  const partSpec = (id: number | string | null): string | null => {
    if (id == null) return null;
    const full = core.meta.item_part?.[String(id)];
    if (!full) return null;
    const idx = full.indexOf(':');
    return idx >= 0 ? full.slice(idx + 1) : full;
  };

  const helmetName = partSpec(input.helmetId);
  const maskName = partSpec(input.maskId);
  const wingName = partSpec(input.wingId);

  const needsBodyPixels = Boolean(suitSwap) || Boolean(input.c3DyeRow && input.c3DyeRow > 0);
  const bodyPart = ensurePartLoaded('body', bodyName, needsBodyPixels);
  const hairPart = ensurePartLoaded('hair', hairName, true);
  const helmetPart = helmetName ? ensurePartLoaded('helmet', helmetName, false) : null;
  const maskPart = maskName ? ensurePartLoaded('mask', maskName, false) : null;
  const wingPart = wingName ? ensurePartLoaded('wing', wingName, false) : null;
  const ridePart = input.mountRideName ? ensurePartLoaded('ride', input.mountRideName, false) : null;

  if (!bodyPart) return null;

  const tick = Math.floor(input.nowPerf / ASURA_ANIM_TICK_MS);
  const rideInfo = input.mountRideName ? core.meta.rides?.[input.mountRideName] : undefined;
  let dir = dirIndexFromVector8(input.dirX, input.dirY);
  if (input.mountRideName) {
    const snap = rideInfo?.snap ?? RIDE_SNAP;
    dir = snap[((dir % 8) + 8) % 8] ?? 1;
  }
  const A = ANGLES[dir] ?? '40';

  const atkElapsed = input.attackElapsedMs ?? -1;
  const atkDuration = Math.max(180, input.attackDurationMs ?? 320);
  const isActivelyAttacking = atkElapsed >= 0 && atkElapsed < atkDuration;
  const atkProgress = isActivelyAttacking ? atkElapsed / atkDuration : 1;

  let bodyRec: AtlasRecWithAnchor | null = null;
  let isReadyPose = false;
  if (input.mountRideName) {
    const riderActs = ['ride', 'sit', 'stand'];
    for (const act of riderActs) {
      const exactKey = `body:${bodyName}:${act}${A}`;
      if (bodyPart.recs[exactKey]) {
        bodyRec = bodyPart.recs[exactKey];
        break;
      }
    }
    if (!bodyRec) {
      for (const act of riderActs) {
        const entry = getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, act, A, 0);
        if (entry) {
          bodyRec = entry.rec;
          break;
        }
      }
    }
  } else if (isActivelyAttacking) {
    // Prefer native `attack` frames if present on body atlas; otherwise animate built-in `stand/walk` windup -> `ready` strike -> follow-through
    const atkTrack = bodyPart.anim?.attack;
    if (atkTrack?.anim?.length || getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'attack', A, 0)) {
      const fCount = Math.max(1, atkTrack?.frames ?? atkTrack?.anim?.length ?? 1);
      const seqIdx = Math.min(fCount - 1, Math.floor(atkProgress * fCount));
      const fIdx = atkTrack?.anim?.[seqIdx] ?? seqIdx;
      const atkEntry = getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'attack', A, fIdx);
      if (atkEntry) {
        bodyRec = atkEntry.rec;
        isReadyPose = true;
      }
    }
    if (!bodyRec) {
      if (atkProgress < 0.14) {
        const windupEntry =
          getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'walk', A, 1) ??
          getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'stand', A, 0);
        if (windupEntry) {
          bodyRec = windupEntry.rec;
        }
      } else if (atkProgress < 0.80 || input.inCombat || !input.isMoving) {
        const readyEntry =
          getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'ready', A, 0) ??
          getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'stand', A, 0);
        if (readyEntry) {
          bodyRec = readyEntry.rec;
          isReadyPose = true;
        }
      } else {
        const walkEntry =
          getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'walk', A, getFrameIndex(bodyPart, 'body', 'walk', tick)) ??
          getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'stand', A, 0);
        if (walkEntry) {
          bodyRec = walkEntry.rec;
        }
      }
    }
  } else if (input.isMoving) {
    const fIdx = getFrameIndex(bodyPart, 'body', 'walk', tick);
    const walkEntry =
      getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'walk', A, fIdx) ??
      getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'stand', A, 0);
    if (walkEntry) {
      bodyRec = walkEntry.rec;
    }
  } else if (input.inCombat) {
    const fIdx = getFrameIndex(bodyPart, 'body', 'ready', tick);
    const readyEntry = getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'ready', A, fIdx);
    if (readyEntry) {
      bodyRec = readyEntry.rec;
      isReadyPose = true;
    } else {
      const standEntry = getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'stand', A, 0);
      if (standEntry) {
        bodyRec = standEntry.rec;
      }
    }
  } else {
    const standEntry = getRecEntryWithFallback(bodyPart.recs, 'body', bodyName, 'stand', A, 0);
    if (standEntry) {
      bodyRec = standEntry.rec;
    }
  }

  if (!bodyRec) return null;

  const anchors = bodyRec.anchors ?? [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]];
  const AT = core.meta.anchor_types ?? ['hair', 'helmet', 'mask', 'weapon', 'wing'];
  const tieMap = input.mountRideName ? TIE_RIDE : TIE_STAND;

  const bodyRefX = bodyRec.refx ?? 0;
  const bodyRefY = bodyRec.refy ?? 0;
  let x = -2 - bodyRefX;
  let y = -bodyRefY;
  let rsx = 0;
  let sxr = x;
  let syr = y;
  let mountMirror = false;
  let mountOx = 0;
  let mountOy = 0;
  let mountOverlayRec: AtlasRecWithAnchor | null = null;
  let mountedOk = false;

  const rawDraws: Array<{
    kind: DressKind | 'ride_over';
    rec: AtlasRecWithAnchor;
    sx: number;
    sy: number;
    mirror: boolean;
    layer: number;
    tie: number;
    palSwap?: { from: number[]; to: number[]; maxShades: number } | null;
  }> = [];

  if (input.mountRideName && ridePart) {
    const dirsCount = Math.max(1, rideInfo?.dirs ?? 1);
    const md = rideInfo?.dir_map?.[dir] ?? Math.min(dir, dirsCount - 1);
    mountMirror = Boolean(rideInfo?.mirror?.[dir]);
    const rideAngle = ANGLES[md] ?? '30';
    const f0 = ridePart.recs[`ride:${input.mountRideName}:stand${rideAngle}`] ?? getRecWithFallback(ridePart.recs, 'ride', input.mountRideName, 'stand', rideAngle, 0);
    const mr = input.isMoving
      ? getRecWithFallback(ridePart.recs, 'ride', input.mountRideName, 'walk', rideAngle, getFrameIndex(ridePart, 'ride', 'walk', tick)) ??
        getRecWithFallback(ridePart.recs, 'ride', input.mountRideName, 'stand', rideAngle, getFrameIndex(ridePart, 'ride', 'stand', tick))
      : getRecWithFallback(ridePart.recs, 'ride', input.mountRideName, 'stand', rideAngle, getFrameIndex(ridePart, 'ride', 'stand', tick));

    if (f0 && mr) {
      mountedOk = true;
      const seat = mr.seat ?? [0, 0];
      const seat0 = f0.seat ?? [0, 0];
      const f0RefX = f0.refx ?? 0;
      const mrRefX = mr.refx ?? 0;
      const mrRefY = mr.refy ?? 0;
      const feetX = (mountMirror ? f0.cw - f0RefX : f0RefX) - f0RefX - seat0[0];
      x = -2 - feetX - bodyRefX;
      y = -1 + seat0[1] - bodyRefY;
      mountOx = x + bodyRefX - mrRefX - seat0[0];
      mountOy = y + bodyRefY - mrRefY - seat0[1];
      sxr = x + seat[0] - seat0[0];
      syr = y + seat[1] - seat0[1];
      if (mountMirror) {
        rsx = -2 * seat[0] + (2 * bodyRefX - bodyRec.cw) + (mr.cw - 2 * mrRefX);
      }
      rawDraws.push({
        kind: 'ride',
        rec: mr,
        sx: mountOx,
        sy: mountOy,
        mirror: mountMirror,
        layer: 0,
        tie: -1,
      });
      if (mr.overlay && ridePart.recs[mr.overlay]) {
        mountOverlayRec = ridePart.recs[mr.overlay];
      }
    }
  }

  const c3BodySwap = !costumeVec?.[fashionPos]
    ? getC3BodyDyeSwap(core, input.classId, input.gender, bodyRec, input.c3DyeRow)
    : null;
  const activeBodySwap = suitSwap ?? c3BodySwap;

  rawDraws.push({
    kind: 'body',
    rec: bodyRec,
    sx: sxr + rsx,
    sy: syr,
    mirror: false,
    layer: 2,
    tie: tieMap.body,
    palSwap: activeBodySwap ? { from: activeBodySwap.from, to: activeBodySwap.to, maxShades: 999 } : null,
  });

  // Compute hair palette swap
  let hairSwap: { from: number[]; to: number[]; maxShades: number } | null = null;
  if (hairPart) {
    const hg = hairName.includes('hair_m') ? 'm' : hairName.includes('hair_f') ? 'f' : input.gender;
    const hpal = core.meta.hair_pal?.[hg];
    const rowIdx = findBestHairPalRowIndex(hpal, input.hairColor);
    if (hpal?.rows?.[0]?.colors && hpal?.rows?.[rowIdx]?.colors && rowIdx !== 0) {
      hairSwap = { from: hpal.rows[0].colors, to: hpal.rows[rowIdx].colors, maxShades: 7 };
    }
  }

  const pushAccessory = (kind: DressKind, specName: string | null, part: LoadedPart | null, defaultAnchorIdx: number, palSwap?: { from: number[]; to: number[]; maxShades: number } | null) => {
    if (!specName || !part) return;
    const atIdx = AT.indexOf(kind);
    const ai = atIdx >= 0 ? atIdx : defaultAnchorIdx;
    const fIdx = getFrameIndex(part, kind, 'stand', tick);
    const pr = getRecWithFallback(part.recs, kind, specName, 'stand', A, fIdx);
    if (!pr) return;
    const layer = pr.layer == null ? 2 : pr.layer;
    const an = anchors[ai] ?? [0, 0];
    const ax = sxr + rsx + an[0];
    const ay = syr + an[1];
    if (pr.back && part.recs[pr.back]) {
      const br = part.recs[pr.back];
      rawDraws.push({
        kind,
        rec: br,
        sx: ax - (br.refx ?? 0),
        sy: ay - (br.refy ?? 0),
        mirror: false,
        layer: layer - 1,
        tie: tieMap[kind] ?? 2,
        palSwap,
      });
    }
    rawDraws.push({
      kind,
      rec: pr,
      sx: ax - (pr.refx ?? 0),
      sy: ay - (pr.refy ?? 0),
      mirror: false,
      layer,
      tie: tieMap[kind] ?? 2,
      palSwap,
    });
  };

  pushAccessory('hair', hairName, hairPart, 0, hairSwap);
  pushAccessory('mask', maskName, maskPart, 2);
  pushAccessory('wing', wingName, wingPart, 4);
  pushAccessory('helmet', helmetName, helmetPart, 1);

  if (mountOverlayRec && !mountOverlayRec.empty) {
    rawDraws.push({
      kind: 'ride_over',
      rec: mountOverlayRec,
      sx: mountOx,
      sy: mountOy,
      mirror: mountMirror,
      layer: 99,
      tie: 99,
    });
  }

  rawDraws.sort((a, b) => (a.layer - b.layer) || (a.tie - b.tie));

  const finalDraws: DrawLayerItem[] = [];
  for (const d of rawDraws) {
    if (d.rec.empty) continue;
    const sheetImg = loadSheetImg(d.rec.sheet);
    if (!sheetImg.complete || sheetImg.naturalWidth === 0) continue;

    let drawImg: CanvasImageSource = sheetImg;
    let whole = false;
    if (d.palSwap) {
      const px = ensureSheetPixels(d.rec.sheet);
      if (px) {
        const recolored = getRecoloredFrameCanvas(px, d.rec, d.palSwap.from, d.palSwap.to, d.palSwap.maxShades);
        if (recolored) {
          drawImg = recolored;
          whole = true;
        }
      }
    }

    finalDraws.push({
      kind: d.kind,
      rec: d.rec,
      img: drawImg,
      whole,
      sx: d.sx,
      sy: d.sy,
      mirror: d.mirror,
      layer: d.layer,
      tie: d.tie,
    });
  }

  return {
    draws: finalDraws,
    mounted: mountedOk,
    isReadyPose,
    viewShiftX: mountedOk && mountMirror ? 8 : 0,
    viewShiftY: mountedOk ? 1 : 0,
  };
}
