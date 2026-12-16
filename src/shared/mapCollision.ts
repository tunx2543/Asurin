import type { MapId } from './types';
import type { WikiMapDetail } from './wikiMapDetails';

export const COLLISION_GRID_SIZE = 192;

export interface MapCollisionData {
  gridSize: number;
  /** 0 = walkable, 1 = solid structure (wall/building/tree/cliff/statue), 2 = flat blocked (void/water/lava) */
  collision: Uint8Array;
  /** 0 = ground/flat, 1 = elevated vertical structure that occludes actors walking behind its baseRow */
  occluder: Uint8Array;
  /** Bottom-most grid row (inclusive) of the vertical structure column at each occluder cell */
  baseRow: Uint8Array;
  /** 1 = belongs to the primary navigable component of the map, 0 = otherwise */
  mainComponent?: Uint8Array;
}

interface GroundPrototype {
  r: number;
  g: number;
  b: number;
  lum: number;
  std: number;
  edge: number;
  weight: number;
}

const collisionRegistry = new Map<string, MapCollisionData>();

export function registerMapCollision(mapId: MapId, data: MapCollisionData): void {
  collisionRegistry.set(mapId, data);
}

export function getMapCollision(mapId: MapId): MapCollisionData | null {
  return collisionRegistry.get(mapId) ?? null;
}

function isWaterColor(r: number, g: number, b: number, lum: number, std: number): boolean {
  const chroma = Math.max(r, g, b) - Math.min(r, g, b);
  if (chroma < 46) return false;
  // Saturated turquoise / cyan rivers & lakes (e.g. Shire river, Windonia river)
  if (b > r + 44 && g > r + 38 && lum > 72 && std < 18) return true;
  // Saturated deep blue ocean / ponds (excludes pale blue-grey snow roads & icy bridges)
  if (b > r + 52 && b > g + 10 && lum > 48 && lum < 185 && std < 20) return true;
  return false;
}

function isLavaColor(r: number, g: number, b: number, std: number): boolean {
  return r > 185 && g > 55 && g < 155 && b < 68 && (std < 26 || (r > 205 && b < 52 && std < 36));
}

function isTerracottaRoofColor(
  r: number,
  g: number,
  b: number,
  lum: number,
  std: number,
  edge: number,
): boolean {
  // Real pitched terracotta tile roofs have visible shingle texture, unlike flat volcanic/dirt floors
  return r > g + 22 && r > b + 30 && lum >= 62 && lum < 158 && (std > 10 || edge > 28);
}

/**
 * Computes connected components on `collision === 0` cells using 4-connectivity.
 * Returns component ID per cell (-1 if blocked), array of component sizes, and largest component ID.
 */
function computeWalkableComponents(
  collision: Uint8Array,
  G: number,
): { compId: Int32Array; compSizes: number[]; mainCompId: number } {
  const total = G * G;
  const compId = new Int32Array(total);
  compId.fill(-1);
  const compSizes: number[] = [];
  const queue = new Int32Array(total);
  let mainCompId = -1;
  let maxSize = 0;

  for (let i = 0; i < total; i += 1) {
    if (collision[i] !== 0 || compId[i] !== -1) continue;
    const cid = compSizes.length;
    let head = 0;
    let tail = 0;
    queue[tail++] = i;
    compId[i] = cid;

    while (head < tail) {
      const cur = queue[head++];
      const cx = cur % G;
      const cy = (cur - cx) / G;
      if (cx > 0) {
        const nb = cur - 1;
        if (collision[nb] === 0 && compId[nb] === -1) {
          compId[nb] = cid;
          queue[tail++] = nb;
        }
      }
      if (cx + 1 < G) {
        const nb = cur + 1;
        if (collision[nb] === 0 && compId[nb] === -1) {
          compId[nb] = cid;
          queue[tail++] = nb;
        }
      }
      if (cy > 0) {
        const nb = cur - G;
        if (collision[nb] === 0 && compId[nb] === -1) {
          compId[nb] = cid;
          queue[tail++] = nb;
        }
      }
      if (cy + 1 < G) {
        const nb = cur + G;
        if (collision[nb] === 0 && compId[nb] === -1) {
          compId[nb] = cid;
          queue[tail++] = nb;
        }
      }
    }

    compSizes.push(tail);
    if (tail > maxSize) {
      maxSize = tail;
      mainCompId = cid;
    }
  }

  return { compId, compSizes, mainCompId };
}

/**
 * Min-heap for fast deterministic Dijkstra entrance/gatehouse pathfinding on the 192x192 grid.
 */
class MinHeap {
  private keys: Float32Array;
  private vals: Int32Array;
  public size = 0;

  constructor(capacity: number) {
    this.keys = new Float32Array(capacity);
    this.vals = new Int32Array(capacity);
  }

  push(key: number, val: number): void {
    let i = this.size++;
    if (i >= this.keys.length) {
      const nk = new Float32Array(this.keys.length * 2);
      const nv = new Int32Array(this.vals.length * 2);
      nk.set(this.keys);
      nv.set(this.vals);
      this.keys = nk;
      this.vals = nv;
    }
    this.keys[i] = key;
    this.vals[i] = val;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.keys[p] <= this.keys[i]) break;
      const tk = this.keys[p];
      const tv = this.vals[p];
      this.keys[p] = this.keys[i];
      this.vals[p] = this.vals[i];
      this.keys[i] = tk;
      this.vals[i] = tv;
      i = p;
    }
  }

  pop(): { key: number; val: number } {
    const key = this.keys[0];
    const val = this.vals[0];
    const last = --this.size;
    if (last > 0) {
      this.keys[0] = this.keys[last];
      this.vals[0] = this.vals[last];
      let i = 0;
      while (true) {
        const l = i * 2 + 1;
        const r = l + 1;
        let s = i;
        if (l < last && this.keys[l] < this.keys[s]) s = l;
        if (r < last && this.keys[r] < this.keys[s]) s = r;
        if (s === i) break;
        const tk = this.keys[s];
        const tv = this.vals[s];
        this.keys[s] = this.keys[i];
        this.vals[s] = this.vals[i];
        this.keys[i] = tk;
        this.vals[i] = tv;
        i = s;
      }
    }
    return { key, val };
  }
}

