export interface AsuraEffectImageRec {
  index: number;
  file: string;
  sx?: number;
  sy?: number;
  w: number;
  h: number;
  ox: number;
  oy: number;
  cw?: number;
  ch?: number;
}

export interface AsuraEffectPart {
  index: number;
  alpha?: number;
  lighten?: number;
  zoom?: number;
  rotation?: number;
  over_head?: number;
  ref_x?: number;
  ref_y?: number;
}

export interface AsuraEffectFrame {
  repeat: number;
  parts?: AsuraEffectPart[];
}

export interface AsuraEffectData {
  name: string;
  canvas: [number, number];
  layer: number;
  frame_count?: number;
  sheet?: string;
  images: AsuraEffectImageRec[];
  frames: AsuraEffectFrame[];
  img: Array<HTMLImageElement | null>;
  ready: boolean;
}

export const ASURA_FX_TICK_MS = 25;
const ACTOR_REF_HEIGHT = 68;

const effectCache = new Map<string, Promise<AsuraEffectData | null>>();
const loadedEffects = new Map<string, AsuraEffectData>();
const failedEffects = new Set<string>();
const tintCache = new Map<string, HTMLCanvasElement>();
const lightCache = new Map<string, HTMLCanvasElement>();

export function parseAuraEffectName(auraId: string | number | null | undefined): string | null {
  if (auraId == null) return null;
  const trimmed = String(auraId).trim();
  if (!trimmed) return null;
  const stripped = trimmed.replace(/^aura_\d+_/, '');
  return stripped || null;
}

export function getAsuraEffectAnchors(seat?: [number, number] | null): Record<number, [number, number]> {
  const sx = seat ? seat[0] : 0;
  const sy = seat ? seat[1] : 0;
  const q = -Math.trunc(ACTOR_REF_HEIGHT / 4);
  return {
    0: [0, 0],
    1: [0, -ACTOR_REF_HEIGHT + sy],
    2: [0, q + sy],
    3: [sx, q + sy],
  };
}

const ON_FOOT_ANCHORS = getAsuraEffectAnchors(null);

export function loadAsuraEffect(name: string): Promise<AsuraEffectData | null> {
  const existingLoaded = loadedEffects.get(name);
  if (existingLoaded) return Promise.resolve(existingLoaded);
  const existingPromise = effectCache.get(name);
  if (existingPromise) return existingPromise;

  const base = `/api/asura-dress/effects/${encodeURIComponent(name)}/`;
  const promise = fetch(`${base}effect.json`)
    .then(async (res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const raw = (await res.json()) as Omit<AsuraEffectData, 'img' | 'ready'>;
      const eff: AsuraEffectData = {
        ...raw,
        name: raw.name || name,
        img: new Array(raw.images.length).fill(null),
        ready: false,
      };
      const sharedSheetFile =
        raw.sheet ||
        (raw.images.length > 1 && raw.images.every((r) => r.file === raw.images[0].file)
          ? raw.images[0].file
          : null);
      if (sharedSheetFile) {
        await new Promise<void>((resolve) => {
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => {
            eff.img.fill(im);
            resolve();
          };
          im.onerror = () => {
            eff.img.fill(null);
            resolve();
          };
          im.src = `${base}${encodeURIComponent(sharedSheetFile)}`;
        });
      } else {
        await Promise.all(
          raw.images.map(
            (rec, idx) =>
              new Promise<void>((resolve) => {
                const im = new Image();
                im.decoding = 'async';
                im.onload = () => {
                  eff.img[idx] = im;
                  resolve();
                };
                im.onerror = () => {
                  eff.img[idx] = null;
                  resolve();
                };
                im.src = `${base}${encodeURIComponent(rec.file)}`;
              }),
          ),
        );
      }
      eff.ready = true;
      loadedEffects.set(name, eff);
      failedEffects.delete(name);
      return eff;
    })
    .catch(() => {
      failedEffects.add(name);
      effectCache.delete(name);
      return null;
    });

  effectCache.set(name, promise);
  return promise;
}

export function preloadAsuraEffects(names: Array<string | null | undefined>) {
  const seen = new Set<string>();
  for (const raw of names) {
    const name = raw?.trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    void getLoadedAsuraEffect(name);
  }
}

