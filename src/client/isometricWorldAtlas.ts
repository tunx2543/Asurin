import { ISO_TILE_H, ISO_TILE_W, TILE_LOGICAL, worldToIso } from '../shared/rules';
import type { BuildingStyle, MapDef, RectObstacle } from '../shared/types';

export type IsoTileKind =
  | 'grass'
  | 'grass_lush'
  | 'stone_cobble'
  | 'stone_road'
  | 'dirt_road'
  | 'carpet'
  | 'bridge'
  | 'water'
  | 'forest_moss'
  | 'temple_stone'
  | 'snow'
  | 'volcano'
  | 'sanctum';

const CHUNK_TILES = 16;
const CHUNK_PAD_X = ISO_TILE_W;
const CHUNK_PAD_Y = ISO_TILE_H + 12;
const CHUNK_CANVAS_W = CHUNK_TILES * ISO_TILE_W + CHUNK_PAD_X * 2;
const CHUNK_CANVAS_H = CHUNK_TILES * ISO_TILE_H + CHUNK_PAD_Y * 2;
const MAX_CACHED_CHUNKS = 72;

function hash2d(x: number, y: number, seed = 1337): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return (h ^ (h >> 16)) >>> 0;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function fillIsoDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.fill();
}

function strokeIsoDiamond(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
  ctx.stroke();
}

class IsometricWorldAtlas {
  private tileCache = new Map<string, HTMLCanvasElement>();
  private buildingCache = new Map<string, HTMLCanvasElement>();
  private propCache = new Map<string, HTMLCanvasElement>();
  private chunkCache = new Map<string, HTMLCanvasElement>();

  public clearMapChunks(mapId?: string) {
    if (!mapId) {
      this.chunkCache.clear();
      return;
    }
    for (const k of this.chunkCache.keys()) {
      if (k.startsWith(`${mapId}:`)) {
        this.chunkCache.delete(k);
      }
    }
  }

  private getTileSprite(kind: IsoTileKind, variant: number): HTMLCanvasElement {
    const v = ((variant % 4) + 4) % 4;
    const key = `${kind}:${v}`;
    const existing = this.tileCache.get(key);
    if (existing) return existing;

    const c = makeCanvas(ISO_TILE_W, ISO_TILE_H);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const cx = ISO_TILE_W / 2;
    const cy = ISO_TILE_H / 2;

    const palettes: Record<IsoTileKind, { base: string; shade: string; light: string; edge: string; speck: string }> = {
      grass: { base: '#2c5a36', shade: '#22472b', light: '#3b7346', edge: '#1a3821', speck: '#53945d' },
      grass_lush: { base: '#31643b', shade: '#254e2e', light: '#437d4c', edge: '#1c3e24', speck: '#eab308' },
      stone_cobble: { base: '#5d564c', shade: '#49433b', light: '#736a5e', edge: '#332e28', speck: '#8d8375' },
      stone_road: { base: '#6e665b', shade: '#544d44', light: '#877d6f', edge: '#3a342d', speck: '#a19686' },
      dirt_road: { base: '#6b5138', shade: '#523c28', light: '#826345', edge: '#3b2b1c', speck: '#987756' },
      carpet: { base: '#7f1d1d', shade: '#5c1414', light: '#991b1b', edge: '#d97706', speck: '#fbbf24' },
      bridge: { base: '#7c532e', shade: '#5c3c20', light: '#98693c', edge: '#3d2713', speck: '#b5804d' },
      water: { base: '#1d4ed8', shade: '#1e3a8a', light: '#3b82f6', edge: '#172554', speck: '#93c5fd' },
      forest_moss: { base: '#222b3e', shade: '#182030', light: '#2f3b54', edge: '#111622', speck: '#4f638a' },
      temple_stone: { base: '#3b2839', shade: '#2a1b28', light: '#4f364c', edge: '#1c111b', speck: '#704b6c' },
      snow: { base: '#9cb8d4', shade: '#7d9ab8', light: '#c4daf0', edge: '#5c7894', speck: '#eff6ff' },
      volcano: { base: '#361c1c', shade: '#241111', light: '#4d2725', edge: '#170a0a', speck: '#ea580c' },
      sanctum: { base: '#261a3d', shade: '#1a112b', light: '#362657', edge: '#110b1d', speck: '#a855f7' },
    };
    const pal = palettes[kind];

    ctx.fillStyle = pal.base;
    fillIsoDiamond(ctx, cx, cy, ISO_TILE_W, ISO_TILE_H);

    // Clip pixel details to diamond
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx, 0);
    ctx.lineTo(ISO_TILE_W, cy);
    ctx.lineTo(cx, ISO_TILE_H);
    ctx.lineTo(0, cy);
    ctx.closePath();
    ctx.clip();