export function buildMapCollisionFromPixels(
  pixels: Uint8Array | Uint8ClampedArray,
  imgW: number,
  imgH: number,
  bpp: 3 | 4,
  detail?: WikiMapDetail,
  extraWalkSeeds?: Array<{ nx: number; ny: number }>,
): MapCollisionData {
  const G = COLLISION_GRID_SIZE;
  const total = G * G;
  const stepX = imgW / G;
  const stepY = imgH / G;

  const cellR = new Float32Array(total);
  const cellG = new Float32Array(total);
  const cellB = new Float32Array(total);
  const cellLum = new Float32Array(total);
  const cellStd = new Float32Array(total);
  const cellDark = new Float32Array(total);
  const cellEdge = new Float32Array(total);

  for (let cy = 0; cy < G; cy += 1) {
    const y0 = Math.floor(cy * stepY);
    const y1 = Math.min(imgH, Math.max(y0 + 1, Math.floor((cy + 1) * stepY)));
    for (let cx = 0; cx < G; cx += 1) {
      const x0 = Math.floor(cx * stepX);
      const x1 = Math.min(imgW, Math.max(x0 + 1, Math.floor((cx + 1) * stepX)));
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let dark = 0;
      let edge = 0;
      let cnt = 0;

      for (let y = y0; y < y1; y += 1) {
        const rowOff = y * imgW;
        for (let x = x0; x < x1; x += 1) {
          const o = (rowOff + x) * bpp;
          const r = pixels[o];
          const g = pixels[o + 1];
          const b = pixels[o + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          sr += r;
          sg += g;
          sb += b;
          if (lum < 38) dark += 1;
          if (x + 1 < imgW && y + 1 < imgH) {
            const oR = (rowOff + x + 1) * bpp;
            const oD = ((y + 1) * imgW + x) * bpp;
            const lumR = 0.299 * pixels[oR] + 0.587 * pixels[oR + 1] + 0.114 * pixels[oR + 2];
            const lumD = 0.299 * pixels[oD] + 0.587 * pixels[oD + 1] + 0.114 * pixels[oD + 2];
            edge += Math.abs(lum - lumR) + Math.abs(lum - lumD);
          }
          cnt += 1;
        }
      }

      const idx = cy * G + cx;
      const invCnt = 1 / Math.max(1, cnt);
      const mr = sr * invCnt;
      const mg = sg * invCnt;
      const mb = sb * invCnt;
      cellR[idx] = mr;
      cellG[idx] = mg;
      cellB[idx] = mb;
      cellLum[idx] = 0.299 * mr + 0.587 * mg + 0.114 * mb;
      cellDark[idx] = dark * invCnt;
      cellEdge[idx] = edge * invCnt;

      let diff = 0;
      for (let y = y0; y < y1; y += 1) {
        const rowOff = y * imgW;
        for (let x = x0; x < x1; x += 1) {
          const o = (rowOff + x) * bpp;
          diff +=
            Math.abs(pixels[o] - mr) +
            Math.abs(pixels[o + 1] - mg) +
            Math.abs(pixels[o + 2] - mb);
        }
      }
      cellStd[idx] = diff / Math.max(1, cnt * 3);
    }
  }

  // 1. Hard void rectangles from wiki map metadata (32x32 grid)
  const isVoid = new Uint8Array(total);
  if (detail?.v) {
    for (const [vx, vy, vw, vh] of detail.v) {
      const x0 = Math.max(0, Math.floor((vx / 32) * G));
      const y0 = Math.max(0, Math.floor((vy / 32) * G));
      const x1 = Math.min(G, Math.ceil(((vx + vw) / 32) * G));
      const y1 = Math.min(G, Math.ceil(((vy + vh) / 32) * G));
      for (let y = y0; y < y1; y += 1) {
        const row = y * G;
        for (let x = x0; x < x1; x += 1) {
          isVoid[row + x] = 1;
        }
      }
    }
  }

  // 2. Collect normalized (0..1) walkable seed points from real Asura NPCs, portals, and spawn
  const normalizedSeeds: Array<{ nx: number; ny: number; isPrimary: boolean; isPortal: boolean }> = [];
  if (detail) {
    const safeG = Math.max(1, detail.g);
    if (detail.s) {
      normalizedSeeds.push({
        nx: (detail.s[0] + 0.5) / 32,
        ny: (detail.s[1] + 0.5) / 32,
        isPrimary: true,
        isPortal: false,
      });
    }
    for (const p of detail.p ?? []) {
      normalizedSeeds.push({
        nx: (p[0] + 0.5) / safeG,
        ny: (p[1] + 0.5) / safeG,
        isPrimary: true,
        isPortal: true,
      });
    }
    for (const n of detail.n ?? []) {
      normalizedSeeds.push({
        nx: (n[0] + 0.5) / safeG,
        ny: (n[1] + 0.5) / safeG,
        isPrimary: true,
        isPortal: false,
      });
    }
  }
  if (extraWalkSeeds) {
    for (let i = 0; i < extraWalkSeeds.length; i += 1) {
      const s = extraWalkSeeds[i];
      // Index 0 in extraWalkSeeds is spawn; remaining are portals/NPCs
      normalizedSeeds.push({ nx: s.nx, ny: s.ny, isPrimary: false, isPortal: i > 0 });
    }
  }

  // 3. Build adaptive ground color prototypes from real walkable seed locations
  const seedGridCells: number[] = [];
  const portalSeedCells: number[] = [];
  const prototypes: GroundPrototype[] = [];

  const mergePrototype = (
    r: number,
    g: number,
    b: number,
    lum: number,
    std: number,
    edge: number,
    distThresh = 24,
  ) => {
    for (const p of prototypes) {
      if (Math.hypot(p.r - r, p.g - g, p.b - b) < distThresh) {
        const nw = p.weight + 1;
        p.r = (p.r * p.weight + r) / nw;
        p.g = (p.g * p.weight + g) / nw;
        p.b = (p.b * p.weight + b) / nw;
        p.lum = (p.lum * p.weight + lum) / nw;
        p.std = Math.max(p.std, std);
        p.edge = Math.max(p.edge, edge);
        p.weight = nw;
        return;
      }
    }
    prototypes.push({ r, g, b, lum, std, edge, weight: 1 });
  };

  const addSeedSample = (nx: number, ny: number, allowPrototype: boolean, isPortal: boolean) => {
    const sx = Math.min(G - 1, Math.max(0, Math.floor(nx * G)));
    const sy = Math.min(G - 1, Math.max(0, Math.floor(ny * G)));
    let bestIdx = -1;
    let bestScore = 1e9;
    for (let dy = -3; dy <= 3; dy += 1) {
      const nyCell = sy + dy;
      if (nyCell < 0 || nyCell >= G) continue;
      for (let dx = -3; dx <= 3; dx += 1) {
        const nxCell = sx + dx;
        if (nxCell < 0 || nxCell >= G) continue;
        const i = nyCell * G + nxCell;
        if (isVoid[i] || cellLum[i] < 24) continue;
        if (isWaterColor(cellR[i], cellG[i], cellB[i], cellLum[i], cellStd[i])) continue;
        const sc = cellStd[i] + cellEdge[i] * 0.35 + cellDark[i] * 90 + (Math.abs(dx) + Math.abs(dy)) * 3;
        if (sc < bestScore) {
          bestScore = sc;
          bestIdx = i;
        }
      }
    }
    if (bestIdx < 0) return;
    seedGridCells.push(bestIdx);
    if (isPortal) portalSeedCells.push(bestIdx);
    if (!allowPrototype) return;

    // Avoid polluting prototypes with dense bushes/roofs/trees if a seed landed right on foliage
    if (cellStd[bestIdx] > 23 || cellEdge[bestIdx] > 56 || cellDark[bestIdx] > 0.22) return;
    if (
      isTerracottaRoofColor(
        cellR[bestIdx],
        cellG[bestIdx],
        cellB[bestIdx],
        cellLum[bestIdx],
        cellStd[bestIdx],
        cellEdge[bestIdx],
      )
    ) {
      return;
    }

    mergePrototype(
      cellR[bestIdx],
      cellG[bestIdx],
      cellB[bestIdx],
      cellLum[bestIdx],
      cellStd[bestIdx],
      cellEdge[bestIdx],
    );
  };

  for (const s of normalizedSeeds) {
    if (s.isPrimary) addSeedSample(s.nx, s.ny, true, s.isPortal);
  }
  if (prototypes.length < 2) {
    for (const s of normalizedSeeds) {
      if (!s.isPrimary) addSeedSample(s.nx, s.ny, true, s.isPortal);
    }
  } else {
    for (const s of normalizedSeeds) {
      if (!s.isPrimary) addSeedSample(s.nx, s.ny, false, s.isPortal);
    }
  }

  // Fallback if map had no clean non-black wiki seeds: sample smooth mid-brightness regions
  if (prototypes.length === 0) {
    for (let cy = 14; cy < G - 14; cy += 10) {
      for (let cx = 14; cx < G - 14; cx += 10) {
        const i = cy * G + cx;
        if (isVoid[i] || cellLum[i] < 32 || cellDark[i] > 0.22 || cellStd[i] > 18) continue;
        if (isWaterColor(cellR[i], cellG[i], cellB[i], cellLum[i], cellStd[i])) continue;
        addSeedSample((cx + 0.5) / G, (cy + 0.5) / G, true, false);
      }
    }
  }

  // 3b. Auto-discover smooth flat secondary roads / dirt paths / snow avenues / volcanic cave floors!
  //     Prevents dirt roads, icy cobblestone avenues, or dark cave floors from being blocked when seeds sat elsewhere.
  const maxPrimaryLum = prototypes.reduce((m, p) => Math.max(m, p.lum), 0);
  const minPrimaryLum = prototypes.length > 0 ? prototypes.reduce((m, p) => Math.min(m, p.lum), 255) : 40;
  const isSnowBiome = maxPrimaryLum > 205;
  const isDarkBiome = prototypes.length === 0 || minPrimaryLum < 95;
  const roadMinLum = isSnowBiome ? 132 : isDarkBiome ? 40 : 96;
  const roadMaxLum = isSnowBiome ? 235 : 204;
  const roadMaxStd = isSnowBiome ? 16.5 : 11.5;
  const roadMaxEdge = isSnowBiome ? 34 : 28;
  const roadClusters: GroundPrototype[] = [];

  for (let cy = 4; cy < G - 4; cy += 3) {
    const row = cy * G;
    for (let cx = 4; cx < G - 4; cx += 3) {
      const i = row + cx;
      if (isVoid[i]) continue;
      const lum = cellLum[i];
      if (lum < roadMinLum || lum > roadMaxLum) continue;
      if (cellStd[i] > roadMaxStd || cellEdge[i] > roadMaxEdge || cellDark[i] > 0.04) continue;
      const r = cellR[i];
      const g = cellG[i];
      const b = cellB[i];
      if (isWaterColor(r, g, b, lum, cellStd[i])) continue;
      if (isLavaColor(r, g, b, cellStd[i])) continue;
      if (isTerracottaRoofColor(r, g, b, lum, cellStd[i], cellEdge[i])) continue;
      // Avoid flat bright white plaster building walls (high lum, almost zero chroma, near-zero std)
      const chroma = Math.max(r, g, b) - Math.min(r, g, b);
      if (lum > 195 && chroma < 14 && cellStd[i] < 4) continue;

      let merged = false;
      for (const rc of roadClusters) {
        if (Math.hypot(rc.r - r, rc.g - g, rc.b - b) < 22) {
          const nw = rc.weight + 1;
          rc.r = (rc.r * rc.weight + r) / nw;
          rc.g = (rc.g * rc.weight + g) / nw;
          rc.b = (rc.b * rc.weight + b) / nw;
          rc.lum = (rc.lum * rc.weight + lum) / nw;
          rc.std = Math.max(rc.std, cellStd[i]);
          rc.edge = Math.max(rc.edge, cellEdge[i]);
          rc.weight = nw;
          merged = true;
          break;
        }
      }
      if (!merged) {
        roadClusters.push({ r, g, b, lum, std: cellStd[i], edge: cellEdge[i], weight: 1 });
      }
    }
  }

  for (const rc of roadClusters) {
    // At stride 3x3, weight >= 8 represents ~72+ smooth flat road/path cells
    if (rc.weight >= 8) {
      mergePrototype(
        rc.r,
        rc.g,
        rc.b,
        rc.lum,
        Math.min(isSnowBiome ? 18 : 14, rc.std),
        Math.min(isSnowBiome ? 36 : 30, rc.edge),
        20,
      );
    }
  }

  prototypes.sort((a, b) => b.weight - a.weight);
  const activeProtos = prototypes.slice(0, 12);

  // 4. Raw pixel-to-cell classification:
  //    0 = walkable ground, 1 = elevated vertical structure, 2 = flat blocked (void/water/lava)
  const raw = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    if (isVoid[i] || cellLum[i] < 18) {
      raw[i] = 2;
      continue;
    }

    const r = cellR[i];
    const g = cellG[i];
    const b = cellB[i];
    const lum = cellLum[i];
    const std = cellStd[i];

    if (isWaterColor(r, g, b, lum, std) || isLavaColor(r, g, b, std)) {
      raw[i] = 2;
      continue;
    }

    let minDist = 1e9;
    let bestP: GroundPrototype | undefined;
    for (const p of activeProtos) {
      const dr = r - p.r;
      const dg = g - p.g;
      const db = b - p.b;
      const dRgb = Math.hypot(dr, dg, db);
      const c1 = (r - g) - (p.r - p.g);
      const c2 = (g - b) - (p.g - p.b);
      const c3 = (r - b) - (p.r - p.b);
      const dChr = Math.hypot(c1, c2, c3);
      const score = dRgb * 0.68 + dChr * 0.82;
      if (score < minDist) {
        minDist = score;
        bestP = p;
      }
    }

    const maxStd = Math.max(24, (bestP?.std ?? 15) + 13);
    const maxEdge = Math.max(46, (bestP?.edge ?? 28) + 24);
    const tooBrightPlasterWall =
      Boolean(bestP && bestP.lum < 195 && lum > bestP.lum + 26 && std < 7);

    if (
      minDist <= 42 &&
      !tooBrightPlasterWall &&
      cellDark[i] < 0.30 &&
      std <= maxStd &&
      cellEdge[i] <= maxEdge
    ) {
      raw[i] = 0;
    } else {
      raw[i] = 1;
    }
  }

  // 4b. Bridge detection over water:
  //     Wooden/stone bridges spanning rivers/lakes have water (2, !isVoid) on opposite sides
  //     and connect walkable land banks on their ends. Never block real bridges!
  const isBridgeCell = new Uint8Array(total);
  const hasWaterDir = (cx: number, cy: number, dx: number, dy: number): boolean => {
    for (let step = 1; step <= 4; step += 1) {
      const nx = cx + dx * step;
      const ny = cy + dy * step;
      if (nx < 0 || nx >= G || ny < 0 || ny >= G) return false;
      const idx = ny * G + nx;
      if (raw[idx] === 2 && !isVoid[idx]) return true;
    }
    return false;
  };

  for (let cy = 2; cy < G - 2; cy += 1) {
    const row = cy * G;
    for (let cx = 2; cx < G - 2; cx += 1) {
      const i = row + cx;
      if (raw[i] !== 1 || isVoid[i]) continue;
      if (cellLum[i] < 82 || cellDark[i] > 0.16 || cellEdge[i] > 64) continue;
      const waterNW_SE = hasWaterDir(cx, cy, -1, -1) && hasWaterDir(cx, cy, 1, 1);
      const waterNE_SW = hasWaterDir(cx, cy, 1, -1) && hasWaterDir(cx, cy, -1, 1);
      const waterN_S = hasWaterDir(cx, cy, 0, -1) && hasWaterDir(cx, cy, 0, 1);
      const waterE_W = hasWaterDir(cx, cy, -1, 0) && hasWaterDir(cx, cy, 1, 0);
      if (waterNW_SE || waterNE_SW || waterN_S || waterE_W) {
        isBridgeCell[i] = 1;
      }
    }
  }
  // Expand bridge cells slightly into adjacent bridge deck/ramp tiles touching walkable land
  for (let pass = 0; pass < 2; pass += 1) {
    const nextBridge = new Uint8Array(isBridgeCell);
    for (let cy = 1; cy < G - 1; cy += 1) {
      const row = cy * G;
      for (let cx = 1; cx < G - 1; cx += 1) {
        const i = row + cx;
        if (isBridgeCell[i] || raw[i] !== 1 || isVoid[i]) continue;
        if (cellLum[i] < 85 || cellDark[i] > 0.15 || cellEdge[i] > 60) continue;
        let adjBridge = 0;
        let adjLandOrWater = false;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if (dx === 0 && dy === 0) continue;
            const nb = (cy + dy) * G + (cx + dx);
            if (isBridgeCell[nb]) adjBridge += 1;
            if (raw[nb] === 0 || (raw[nb] === 2 && !isVoid[nb])) adjLandOrWater = true;
          }
        }
        if (adjBridge >= 2 && adjLandOrWater) {
          nextBridge[i] = 1;
        }
      }
    }
    isBridgeCell.set(nextBridge);
  }
  for (let i = 0; i < total; i += 1) {
    if (isBridgeCell[i]) {
      raw[i] = 0;
    }
  }

  // 5. Gentle morphological cleanup that NEVER bricks up narrow doorways or alleys:
  //    (A) Seal only true 1-cell enclosed pinholes surrounded on ALL 4 cardinal sides and >=7/8 neighbors
  const filled = new Uint8Array(raw);
  for (let cy = 1; cy < G - 1; cy += 1) {
    const row = cy * G;
    for (let cx = 1; cx < G - 1; cx += 1) {
      const i = row + cx;
      if (raw[i] !== 0) continue;
      if (
        raw[i - 1] === 1 &&
        raw[i + 1] === 1 &&
        raw[i - G] === 1 &&
        raw[i + G] === 1
      ) {
        let structNeighbors = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          const nr = (cy + dy) * G;
          for (let dx = -1; dx <= 1; dx += 1) {
            if ((dx !== 0 || dy !== 0) && raw[nr + cx + dx] === 1) {
              structNeighbors += 1;
            }
          }
        }
        if (structNeighbors >= 7) {
          filled[i] = 1;
        }
      }
    }
  }

  //    (B) De-speckle tiny isolated <= 3-cell obstacle speckles on open streets (lamps, pebbles, floor decals)
  const clean = new Uint8Array(filled);
  for (let cy = 1; cy < G - 1; cy += 1) {
    const row = cy * G;
    for (let cx = 1; cx < G - 1; cx += 1) {
      const i = row + cx;
      if (filled[i] !== 1) continue;
      let blockedNeighbors = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const nr = (cy + dy) * G;
        for (let dx = -1; dx <= 1; dx += 1) {
          if ((dx !== 0 || dy !== 0) && filled[nr + cx + dx] !== 0) {
            blockedNeighbors += 1;
          }
        }
      }
      if (blockedNeighbors <= 2) {
        clean[i] = 0;
      }
    }
  }
  // Remove tiny 1..3-cell disconnected structure specks completely surrounded by walkable ground
  {
    const seen = new Uint8Array(total);
    const speckBuf: number[] = [];
    for (let cy = 1; cy < G - 1; cy += 1) {
      const row = cy * G;
      for (let cx = 1; cx < G - 1; cx += 1) {
        const start = row + cx;
        if (clean[start] !== 1 || seen[start]) continue;
        speckBuf.length = 0;
        speckBuf.push(start);
        seen[start] = 1;
        let head = 0;
        let touchesNonWalk = false;
        let tooBig = false;
        while (head < speckBuf.length) {
          const cur = speckBuf[head++];
          const sx = cur % G;
          const sy = (cur - sx) / G;
          for (let dy = -1; dy <= 1; dy += 1) {
            const ny = sy + dy;
            if (ny < 0 || ny >= G) {
              touchesNonWalk = true;
              continue;
            }
            for (let dx = -1; dx <= 1; dx += 1) {
              if (dx === 0 && dy === 0) continue;
              const nx = sx + dx;
              if (nx < 0 || nx >= G) {
                touchesNonWalk = true;
                continue;
              }
              const nb = ny * G + nx;
              if (clean[nb] === 2) {
                touchesNonWalk = true;
              } else if (clean[nb] === 1 && !seen[nb]) {
                seen[nb] = 1;
                speckBuf.push(nb);
                if (speckBuf.length > 3) tooBig = true;
              }
            }
          }
        }
        if (!tooBig && !touchesNonWalk && speckBuf.length <= 3) {
          for (const cell of speckBuf) {
            clean[cell] = 0;
          }
        }
      }
    }
  }

  // 6. Base-Anchored 2:1 Isometric Collision & Walk-Behind Occluder Separation!
  //    In isometric maps, walls, trees, fences, stalls, and buildings stand on a ground BASE at `bot`
  //    while their upper body/roof/canopy projects vertically upward over the walkway behind them.
  //    We keep ONLY the true ground base solid (`collision = 1`) and mark the entire vertical body
  //    as `occluder = 1` with `baseRow = bot` so actors walk freely behind walls/trees/roofs while
  //    those structures smoothly turn semi-transparent in front of them.
  const collision = new Uint8Array(clean);
  const occluder = new Uint8Array(total);
  const baseRow = new Uint8Array(total);

  // Scale isometric vertical projection height to the map's authentic tile grid size
  const mapTiles = detail?.g ?? 160;
  const cellsPerTile = G / Math.max(48, Math.min(320, mapTiles));
  const maxProjH = Math.max(4, Math.min(11, Math.round(6.0 * cellsPerTile)));
  const minWallBase = mapTiles <= 104 ? 3 : 2;

  const colRunTop = new Int16Array(total).fill(-1);
  const colRunBot = new Int16Array(total).fill(-1);

  for (let cx = 0; cx < G; cx += 1) {
    let cy = 0;
    while (cy < G) {
      if (clean[cy * G + cx] !== 1) {
        cy += 1;
        continue;
      }
      const top = cy;
      while (cy < G && clean[cy * G + cx] === 1) {
        cy += 1;
      }
      const bot = cy - 1;
      const span = bot - top + 1;

      let darkSum = 0;
      let lumSum = 0;
      for (let y = top; y <= bot; y += 1) {
        const idx = y * G + cx;
        occluder[idx] = 1;
        baseRow[idx] = Math.min(255, bot);
        colRunTop[idx] = top;
        colRunBot[idx] = bot;
        darkSum += cellDark[idx];
        lumSum += cellLum[idx];
      }

      // Check if there is walkable ground behind (north of) this elevated structure
      const northWalkable = top > 0 && clean[(top - 1) * G + cx] === 0;
      if (!northWalkable || span <= minWallBase) continue;

      // Keep cliff edges / lava ledges / riverbanks tight so actors never walk out over a drop-off
      const southIsFluid = bot + 1 < G && clean[(bot + 1) * G + cx] === 2;
      const isSheerDarkCliff = darkSum / span > 0.42 && lumSum / span < 56;

      if (southIsFluid || isSheerDarkCliff) {
        const cliffTrim = Math.min(2, Math.max(0, span - minWallBase));
        for (let y = top; y < top + cliffTrim; y += 1) {
          collision[y * G + cx] = 0;
        }
      } else {
        // Inverse vertical projection: remove upper wall/roof/canopy height while anchoring solid base at `bot`!
        // - Thin walls/fences/stalls/trees (span <= maxProjH + minWallBase) keep ONLY their bottom `minWallBase`-cell ground base!
        // - Deep buildings keep their exact isometric ground footprint (`span - maxProjH` rows at the bottom).
        const trim = Math.min(maxProjH, Math.max(0, span - minWallBase));
        for (let y = top; y < top + trim; y += 1) {
          collision[y * G + cx] = 0;
        }
      }
    }
  }

  // 6b. Release floating overhanging side-canopy leaves of isolated trees so ONLY the grounded trunk base blocks!
  //     A tree's left/right leafy wings hover 2+ rows higher than its central trunk base above walkable ground.
  for (let cx = 2; cx < G - 2; cx += 1) {
    let cy = 1;
    while (cy < G - 2) {
      const idx = cy * G + cx;
      if (colRunTop[idx] !== cy) {
        cy += 1;
        continue;
      }
      const top = cy;
      const bot = colRunBot[idx];
      const span = bot - top + 1;
      cy = bot + 1;

      if (span > maxProjH + 2) continue;
      if (clean[(bot + 1) * G + cx] !== 0) continue; // Must hover above walkable ground

      let greenCells = 0;
      for (let y = top; y <= bot; y += 1) {
        const ci = y * G + cx;
        if (cellG[ci] > cellR[ci] + 10 && cellG[ci] > cellB[ci] + 14) {
          greenCells += 1;
        }
      }
      if (greenCells / span < 0.5) continue;

      // Check if a connected tree trunk exists within ±3 columns extending strictly deeper south
      let deeperTrunkBot = bot;
      const midY = (top + bot) >> 1;
      for (let dx = -3; dx <= 3; dx += 1) {
        if (dx === 0) continue;
        const nx = cx + dx;
        if (nx < 0 || nx >= G) continue;
        const nbIdx = midY * G + nx;
        if (colRunBot[nbIdx] > deeperTrunkBot) {
          deeperTrunkBot = colRunBot[nbIdx];
        }
      }

      if (deeperTrunkBot >= bot + 2) {
        // Floating side foliage: walkable underneath, still occludes overhead relative to the tree's trunk base!
        for (let y = top; y <= bot; y += 1) {
          const ci = y * G + cx;
          collision[ci] = 0;
          baseRow[ci] = Math.min(255, deeperTrunkBot);
        }
      }
    }
  }

  // 7. Seal tiny disconnected rooftop gardens / decorative planters (< 120 cells without a portal)
  {
    const portalSet = new Set(portalSeedCells);
    const { compId, compSizes } = computeWalkableComponents(collision, G);
    const keepComp = new Uint8Array(compSizes.length);
    for (let c = 0; c < compSizes.length; c += 1) {
      if (compSizes[c] >= 120) keepComp[c] = 1;
    }
    for (const pIdx of portalSet) {
      const c = compId[pIdx];
      if (c >= 0 && compSizes[c] >= 24) keepComp[c] = 1;
    }
    for (let i = 0; i < total; i += 1) {
      const c = compId[i];
      if (c >= 0 && !keepComp[c]) {
        collision[i] = 1;
      }
    }
  }

  // 8. Smart Gatehouse / Archway / Entrance & Path Connectivity Pass!
  //    Connects every major walkable district (>= 240 cells) and every real non-void portal
  //    to the main walkable component through the narrowest, lowest-cost gate/archway/path gap
  //    (preserving occluder = 1 overhead so arches and overhanging branches turn translucent!).
  {
    // Precompute distance from each blocked cell to nearest walkable cell (thin walls/gates have low depth, thick buildings have high depth)
    const wallDepth = new Uint8Array(total);
    wallDepth.fill(255);
    const dQueue = new Int32Array(total);
    let dh = 0;
    let dt = 0;
    for (let i = 0; i < total; i += 1) {
      if (collision[i] === 0) {
        wallDepth[i] = 0;
        dQueue[dt++] = i;
      }
    }
    while (dh < dt) {
      const cur = dQueue[dh++];
      const nd = wallDepth[cur] + 1;
      if (nd > 20) continue;
      const cx = cur % G;
      const cy = (cur - cx) / G;
      if (cx > 0 && wallDepth[cur - 1] > nd) {
        wallDepth[cur - 1] = nd;
        dQueue[dt++] = cur - 1;
      }
      if (cx + 1 < G && wallDepth[cur + 1] > nd) {
        wallDepth[cur + 1] = nd;
        dQueue[dt++] = cur + 1;
      }
      if (cy > 0 && wallDepth[cur - G] > nd) {
        wallDepth[cur - G] = nd;
        dQueue[dt++] = cur - G;
      }
      if (cy + 1 < G && wallDepth[cur + G] > nd) {
        wallDepth[cur + G] = nd;
        dQueue[dt++] = cur + G;
      }
    }

    const cellStepCost = (idx: number): number => {
      if (collision[idx] === 0) return 0;
      if (isVoid[idx] || cellLum[idx] < 14) return 1e6;
      if (collision[idx] === 2) return 950; // Water/lava: avoid unless no land route
      const depth = Math.min(20, wallDepth[idx]);
      let cost = 6 + depth * depth * 4.8 + cellEdge[idx] * 0.18 + cellStd[idx] * 0.35;
      if (
        isTerracottaRoofColor(
          cellR[idx],
          cellG[idx],
          cellB[idx],
          cellLum[idx],
          cellStd[idx],
          cellEdge[idx],
        )
      ) {
        cost += 85; // Strongly avoid carving through house roofs; prefer gates/archways/paths!
      }
      if (cellDark[idx] > 0.45 && cellLum[idx] < 55) {
        cost += 55; // Avoid dark cliffs/chasms
      }
      return cost;
    };

    const carveEntrancePath = (
      parent: Int32Array,
      endIdx: number,
      maxBlockedSteps: number,
    ): boolean => {
      const pathCells: number[] = [];
      let blockedCount = 0;
      let cur = endIdx;
      while (cur >= 0) {
        pathCells.push(cur);
        if (collision[cur] !== 0) blockedCount += 1;
        cur = parent[cur];
      }
      if (blockedCount === 0 || blockedCount > maxBlockedSteps) {
        return false;
      }
      // Carve a comfortable 3-cell-wide archway/path corridor (preserving occluder = 1 overhead!)
      for (const pIdx of pathCells) {
        if (collision[pIdx] === 0) continue;
        const px = pIdx % G;
        const py = (pIdx - px) / G;
        for (let dy = -1; dy <= 1; dy += 1) {
          const ny = py + dy;
          if (ny < 1 || ny >= G - 1) continue;
          for (let dx = -1; dx <= 1; dx += 1) {
            const nx = px + dx;
            if (nx < 1 || nx >= G - 1) continue;
            const nb = ny * G + nx;
            if (isVoid[nb] || cellLum[nb] < 14) continue;
            // Don't carve into open water except directly on the path centerline
            if (collision[nb] === 2 && (dx !== 0 || dy !== 0)) continue;
            collision[nb] = 0;
          }
        }
      }
      return true;
    };

    const dist = new Float32Array(total);
    const parent = new Int32Array(total);

    // Connect disconnected large walkable areas (avenues, courtyards, forest clearings) via their narrowest gates/trails
    for (let iter = 0; iter < 14; iter += 1) {
      const { compId, compSizes, mainCompId } = computeWalkableComponents(collision, G);
      if (mainCompId < 0) break;

      // Identify targets: other large walkable areas (>= 220 cells) or areas holding a portal
      const targetComps = new Uint8Array(compSizes.length);
      let anyTarget = false;
      for (let c = 0; c < compSizes.length; c += 1) {
        if (c !== mainCompId && compSizes[c] >= 220) {
          targetComps[c] = 1;
          anyTarget = true;
        }
      }
      for (const pIdx of portalSeedCells) {
        const c = compId[pIdx];
        if (c >= 0 && c !== mainCompId) {
          targetComps[c] = 1;
          anyTarget = true;
        }
      }
      if (!anyTarget) break;

      dist.fill(1e9);
      parent.fill(-1);
      const heap = new MinHeap(total);

      // Seed Dijkstra with border cells of mainComp
      for (let cy = 1; cy < G - 1; cy += 1) {
        const row = cy * G;
        for (let cx = 1; cx < G - 1; cx += 1) {
          const i = row + cx;
          if (compId[i] !== mainCompId) continue;
          if (
            compId[i - 1] !== mainCompId ||
            compId[i + 1] !== mainCompId ||
            compId[i - G] !== mainCompId ||
            compId[i + G] !== mainCompId
          ) {
            dist[i] = 0;
            heap.push(0, i);
          }
        }
      }

      let foundEnd = -1;
      const maxSearchCost = 2800;
      // 4-connected cardinal steps match computeWalkableComponents so diagonal pinches always open cleanly
      const dirs: Array<[number, number]> = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];

      while (heap.size > 0) {
        const { key: d, val: cur } = heap.pop();
        if (d > dist[cur]) continue;
        if (d > maxSearchCost) break;
        const cId = compId[cur];
        if (cId >= 0 && targetComps[cId]) {
          foundEnd = cur;
          break;
        }

        const cx = cur % G;
        const cy = (cur - cx) / G;
        for (const [dx, dy] of dirs) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 1 || nx >= G - 1 || ny < 1 || ny >= G - 1) continue;
          const nb = ny * G + nx;
          const stepC = cellStepCost(nb);
          if (stepC >= 1e5) continue;
          const nd = d + stepC;
          if (nd < dist[nb]) {
            dist[nb] = nd;
            parent[nb] = cur;
            heap.push(nd, nb);
          }
        }
      }

      if (foundEnd < 0) break;
      const carved = carveEntrancePath(parent, foundEnd, 22);
      if (!carved) break;
    }

    // Also ensure every non-void portal seed cell itself has a clear doorway connected to mainComp
    const { compId: postCompId, mainCompId: postMain } = computeWalkableComponents(collision, G);
    if (postMain >= 0) {
      for (const pIdx of portalSeedCells) {
        if (isVoid[pIdx] || cellLum[pIdx] < 18) continue;
        if (postCompId[pIdx] === postMain) continue;
        // Local Dijkstra from pIdx outward until it hits postMain (within 24 steps)
        dist.fill(1e9);
        parent.fill(-1);
        const heap = new MinHeap(4096);
        dist[pIdx] = 0;
        heap.push(0, pIdx);
        let hitMain = -1;
        let expanded = 0;
        while (heap.size > 0 && expanded < 8000) {
          const { key: d, val: cur } = heap.pop();
          if (d > dist[cur]) continue;
          if (d > 2800) break;
          expanded += 1;
          if (postCompId[cur] === postMain) {
            hitMain = cur;
            break;
          }
          const cx = cur % G;
          const cy = (cur - cx) / G;
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ] as const) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 1 || nx >= G - 1 || ny < 1 || ny >= G - 1) continue;
            const nb = ny * G + nx;
            const stepC = cellStepCost(nb);
            if (stepC >= 1e5) continue;
            const nd = d + stepC;
            if (nd < dist[nb]) {
              dist[nb] = nd;
              parent[nb] = cur;
              heap.push(nd, nb);
            }
          }
        }
        if (hitMain >= 0) {
          carveEntrancePath(parent, hitMain, 24);
        }
      }
    }
  }

  // Safety fallback: if classification became overly strict (< 2% walkable), ensure seed areas stay open
  let walkableTotal = 0;
  for (let i = 0; i < total; i += 1) {
    if (collision[i] === 0) walkableTotal += 1;
  }
  if (walkableTotal < total * 0.02) {
    for (const idx of seedGridCells) {
      const sx = idx % G;
      const sy = (idx - sx) / G;
      for (let dy = -3; dy <= 3; dy += 1) {
        for (let dx = -3; dx <= 3; dx += 1) {
          const nx = sx + dx;
          const ny = sy + dy;
          if (nx >= 0 && nx < G && ny >= 0 && ny < G && !isVoid[ny * G + nx]) {
            collision[ny * G + nx] = 0;
          }
        }
      }
    }
  }

  // Record final primary navigable component mask so spawn/portals/NPCs snap cleanly onto connected ground
  const { compId: finalCompId, mainCompId: finalMainId } = computeWalkableComponents(collision, G);
  const mainComponent = new Uint8Array(total);
  if (finalMainId >= 0) {
    for (let i = 0; i < total; i += 1) {
      if (finalCompId[i] === finalMainId) {
        mainComponent[i] = 1;
      }
    }
  }

  return {
    gridSize: G,
    collision,
    occluder,
    baseRow,
    mainComponent,
  };
}

