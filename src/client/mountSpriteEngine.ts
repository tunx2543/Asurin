import type { FashionItemDef } from '../shared/types';

export const ASURA_ANIM_TICK_MS = 25;

const ANGLES = ['10', '30', '50', '70', '00', '20', '40', '60'] as const;
const FALLBACK_ANGLES = ['50', '00', '30', '70', '10', '40', '20', '60'] as const;
const RIDE_SNAP = [0, 1, 2, 3, 3, 0, 2, 3] as const;

export interface AtlasRec {
  x: number;
  y: number;
  w: number;
  h: number;
  ox: number;
  oy: number;
  cw: number;
  ch: number;
  refx?: number;
  refy?: number;
  seat?: [number, number];
  overlay?: string;
  g: string;
  sheet: string;
  empty: boolean;
}

interface AnimTrack {
  frames?: number;
  dirs?: number;
  anim?: number[];
  overlay?: boolean;
}

interface RideAnimTable {
  stand?: AnimTrack;
  walk?: AnimTrack;
  sit?: AnimTrack;
}

interface RideMeta {
  dirs?: number;
  snap?: number[];
  dir_map?: number[];
  mirror?: number[];
}

export interface DressPaletteRow {
  name?: string;
  colors: number[];
}

export interface DressPaletteSet {
  file?: string;
  rows: DressPaletteRow[];
}

export interface DressCoreData {
  ver: string;
  drawn_full: string[];
  sheets: Record<string, string>;
  meta: {
    dirs?: number;
    draw_order?: string[];
    anchor_types?: string[];
    hair_pal?: Record<string, DressPaletteSet>;
    item_body?: Record<string, Array<string | null>>;
    item_body_pal?: Record<string, Array<[number, number] | null>>;
    job_pal?: Record<string, [number, number]>;
    palettes?: {
      suit?: Record<string, DressPaletteSet>;
    };
    item_part?: Record<string, string>;
    rides: Record<string, RideMeta>;
  };
}

interface RidePartData {
  recs: Record<string, AtlasRec>;
  anim?: RideAnimTable;
}

export interface ResolvedMountFrame {
  rideName: string;
  baseRec: AtlasRec;
  baseImg: HTMLImageElement;
  overlayRec: AtlasRec | null;
  overlayImg: HTMLImageElement | null;
  mirror: boolean;
  refx: number;
  refy: number;
  seat: [number, number];
  mountWidth: number;
  mountHeight: number;
  needsSynthAnim: boolean;
  synthMode: 'stand' | 'walk';
}

let coreData: DressCoreData | null = null;
let corePromise: Promise<DressCoreData | null> | null = null;
let drawnFullSet = new Set<string>();

const partCache = new Map<string, RidePartData>();
const partPromises = new Map<string, Promise<RidePartData | null>>();
const sheetImgCache = new Map<string, HTMLImageElement>();
const gifImgCache = new Map<string, HTMLImageElement>();

export function getLoadedDressCore(): DressCoreData | null {
  return coreData;
}

export function isDrawnFullKey(key: string): boolean {
  return drawnFullSet.has(key);
}

export function ensureDressCore(): Promise<DressCoreData | null> {
  if (coreData) return Promise.resolve(coreData);
  if (corePromise) return corePromise;
  corePromise = fetch('/api/asura-dress/core')
    .then((res) => {
      if (!res.ok) throw new Error('core fetch failed');
      return res.json() as Promise<DressCoreData>;
    })
    .then((data) => {
      coreData = data;
      drawnFullSet = new Set(data.drawn_full ?? []);
      return data;
    })
    .catch(() => {
      corePromise = null;
      return null;
    });
  return corePromise;
}

function ensureCore(): Promise<DressCoreData | null> {
  return ensureDressCore();
}

function loadSheetImage(url: string): HTMLImageElement {
  const existing = sheetImgCache.get(url);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
  sheetImgCache.set(url, img);
  return img;
}

