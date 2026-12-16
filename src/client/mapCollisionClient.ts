import { getAsuraMapSlug } from '../shared/asuraAssetsCatalog';
import { MAPS, NPCS } from '../shared/gameData';
import {
  buildMapCollisionFromPixels,
  getMapCollision,
  isPointInMainWalkableArea,
  type MapCollisionData,
  registerMapCollision,
  snapNpcToWalkableClearSpot,
  snapToWalkableGrid,
} from '../shared/mapCollision';
import type { MapId } from '../shared/types';
import { WIKI_MAP_DETAILS } from '../shared/wikiMapDetails';

export interface ClientMapCollisionAssets {
  data: MapCollisionData;
  occluderCanvas: HTMLCanvasElement;
  sharpenedCanvas: HTMLCanvasElement;
  imgW: number;
  imgH: number;
  sharpW: number;
  sharpH: number;
}

const MAX_CLIENT_MAP_CACHE = 6;
const clientAssetsCache = new Map<string, ClientMapCollisionAssets>();
const failedMaps = new Set<string>();
const snappedNpcMaps = new Set<string>();

function buildSharpenedMapCanvas(
  mapImg: HTMLImageElement,
  imgW: number,
  imgH: number,
): { canvas: HTMLCanvasElement; width: number; height: number } {
  const maxDim = Math.max(imgW, imgH);
  const upscale = Math.max(1, Math.min(2, 2048 / Math.max(1, maxDim)));
  const outW = Math.max(imgW, Math.round(imgW * upscale));
  const outH = Math.max(imgH, Math.round(imgH * upscale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { canvas, width: outW, height: outH };

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(mapImg, 0, 0, outW, outH);

  // One-time halo-clamped 3x3 Unsharp Mask + subtle clarity contrast pass
  try {
    const imgData = ctx.getImageData(0, 0, outW, outH);
    const src = imgData.data;
    const dst = new Uint8ClampedArray(src.length);
    const amount = 0.62;
    const maxDelta = 34;

    // Copy border rows/cols intact
    dst.set(src);

    for (let y = 1; y < outH - 1; y += 1) {
      const row = y * outW;
      const rowUp = (y - 1) * outW;
      const rowDn = (y + 1) * outW;
      for (let x = 1; x < outW - 1; x += 1) {
        const o = (row + x) * 4;
        const a = src[o + 3];
        if (a === 0) continue;

        const r = src[o];
        const g = src[o + 1];
        const b = src[o + 2];

        // Skip near-black void areas so we never introduce noise in empty map margins
        if (r + g + b < 24) continue;

        const oL = o - 4;
        const oR = o + 4;
        const oU = (rowUp + x) * 4;
        const oD = (rowDn + x) * 4;

        const avgR = (src[oL] + src[oR] + src[oU] + src[oD]) * 0.25;
        const avgG = (src[oL + 1] + src[oR + 1] + src[oU + 1] + src[oD + 1]) * 0.25;
        const avgB = (src[oL + 2] + src[oR + 2] + src[oU + 2] + src[oD + 2]) * 0.25;

        let dR = (r - avgR) * amount;
        let dG = (g - avgG) * amount;
        let dB = (b - avgB) * amount;

        if (dR > maxDelta) dR = maxDelta;
        else if (dR < -maxDelta) dR = -maxDelta;
        if (dG > maxDelta) dG = maxDelta;
        else if (dG < -maxDelta) dG = -maxDelta;
        if (dB > maxDelta) dB = maxDelta;
        else if (dB < -maxDelta) dB = -maxDelta;

        // Subtle midtone clarity (+3.5% contrast)
        dst[o] = (r + dR - 128) * 1.035 + 128;
        dst[o + 1] = (g + dG - 128) * 1.035 + 128;
        dst[o + 2] = (b + dB - 128) * 1.035 + 128;
        dst[o + 3] = a;
      }
    }

    ctx.putImageData(new ImageData(dst, outW, outH), 0, 0);
  } catch {
    // Keep high-quality upscaled canvas if getImageData fails
  }

  return { canvas, width: outW, height: outH };
}

function buildExtraWalkSeeds(mapId: MapId): Array<{ nx: number; ny: number }> {
  const mapDef = MAPS[mapId];
  if (!mapDef) return [];
  const seeds: Array<{ nx: number; ny: number }> = [
    { nx: mapDef.spawnX / mapDef.width, ny: mapDef.spawnY / mapDef.height },
  ];
  for (const pt of mapDef.portals) {
    seeds.push({ nx: pt.x / mapDef.width, ny: pt.y / mapDef.height });
  }
  for (const npc of NPCS) {
    if (npc.mapId === mapId) {
      seeds.push({ nx: npc.x / mapDef.width, ny: npc.y / mapDef.height });
    }
  }
  return seeds;
}

function snapMapEntitiesDeterministically(mapId: MapId): void {
  if (snappedNpcMaps.has(mapId)) return;
  const mapDef = MAPS[mapId];
  if (!mapDef) return;
  snappedNpcMaps.add(mapId);

  if (!isPointInMainWalkableArea(mapId, mapDef.spawnX, mapDef.spawnY, 16, mapDef.width, mapDef.height)) {
    const safeSpawn = snapToWalkableGrid(mapId, mapDef.spawnX, mapDef.spawnY, mapDef.width, mapDef.height, 16, true);
    mapDef.spawnX = safeSpawn.x;
    mapDef.spawnY = safeSpawn.y;
  }

  for (const pt of mapDef.portals) {
    if (!isPointInMainWalkableArea(mapId, pt.x, pt.y, 16, mapDef.width, mapDef.height)) {
      const safePt = snapToWalkableGrid(mapId, pt.x, pt.y, mapDef.width, mapDef.height, 16, true);
      pt.x = safePt.x;
      pt.y = safePt.y;
    }
  }

  const placedNpcs: Array<{ x: number; y: number }> = [];
  for (const npc of NPCS) {
    if (npc.mapId !== mapId) continue;
    const safe = snapNpcToWalkableClearSpot(
      mapId,
      npc.x,
      npc.y,
      mapDef.width,
      mapDef.height,
      14,
      mapDef.portals,
      placedNpcs,
      42,
    );
    npc.x = safe.x;
    npc.y = safe.y;
    placedNpcs.push({ x: npc.x, y: npc.y });
  }
}

function buildOccluderCanvas(
  sourcePixels: Uint8ClampedArray,
  imgW: number,
  imgH: number,
  data: MapCollisionData,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = imgW;
  canvas.height = imgH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const out = ctx.createImageData(imgW, imgH);
  const dst = out.data;
  const G = data.gridSize;
  const occ = data.occluder;

  for (let y = 0; y < imgH; y += 1) {
    const gy = Math.min(G - 1, Math.floor((y / imgH) * G));
    const rowGrid = gy * G;
    const rowPx = y * imgW;
    for (let x = 0; x < imgW; x += 1) {
      const gx = Math.min(G - 1, Math.floor((x / imgW) * G));
      if (occ[rowGrid + gx] !== 1) continue;

      const o = (rowPx + x) * 4;
      const r = sourcePixels[o];
      const g = sourcePixels[o + 1];
      const b = sourcePixels[o + 2];
      // Skip near-black void pixels
      if (r + g + b < 28) continue;

      // Soft edge check against non-occluder neighbors for smooth anti-aliased blending
      let edgeNeighborCount = 0;
      if (gx > 0 && occ[rowGrid + gx - 1] === 0) edgeNeighborCount += 1;
      if (gx + 1 < G && occ[rowGrid + gx + 1] === 0) edgeNeighborCount += 1;
      if (gy > 0 && occ[(gy - 1) * G + gx] === 0) edgeNeighborCount += 1;
      if (gy + 1 < G && occ[(gy + 1) * G + gx] === 0) edgeNeighborCount += 1;

      dst[o] = r;
      dst[o + 1] = g;
      dst[o + 2] = b;
      dst[o + 3] = edgeNeighborCount >= 2 ? 215 : 255;
    }
  }

  ctx.putImageData(out, 0, 0);
  return canvas;
}

export function ensureClientMapCollision(
  mapId: MapId,
  mapImg: HTMLImageElement,
): ClientMapCollisionAssets | null {
  const existing = clientAssetsCache.get(mapId);
  if (existing) return existing;
  if (failedMaps.has(mapId)) return null;
  if (!mapImg.complete || mapImg.naturalWidth === 0 || mapImg.naturalHeight === 0) {
    return null;
  }

  try {
    const imgW = mapImg.naturalWidth;
    const imgH = mapImg.naturalHeight;
    const tmp = document.createElement('canvas');
    tmp.width = imgW;
    tmp.height = imgH;
    const tctx = tmp.getContext('2d', { willReadFrequently: true });
    if (!tctx) return null;
    tctx.drawImage(mapImg, 0, 0, imgW, imgH);
    const imgData = tctx.getImageData(0, 0, imgW, imgH);

    const slug = getAsuraMapSlug(mapId);
    const detail = WIKI_MAP_DETAILS[slug];
    const extraSeeds = buildExtraWalkSeeds(mapId);
    const data = buildMapCollisionFromPixels(imgData.data, imgW, imgH, 4, detail, extraSeeds);
    registerMapCollision(mapId, data);
    snapMapEntitiesDeterministically(mapId);

    const occluderCanvas = buildOccluderCanvas(imgData.data, imgW, imgH, data);
    const sharpened = buildSharpenedMapCanvas(mapImg, imgW, imgH);
    const assets: ClientMapCollisionAssets = {
      data,
      occluderCanvas,
      sharpenedCanvas: sharpened.canvas,
      imgW,
      imgH,
      sharpW: sharpened.width,
      sharpH: sharpened.height,
    };
    if (clientAssetsCache.size >= MAX_CLIENT_MAP_CACHE) {
      const oldest = clientAssetsCache.keys().next().value;
      if (oldest) clientAssetsCache.delete(oldest);
    }
    clientAssetsCache.set(mapId, assets);
    return assets;
  } catch {
    failedMaps.add(mapId);
    return null;
  }
}

export function getClientMapCollisionAssets(mapId: MapId): ClientMapCollisionAssets | null {
  return clientAssetsCache.get(mapId) ?? null;
}

export function hasMapCollisionLoaded(mapId: MapId): boolean {
  return Boolean(getMapCollision(mapId));
}

/**
 * Checks whether an entity at (wx, wy) is occluded by any elevated wall/roof/tree/statue
 * whose base stands strictly south (in front) of the entity's feet.
 */
export function drawEntityWallOcclusion(
  ctx: CanvasRenderingContext2D,
  assets: ClientMapCollisionAssets,
  mapW: number,
  mapH: number,
  wx: number,
  wy: number,
  halfWidth: number,
  spriteHeight: number,
  alpha: number,
): boolean {
  const { data, occluderCanvas, imgW, imgH } = assets;
  const G = data.gridSize;
  const footRow = Math.min(G - 1, Math.max(0, Math.floor((wy / mapH) * G)));

  const colMin = Math.max(0, Math.floor(((wx - halfWidth) / mapW) * G));
  const colMax = Math.min(G - 1, Math.ceil(((wx + halfWidth) / mapW) * G));
  const rowMin = Math.max(0, Math.floor(((wy - spriteHeight) / mapH) * G));
  const rowMax = Math.min(G - 1, Math.ceil(((wy + 16) / mapH) * G));

  const cellWorldW = mapW / G;
  const cellWorldH = mapH / G;
  const cellSrcW = imgW / G;
  const cellSrcH = imgH / G;

  let anyOccluded = false;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  for (let cx = colMin; cx <= colMax; cx += 1) {
    let runStart = -1;
    for (let cy = rowMin; cy <= rowMax + 1; cy += 1) {
      const idx = cy * G + cx;
      const isOcc =
        cy <= rowMax &&
        data.occluder[idx] === 1 &&
        data.baseRow[idx] > footRow;

      if (isOcc) {
        if (runStart < 0) runStart = cy;
      } else if (runStart >= 0) {
        anyOccluded = true;
        const spanRows = cy - runStart;
        ctx.drawImage(
          occluderCanvas,
          cx * cellSrcW,
          runStart * cellSrcH,
          cellSrcW,
          spanRows * cellSrcH,
          cx * cellWorldW,
          runStart * cellWorldH,
          cellWorldW + 0.5,
          spanRows * cellWorldH + 0.5,
        );
        runStart = -1;
      }
    }
  }

  ctx.restore();
  return anyOccluded;
}