function isCellWalkable(data: MapCollisionData, wx: number, wy: number, mapW: number, mapH: number): boolean {
  const G = data.gridSize;
  const cx = Math.floor((wx / mapW) * G);
  const cy = Math.floor((wy / mapH) * G);
  if (cx < 0 || cx >= G || cy < 0 || cy >= G) return false;
  return data.collision[cy * G + cx] === 0;
}

function isCellInMainComponent(
  data: MapCollisionData,
  wx: number,
  wy: number,
  mapW: number,
  mapH: number,
): boolean {
  const G = data.gridSize;
  const cx = Math.floor((wx / mapW) * G);
  const cy = Math.floor((wy / mapH) * G);
  if (cx < 0 || cx >= G || cy < 0 || cy >= G) return false;
  if (data.collision[cy * G + cx] !== 0) return false;
  if (!data.mainComponent) return true;
  return data.mainComponent[cy * G + cx] === 1;
}

export function isPointWalkableOnGrid(
  mapId: MapId,
  wx: number,
  wy: number,
  radius: number,
  mapW: number,
  mapH: number,
): boolean {
  const data = collisionRegistry.get(mapId);
  if (!data) return true;
  if (!isCellWalkable(data, wx, wy, mapW, mapH)) return false;

  // Compact foot collision ring: cleanly fits through doorways, bridges & alleys while blocking solid walls
  const footR = Math.max(4, Math.min(9, radius * 0.48));
  const diag = footR * 0.7071;
  return (
    isCellWalkable(data, wx + footR, wy, mapW, mapH) &&
    isCellWalkable(data, wx - footR, wy, mapW, mapH) &&
    isCellWalkable(data, wx, wy + footR * 0.75, mapW, mapH) &&
    isCellWalkable(data, wx, wy - footR * 0.75, mapW, mapH) &&
    isCellWalkable(data, wx + diag, wy + diag * 0.75, mapW, mapH) &&
    isCellWalkable(data, wx - diag, wy + diag * 0.75, mapW, mapH) &&
    isCellWalkable(data, wx + diag, wy - diag * 0.75, mapW, mapH) &&
    isCellWalkable(data, wx - diag, wy - diag * 0.75, mapW, mapH)
  );
}