export function getMountGifImage(imgUrl?: string): HTMLImageElement | null {
  if (!imgUrl) return null;
  const existing = gifImgCache.get(imgUrl);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.referrerPolicy = 'no-referrer';
  img.src = imgUrl;
  gifImgCache.set(imgUrl, img);
  return img;
}

export function ensureRideLoaded(rideName: string): RidePartData | null {
  if (!rideName) return null;
  const cached = partCache.get(rideName);
  if (cached) return cached;

  if (!partPromises.has(rideName)) {
    const p = ensureCore()
      .then((core) => {
        if (!core) return null;
        const ver = encodeURIComponent(core.ver || '1');
        return fetch(`/api/asura-dress/atlas/ride/${encodeURIComponent(rideName)}.json?v=${ver}`).then((r) => {
          if (!r.ok) throw new Error(`ride ${rideName} ${r.status}`);
          return r.json() as Promise<{ recs: Record<string, Omit<AtlasRec, 'sheet' | 'empty'>>; anim?: RideAnimTable }>;
        });
      })
      .then((raw) => {
        if (!raw || !coreData) return null;
        const ver = encodeURIComponent(coreData.ver || '1');
        const recs: Record<string, AtlasRec> = {};
        const sheetUrls = new Set<string>();
        for (const [k, r] of Object.entries(raw.recs ?? {})) {
          const sheet = `/api/asura-dress/atlas/ride/${encodeURIComponent(rideName)}.${r.g}.png?v=${ver}`;
          const empty = !r.ox && !r.oy && r.w === r.cw && r.h === r.ch && !drawnFullSet.has(k);
          recs[k] = { ...r, sheet, empty };
          if (!empty) sheetUrls.add(sheet);
        }
        for (const url of sheetUrls) {
          loadSheetImage(url);
        }
        const parsed: RidePartData = { recs, anim: raw.anim };
        partCache.set(rideName, parsed);
        return parsed;
      })
      .catch(() => {
        partPromises.delete(rideName);
        return null;
      });
    partPromises.set(rideName, p);
  }

  return null;
}

export function resolveMountRideName(mount: FashionItemDef | null | undefined, mountRank = 0): string | null {
  if (!mount?.forms?.length) return null;
  const clamped = Math.max(0, Math.min(mount.forms.length - 1, Math.floor(mountRank)));
  return mount.forms[clamped] || mount.forms[0] || null;
}

function findRecWithAngleFallback(recs: Record<string, AtlasRec>, key: string): AtlasRec | null {
  if (recs[key]) return recs[key];
  const m = key.match(/^(.+?)(\d\d)(:f\d+)?$/);
  if (!m) return null;
  for (const ang of FALLBACK_ANGLES) {
    const candidate = recs[`${m[1]}${ang}${m[3] || ''}`];
    if (candidate) return candidate;
  }
  return null;
}

function findFrameRec(recs: Record<string, AtlasRec>, baseKey: string, frameIdx: number): AtlasRec | null {
  if (frameIdx > 0) {
    const f = findRecWithAngleFallback(recs, `${baseKey}:f${frameIdx}`);
    if (f) return f;
  }
  return findRecWithAngleFallback(recs, baseKey);
}

function directionIndexFromVector(dirX: number, dirY: number): number {
  if (Math.abs(dirX) < 0.01 && Math.abs(dirY) < 0.01) return 1; // default down-right 3/4 view
  if (dirX >= 0 && dirY < 0) return 0; // Up-Right ('10')
  if (dirX >= 0 && dirY >= 0) return 1; // Down-Right ('30')
  if (dirX < 0 && dirY >= 0) return 2; // Down-Left ('50')
  return 3; // Up-Left ('70')
}

