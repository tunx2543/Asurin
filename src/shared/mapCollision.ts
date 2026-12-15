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
  const normalizedSeeds: Array<{ nx: number; ny: number; isPrimary: boolean }> = [];
  if (detail) {
    const safeG = Math.max(1, detail.g);
    if (detail.s) {
      normalizedSeeds.push({
        nx: (detail.s[0] + 0.5) / 32,
        ny: (detail.s[1] + 0.5) / 32,
        isPrimary: true,
      });
    }
    for (const p of detail.p ?? []) {
      normalizedSeeds.push({
        nx: (p[0] + 0.5) / safeG,
        ny: (p[1] + 0.5) / safeG,
        isPrimary: true,
      });
    }
    for (const n of detail.n ?? []) {
      normalizedSeeds.push({
        nx: (n[0] + 0.5) / safeG,
        ny: (n[1] + 0.5) / safeG,
        isPrimary: true,
      });
    }
  }
  if (extraWalkSeeds) {
    for (const s of extraWalkSeeds) {
      normalizedSeeds.push({ nx: s.nx, ny: s.ny, isPrimary: false });
    }
  }

  // 3. Build adaptive ground color prototypes from real walkable seed locations
  const seedGridCells: number[] = [];
  const prototypes: GroundPrototype[] = [];

  const addSeedSample = (nx: number, ny: number, allowPrototype: boolean) => {
    const sx = Math.min(G - 1, Math.max(0, Math.floor(nx * G)));
    const sy = Math.min(G - 1, Math.max(0, Math.floor(ny * G)));
    let bestIdx = -1;
    let bestScore = 1e9;
    for (let dy = -2; dy <= 2; dy += 1) {
      const nyCell = sy + dy;
      if (nyCell < 0 || nyCell >= G) continue;
      for (let dx = -2; dx <= 2; dx += 1) {
        const nxCell = sx + dx;
        if (nxCell < 0 || nxCell >= G) continue;
        const i = nyCell * G + nxCell;
        if (isVoid[i] || cellLum[i] < 24) continue;
        const sc = cellStd[i] + cellDark[i] * 80 + (Math.abs(dx) + Math.abs(dy)) * 3;
        if (sc < bestScore) {
          bestScore = sc;
          bestIdx = i;
        }
      }
    }
    if (bestIdx < 0) return;
    seedGridCells.push(bestIdx);
    if (!allowPrototype) return;

    const r = cellR[bestIdx];
    const g = cellG[bestIdx];
    const b = cellB[bestIdx];
    const lum = cellLum[bestIdx];
    const std = cellStd[bestIdx];
    const edge = cellEdge[bestIdx];

    let merged = false;
    for (const p of prototypes) {
      if (Math.hypot(p.r - r, p.g - g, p.b - b) < 24) {
        const nw = p.weight + 1;
        p.r = (p.r * p.weight + r) / nw;
        p.g = (p.g * p.weight + g) / nw;
        p.b = (p.b * p.weight + b) / nw;
        p.lum = (p.lum * p.weight + lum) / nw;
        p.std = Math.max(p.std, std);
        p.edge = Math.max(p.edge, edge);
        p.weight = nw;
        merged = true;
        break;
      }
    }
    if (!merged) {
      prototypes.push({ r, g, b, lum, std, edge, weight: 1 });
    }
  };

  for (const s of normalizedSeeds) {
    if (s.isPrimary) addSeedSample(s.nx, s.ny, true);
  }
  if (prototypes.length < 2) {
    for (const s of normalizedSeeds) {
      if (!s.isPrimary) addSeedSample(s.nx, s.ny, true);
    }
  } else {
    for (const s of normalizedSeeds) {
      if (!s.isPrimary) addSeedSample(s.nx, s.ny, false);
    }
  }

  // Fallback if map had no non-black wiki seeds: sample smooth mid-brightness regions
  if (prototypes.length === 0) {
    for (let cy = 16; cy < G - 16; cy += 12) {
      for (let cx = 16; cx < G - 16; cx += 12) {
        const i = cy * G + cx;
        if (isVoid[i] || cellLum[i] < 28 || cellDark[i] > 0.25 || cellStd[i] > 18) continue;
        addSeedSample((cx + 0.5) / G, (cy + 0.5) / G, true);
      }
    }
  }

  prototypes.sort((a, b) => b.weight - a.weight);
  const activeProtos = prototypes.slice(0, 8);

  // 4. Raw pixel-to-cell classification:
  //    0 = walkable ground, 1 = elevated vertical structure, 2 = flat blocked (void/water/lava)
  const raw = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    if (isVoid[i] || cellLum[i] < 18) {
      raw[i] = 2;
      continue;
    }

    let minDist = 1e9;
    let bestP: GroundPrototype | undefined;
    for (const p of activeProtos) {
      const dr = cellR[i] - p.r;
      const dg = cellG[i] - p.g;
      const db = cellB[i] - p.b;
      const dRgb = Math.hypot(dr, dg, db);
      const c1 = (cellR[i] - cellG[i]) - (p.r - p.g);
      const c2 = (cellG[i] - cellB[i]) - (p.g - p.b);
      const c3 = (cellR[i] - cellB[i]) - (p.r - p.b);
      const dChr = Math.hypot(c1, c2, c3);
      const score = dRgb * 0.68 + dChr * 0.82;
      if (score < minDist) {
        minDist = score;
        bestP = p;
      }
    }

    const maxStd = Math.max(22, (bestP?.std ?? 14) + 12);
    const maxEdge = Math.max(42, (bestP?.edge ?? 26) + 22);
    const tooBrightPlasterWall =
      Boolean(bestP && bestP.lum < 195 && cellLum[i] > bestP.lum + 26 && cellStd[i] < 8);

    if (
      minDist <= 38 &&
      !tooBrightPlasterWall &&
      cellDark[i] < 0.30 &&
      cellStd[i] <= maxStd &&
      cellEdge[i] <= maxEdge
    ) {
      raw[i] = 0;
    } else {
      const isTurquoiseWater =
        cellB[i] > cellR[i] + 28 &&
        cellG[i] > cellR[i] + 18 &&
        cellLum[i] > 85 &&
        cellStd[i] < 18;
      const isLava = cellR[i] > 185 && cellG[i] > 65 && cellB[i] < 70 && cellStd[i] < 24;
      raw[i] = isTurquoiseWater || isLava ? 2 : 1;
    }
  }

  // 5. Morphological cleanup:
  //    (A) Seal tiny enclosed pockets inside building plaster walls
  const filled = new Uint8Array(raw);
  for (let cy = 1; cy < G - 1; cy += 1) {
    const row = cy * G;
    for (let cx = 1; cx < G - 1; cx += 1) {
      const i = row + cx;
      if (raw[i] !== 0) continue;
      let structNeighbors = 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const nr = (cy + dy) * G;
        for (let dx = -1; dx <= 1; dx += 1) {
          if ((dx !== 0 || dy !== 0) && raw[nr + cx + dx] === 1) {
            structNeighbors += 1;
          }
        }
      }
      if (structNeighbors >= 6) {
        filled[i] = 1;
      }
    }
  }

  //    (B) De-speckle isolated 1-cell structure dots on open roads (streetlamps/pebbles)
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
      if (blockedNeighbors <= 1) {
        clean[i] = 0;
      }
    }
  }

  // 6. Separate SOLID COLLISION base from WALK-BEHIND OCCLUDER roof/wall overhang!
  const collision = new Uint8Array(clean);
  const occluder = new Uint8Array(total);
  const baseRow = new Uint8Array(total);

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

      for (let y = top; y <= bot; y += 1) {
        const idx = y * G + cx;
        occluder[idx] = 1;
        baseRow[idx] = Math.min(255, bot);
      }

      // Trim only the overhanging north roof/battlement rim when there is a walkable alley/street directly north!
      // Always keep at least 2 solid cells at the bottom so players can NEVER pass through any wall or building.
      const northWalkable = top > 0 && clean[(top - 1) * G + cx] === 0;
      if (northWalkable && span >= 3) {
        const trim = span >= 8 ? 3 : span >= 4 ? 2 : 1;
        for (let y = top; y < top + trim; y += 1) {
          collision[y * G + cx] = 0;
        }
      }
    }
  }

  // 7. Seal tiny disconnected interior pockets (< 24 cells) that aren't connected to the main walkable area
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  const compCells = new Int32Array(total);

  for (let i = 0; i < total; i += 1) {
    if (collision[i] !== 0 || visited[i]) continue;
    let head = 0;
    let tail = 0;
    queue[tail] = i;
    tail += 1;
    visited[i] = 1;

    while (head < tail) {
      const cur = queue[head];
      compCells[head] = cur;
      head += 1;
      const cx = cur % G;
      const cy = (cur - cx) / G;

      if (cx > 0) {
        const nb = cur - 1;
        if (collision[nb] === 0 && !visited[nb]) {
          visited[nb] = 1;
          queue[tail] = nb;
          tail += 1;
        }
      }
      if (cx + 1 < G) {
        const nb = cur + 1;
        if (collision[nb] === 0 && !visited[nb]) {
          visited[nb] = 1;
          queue[tail] = nb;
          tail += 1;
        }
      }
      if (cy > 0) {
        const nb = cur - G;
        if (collision[nb] === 0 && !visited[nb]) {
          visited[nb] = 1;
          queue[tail] = nb;
          tail += 1;
        }
      }
      if (cy + 1 < G) {
        const nb = cur + G;
        if (collision[nb] === 0 && !visited[nb]) {
          visited[nb] = 1;
          queue[tail] = nb;
          tail += 1;
        }
      }
    }

    if (tail < 24) {
      // Tiny isolated hollow pocket (e.g., inside a building roof or courtyard)
      let hasSeed = false;
      for (let k = 0; k < seedGridCells.length; k += 1) {
        const sc = seedGridCells[k];
        for (let m = 0; m < tail; m += 1) {
          if (compCells[m] === sc) {
            hasSeed = true;
            break;
          }
        }
        if (hasSeed) break;
      }
      if (!hasSeed) {
        for (let m = 0; m < tail; m += 1) {
          collision[compCells[m]] = 1;
        }
      }
    }
  }

  // Safety fallback: if classification became overly strict (< 4% walkable), ensure seed areas stay open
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

  return {
    gridSize: G,
    collision,
    occluder,
    baseRow,
  };
}