export function isPointInMainWalkableArea(
  mapId: MapId,
  wx: number,
  wy: number,
  radius: number,
  mapW: number,
  mapH: number,
): boolean {
  const data = collisionRegistry.get(mapId);
  if (!data) return true;
  if (!isPointWalkableOnGrid(mapId, wx, wy, radius, mapW, mapH)) return false;
  return isCellInMainComponent(data, wx, wy, mapW, mapH);
}

export function snapToWalkableGrid(
  mapId: MapId,
  wx: number,
  wy: number,
  mapW: number,
  mapH: number,
  radius = 16,
  requireMainComponent = true,
): { x: number; y: number } {
  const margin = Math.max(28, radius + 12);
  const cx = Math.max(margin, Math.min(mapW - margin, wx));
  const cy = Math.max(margin, Math.min(mapH - margin, wy));
  const data = collisionRegistry.get(mapId);
  if (!data) return { x: cx, y: cy };

  const checkOk = (tx: number, ty: number, strictMain: boolean): boolean => {
    if (!isPointWalkableOnGrid(mapId, tx, ty, radius, mapW, mapH)) return false;
    if (strictMain && data.mainComponent) {
      return isCellInMainComponent(data, tx, ty, mapW, mapH);
    }
    return true;
  };

  if (checkOk(cx, cy, requireMainComponent)) {
    return { x: cx, y: cy };
  }

  const cellStep = Math.max(10, Math.min(mapW, mapH) / data.gridSize);
  const maxRing = 56;
  for (let ring = 1; ring <= maxRing; ring += 1) {
    const r = ring * cellStep;
    const samples = Math.min(36, 8 + ring * 4);
    for (let s = 0; s < samples; s += 1) {
      const ang = (Math.PI * 2 * s) / samples;
      const tx = cx + Math.cos(ang) * r;
      const ty = cy + Math.sin(ang) * r;
      if (tx < margin || tx > mapW - margin || ty < margin || ty > mapH - margin) continue;
      if (checkOk(tx, ty, requireMainComponent)) {
        return { x: Math.round(tx), y: Math.round(ty) };
      }
    }
  }

  // Fallback without mainComponent constraint if nothing was found within search rings
  if (requireMainComponent) {
    return snapToWalkableGrid(mapId, wx, wy, mapW, mapH, radius, false);
  }
  return { x: cx, y: cy };
}

