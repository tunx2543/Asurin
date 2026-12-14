import { toProxiedMonsterUrl } from '../shared/asuraAssetsCatalog';

interface DecodedGif {
  frames: ImageBitmap[];
  durationsMs: number[];
  totalMs: number;
  width: number;
  height: number;
}

export interface AnimatedGifDrawable {
  drawable: CanvasImageSource;
  width: number;
  height: number;
  isAnimated: boolean;
}

const decodedCache = new Map<string, DecodedGif>();
const decodeInflight = new Set<string>();
const failedDecode = new Set<string>();
const fallbackImgCache = new Map<string, HTMLImageElement>();

function loadFallbackImg(proxiedUrl: string): HTMLImageElement {
  const existing = fallbackImgCache.get(proxiedUrl);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = proxiedUrl;
  fallbackImgCache.set(proxiedUrl, img);
  return img;
}

interface ImageDecoderCtor {
  new (init: { data: BufferSource; type: string }): {
    tracks: { ready: Promise<void>; selectedTrack?: { frameCount: number } | null };
    decode(opts: { frameIndex: number }): Promise<{ image: VideoFrame }>;
    close?: () => void;
  };
}

async function decodeGifAsync(proxiedUrl: string): Promise<void> {
  if (decodedCache.has(proxiedUrl) || decodeInflight.has(proxiedUrl) || failedDecode.has(proxiedUrl)) {
    return;
  }
  const DecoderCtor = (globalThis as unknown as { ImageDecoder?: ImageDecoderCtor }).ImageDecoder;
  if (!DecoderCtor) {
    failedDecode.add(proxiedUrl);
    return;
  }

  decodeInflight.add(proxiedUrl);
  try {
    const res = await fetch(proxiedUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = await res.arrayBuffer();
    const decoder = new DecoderCtor({ data: bytes, type: 'image/gif' });
    await decoder.tracks.ready;
    const count = Math.max(1, Math.min(96, decoder.tracks.selectedTrack?.frameCount ?? 1));
    if (count <= 1) {
      decoder.close?.();
      failedDecode.add(proxiedUrl);
      return;
    }

    const frames: ImageBitmap[] = [];
    const durationsMs: number[] = [];
    let totalMs = 0;
    let width = 0;
    let height = 0;

    for (let i = 0; i < count; i += 1) {
      const result = await decoder.decode({ frameIndex: i });
      const vf = result.image;
      const durMicro = (vf as unknown as { duration?: number }).duration ?? 100_000;
      const durMs = Math.max(40, Math.round(durMicro / 1000));
      const bmp = await createImageBitmap(vf);
      if (!width) {
        width = bmp.width;
        height = bmp.height;
      }
      vf.close();
      frames.push(bmp);
      durationsMs.push(durMs);
      totalMs += durMs;
    }
    decoder.close?.();

    if (decodedCache.size >= 160) {
      const oldestKey = decodedCache.keys().next().value;
      if (oldestKey) {
        const old = decodedCache.get(oldestKey);
        old?.frames.forEach((f) => f.close());
        decodedCache.delete(oldestKey);
      }
    }

    decodedCache.set(proxiedUrl, {
      frames,
      durationsMs,
      totalMs: Math.max(100, totalMs),
      width: Math.max(1, width),
      height: Math.max(1, height),
    });
  } catch {
    failedDecode.add(proxiedUrl);
  } finally {
    decodeInflight.delete(proxiedUrl);
  }
}

export function getAnimatedGifFrame(rawUrl: string | undefined | null, nowPerf: number): AnimatedGifDrawable | null {
  const proxiedUrl = toProxiedMonsterUrl(rawUrl);
  if (!proxiedUrl) return null;

  const fallback = loadFallbackImg(proxiedUrl);
  if (proxiedUrl.endsWith('.gif') && !decodedCache.has(proxiedUrl) && !decodeInflight.has(proxiedUrl) && !failedDecode.has(proxiedUrl)) {
    void decodeGifAsync(proxiedUrl);
  }

  const decoded = decodedCache.get(proxiedUrl);
  if (decoded && decoded.frames.length > 0) {
    let t = Math.floor(nowPerf) % decoded.totalMs;
    let idx = 0;
    for (let i = 0; i < decoded.durationsMs.length; i += 1) {
      if (t < decoded.durationsMs[i]) {
        idx = i;
        break;
      }
      t -= decoded.durationsMs[i];
    }
    return {
      drawable: decoded.frames[idx],
      width: decoded.width,
      height: decoded.height,
      isAnimated: decoded.frames.length > 1,
    };
  }

  if (fallback.complete && fallback.naturalWidth > 0) {
    return {
      drawable: fallback,
      width: fallback.naturalWidth,
      height: fallback.naturalHeight,
      isAnimated: false,
    };
  }

  return null;
}
