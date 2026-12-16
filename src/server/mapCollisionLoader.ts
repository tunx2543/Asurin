import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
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

const inflightLoads = new Map<string, Promise<MapCollisionData | null>>();
const snappedNpcMaps = new Set<string>();

interface DecodedPng {
  width: number;
  height: number;
  bpp: 3 | 4;
  pixels: Uint8Array;
}

function decodePngBuffer(buf: Buffer): DecodedPng | null {
  if (buf.length < 33) return null;
  // Check PNG signature
  if (
    buf[0] !== 0x89 ||
    buf[1] !== 0x50 ||
    buf[2] !== 0x4e ||
    buf[3] !== 0x47
  ) {
    return null;
  }

  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  const interlace = buf[28];

  if (width === 0 || height === 0 || bitDepth !== 8 || interlace !== 0) {
    return null;
  }

  const idats: Buffer[] = [];
  let palette: Buffer | null = null;
  let offset = 8;

  while (offset + 12 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd > buf.length) break;

    if (type === 'IDAT') {
      idats.push(buf.subarray(dataStart, dataEnd));
    } else if (type === 'PLTE') {
      palette = buf.subarray(dataStart, dataEnd);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (idats.length === 0) return null;
  const raw = zlib.inflateSync(Buffer.concat(idats));

  const srcBpp =
    colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 3 || colorType === 0 ? 1 : colorType === 4 ? 2 : 0;
  if (srcBpp === 0) return null;

  const stride = width * srcBpp;
  if (raw.length < height * (stride + 1)) return null;

  const unfiltered = new Uint8Array(width * height * srcBpp);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    const rowStart = y * (stride + 1) + 1;
    const dst = y * stride;

    for (let i = 0; i < stride; i += 1) {
      const a = i >= srcBpp ? unfiltered[dst + i - srcBpp] : 0;
      const b = y > 0 ? unfiltered[dst - stride + i] : 0;
      const c = y > 0 && i >= srcBpp ? unfiltered[dst - stride + i - srcBpp] : 0;
      let val = raw[rowStart + i];
      if (filter === 1) val = (val + a) & 255;
      else if (filter === 2) val = (val + b) & 255;
      else if (filter === 3) val = (val + ((a + b) >> 1)) & 255;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        val = (val + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
      unfiltered[dst + i] = val;
    }
  }

  if (colorType === 2 || colorType === 6) {
    return {
      width,
      height,
      bpp: srcBpp as 3 | 4,
      pixels: unfiltered,
    };
  }

  // Expand grayscale / indexed PNG to RGB (3 bpp)
  const rgb = new Uint8Array(width * height * 3);
  if (colorType === 3 && palette) {
    for (let i = 0; i < width * height; i += 1) {
      const pi = unfiltered[i] * 3;
      rgb[i * 3] = palette[pi] ?? 0;
      rgb[i * 3 + 1] = palette[pi + 1] ?? 0;
      rgb[i * 3 + 2] = palette[pi + 2] ?? 0;
    }
  } else {
    for (let i = 0; i < width * height; i += 1) {
      const v = unfiltered[i * srcBpp];
      rgb[i * 3] = v;
      rgb[i * 3 + 1] = v;
      rgb[i * 3 + 2] = v;
    }
  }
  return { width, height, bpp: 3, pixels: rgb };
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

export function ensureServerMapCollision(
  mapId: MapId,
  cacheRootDir: string,
  onLoaded?: (data: MapCollisionData) => void,
): Promise<MapCollisionData | null> {
  const existing = getMapCollision(mapId);
  if (existing) {
    if (onLoaded) onLoaded(existing);
    return Promise.resolve(existing);
  }

  const inflight = inflightLoads.get(mapId);
  if (inflight) {
    if (onLoaded) {
      void inflight.then((d) => {
        if (d) onLoaded(d);
      });
    }
    return inflight;
  }

  const slug = getAsuraMapSlug(mapId);
  const cacheFile = path.join(cacheRootDir, 'map', `big_${slug}.png`);

  const task = (async (): Promise<MapCollisionData | null> => {
    try {
      let buf: Buffer | null = null;
      if (fs.existsSync(cacheFile)) {
        const raw = fs.readFileSync(cacheFile);
        if (raw.length > 64) buf = raw;
      }

      if (!buf) {
        const url = `https://asura-wiki.online/assets/img/maps/big_${encodeURIComponent(slug)}.png`;
        const resp = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!resp.ok) return null;
        buf = Buffer.from(await resp.arrayBuffer());
        try {
          fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
          fs.writeFileSync(cacheFile, buf);
        } catch {
          // Non-fatal cache write error
        }
      }

      const decoded = decodePngBuffer(buf);
      if (!decoded) return null;

      const detail = WIKI_MAP_DETAILS[slug];
      const extraSeeds = buildExtraWalkSeeds(mapId);
      const data = buildMapCollisionFromPixels(
        decoded.pixels,
        decoded.width,
        decoded.height,
        decoded.bpp,
        detail,
        extraSeeds,
      );
      registerMapCollision(mapId, data);
      snapMapEntitiesDeterministically(mapId);
      if (onLoaded) onLoaded(data);
      return data;
    } catch {
      return null;
    } finally {
      inflightLoads.delete(mapId);
    }
  })();

  inflightLoads.set(mapId, task);
  return task;
}