export function snapNpcToWalkableClearSpot(
  mapId: MapId,
  wx: number,
  wy: number,
  mapW: number,
  mapH: number,
  radius = 14,
  portals: Array<{ x: number; y: number; radius?: number }> = [],
  otherNpcs: Array<{ x: number; y: number }> = [],
  minNpcDist = 42,
): { x: number; y: number } {
  const margin = Math.max(32, radius + 14);
  const cx = Math.max(margin, Math.min(mapW - margin, wx));
  const cy = Math.max(margin, Math.min(mapH - margin, wy));
  const data = collisionRegistry.get(mapId);

  const isClear = (tx: number, ty: number, checkMain: boolean): boolean => {
    if (tx < margin || tx > mapW - margin || ty < margin || ty > mapH - margin) return false;
    if (data) {
      if (!isPointWalkableOnGrid(mapId, tx, ty, radius, mapW, mapH)) return false;
      if (checkMain && data.mainComponent && !isCellInMainComponent(data, tx, ty, mapW, mapH)) {
        return false;
      }
    }
    for (const p of portals) {
      const minP = Math.max(54, (p.radius ?? 44) + 10);
      if (Math.hypot(tx - p.x, ty - p.y) < minP) return false;
    }
    for (const n of otherNpcs) {
      if (Math.hypot(tx - n.x, ty - n.y) < minNpcDist) return false;
    }
    return true;
  };

  if (isClear(cx, cy, true)) {
    return { x: Math.round(cx), y: Math.round(cy) };
  }

  const cellStep = data ? Math.max(12, Math.min(mapW, mapH) / data.gridSize) : 16;
  const maxRing = 48;
  for (let ring = 1; ring <= maxRing; ring += 1) {
    const r = ring * cellStep;
    const samples = Math.min(36, 8 + ring * 4);
    for (let s = 0; s < samples; s += 1) {
      const ang = (Math.PI * 2 * s) / samples;
      const tx = cx + Math.cos(ang) * r;
      const ty = cy + Math.sin(ang) * r;
      if (isClear(tx, ty, true)) {
        return { x: Math.round(tx), y: Math.round(ty) };
      }
    }
  }

  return snapToWalkableGrid(mapId, cx, cy, mapW, mapH, radius, true);
}