export function getResolvedMountFrame(
  mount: FashionItemDef,
  mountRank: number,
  dirX: number,
  dirY: number,
  isMoving: boolean,
  nowPerf: number,
): ResolvedMountFrame | null {
  if (mount.imgUrl) {
    getMountGifImage(mount.imgUrl);
  }

  const rideName = resolveMountRideName(mount, mountRank);
  if (!rideName) return null;

  const part = ensureRideLoaded(rideName);
  if (!part || !coreData) return null;

  const info: RideMeta = coreData.meta?.rides?.[rideName] ?? {};
  const rawDir = directionIndexFromVector(dirX, dirY);
  const snap = info.snap ?? RIDE_SNAP;
  const snappedDir = snap[((rawDir % 8) + 8) % 8] ?? 1;
  const md = info.dir_map?.[snappedDir] ?? Math.min(snappedDir, Math.max(0, (info.dirs ?? 1) - 1));
  const mirror = Boolean(info.mirror?.[snappedDir]);
  const angleCode = ANGLES[md] ?? '30';

  const walkTrack = part.anim?.walk;
  const standTrack = part.anim?.stand;
  const hasWalkAnim = Boolean(walkTrack && (walkTrack.frames ?? 0) > 1 && walkTrack.anim?.length);
  const hasStandAnim = Boolean(standTrack && (standTrack.frames ?? 0) > 1 && standTrack.anim?.length);

  const tick = Math.floor(nowPerf / ASURA_ANIM_TICK_MS);
  const prefix = `ride:${rideName}:`;
  const f0 = findRecWithAngleFallback(part.recs, `${prefix}stand${angleCode}`);

  let cur: AtlasRec | null = null;
  let usedRealFrameAnim = false;

  if (isMoving) {
    const walkAnimArr = walkTrack?.anim;
    const walkFrameIdx = walkAnimArr?.length ? walkAnimArr[tick % walkAnimArr.length] : 0;
    const walkRec = findFrameRec(part.recs, `${prefix}walk${angleCode}`, walkFrameIdx);
    if (walkRec && hasWalkAnim) {
      cur = walkRec;
      usedRealFrameAnim = true;
    } else if (walkRec) {
      cur = walkRec;
    }
  }

  if (!cur) {
    const standAnimArr = standTrack?.anim;
    const standFrameIdx = standAnimArr?.length ? standAnimArr[tick % standAnimArr.length] : 0;
    cur = findFrameRec(part.recs, `${prefix}stand${angleCode}`, standFrameIdx) ?? f0;
    if (!isMoving && hasStandAnim) {
      usedRealFrameAnim = true;
    }
  }

  if (!cur) return null;

  const baseImg = loadSheetImage(cur.sheet);
  if (!baseImg.complete || baseImg.naturalWidth === 0) return null;

  let overlayRec: AtlasRec | null = null;
  let overlayImg: HTMLImageElement | null = null;
  if (cur.overlay) {
    const ov = part.recs[cur.overlay] ?? null;
    if (ov && !ov.empty) {
      const ovImg = loadSheetImage(ov.sheet);
      if (ovImg.complete && ovImg.naturalWidth > 0) {
        overlayRec = ov;
        overlayImg = ovImg;
      }
    }
  }

  const refx = cur.refx ?? f0?.refx ?? Math.round(cur.cw / 2);
  const refy = cur.refy ?? f0?.refy ?? Math.round(cur.ch * 0.72);
  const seat: [number, number] = cur.seat ?? f0?.seat ?? [0, -34];

  return {
    rideName,
    baseRec: cur,
    baseImg,
    overlayRec,
    overlayImg,
    mirror,
    refx,
    refy,
    seat,
    mountWidth: f0?.w ?? cur.w,
    mountHeight: f0?.h ?? cur.h,
    needsSynthAnim: !usedRealFrameAnim,
    synthMode: isMoving ? 'walk' : 'stand',
  };
}

export function getMountScaleForWorld(mountHeight: number, maxPixelHeight = 132): number {
  if (mountHeight <= maxPixelHeight) return 1;
  return maxPixelHeight / mountHeight;
}