    // Subtle 2:1 pixel checkerboard / masonry texture
    for (let py = 2; py < ISO_TILE_H - 2; py += 2) {
      for (let px = 4; px < ISO_TILE_W - 4; px += 4) {
        const h = hash2d(px + v * 17, py + v * 31, kind.length * 97);
        if (kind === 'stone_cobble' || kind === 'stone_road' || kind === 'temple_stone' || kind === 'sanctum') {
          const isMortar = py % 8 === 0 || (px + (Math.floor(py / 8) % 2) * 8) % 16 === 0;
          if (isMortar) {
            ctx.fillStyle = pal.edge;
            ctx.fillRect(px, py, 3, 2);
          } else if (h % 5 === 0) {
            ctx.fillStyle = pal.light;
            ctx.fillRect(px, py, 4, 2);
          } else if (h % 7 === 0) {
            ctx.fillStyle = pal.shade;
            ctx.fillRect(px, py, 4, 2);
          }
        } else if (kind === 'bridge') {
          if ((px + py * 2) % 12 === 0) {
            ctx.fillStyle = pal.edge;
            ctx.fillRect(px, py, 2, 2);
          } else if (h % 4 === 0) {
            ctx.fillStyle = pal.light;
            ctx.fillRect(px, py, 4, 2);
          }
        } else if (kind === 'water') {
          if ((px + v * 4 + py) % 16 === 0) {
            ctx.fillStyle = pal.speck;
            ctx.fillRect(px, py, 6, 2);
          } else if (h % 4 === 0) {
            ctx.fillStyle = pal.light;
            ctx.fillRect(px, py, 4, 2);
          }
        } else if (kind === 'carpet') {
          if (Math.abs(px - cx) < 6 || Math.abs(py - cy) < 3) {
            ctx.fillStyle = pal.speck;
            ctx.fillRect(px, py, 2, 2);
          } else if (h % 6 === 0) {
            ctx.fillStyle = pal.light;
            ctx.fillRect(px, py, 4, 2);
          }
        } else {
          if (h % 6 === 0) {
            ctx.fillStyle = pal.shade;
            ctx.fillRect(px, py, 3, 2);
          } else if (h % 9 === 0) {
            ctx.fillStyle = pal.light;
            ctx.fillRect(px, py, 3, 2);
          } else if (h % 23 === 0) {
            ctx.fillStyle = pal.speck;
            ctx.fillRect(px, py, 2, 2);
          }
        }
      }
    }

    // Top-left crisp highlight & bottom-right shadow bevel
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(cx, 0);
    ctx.lineTo(ISO_TILE_W, cy);
    ctx.stroke();

    ctx.strokeStyle = pal.edge;
    ctx.globalAlpha = 0.42;
    strokeIsoDiamond(ctx, cx, cy, ISO_TILE_W - 1, ISO_TILE_H - 1);
    ctx.restore();