/**
 * Smooth wall-sliding collision against the high-res map grid.
 * Supports X/Y axis sliding AND diagonal 2:1 isometric wall sliding so players glide naturally
 * along angled castle walls and into narrow doorways/alleys without snagging.
 */
export function resolveGridMovement(
  mapId: MapId,
  nextX: number,
  nextY: number,
  radius: number,
  mapW: number,
  mapH: number,
  prevX?: number,
  prevY?: number,
): { x: number; y: number } {
  const margin = Math.max(24, radius + 8);
  const tx = Math.max(margin, Math.min(mapW - margin, nextX));
  const ty = Math.max(margin, Math.min(mapH - margin, nextY));
  const data = collisionRegistry.get(mapId);
  if (!data) return { x: tx, y: ty };

  if (isPointWalkableOnGrid(mapId, tx, ty, radius, mapW, mapH)) {
    return { x: tx, y: ty };
  }

  // If no previous position is known (e.g. spawn/warp/teleport), snap to nearest main walkable cell
  if (prevX === undefined || prevY === undefined) {
    return snapToWalkableGrid(mapId, tx, ty, mapW, mapH, radius, true);
  }

  const px = Math.max(margin, Math.min(mapW - margin, prevX));
  const py = Math.max(margin, Math.min(mapH - margin, prevY));

  // If previous position was somehow inside a solid cell, gently push out
  if (!isPointWalkableOnGrid(mapId, px, py, radius, mapW, mapH)) {
    return snapToWalkableGrid(mapId, tx, ty, mapW, mapH, radius, true);
  }

  const dx = tx - px;
  const dy = ty - py;
  const moveLen = Math.hypot(dx, dy);
  if (moveLen < 0.01) return { x: px, y: py };

  // 1. Try pure X-slide or Y-slide
  const canX = Math.abs(dx) > 0.05 && isPointWalkableOnGrid(mapId, tx, py, radius, mapW, mapH);
  const canY = Math.abs(dy) > 0.05 && isPointWalkableOnGrid(mapId, px, ty, radius, mapW, mapH);
  if (canX && !canY) return { x: tx, y: py };
  if (canY && !canX) return { x: px, y: ty };
  if (canX && canY) {
    return Math.abs(dx) >= Math.abs(dy) ? { x: tx, y: py } : { x: px, y: ty };
  }

  // 2. Try 2:1 isometric diagonal wall tangents (NW-SE and NE-SW walls!)
  const ISO_X = 0.894427; // 2 / sqrt(5)
  const ISO_Y = 0.447214; // 1 / sqrt(5)
  const tangents: Array<[number, number]> = [
    [ISO_X, ISO_Y],
    [ISO_X, -ISO_Y],
  ];

  let bestPos: { x: number; y: number } | null = null;
  let bestProgress = 0.12;
  for (const [ux, uy] of tangents) {
    const proj = dx * ux + dy * uy;
    if (Math.abs(proj) < 0.15) continue;
    const sx = px + ux * proj;
    const sy = py + uy * proj;
    if (
      sx >= margin &&
      sx <= mapW - margin &&
      sy >= margin &&
      sy <= mapH - margin &&
      isPointWalkableOnGrid(mapId, sx, sy, radius, mapW, mapH)
    ) {
      const progress = Math.abs(proj) / moveLen;
      if (progress > bestProgress) {
        bestProgress = progress;
        bestPos = { x: sx, y: sy };
      }
    }
  }
  if (bestPos) return bestPos;

  // 3. Doorway nudge assist: when walking straight toward a doorway/alley that is slightly offset by 1-2 cells,
  //    gently guide the player perpendicular toward the open gap so entering narrow entrances feels effortless!
  const perpX = -dy / moveLen;
  const perpY = dx / moveLen;
  const nudgeStep = Math.min(12, Math.max(4, moveLen * 0.75));
  for (const sign of [1, -1]) {
    const nx = px + dx * 0.55 + perpX * sign * nudgeStep;
    const ny = py + dy * 0.55 + perpY * sign * nudgeStep;
    if (
      nx >= margin &&
      nx <= mapW - margin &&
      ny >= margin &&
      ny <= mapH - margin &&
      isPointWalkableOnGrid(mapId, nx, ny, radius, mapW, mapH)
    ) {
      return { x: nx, y: ny };
    }
  }

  // 4. Binary search shortest valid partial step along the desired vector so you stop flush against the wall
  let lo = 0;
  let hi = 1;
  for (let iter = 0; iter < 5; iter += 1) {
    const mid = (lo + hi) * 0.5;
    if (isPointWalkableOnGrid(mapId, px + dx * mid, py + dy * mid, radius, mapW, mapH)) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  if (lo > 0.05) {
    return { x: px + dx * lo, y: py + dy * lo };
  }

  return { x: px, y: py };
}