function isCellWalkable(data: MapCollisionData, wx: number, wy: number, mapW: number, mapH: number): boolean {
  const G = data.gridSize;
  const cx = Math.floor((wx / mapW) * G);
  const cy = Math.floor((wy / mapH) * G);
  if (cx < 0 || cx >= G || cy < 0 || cy >= G) return false;
  return data.collision[cy * G + cx] === 0;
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

  // Compact foot collision ring (allows squeezing cleanly through narrow alleys while never clipping into walls)
  const footR = Math.max(4, Math.min(13, radius * 0.65));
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

export function snapToWalkableGrid(
  mapId: MapId,
  wx: number,
  wy: number,
  mapW: number,
  mapH: number,
  radius = 16,
): { x: number; y: number } {
  const margin = Math.max(28, radius + 12);
  const cx = Math.max(margin, Math.min(mapW - margin, wx));
  const cy = Math.max(margin, Math.min(mapH - margin, wy));
  const data = collisionRegistry.get(mapId);
  if (!data) return { x: cx, y: cy };
  if (isPointWalkableOnGrid(mapId, cx, cy, radius, mapW, mapH)) {
    return { x: cx, y: cy };
  }

  const cellStep = Math.max(10, Math.min(mapW, mapH) / data.gridSize);
  const maxRing = 40;
  for (let ring = 1; ring <= maxRing; ring += 1) {
    const r = ring * cellStep;
    const samples = Math.min(32, 8 + ring * 4);
    for (let s = 0; s < samples; s += 1) {
      const ang = (Math.PI * 2 * s) / samples;
      const tx = cx + Math.cos(ang) * r;
      const ty = cy + Math.sin(ang) * r;
      if (tx < margin || tx > mapW - margin || ty < margin || ty > mapH - margin) continue;
      if (isPointWalkableOnGrid(mapId, tx, ty, radius, mapW, mapH)) {
        return { x: Math.round(tx), y: Math.round(ty) };
      }
    }
  }
  return { x: cx, y: cy };
}

/**
 * Smooth wall-sliding collision against the high-res map grid.
 * Supports X/Y axis sliding AND diagonal 2:1 isometric wall sliding so players glide naturally
 * along angled castle walls and into narrow alleys without snagging.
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

  // If no previous position is known (e.g. spawn/warp/teleport), snap to nearest walkable cell
  if (prevX === undefined || prevY === undefined) {
    return snapToWalkableGrid(mapId, tx, ty, mapW, mapH, radius);
  }

  const px = Math.max(margin, Math.min(mapW - margin, prevX));
  const py = Math.max(margin, Math.min(mapH - margin, prevY));

  // If previous position was somehow inside a solid cell (e.g. loaded save right as collision initialized), gently push out
  if (!isPointWalkableOnGrid(mapId, px, py, radius, mapW, mapH)) {
    return snapToWalkableGrid(mapId, tx, ty, mapW, mapH, radius);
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

  // 3. Binary search shortest valid partial step along the desired vector so you stop flush against the wall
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