export function getLoadedAsuraEffect(name: string | null | undefined): AsuraEffectData | null {
  if (!name) return null;
  const loaded = loadedEffects.get(name);
  if (loaded) return loaded;
  if (!failedEffects.has(name) && !effectCache.has(name)) {
    void loadAsuraEffect(name);
  }
  return null;
}

function getEffectTotalTicks(eff: AsuraEffectData): number {
  const fr = eff.frames;
  if (!fr || fr.length === 0) return 0;
  return eff.frame_count || fr.reduce((s, f) => s + (f.repeat || 1), 0);
}

function frameAt(eff: AsuraEffectData, tick: number): AsuraEffectFrame | null {
  const fr = eff.frames;
  if (!fr || fr.length === 0) return null;
  const total = getEffectTotalTicks(eff);
  if (total <= 0) return fr[0];
  let t = Math.abs(Math.floor(tick)) % total;
  for (let i = 0; i < fr.length; i += 1) {
    const rep = fr[i].repeat || 1;
    if (t < rep) return fr[i];
    t -= rep;
  }
  return fr[fr.length - 1];
}

function frameAtProgress(eff: AsuraEffectData, progress: number): AsuraEffectFrame | null {
  const fr = eff.frames;
  if (!fr || fr.length === 0) return null;
  const total = getEffectTotalTicks(eff);
  if (total <= 0) return fr[0];
  const clamped = Math.max(0, Math.min(0.9999, progress));
  let t = Math.floor(clamped * total);
  for (let i = 0; i < fr.length; i += 1) {
    const rep = fr[i].repeat || 1;
    if (t < rep) return fr[i];
    t -= rep;
  }
  return fr[fr.length - 1];
}

function getTintedCanvas(
  img: HTMLImageElement | HTMLCanvasElement,
  key: string,
  r: number,
  g: number,
  b: number,
  sx = 0,
  sy = 0,
  sw?: number,
  sh?: number,
): HTMLCanvasElement | HTMLImageElement {
  const k = `${key}|${r},${g},${b}`;
  const cached = tintCache.get(k);
  if (cached) return cached;
  const fullW = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const fullH = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  const w = sw && sw > 0 ? sw : fullW;
  const h = sh && sh > 0 ? sh : fullH;
  if (!w || !h || !fullW || !fullH) return img;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  if (!x) return img;
  x.drawImage(img, sx, sy, w, h, 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h);
  const d = px.data;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = (d[i] * r) / 255;
    d[i + 1] = (d[i + 1] * g) / 255;
    d[i + 2] = (d[i + 2] * b) / 255;
  }
  x.putImageData(px, 0, 0);
  if (tintCache.size > 600) {
    const first = tintCache.keys().next().value;
    if (first) tintCache.delete(first);
  }
  tintCache.set(k, c);
  return c;
}

function getLightCopyCanvas(
  img: HTMLImageElement | HTMLCanvasElement,
  key: string,
  sx = 0,
  sy = 0,
  sw?: number,
  sh?: number,
): HTMLCanvasElement | HTMLImageElement {
  const cached = lightCache.get(key);
  if (cached) return cached;
  const fullW = img instanceof HTMLImageElement ? img.naturalWidth : img.width;
  const fullH = img instanceof HTMLImageElement ? img.naturalHeight : img.height;
  const w = sw && sw > 0 ? sw : fullW;
  const h = sh && sh > 0 ? sh : fullH;
  if (!w || !h || !fullW || !fullH) return img;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d');
  if (!x) return img;
  x.drawImage(img, sx, sy, w, h, 0, 0, w, h);
  const px = x.getImageData(0, 0, w, h);
  const d = px.data;
  for (let i = 0; i < d.length; i += 4) {
    const m = Math.max(d[i], d[i + 1], d[i + 2]);
    const a = d[i + 3] / 255;
    if (!m) {
      d[i + 3] = 0;
      continue;
    }
    d[i] = (d[i] * 255) / m;
    d[i + 1] = (d[i + 1] * 255) / m;
    d[i + 2] = (d[i + 2] * 255) / m;
    d[i + 3] = m * a;
  }
  x.putImageData(px, 0, 0);
  if (lightCache.size > 600) {
    const first = lightCache.keys().next().value;
    if (first) lightCache.delete(first);
  }
  lightCache.set(key, c);
  return c;
}