    this.tileCache.set(key, c);
    return c;
  }

  private resolveTileAt(mapDef: MapDef, tx: number, ty: number): IsoTileKind {
    const wx = (tx + 0.5) * TILE_LOGICAL;
    const wy = (ty + 0.5) * TILE_LOGICAL;

    if (mapDef.roads) {
      for (const r of mapDef.roads) {
        if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
          if (r.kind === 'bridge') return 'bridge';
          if (r.kind === 'river') return 'water';
          if (r.kind === 'carpet') return 'carpet';
          if (r.kind === 'dirt') return 'dirt_road';
          return 'stone_road';
        }
      }
    }

    const id = mapDef.id.toLowerCase();
    const sub = mapDef.subtitle.toLowerCase();
    if (mapDef.isSafeZone) {
      const h = hash2d(tx, ty, 71);
      return h % 6 === 0 ? 'stone_road' : 'stone_cobble';
    }
    if (id.includes('snow') || id.includes('windonia') || id.includes('ice') || sub.includes('ice')) {
      return 'snow';
    }
    if (id.includes('volcano') || id.includes('magma') || id.includes('lava') || id.includes('inferno')) {
      return 'volcano';
    }
    if (id.includes('sanctum') || id.includes('sky') || id.includes('heaven')) {
      return 'sanctum';
    }
    if (id.includes('ruins') || id.includes('jaturakon') || id.includes('catacomb') || id.includes('vampire')) {
      return 'temple_stone';
    }
    if (id.includes('forest') || id.includes('windle')) {
      return 'forest_moss';
    }
    const h = hash2d(tx, ty, 33);
    return h % 7 === 0 ? 'grass_lush' : 'grass';
  }

  public getOrBakeChunk(mapDef: MapDef, cx: number, cy: number): HTMLCanvasElement {
    const key = `${mapDef.id}:${cx},${cy}`;
    const cached = this.chunkCache.get(key);
    if (cached) {
      // Refresh LRU order
      this.chunkCache.delete(key);
      this.chunkCache.set(key, cached);
      return cached;
    }

    const canvas = makeCanvas(CHUNK_CANVAS_W, CHUNK_CANVAS_H);
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const maxTx = Math.ceil(mapDef.width / TILE_LOGICAL);
    const maxTy = Math.ceil(mapDef.height / TILE_LOGICAL);
    const startTx = cx * CHUNK_TILES;
    const startTy = cy * CHUNK_TILES;

    const originIso = worldToIso(startTx * TILE_LOGICAL, startTy * TILE_LOGICAL);
    const anchorX = CHUNK_CANVAS_W / 2 - originIso.isoX;
    const anchorY = CHUNK_PAD_Y - originIso.isoY;

    for (let ly = 0; ly < CHUNK_TILES; ly += 1) {
      const ty = startTy + ly;
      if (ty < 0 || ty >= maxTy) continue;
      for (let lx = 0; lx < CHUNK_TILES; lx += 1) {
        const tx = startTx + lx;
        if (tx < 0 || tx >= maxTx) continue;
        const kind = this.resolveTileAt(mapDef, tx, ty);
        const variant = hash2d(tx, ty, 19) % 4;
        const tileImg = this.getTileSprite(kind, variant);
        const iso = worldToIso(tx * TILE_LOGICAL, ty * TILE_LOGICAL);
        const dx = Math.round(anchorX + iso.isoX - ISO_TILE_W / 2);
        const dy = Math.round(anchorY + iso.isoY);
        ctx.drawImage(tileImg, dx, dy);
      }
    }

    if (this.chunkCache.size >= MAX_CACHED_CHUNKS) {
      const oldestKey = this.chunkCache.keys().next().value;
      if (oldestKey) this.chunkCache.delete(oldestKey);
    }
    this.chunkCache.set(key, canvas);
    return canvas;
  }

  public getChunkDrawOrigin(cx: number, cy: number): { isoX: number; isoY: number } {
    const startTx = cx * CHUNK_TILES;
    const startTy = cy * CHUNK_TILES;
    const originIso = worldToIso(startTx * TILE_LOGICAL, startTy * TILE_LOGICAL);
    return {
      isoX: originIso.isoX - CHUNK_CANVAS_W / 2,
      isoY: originIso.isoY - CHUNK_PAD_Y,
    };
  }

  public getChunkTileSpan(): number {
    return CHUNK_TILES;
  }

  public drawExtrudedObstacle(
    ctx: CanvasRenderingContext2D,
    obs: RectObstacle,
    mapId: string,
    isVoidWall: boolean,
  ) {
    const top = worldToIso(obs.x, obs.y);
    const right = worldToIso(obs.x + obs.w, obs.y);
    const bottom = worldToIso(obs.x + obs.w, obs.y + obs.h);
    const left = worldToIso(obs.x, obs.y + obs.h);

    const wallH = isVoidWall ? 34 : obs.kind === 'pillar' ? 54 : 28;
    const lowerId = mapId.toLowerCase();
    const isSnow = lowerId.includes('snow') || lowerId.includes('windonia') || lowerId.includes('ice');
    const isVolcano = lowerId.includes('volcano') || lowerId.includes('magma') || lowerId.includes('lava');
    const isTemple = lowerId.includes('ruins') || lowerId.includes('jaturakon') || lowerId.includes('catacomb');

    const topCol = isVoidWall
      ? isSnow
        ? '#3b516b'
        : isVolcano
          ? '#2e1616'
          : isTemple
            ? '#332036'
            : '#2c3d2d'
      : obs.kind === 'pillar'
        ? '#8b8378'
        : '#645c52';
    const leftFaceCol = isVoidWall
      ? isSnow
        ? '#26374a'
        : isVolcano
          ? '#1e0e0e'
          : isTemple
            ? '#221426'
            : '#1d2b1f'
      : '#4a433b';
    const rightFaceCol = isVoidWall
      ? isSnow
        ? '#1a2736'
        : isVolcano
          ? '#140808'
          : isTemple
            ? '#170d1a'
            : '#131d14'
      : '#342f29';
    const edgeCol = isVoidWall ? 'rgba(255,255,255,0.12)' : 'rgba(253, 224, 71, 0.25)';

    ctx.save();
    // Ground contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
    ctx.beginPath();
    ctx.moveTo(left.isoX - 4, left.isoY + 4);
    ctx.lineTo(bottom.isoX, bottom.isoY + 8);
    ctx.lineTo(right.isoX + 8, right.isoY + 4);
    ctx.lineTo(right.isoX, right.isoY);
    ctx.lineTo(bottom.isoX, bottom.isoY);
    ctx.lineTo(left.isoX, left.isoY);
    ctx.closePath();
    ctx.fill();

    // Left extruded wall face (SW: left -> bottom)
    ctx.fillStyle = leftFaceCol;
    ctx.beginPath();
    ctx.moveTo(left.isoX, left.isoY - wallH);
    ctx.lineTo(bottom.isoX, bottom.isoY - wallH);
    ctx.lineTo(bottom.isoX, bottom.isoY);
    ctx.lineTo(left.isoX, left.isoY);
    ctx.closePath();
    ctx.fill();

    // Right extruded wall face (SE: bottom -> right)
    ctx.fillStyle = rightFaceCol;
    ctx.beginPath();
    ctx.moveTo(bottom.isoX, bottom.isoY - wallH);
    ctx.lineTo(right.isoX, right.isoY - wallH);
    ctx.lineTo(right.isoX, right.isoY);
    ctx.lineTo(bottom.isoX, bottom.isoY);
    ctx.closePath();
    ctx.fill();

    // Brick seams on extruded faces
    ctx.strokeStyle = 'rgba(0,0,0,0.34)';
    ctx.lineWidth = 1;
    for (let row = 1; row <= 3; row += 1) {
      const yOff = (wallH * row) / 4;
      ctx.beginPath();
      ctx.moveTo(left.isoX, left.isoY - wallH + yOff);
      ctx.lineTo(bottom.isoX, bottom.isoY - wallH + yOff);
      ctx.lineTo(right.isoX, right.isoY - wallH + yOff);
      ctx.stroke();
    }

    // Top diamond roof/cliff plateau
    ctx.fillStyle = topCol;
    ctx.beginPath();
    ctx.moveTo(top.isoX, top.isoY - wallH);
    ctx.lineTo(right.isoX, right.isoY - wallH);
    ctx.lineTo(bottom.isoX, bottom.isoY - wallH);
    ctx.lineTo(left.isoX, left.isoY - wallH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = edgeCol;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Pillar decorative rune crown
    if (obs.kind === 'pillar' && !isVoidWall) {
      const centerIso = worldToIso(obs.x + obs.w / 2, obs.y + obs.h / 2);
      ctx.fillStyle = isVolcano ? '#f97316' : isSnow ? '#38bdf8' : '#fbbf24';
      ctx.fillRect(Math.round(centerIso.isoX - 4), Math.round(centerIso.isoY - wallH - 6), 8, 6);
    }

    ctx.restore();
  }

  public drawWaterPool(ctx: CanvasRenderingContext2D, obs: RectObstacle, mapId: string, nowPerf: number) {
    const top = worldToIso(obs.x, obs.y);
    const right = worldToIso(obs.x + obs.w, obs.y);
    const bottom = worldToIso(obs.x + obs.w, obs.y + obs.h);
    const left = worldToIso(obs.x, obs.y + obs.h);
    const isIce = mapId.toLowerCase().includes('snow') || mapId.toLowerCase().includes('windonia');

    ctx.save();
    ctx.fillStyle = isIce ? '#0f3859' : '#163b7a';
    ctx.beginPath();
    ctx.moveTo(top.isoX, top.isoY);
    ctx.lineTo(right.isoX, right.isoY);
    ctx.lineTo(bottom.isoX, bottom.isoY);
    ctx.lineTo(left.isoX, left.isoY);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isIce ? '#7dd3fc' : '#3b82f6';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Animated shimmer waves inside water diamond
    const center = worldToIso(obs.x + obs.w / 2, obs.y + obs.h / 2);
    const shimmer = Math.sin(nowPerf * 0.004 + obs.x) * 8;
    ctx.fillStyle = isIce ? 'rgba(224, 242, 254, 0.5)' : 'rgba(147, 197, 253, 0.45)';
    ctx.fillRect(Math.round(center.isoX - 18 + shimmer), Math.round(center.isoY - 3), 18, 2);
    ctx.fillRect(Math.round(center.isoX + 4 - shimmer), Math.round(center.isoY + 5), 14, 2);
    ctx.restore();
  }

  private getBuildingSprite(style: BuildingStyle, label: string): HTMLCanvasElement {
    const key = `${style}:${label}`;
    const existing = this.buildingCache.get(key);
    if (existing) return existing;

    const w = style === 'castle' ? 360 : 250;
    const h = style === 'castle' ? 300 : 220;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const cx = w / 2;
    const baseY = h - 38;

    const drawIsoBox = (
      ox: number,
      oy: number,
      rx: number,
      ry: number,
      bh: number,
      topCol: string,
      leftCol: string,
      rightCol: string,
      outline = '#1c1917',
    ) => {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.moveTo(ox - rx - 8, oy);
      ctx.lineTo(ox, oy + ry + 6);
      ctx.lineTo(ox + rx + 10, oy);
      ctx.lineTo(ox, oy - ry);
      ctx.closePath();
      ctx.fill();

      // Left face
      ctx.fillStyle = leftCol;
      ctx.beginPath();
      ctx.moveTo(ox - rx, oy - bh);
      ctx.lineTo(ox, oy + ry - bh);
      ctx.lineTo(ox, oy + ry);
      ctx.lineTo(ox - rx, oy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Right face
      ctx.fillStyle = rightCol;
      ctx.beginPath();
      ctx.moveTo(ox, oy + ry - bh);
      ctx.lineTo(ox + rx, oy - bh);
      ctx.lineTo(ox + rx, oy);
      ctx.lineTo(ox, oy + ry);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Top face
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.moveTo(ox, oy - ry - bh);
      ctx.lineTo(ox + rx, oy - bh);
      ctx.lineTo(ox, oy + ry - bh);
      ctx.lineTo(ox - rx, oy - bh);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    const drawPitchedRoof = (
      ox: number,
      oy: number,
      rx: number,
      ry: number,
      roofH: number,
      colFrontLeft: string,
      colFrontRight: string,
      ridgeCol: string,
    ) => {
      // Left roof slope
      ctx.fillStyle = colFrontLeft;
      ctx.beginPath();
      ctx.moveTo(ox - rx - 8, oy + 2);
      ctx.lineTo(ox, oy + ry + 4);
      ctx.lineTo(ox, oy - roofH);
      ctx.lineTo(ox - rx * 0.52, oy - ry * 0.52 - roofH * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1c1917';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Right roof slope
      ctx.fillStyle = colFrontRight;
      ctx.beginPath();
      ctx.moveTo(ox, oy + ry + 4);
      ctx.lineTo(ox + rx + 8, oy + 2);
      ctx.lineTo(ox + rx * 0.52, oy - ry * 0.52 - roofH * 0.72);
      ctx.lineTo(ox, oy - roofH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Back gable diamond cap
      ctx.fillStyle = ridgeCol;
      ctx.beginPath();
      ctx.moveTo(ox, oy - ry * 1.15 - roofH * 0.55);
      ctx.lineTo(ox + rx * 0.52, oy - ry * 0.52 - roofH * 0.72);
      ctx.lineTo(ox, oy - roofH);
      ctx.lineTo(ox - rx * 0.52, oy - ry * 0.52 - roofH * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };

    if (style === 'castle') {
      // Main keep
      drawIsoBox(cx, baseY, 130, 65, 92, '#78716c', '#57534e', '#44403c');
      // Crenellations & Towers
      const towers = [
        [cx - 105, baseY - 22, 34, 17, 136],
        [cx + 105, baseY - 22, 34, 17, 136],
        [cx, baseY - 58, 42, 21, 152],
      ] as const;
      for (const [tx, ty, rx, ry, bh] of towers) {
        drawIsoBox(tx, ty, rx, ry, bh, '#94a3b8', '#64748b', '#475569');
        // Royal blue spire roof
        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.moveTo(tx - rx - 4, ty - bh);
        ctx.lineTo(tx, ty + ry - bh + 2);
        ctx.lineTo(tx, ty - bh - 46);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1e3a8a';
        ctx.beginPath();
        ctx.moveTo(tx, ty + ry - bh + 2);
        ctx.lineTo(tx + rx + 4, ty - bh);
        ctx.lineTo(tx, ty - bh - 46);
        ctx.closePath();
        ctx.fill();
        // Golden finial & banner
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(tx - 2, ty - bh - 56, 4, 12);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(tx + 2, ty - bh - 54, 14, 7);
      }
      // Grand arched wooden & gold portal gate on front-left facade
      ctx.fillStyle = '#451a03';
      ctx.beginPath();
      ctx.moveTo(cx - 56, baseY + 14);
      ctx.lineTo(cx - 22, baseY + 31);
      ctx.lineTo(cx - 22, baseY - 24);
      ctx.lineTo(cx - 56, baseY - 41);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Glowing stained windows
      for (const wx of [cx + 26, cx + 62]) {
        const wy = baseY + 18 - (wx - cx) * 0.45;
        ctx.fillStyle = '#fde047';
        ctx.fillRect(Math.round(wx), Math.round(wy - 48), 10, 16);
      }
    } else if (style === 'shop' || style === 'guild_hall' || style === 'blacksmith' || style === 'storage' || style === 'gacha') {
      const paletteMap: Record<string, { wallL: string; wallR: string; roofL: string; roofR: string; ridge: string }> = {
        shop: { wallL: '#d6b88d', wallR: '#a8895e', roofL: '#b91c1c', roofR: '#7f1d1d', ridge: '#dc2626' },
        guild_hall: { wallL: '#94a3b8', wallR: '#64748b', roofL: '#0e7490', roofR: '#155e75', ridge: '#0891b2' },
        blacksmith: { wallL: '#57534e', wallR: '#3f3b37', roofL: '#334155', roofR: '#1e293b', ridge: '#475569' },
        storage: { wallL: '#78716c', wallR: '#57534e', roofL: '#a16207', roofR: '#713f12', ridge: '#ca8a04' },
        gacha: { wallL: '#f5d0fe', wallR: '#c084fc', roofL: '#db2777', roofR: '#9d174d', ridge: '#ec4899' },
      };
      const pal = paletteMap[style];
      drawIsoBox(cx, baseY, 88, 44, 62, '#a8a29e', pal.wallL, pal.wallR);
      drawPitchedRoof(cx, baseY - 62, 92, 46, 46, pal.roofL, pal.roofR, pal.ridge);

      // Timber framing / pilasters
      ctx.strokeStyle = '#3b2615';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 44, baseY - 22);
      ctx.lineTo(cx - 44, baseY - 62);
      ctx.moveTo(cx + 44, baseY - 22);
      ctx.lineTo(cx + 44, baseY - 62);
      ctx.stroke();

      // Door & glowing lantern windows
      ctx.fillStyle = '#451a03';
      ctx.fillRect(Math.round(cx - 34), Math.round(baseY - 12), 16, 26);
      ctx.fillStyle = style === 'blacksmith' ? '#fb923c' : '#fde047';
      ctx.fillRect(Math.round(cx + 22), Math.round(baseY - 34), 14, 14);
      ctx.fillRect(Math.round(cx + 48), Math.round(baseY - 46), 12, 14);

      if (style === 'shop') {
        // Striped market awning
        for (let s = 0; s < 4; s += 1) {
          ctx.fillStyle = s % 2 === 0 ? '#ef4444' : '#fef3c7';
          ctx.fillRect(Math.round(cx - 64 + s * 14), Math.round(baseY - 20 + s * 6), 14, 10);
        }
      } else if (style === 'blacksmith') {
        // Glowing forge chimney
        drawIsoBox(cx + 44, baseY - 78, 16, 8, 36, '#292524', '#44403c', '#292524');
        ctx.fillStyle = '#f97316';
        ctx.fillRect(Math.round(cx + 40), Math.round(baseY - 116), 8, 5);
      } else if (style === 'gacha') {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(cx, baseY - 116, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // wooden_house / stone_house / inn / temple / shrine
      const isWood = style === 'wooden_house' || style === 'inn';
      const isTemple = style === 'temple' || style === 'shrine';
      drawIsoBox(
        cx,
        baseY,
        80,
        40,
        56,
        '#9ca3af',
        isWood ? '#b48a5a' : isTemple ? '#5b3a66' : '#858077',
        isWood ? '#855f38' : isTemple ? '#3f2747' : '#615d56',
      );
      drawPitchedRoof(
        cx,
        baseY - 56,
        86,
        43,
        40,
        isTemple ? '#7c3aed' : '#9a3412',
        isTemple ? '#5b21b6' : '#7c2d12',
        isTemple ? '#8b5cf6' : '#c2410c',
      );
      ctx.fillStyle = '#451a03';
      ctx.fillRect(Math.round(cx - 28), Math.round(baseY - 10), 14, 24);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(Math.round(cx + 18), Math.round(baseY - 30), 12, 12);
    }

    this.buildingCache.set(key, c);
    return c;
  }

  public drawBuilding(ctx: CanvasRenderingContext2D, obs: RectObstacle) {
    const style: BuildingStyle = obs.buildingStyle ?? 'shrine';
    const sprite = this.getBuildingSprite(style, obs.label ?? '');
    const centerIso = worldToIso(obs.x + obs.w / 2, obs.y + obs.h / 2);
    const scale = Math.max(0.75, Math.min(1.45, obs.w / (style === 'castle' ? 270 : 210)));
    const drawW = sprite.width * scale;
    const drawH = sprite.height * scale;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, centerIso.isoX - drawW / 2, centerIso.isoY - drawH + 42 * scale, drawW, drawH);

    if (obs.label) {
      ctx.font = '700 12px "Noto Sans Thai", sans-serif';
      ctx.textAlign = 'center';
      const labelY = centerIso.isoY - drawH + 34 * scale;
      ctx.fillStyle = 'rgba(10,12,18,0.88)';
      ctx.fillRect(centerIso.isoX - 72, labelY - 14, 144, 19);
      ctx.strokeStyle = 'rgba(217, 160, 72, 0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(centerIso.isoX - 72, labelY - 14, 144, 19);
      ctx.fillStyle = '#fde68a';
      ctx.fillText(obs.label, centerIso.isoX, labelY);
    }
    ctx.restore();
  }

  private getPropSprite(kind: 'tree' | 'rock', mapId: string): HTMLCanvasElement {
    const lower = mapId.toLowerCase();
    const biome = lower.includes('snow') || lower.includes('windonia')
      ? 'snow'
      : lower.includes('volcano') || lower.includes('magma')
        ? 'volcano'
        : lower.includes('forest') || lower.includes('windle')
          ? 'mystic'
          : 'meadow';
    const key = `${kind}:${biome}`;
    const existing = this.propCache.get(key);
    if (existing) return existing;

    const w = 128;
    const h = 148;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    const cx = w / 2;
    const baseY = h - 22;

    if (kind === 'tree') {
      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 4, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Trunk
      ctx.fillStyle = '#5c3c20';
      ctx.fillRect(cx - 8, baseY - 38, 16, 42);
      ctx.fillStyle = '#7c532e';
      ctx.fillRect(cx - 6, baseY - 36, 6, 38);

      // Multi-cluster pixel canopy
      const colors =
        biome === 'mystic'
          ? ['#1e1b4b', '#312e81', '#4f46e5']
          : biome === 'snow'
            ? ['#1e3a5f', '#38bdf8', '#e0f2fe']
            : ['#14532d', '#15803d', '#22c55e'];

      const puffs = [
        [cx - 22, baseY - 46, 22, colors[0]],
        [cx + 20, baseY - 44, 22, colors[0]],
        [cx, baseY - 56, 28, colors[1]],
        [cx - 14, baseY - 68, 20, colors[1]],
        [cx + 12, baseY - 66, 20, colors[1]],
        [cx - 4, baseY - 82, 18, colors[2]],
      ] as const;
      for (const [px, py, r, col] of puffs) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Pixel boulder cluster
      ctx.fillStyle = 'rgba(0,0,0,0.36)';
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 4, 38, 15, 0, 0, Math.PI * 2);
      ctx.fill();

      const dark = biome === 'volcano' ? '#2e1616' : biome === 'snow' ? '#3b516b' : '#3f3f46';
      const mid = biome === 'volcano' ? '#572825' : biome === 'snow' ? '#6483a6' : '#52525b';
      const light = biome === 'volcano' ? '#ea580c' : biome === 'snow' ? '#bae6fd' : '#71717a';

      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(cx - 34, baseY);
      ctx.lineTo(cx - 20, baseY - 38);
      ctx.lineTo(cx + 10, baseY - 44);
      ctx.lineTo(cx + 34, baseY - 10);
      ctx.lineTo(cx + 18, baseY + 8);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = mid;
      ctx.beginPath();
      ctx.moveTo(cx - 24, baseY - 6);
      ctx.lineTo(cx - 16, baseY - 34);
      ctx.lineTo(cx + 8, baseY - 40);
      ctx.lineTo(cx + 18, baseY - 12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = light;
      ctx.fillRect(cx - 12, baseY - 36, 14, 6);
    }

    this.propCache.set(key, c);
    return c;
  }

  public drawProp(ctx: CanvasRenderingContext2D, obs: RectObstacle, mapId: string) {
    const kind = obs.kind === 'tree' ? 'tree' : 'rock';
    const sprite = this.getPropSprite(kind, mapId);
    const centerIso = worldToIso(obs.x + obs.w / 2, obs.y + obs.h / 2);
    const scale = Math.max(0.85, Math.min(1.4, obs.w / 100));
    const drawW = sprite.width * scale;
    const drawH = sprite.height * scale;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, centerIso.isoX - drawW / 2, centerIso.isoY - drawH + 22 * scale, drawW, drawH);
    ctx.restore();
  }

  public drawTownFountain(ctx: CanvasRenderingContext2D, wx: number, wy: number, nowPerf: number) {
    const iso = worldToIso(wx, wy);
    ctx.save();
    // Outer stone basin
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(iso.isoX, iso.isoY + 8, 72, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.ellipse(iso.isoX, iso.isoY, 68, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Water surface
    ctx.fillStyle = '#1d4ed8';
    ctx.beginPath();
    ctx.ellipse(iso.isoX, iso.isoY - 4, 56, 25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Animated ripples
    const r = ((nowPerf * 0.03) % 44) + 8;
    ctx.strokeStyle = `rgba(191, 219, 254, ${Math.max(0, 1 - (r - 8) / 44)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(iso.isoX, iso.isoY - 4, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Center pedestal & spout
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(Math.round(iso.isoX - 9), Math.round(iso.isoY - 38), 18, 34);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(Math.round(iso.isoX - 13), Math.round(iso.isoY - 42), 26, 6);
    ctx.fillStyle = '#93c5fd';
    const jetH = 14 + Math.sin(nowPerf * 0.01) * 4;
    ctx.fillRect(Math.round(iso.isoX - 3), Math.round(iso.isoY - 42 - jetH), 6, jetH);
    ctx.restore();
  }
}

export const isoWorldAtlas = new IsometricWorldAtlas();