function renderAsuraEffectFrame(
  ctx: CanvasRenderingContext2D,
  eff: AsuraEffectData,
  fr: AsuraEffectFrame,
  ax: number,
  ay: number,
  anchors?: Record<number, [number, number]> | null,
  scale = 1,
  alphaMul = 1,
) {
  if (!fr?.parts) return;
  const at = anchors ?? ON_FOOT_ANCHORS;

  for (const p of fr.parts) {
    const rec = eff.images[p.index];
    const img = eff.img[p.index];
    if (!rec || !img || !img.naturalWidth) continue;

    const a32 = (p.alpha ?? 0) >>> 0;
    let alpha = 1;
    let src: HTMLImageElement | HTMLCanvasElement = img;
    let srcX = rec.sx ?? 0;
    let srcY = rec.sy ?? 0;

    if (a32 > 0xff) {
      const A = (a32 >>> 24) & 255;
      if (!A) continue;
      alpha = A / 255;
      src = getTintedCanvas(
        img,
        `${eff.name}/${p.index}`,
        (a32 >>> 16) & 255,
        (a32 >>> 8) & 255,
        a32 & 255,
        srcX,
        srcY,
        rec.w,
        rec.h,
      );
      srcX = 0;
      srcY = 0;
    } else if (a32 > 0) {
      alpha = a32 / 255;
    }

    if (p.lighten) {
      src = getLightCopyCanvas(src, `${eff.name}/${p.index}/${a32}`, srcX, srcY, rec.w, rec.h);
      srcX = 0;
      srcY = 0;
    }

    const z = (p.zoom ? p.zoom / 10 : 1) * scale;
    const cw = rec.cw || eff.canvas[0] || 128;
    const ch = rec.ch || eff.canvas[1] || 128;
    const sw = Math.floor(cw * z);
    const sh = Math.floor(ch * z);
    const pa = at[p.over_head || 0] || at[0];
    const dx = ax + (pa[0] + 1 - (p.ref_x || 0)) * scale - Math.floor(sw / 2);
    const dy = ay + (pa[1] + 1 - (p.ref_y || 0)) * scale - Math.floor(sh / 2);
    const ix = dx + Math.floor(rec.ox * z);
    const iy = dy + Math.floor(rec.oy * z);
    const iw = Math.floor(rec.w * z);
    const ih = Math.floor(rec.h * z);

    if (iw <= 0 || ih <= 0) continue;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha *= alpha * alphaMul;
    if (p.lighten) ctx.globalCompositeOperation = 'lighter';
    if (p.rotation) {
      ctx.translate(ix + iw / 2, iy + ih / 2);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.drawImage(src, srcX, srcY, rec.w, rec.h, -iw / 2, -ih / 2, iw, ih);
    } else {
      ctx.drawImage(src, srcX, srcY, rec.w, rec.h, ix, iy, iw, ih);
    }
    ctx.restore();
  }
}

export function drawAsuraEffect(
  ctx: CanvasRenderingContext2D,
  eff: AsuraEffectData,
  tick: number,
  ax: number,
  ay: number,
  anchors?: Record<number, [number, number]> | null,
) {
  const fr = frameAt(eff, tick);
  if (!fr) return;
  renderAsuraEffectFrame(ctx, eff, fr, ax, ay, anchors, 1, 1);
}

export function drawAsuraEffectOneShot(
  ctx: CanvasRenderingContext2D,
  eff: AsuraEffectData,
  elapsedMs: number,
  durationMs: number,
  ax: number,
  ay: number,
  scale = 1,
  alphaMul = 1,
  anchors?: Record<number, [number, number]> | null,
) {
  const progress = Math.max(0, Math.min(0.9999, elapsedMs / Math.max(1, durationMs)));
  const fr = frameAtProgress(eff, progress);
  if (!fr) return;
  renderAsuraEffectFrame(ctx, eff, fr, ax, ay, anchors, scale, alphaMul);
}

