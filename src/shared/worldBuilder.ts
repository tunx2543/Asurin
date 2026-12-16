import { getAsuraMapSlug } from './asuraAssetsCatalog';
import type { GatheringNodeEntity, MapDef, MonsterDef, PortalDef, RectObstacle } from './types';
import { WIKI_MAP_DETAILS } from './wikiMapDetails';
import {
  WIKI_MAP_DIRECTORY,
  WORLD_MAP_CELLS,
  WORLD_MAP_ROUTES,
  type WikiDirectoryMap,
  type WorldMapCell,
} from './worldMapData';

type EdgeSide = 'N' | 'S' | 'E' | 'W';

interface GraphEdge {
  from: string;
  to: string;
  fromSide: EdgeSide;
  toSide: EdgeSide;
  isBridge?: boolean;
}

export const WORLD_PX_PER_CELL = 16;

export function worldSizeForWikiGrid(g: number): number {
  const safeG = Math.max(48, Math.min(384, Math.round(g || 224)));
  return safeG * WORLD_PX_PER_CELL;
}

export function wikiCellToWorld(cx: number, cy: number, g: number, worldSize: number): { x: number; y: number } {
  const safeG = Math.max(1, g);
  return {
    x: Math.round(((cx + 0.5) / safeG) * worldSize),
    y: Math.round(((cy + 0.5) / safeG) * worldSize),
  };
}

export function voidObstaclesFromDetail(
  v: Array<[number, number, number, number]>,
  worldSize: number,
): RectObstacle[] {
  const cell = worldSize / 32;
  return v.map(([gx, gy, gw, gh]) => ({
    x: Math.round(gx * cell),
    y: Math.round(gy * cell),
    w: Math.max(4, Math.round(gw * cell)),
    h: Math.max(4, Math.round(gh * cell)),
    kind: 'void' as const,
  }));
}

export function isClearPos(
  x: number,
  y: number,
  obstacles: RectObstacle[],
  width: number,
  height: number,
  margin = 44,
  obsRadius = 24,
  avoidPts: Array<{ x: number; y: number }> = [],
  minAvoidDist = 80,
): boolean {
  if (x < margin || x > width - margin || y < margin || y > height - margin) return false;
  for (const obs of obstacles) {
    const cx = Math.max(obs.x, Math.min(x, obs.x + obs.w));
    const cy = Math.max(obs.y, Math.min(y, obs.y + obs.h));
    if (Math.hypot(x - cx, y - cy) < obsRadius) return false;
  }
  for (const pt of avoidPts) {
    if (Math.hypot(x - pt.x, y - pt.y) < minAvoidDist) return false;
  }
  return true;
}

export function snapClearPos(
  prefX: number,
  prefY: number,
  obstacles: RectObstacle[],
  width: number,
  height: number,
  obsRadius = 24,
  avoidPts: Array<{ x: number; y: number }> = [],
  minAvoidDist = 80,
): { x: number; y: number } {
  const margin = Math.max(42, obsRadius + 20);
  const clampedX = Math.round(Math.max(margin, Math.min(width - margin, prefX)));
  const clampedY = Math.round(Math.max(margin, Math.min(height - margin, prefY)));

  if (isClearPos(clampedX, clampedY, obstacles, width, height, margin, obsRadius, avoidPts, minAvoidDist)) {
    return { x: clampedX, y: clampedY };
  }

  // Spiral outward around preferred coordinate
  for (let r = 28; r <= Math.max(width, height); r += 28) {
    const steps = 16;
    for (let s = 0; s < steps; s += 1) {
      const ang = (Math.PI * 2 * s) / steps;
      const tx = Math.round(clampedX + Math.cos(ang) * r);
      const ty = Math.round(clampedY + Math.sin(ang) * r);
      if (isClearPos(tx, ty, obstacles, width, height, margin, obsRadius, avoidPts, minAvoidDist)) {
        return { x: tx, y: ty };
      }
    }
  }

  // Fallback full-map grid scan picking closest clear cell
  let best: { x: number; y: number } | null = null;
  let bestDist = Infinity;
  const stepX = Math.max(32, Math.floor((width - margin * 2) / 20));
  const stepY = Math.max(32, Math.floor((height - margin * 2) / 20));
  for (let gx = margin; gx <= width - margin; gx += stepX) {
    for (let gy = margin; gy <= height - margin; gy += stepY) {
      if (isClearPos(gx, gy, obstacles, width, height, margin, obsRadius, avoidPts, minAvoidDist)) {
        const d = Math.hypot(gx - clampedX, gy - clampedY);
        if (d < bestDist) {
          bestDist = d;
          best = { x: gx, y: gy };
        }
      }
    }
  }
  if (best) return best;

  // Last resort ignoring avoidPts distance while still keeping obstacles & bounds clear
  if (avoidPts.length > 0) {
    return snapClearPos(clampedX, clampedY, obstacles, width, height, obsRadius, [], 0);
  }
  return { x: Math.round(width / 2), y: Math.round(height / 2) };
}

function getZoneTheme(dir: WikiDirectoryMap): {
  groundColor: string;
  groundAccent: string;
  obstacleKind: RectObstacle['kind'];
} {
  const s = `${dir.slug} ${dir.zoneName}`.toLowerCase();
  if (dir.saveZone) {
    return { groundColor: '#2d2a24', groundAccent: '#3d372e', obstacleKind: 'shrine' };
  }
  if (s.includes('ice') || s.includes('windonia') || s.includes('snow') || s.includes('bear_cave')) {
    return { groundColor: '#162436', groundAccent: '#20364f', obstacleKind: 'rock' };
  }
  if (s.includes('magma') || s.includes('inferno') || s.includes('lava') || s.includes('death_valley')) {
    return { groundColor: '#281414', groundAccent: '#3b1c1c', obstacleKind: 'rock' };
  }
  if (s.includes('desert') || s.includes('sand') || s.includes('oasis') || s.includes('molehill')) {
    return { groundColor: '#302517', groundAccent: '#42331f', obstacleKind: 'rock' };
  }
  if (s.includes('aqua') || s.includes('pirate') || s.includes('red_cliff') || s.includes('emerald')) {
    return { groundColor: '#132833', groundAccent: '#1b3847', obstacleKind: 'water' };
  }
  if (s.includes('vampire') || s.includes('catacomb') || s.includes('jaturakon') || s.includes('spirit')) {
    return { groundColor: '#221521', groundAccent: '#331d2f', obstacleKind: 'pillar' };
  }
  if (s.includes('sky') || s.includes('heaven')) {
    return { groundColor: '#1a2342', groundAccent: '#273561', obstacleKind: 'pillar' };
  }
  if (s.includes('forest') || s.includes('windle') || s.includes('elf') || s.includes('jakar')) {
    return { groundColor: '#18291f', groundAccent: '#21382b', obstacleKind: 'tree' };
  }
  return { groundColor: '#1f3626', groundAccent: '#284732', obstacleKind: 'tree' };
}

function buildObstaclesForMap(width: number, height: number, dir: WikiDirectoryMap, kind: RectObstacle['kind']): RectObstacle[] {
  if (dir.saveZone) {
    return [
      { x: Math.round(width * 0.2), y: Math.round(height * 0.16), w: 220, h: 140, kind: 'shrine', buildingStyle: 'castle', label: dir.nameTh.slice(0, 18) },
      { x: Math.round(width * 0.66), y: Math.round(height * 0.16), w: 200, h: 130, kind: 'shrine', buildingStyle: 'shop' },
      { x: Math.round(width * 0.2), y: Math.round(height * 0.68), w: 180, h: 120, kind: 'shrine', buildingStyle: 'wooden_house' },
      { x: Math.round(width * 0.68), y: Math.round(height * 0.68), w: 180, h: 120, kind: 'shrine', buildingStyle: 'stone_house' },
    ];
  }
  return [
    { x: Math.round(width * 0.22), y: Math.round(height * 0.22), w: 140, h: 120, kind },
    { x: Math.round(width * 0.72), y: Math.round(height * 0.22), w: 140, h: 120, kind },
    { x: Math.round(width * 0.22), y: Math.round(height * 0.72), w: 140, h: 120, kind },
    { x: Math.round(width * 0.72), y: Math.round(height * 0.72), w: 140, h: 120, kind },
  ];
}

const VERIFIED_SPIRIT_DUNGEON_MONSTERS: Record<string, number[]> = {
  dungeon_event_creature_spirit_lava_02: [2408, 2321, 2600, 2420],
  dungeon_event_creature_spirit_sand_01: [2401, 2321, 2600, 2413],
  dungeon_event_creature_spirit_sand_02: [2410, 2321, 2600, 2422],
  dungeon_event_creature_spirit_dust_02: [2407, 2321, 2600, 2419],
  dungeon_event_creature_spirit_valley_01: [2405, 2321, 2600, 2417],
  dungeon_event_creature_spirit_valley_02: [2406, 2321, 2600, 2418],
};

function selectMonsterSpawns(
  dir: WikiDirectoryMap,
  monsters: Record<string, MonsterDef>,
  width: number,
  height: number,
  obstacles: RectObstacle[],
  wikiMonsterIdToKey?: Record<number, string>,
): MapDef['monsterSpawns'] {
  const detail = WIKI_MAP_DETAILS[dir.slug];
  const fallbackIds = VERIFIED_SPIRIT_DUNGEON_MONSTERS[dir.slug];
  if (detail && wikiMonsterIdToKey) {
    const rawEntries: Array<[number, number]> =
      detail.m.length > 0
        ? detail.m
        : fallbackIds
          ? fallbackIds.map((id) => [id, 0] as [number, number])
          : [];
    if (rawEntries.length === 0) return [];
    const seen = new Set<string>();
    const spawns: MapDef['monsterSpawns'] = [];
    const spots: Array<[number, number]> = [
      [0.32, 0.35],
      [0.68, 0.35],
      [0.32, 0.68],
      [0.68, 0.68],
      [0.5, 0.3],
      [0.5, 0.72],
      [0.28, 0.52],
      [0.72, 0.52],
    ];
    let slotIdx = 0;
    for (const [wikiMonId] of rawEntries) {
      const mKey = wikiMonsterIdToKey[wikiMonId];
      if (!mKey || seen.has(mKey)) continue;
      const mDef = monsters[mKey];
      if (!mDef) continue;
      seen.add(mKey);

      const [rx, ry] = spots[slotIdx % spots.length];
      slotIdx += 1;
      const pos = snapClearPos(
        Math.round(width * rx),
        Math.round(height * ry),
        obstacles,
        width,
        height,
        Math.max(26, mDef.radius + 6),
      );
      spawns.push({
        monsterId: mKey,
        x: pos.x,
        y: pos.y,
        count: mDef.isBoss ? 1 : mDef.rank === 'มินิบอส' ? 1 : 4,
        spread: mDef.isBoss ? 40 : Math.round(width * 0.13),
      });
    }
    return spawns;
  }

  if (dir.saveZone && dir.monsterCount === 0) return [];
  if (dir.saveZone && dir.levelMin == null) return [];

  const allDefs = Object.values(monsters);
  const nonBosses = allDefs.filter((m) => !m.isBoss);
  const bosses = allDefs.filter((m) => Boolean(m.isBoss));

  const targetMin = dir.levelMin ?? Math.max(1, Math.min(85, Math.abs(dir.zoneId) * 2 + 1));
  const targetMax = dir.levelMax ?? targetMin + 12;
  const targetMid = (targetMin + targetMax) / 2;

  const slug = dir.slug.toLowerCase();
  const preferredElem =
    slug.includes('ice') || slug.includes('windonia') || slug.includes('aqua') || slug.includes('bear')
      ? 'ธาตุน้ำ'
      : slug.includes('magma') || slug.includes('inferno') || slug.includes('lava') || slug.includes('death')
        ? 'ธาตุไฟ'
        : slug.includes('jaturakon') || slug.includes('catacomb') || slug.includes('vampire')
          ? 'ธาตุมืด'
          : slug.includes('sky') || slug.includes('heaven')
            ? 'ธาตุแสง'
            : null;

  const scoredNonBoss = nonBosses
    .map((m) => {
      const lvDist = Math.abs(m.level - targetMid);
      const elemBonus = preferredElem && m.element === preferredElem ? -14 : 0;
      const inRangeBonus = m.level >= targetMin - 6 && m.level <= targetMax + 6 ? -18 : 0;
      return { m, score: lvDist + elemBonus + inRangeBonus };
    })
    .sort((a, b) => a.score - b.score);

  const hash = dir.slug.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const primary = scoredNonBoss[hash % Math.min(4, scoredNonBoss.length)]?.m ?? nonBosses[0];
  const secondary = scoredNonBoss[(hash + 1) % Math.min(5, scoredNonBoss.length)]?.m ?? primary;

  const spawns: MapDef['monsterSpawns'] = [];
  const fieldSpread = Math.round(width * 0.14);
  if (primary) {
    spawns.push({
      monsterId: primary.id,
      x: Math.round(width * 0.34),
      y: Math.round(height * 0.38),
      count: 4,
      spread: fieldSpread,
    });
    spawns.push({
      monsterId: primary.id,
      x: Math.round(width * 0.66),
      y: Math.round(height * 0.64),
      count: 3,
      spread: fieldSpread,
    });
  }
  if (secondary && secondary.id !== primary?.id) {
    spawns.push({
      monsterId: secondary.id,
      x: Math.round(width * 0.64),
      y: Math.round(height * 0.36),
      count: 3,
      spread: fieldSpread,
    });
  }

  if (dir.hasBoss && bosses.length > 0) {
    const scoredBoss = bosses
      .map((b) => {
        const lvDist = Math.abs(b.level - targetMid);
        const elemBonus = preferredElem && b.element === preferredElem ? -15 : 0;
        return { b, score: lvDist + elemBonus };
      })
      .sort((a, b) => a.score - b.score);
    const chosenBoss = scoredBoss[hash % Math.min(3, scoredBoss.length)]?.b ?? scoredBoss[0]?.b;
    if (chosenBoss) {
      spawns.push({
        monsterId: chosenBoss.id,
        x: Math.round(width * 0.36),
        y: Math.round(height * 0.66),
        count: 1,
        spread: 40,
      });
    }
  }

  return spawns;
}

function oppositeSide(side: EdgeSide): EdgeSide {
  if (side === 'N') return 'S';
  if (side === 'S') return 'N';
  if (side === 'E') return 'W';
  return 'E';
}

function sideFromDelta(dx: number, dy: number, fallbackIdx = 0): EdgeSide {
  if (dx === 0 && dy === 0) {
    const sides: EdgeSide[] = ['E', 'S', 'W', 'N'];
    return sides[fallbackIdx % sides.length];
  }
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0 ? 'E' : 'W';
  }
  return dy > 0 ? 'S' : 'N';
}

function directionSide(fromCell: WorldMapCell | undefined, toCell: WorldMapCell | undefined, fallbackIdx = 0): EdgeSide {
  if (fromCell && toCell) {
    return sideFromDelta(toCell.x - fromCell.x, toCell.y - fromCell.y, fallbackIdx);
  }
  const sides: EdgeSide[] = ['E', 'S', 'W', 'N'];
  return sides[fallbackIdx % sides.length];
}

/**
 * Extracts the exact exit side along a WORLD_MAP_ROUTES polyline leaving either the
 * start cell (`atStart = true`) or the end cell (`atStart = false`).
 */
function routeEndpointSide(
  points: Array<[number, number]>,
  atStart: boolean,
  fallbackFrom: WorldMapCell | undefined,
  fallbackTo: WorldMapCell | undefined,
): EdgeSide {
  if (points.length >= 2) {
    if (atStart) {
      const [x0, y0] = points[0];
      for (let i = 1; i < points.length; i += 1) {
        const dx = points[i][0] - x0;
        const dy = points[i][1] - y0;
        if (dx !== 0 || dy !== 0) return sideFromDelta(dx, dy);
      }
    } else {
      const [xLast, yLast] = points[points.length - 1];
      for (let i = points.length - 2; i >= 0; i -= 1) {
        const dx = points[i][0] - xLast;
        const dy = points[i][1] - yLast;
        if (dx !== 0 || dy !== 0) return sideFromDelta(dx, dy);
      }
    }
  }
  return atStart ? directionSide(fallbackFrom, fallbackTo) : directionSide(fallbackTo, fallbackFrom);
}

function arrowForSide(side: EdgeSide): string {
  if (side === 'N') return '↑';
  if (side === 'S') return '↓';
  if (side === 'E') return '→';
  return '←';
}

function arrowForDelta(dx: number, dy: number): string {
  if (dx === 0 && dy === 0) return '';
  if (dx === 0) return dy < 0 ? '↑' : '↓';
  if (dy === 0) return dx > 0 ? '→' : '←';
  const ratio = Math.abs(dx) / Math.abs(dy);
  if (ratio > 2.2) return dx > 0 ? '→' : '←';
  if (ratio < 0.45) return dy < 0 ? '↑' : '↓';
  if (dx > 0 && dy < 0) return '↗';
  if (dx > 0 && dy > 0) return '↘';
  if (dx < 0 && dy > 0) return '↙';
  return '↖';
}

function withDirectionArrow(label: string, arrow: string): string {
  if (!arrow) return label;
  const trimmed = label.trim();
  if (/^[↑↓←→↗↘↙↖]/.test(trimmed)) return trimmed;
  return `${arrow} ${trimmed}`;
}

export const CORE_WIKI_ALIAS: Record<string, string> = {
  town: 'southern_fort_center',
  meadow: 'southern_shire_field01',
  forest: 'windle_wood_field05',
  ruins: 'jaturakon_temple_field01',
  snowfield: 'windonia_field01',
  volcano: 'magma_dungeon_field01',
  boss_sanctum: 'dungeon_event_creature_spirit_sanctuary',
};

function portalCoordsForSide(
  side: EdgeSide,
  indexOnSide: number,
  totalOnSide: number,
  width: number,
  height: number,
): { x: number; y: number } {
  const offset = (indexOnSide - (totalOnSide - 1) / 2) * 165;
  if (side === 'E') {
    const x = width - 85;
    const y = Math.max(170, Math.min(height - 170, Math.round(height / 2 + offset)));
    return { x, y };
  }
  if (side === 'W') {
    const x = 85;
    const y = Math.max(170, Math.min(height - 170, Math.round(height / 2 + offset)));
    return { x, y };
  }
  if (side === 'S') {
    const x = Math.max(180, Math.min(width - 180, Math.round(width / 2 + offset)));
    const y = height - 80;
    return { x, y };
  }
  const x = Math.max(180, Math.min(width - 180, Math.round(width / 2 + offset)));
  const y = 80;
  return { x, y };
}

export function buildAllConnectedMaps(
  coreMaps: Record<string, MapDef>,
  monsters: Record<string, MonsterDef>,
  wikiMonsterIdToKey?: Record<number, string>,
): {
  maps: Record<string, MapDef>;
  bridgeLinks: Array<{ fromCellId: number; toCellId: number }>;
} {
  const maps: Record<string, MapDef> = {};
  const coreScaleById: Record<string, number> = {};
  for (const [k, v] of Object.entries(coreMaps)) {
    const slug = getAsuraMapSlug(k);
    const detail = WIKI_MAP_DETAILS[slug];
    const targetSize = detail ? worldSizeForWikiGrid(detail.g) : v.width;
    coreScaleById[k] = targetSize / Math.max(1, v.width);
  }
  for (const [k, v] of Object.entries(coreMaps)) {
    const sc = coreScaleById[k] ?? 1;
    const slug = getAsuraMapSlug(k);
    const detail = WIKI_MAP_DETAILS[slug];
    const newW = Math.round(v.width * sc);
    const newH = Math.round(v.height * sc);
    const baseVoidObs = detail && detail.v.length > 0 ? voidObstaclesFromDetail(detail.v, newW) : [];
    maps[k] = {
      ...v,
      width: newW,
      height: newH,
      spawnX: Math.round(v.spawnX * sc),
      spawnY: Math.round(v.spawnY * sc),
      roads: v.roads?.map((r) => ({
        ...r,
        x: Math.round(r.x * sc),
        y: Math.round(r.y * sc),
        w: Math.round(r.w * sc),
        h: Math.round(r.h * sc),
      })),
      obstacles: [
        ...v.obstacles.map((o) => ({
          ...o,
          x: Math.round(o.x * sc),
          y: Math.round(o.y * sc),
          w: Math.round(o.w * sc),
          h: Math.round(o.h * sc),
        })),
        ...baseVoidObs,
      ],
      portals: v.portals.map((pt) => {
        const tsc = coreScaleById[pt.targetMap] ?? 1;
        return {
          ...pt,
          x: Math.round(pt.x * sc),
          y: Math.round(pt.y * sc),
          targetX: Math.round(pt.targetX * tsc),
          targetY: Math.round(pt.targetY * tsc),
        };
      }),
      monsterSpawns: v.monsterSpawns.map((ms) => ({
        ...ms,
        x: Math.round(ms.x * sc),
        y: Math.round(ms.y * sc),
        spread: Math.max(48, Math.round(ms.spread * Math.min(1.25, Math.max(0.65, sc)))),
      })),
    };
  }

  const dirBySlug = new Map<string, WikiDirectoryMap>();
  for (const dir of WIKI_MAP_DIRECTORY) {
    dirBySlug.set(dir.slug, dir);
    const detail = WIKI_MAP_DETAILS[dir.slug];
    const width = detail ? worldSizeForWikiGrid(detail.g) : dir.saveZone ? worldSizeForWikiGrid(160) : worldSizeForWikiGrid(224);
    const height = width;
    const theme = getZoneTheme(dir);
    const obstacles = detail
      ? voidObstaclesFromDetail(detail.v, width)
      : buildObstaclesForMap(width, height, dir, theme.obstacleKind);

    const rawSpawn = detail
      ? wikiCellToWorld(detail.s[0], detail.s[1], 32, width)
      : { x: Math.round(width / 2), y: Math.round(height / 2) };
    const safeSpawn = snapClearPos(rawSpawn.x, rawSpawn.y, obstacles, width, height, 24);

    const levelLabel = dir.saveZone
      ? 'Safe Zone'
      : dir.levelMin != null
        ? `Lv. ${dir.levelMin}${dir.levelMax && dir.levelMax !== dir.levelMin ? ` - ${dir.levelMax}` : '+'}`
        : 'Field';

    maps[dir.slug] = {
      id: dir.slug,
      name: dir.nameTh,
      subtitle: `${dir.zoneName} · ${dir.nameEn}`,
      width,
      height,
      isSafeZone: dir.saveZone,
      recommendedLevel: levelLabel,
      groundColor: theme.groundColor,
      groundAccent: theme.groundAccent,
      spawnX: safeSpawn.x,
      spawnY: safeSpawn.y,
      obstacles,
      portals: [],
      monsterSpawns: selectMonsterSpawns(dir, monsters, width, height, obstacles, wikiMonsterIdToKey),
    };
  }

  const cellById = new Map<number, WorldMapCell>();
  const cellBySlug = new Map<string, WorldMapCell>();
  const cellByXY = new Map<string, WorldMapCell>();
  for (const cell of WORLD_MAP_CELLS) {
    cellById.set(cell.id, cell);
    if (!cellBySlug.has(cell.slug)) cellBySlug.set(cell.slug, cell);
    cellByXY.set(`${cell.x},${cell.y}`, cell);
  }

  // Record exact polyline exit sides for every WORLD_MAP_ROUTES pair so both portal placement & arrows match the drawn line
  const routeSideLookup = new Map<string, EdgeSide>();
  for (const route of WORLD_MAP_ROUTES) {
    const fromCell = cellById.get(route.from);
    const toCell = cellById.get(route.to);
    if (!fromCell || !toCell) continue;
    const sA = routeEndpointSide(route.points, true, fromCell, toCell);
    const sB = routeEndpointSide(route.points, false, fromCell, toCell);
    routeSideLookup.set(`${fromCell.slug}->${toCell.slug}`, sA);
    routeSideLookup.set(`${toCell.slug}->${fromCell.slug}`, sB);
  }

  const directionArrowBetween = (fromMapId: string, toMapId: string): string => {
    const fromSlug = CORE_WIKI_ALIAS[fromMapId] ?? fromMapId;
    const toSlug = CORE_WIKI_ALIAS[toMapId] ?? toMapId;
    if (fromSlug === toSlug) return '';
    const routeSide = routeSideLookup.get(`${fromSlug}->${toSlug}`);
    if (routeSide) return arrowForSide(routeSide);
    const cA = cellBySlug.get(fromSlug);
    const cB = cellBySlug.get(toSlug);
    if (cA && cB) return arrowForDelta(cB.x - cA.x, cB.y - cA.y);
    return '';
  };

  const allMapIds = Object.keys(maps);
  const directedEdges = new Set<string>();
  const adj = new Map<string, Set<string>>();
  for (const id of allMapIds) adj.set(id, new Set());

  // 1a. Existing portals on core maps
  for (const cm of Object.values(coreMaps)) {
    for (const pt of cm.portals) {
      directedEdges.add(`${cm.id}->${pt.targetMap}`);
      adj.get(cm.id)?.add(pt.targetMap);
    }
  }

  // 1b. Authentic Wiki portals from WIKI_MAP_DETAILS[slug].p
  for (const dir of WIKI_MAP_DIRECTORY) {
    const detail = WIKI_MAP_DETAILS[dir.slug];
    if (!detail) continue;
    const mDef = maps[dir.slug];
    let ptIdx = 0;
    for (const [cx, cy, targetSlug] of detail.p) {
      if (!targetSlug || targetSlug === dir.slug || !maps[targetSlug]) continue;
      const target = maps[targetSlug];
      const rawPt = wikiCellToWorld(cx, cy, detail.g, mDef.width);
      const safePt = snapClearPos(rawPt.x, rawPt.y, mDef.obstacles, mDef.width, mDef.height, 20, mDef.portals, 80);
      const baseLabel = `${target.name}${target.recommendedLevel !== 'Safe Zone' ? ` (${target.recommendedLevel})` : ''}`;
      mDef.portals.push({
        id: `p_${dir.slug}_to_${targetSlug}_${ptIdx}`,
        x: safePt.x,
        y: safePt.y,
        radius: 44,
        targetMap: targetSlug,
        targetX: target.spawnX,
        targetY: target.spawnY,
        label: withDirectionArrow(baseLabel, directionArrowBetween(dir.slug, targetSlug)),
      });
      ptIdx += 1;
      directedEdges.add(`${dir.slug}->${targetSlug}`);
      adj.get(dir.slug)?.add(targetSlug);
    }
  }

  // 2. Collect supplemental bridge edges for World Map routes, grid adjacency, return portals, and event chains
  const extraEdges: GraphEdge[] = [];
  const addDirectedEdge = (a: string, b: string, sideA: EdgeSide, sideB: EdgeSide, isBridge = false) => {
    if (a === b || !maps[a] || !maps[b]) return;
    if (!directedEdges.has(`${a}->${b}`)) {
      directedEdges.add(`${a}->${b}`);
      extraEdges.push({ from: a, to: b, fromSide: sideA, toSide: sideB, isBridge });
      adj.get(a)?.add(b);
    }
  };
  const addBridgeEdge = (a: string, b: string, sideA: EdgeSide, sideB: EdgeSide, isBridge = false) => {
    addDirectedEdge(a, b, sideA, sideB, isBridge);
    addDirectedEdge(b, a, sideB, sideA, isBridge);
  };

  // Connect EVERY WORLD_MAP_ROUTES line in BOTH directions along its exact polyline exit direction
  for (const route of WORLD_MAP_ROUTES) {
    const fromCell = cellById.get(route.from);
    const toCell = cellById.get(route.to);
    if (!fromCell || !toCell) continue;
    const sA = routeEndpointSide(route.points, true, fromCell, toCell);
    const sB = routeEndpointSide(route.points, false, fromCell, toCell);
    addBridgeEdge(fromCell.slug, toCell.slug, sA, sB);
  }

  // Connect EVERY grid-adjacent cell pair within the same zone in BOTH directions along the exact shared border
  for (const cell of WORLD_MAP_CELLS) {
    const dirs: Array<[number, number, EdgeSide, EdgeSide]> = [
      [1, 0, 'E', 'W'],
      [0, 1, 'S', 'N'],
    ];
    for (const [dx, dy, sA, sB] of dirs) {
      const nb = cellByXY.get(`${cell.x + dx},${cell.y + dy}`);
      if (nb && nb.zone === cell.zone) {
        addBridgeEdge(cell.slug, nb.slug, sA, sB);
      }
    }
  }

  // Ensure any one-way Wiki portal also has a safe return portal placed on the matching World Map direction
  for (const dir of WIKI_MAP_DIRECTORY) {
    const detail = WIKI_MAP_DETAILS[dir.slug];
    if (!detail) continue;
    for (const [, , targetSlug] of detail.p) {
      if (!targetSlug || targetSlug === dir.slug || !maps[targetSlug]) continue;
      if (!directedEdges.has(`${targetSlug}->${dir.slug}`)) {
        const cFrom = cellBySlug.get(dir.slug);
        const cTo = cellBySlug.get(targetSlug);
        const sBack = routeSideLookup.get(`${targetSlug}->${dir.slug}`) ?? directionSide(cTo, cFrom);
        addDirectedEdge(targetSlug, dir.slug, sBack, oppositeSide(sBack));
      }
    }
  }

  // Connect special event dungeon chains
  const spiritBranches = ['lava', 'forest', 'sand', 'dust', 'valley', 'basin'];
  for (const b of spiritBranches) {
    const f1 = `dungeon_event_creature_spirit_${b}_01`;
    const f2 = `dungeon_event_creature_spirit_${b}_02`;
    addBridgeEdge('dungeon_event_creature_spirit_sanctuary', f1, 'S', 'N', true);
    addBridgeEdge(f1, f2, 'E', 'W', true);
  }
  addBridgeEdge('town', 'dungeon_event_secret_catacomb_bronze', 'S', 'N', true);
  addBridgeEdge('dungeon_event_secret_catacomb_bronze', 'dungeon_event_secret_catacomb_silver', 'E', 'W', true);

  // 2b. Mirror real World Map portals from each Core map's matching Wiki hub directly onto the Core map
  // so players starting in town (or any core map) immediately walk map-to-map following the World Map!
  const materializedExtraCount = extraEdges.length;
  {
    // First materialize non-core extraEdges on Wiki maps so core mirrors inherit route/grid portals too
    const wikiExtraByMap = new Map<string, Array<{ to: string; side: EdgeSide }>>();
    for (const id of allMapIds) wikiExtraByMap.set(id, []);
    for (const e of extraEdges) {
      if (!coreMaps[e.from]) {
        wikiExtraByMap.get(e.from)?.push({ to: e.to, side: e.fromSide });
      }
    }
    for (const mapId of allMapIds) {
      if (coreMaps[mapId]) continue;
      const mDef = maps[mapId];
      const list = wikiExtraByMap.get(mapId) ?? [];
      const bySide: Record<EdgeSide, Array<{ to: string; side: EdgeSide }>> = { N: [], S: [], E: [], W: [] };
      for (const item of list) bySide[item.side].push(item);

      for (const side of ['N', 'S', 'E', 'W'] as EdgeSide[]) {
        const sideItems = bySide[side];
        sideItems.sort((a, b) => a.to.localeCompare(b.to));
        for (let i = 0; i < sideItems.length; i += 1) {
          const targetId = sideItems[i].to;
          const target = maps[targetId];
          const rawPt = portalCoordsForSide(side, i, sideItems.length, mDef.width, mDef.height);
          const safePt = snapClearPos(rawPt.x, rawPt.y, mDef.obstacles, mDef.width, mDef.height, 20, mDef.portals, 80);
          const baseLabel = `${target.name}${target.recommendedLevel !== 'Safe Zone' ? ` (${target.recommendedLevel})` : ''}`;
          mDef.portals.push({
            id: `p_${mapId}_to_${targetId}`,
            x: safePt.x,
            y: safePt.y,
            radius: 44,
            targetMap: targetId,
            targetX: target.spawnX,
            targetY: target.spawnY,
            label: withDirectionArrow(baseLabel, directionArrowBetween(mapId, targetId) || arrowForSide(side)),
          });
        }
      }
    }

    // Mirror every World Map portal from the matching Wiki map directly onto its Core map
    for (const [coreId, wikiSlug] of Object.entries(CORE_WIKI_ALIAS)) {
      const coreDef = maps[coreId];
      const wikiDef = maps[wikiSlug];
      if (!coreDef || !wikiDef) continue;

      // Also keep return access from wikiSlug back to coreId so players can always return to core NPCs
      addDirectedEdge(wikiSlug, coreId, 'E', 'W');

      let mirrorIdx = 0;
      for (const wPt of wikiDef.portals) {
        if (wPt.targetMap === coreId || wPt.targetMap === wikiSlug) continue;
        const safePt = snapClearPos(wPt.x, wPt.y, coreDef.obstacles, coreDef.width, coreDef.height, 20, coreDef.portals, 80);
        const target = maps[wPt.targetMap];
        if (!target) continue;
        coreDef.portals.push({
          id: `p_${coreId}_wm_${wPt.targetMap}_${mirrorIdx}`,
          x: safePt.x,
          y: safePt.y,
          radius: 44,
          targetMap: wPt.targetMap,
          targetX: target.spawnX,
          targetY: target.spawnY,
          label: wPt.label,
        });
        mirrorIdx += 1;
        directedEdges.add(`${coreId}->${wPt.targetMap}`);
        adj.get(coreId)?.add(wPt.targetMap);
      }

      // Add directional arrows to original core-to-core portals as well
      for (const pt of coreDef.portals) {
        const arrow = directionArrowBetween(coreId, pt.targetMap);
        if (arrow) pt.label = withDirectionArrow(pt.label, arrow);
      }
    }
  }

  // Directed BFS from town to ensure 100% reachability of all 257 maps
  const getReachableFromTown = () => {
    const visited = new Set<string>(['town']);
    const q = ['town'];
    while (q.length > 0) {
      const cur = q.shift()!;
      for (const nxt of adj.get(cur) ?? []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          q.push(nxt);
        }
      }
    }
    return visited;
  };

  const bridgeLinks: Array<{ fromCellId: number; toCellId: number }> = [];
  let reachable = getReachableFromTown();

  while (reachable.size < allMapIds.length) {
    const unreached = allMapIds.filter((id) => !reachable.has(id));
    let bestFrom = '';
    let bestTo = '';
    let bestDist = Infinity;

    for (const uId of unreached) {
      const uCell = cellBySlug.get(uId);
      if (uCell) {
        for (const rId of reachable) {
          const rCell = cellBySlug.get(rId);
          if (!rCell) continue;
          const d = Math.hypot(uCell.x - rCell.x, uCell.y - rCell.y);
          if (d < bestDist) {
            bestDist = d;
            bestFrom = rId;
            bestTo = uId;
          }
        }
      }
    }

    if (!bestFrom || !bestTo) {
      bestFrom = 'town';
      bestTo = unreached[0];
    }

    const cFrom = cellBySlug.get(bestFrom);
    const cTo = cellBySlug.get(bestTo);
    const sA = directionSide(cFrom, cTo, bridgeLinks.length);
    addBridgeEdge(bestFrom, bestTo, sA, oppositeSide(sA), true);

    if (cFrom && cTo) {
      bridgeLinks.push({ fromCellId: cFrom.id, toCellId: cTo.id });
    }
    reachable = getReachableFromTown();
  }

  // 3. Materialize remaining extraEdges (core edges + return edges from wiki hubs to core + any fallback island bridges)
  const corePortalCoords = (
    mapId: string,
    side: EdgeSide,
    indexOnSide: number,
    totalOnSide: number,
    mDef: MapDef,
  ): { x: number; y: number } => {
    const offset = (indexOnSide - (totalOnSide - 1) / 2) * 210;
    if (mapId === 'town') {
      if (side === 'W') return { x: 160, y: Math.round(mDef.height / 2 + offset) };
      if (side === 'S') return { x: Math.round(mDef.width * 0.36 + offset), y: mDef.height - 150 };
      if (side === 'E') return { x: mDef.width - 160, y: Math.round(mDef.height * 0.36 + offset) };
      return { x: Math.round(mDef.width / 2 + offset), y: 150 };
    }
    if (mapId === 'meadow' && side === 'N') {
      return { x: Math.round(mDef.width * 0.45 + offset), y: 150 };
    }
    if (side === 'N') return { x: Math.round(mDef.width / 2 + offset), y: 150 };
    if (side === 'S') return { x: Math.round(mDef.width / 2 + offset), y: mDef.height - 150 };
    if (side === 'W') return { x: 150, y: Math.round(mDef.height / 2 + offset) };
    return { x: mDef.width - 150, y: Math.round(mDef.height / 2 + offset) };
  };

  const remainingByMap = new Map<string, Array<{ to: string; side: EdgeSide }>>();
  for (const id of allMapIds) remainingByMap.set(id, []);
  for (let idx = 0; idx < extraEdges.length; idx += 1) {
    const e = extraEdges[idx];
    // Non-core edges before materializedExtraCount were already placed above
    if (idx < materializedExtraCount && !coreMaps[e.from]) continue;
    remainingByMap.get(e.from)?.push({ to: e.to, side: e.fromSide });
  }

  for (const mapId of allMapIds) {
    const mDef = maps[mapId];
    const list = remainingByMap.get(mapId) ?? [];
    const bySide: Record<EdgeSide, Array<{ to: string; side: EdgeSide }>> = { N: [], S: [], E: [], W: [] };
    for (const item of list) bySide[item.side].push(item);

    for (const side of ['N', 'S', 'E', 'W'] as EdgeSide[]) {
      const sideItems = bySide[side];
      sideItems.sort((a, b) => a.to.localeCompare(b.to));
      for (let i = 0; i < sideItems.length; i += 1) {
        const targetId = sideItems[i].to;
        if (mDef.portals.some((p) => p.targetMap === targetId)) continue;
        const target = maps[targetId];
        const rawPt = coreMaps[mapId]
          ? corePortalCoords(mapId, side, i, sideItems.length, mDef)
          : portalCoordsForSide(side, i, sideItems.length, mDef.width, mDef.height);
        const safePt = snapClearPos(rawPt.x, rawPt.y, mDef.obstacles, mDef.width, mDef.height, 20, mDef.portals, 80);
        const baseLabel = coreMaps[mapId]
          ? `ไป ${target.name}`
          : coreMaps[targetId] && CORE_WIKI_ALIAS[targetId] === mapId
            ? `จัตุรัสหลัก (${target.name})`
            : `${target.name}${target.recommendedLevel !== 'Safe Zone' ? ` (${target.recommendedLevel})` : ''}`;
        mDef.portals.push({
          id: `p_${mapId}_to_${targetId}`,
          x: safePt.x,
          y: safePt.y,
          radius: coreMaps[mapId] ? 48 : 44,
          targetMap: targetId,
          targetX: target.spawnX,
          targetY: target.spawnY,
          label: withDirectionArrow(baseLabel, directionArrowBetween(mapId, targetId) || arrowForSide(side)),
        });
      }
    }
  }

  // 4. Final pass: guarantee every portal's arrival targetX/targetY is clear of obstacles, bounds, and destination portals
  for (const mapId of allMapIds) {
    const mDef = maps[mapId];
    const aliasSlug = CORE_WIKI_ALIAS[mapId];
    for (const pt of mDef.portals) {
      const target = maps[pt.targetMap];
      if (!target) continue;

      if (
        coreMaps[mapId] &&
        coreMaps[pt.targetMap] &&
        isClearPos(pt.targetX, pt.targetY, target.obstacles, target.width, target.height, 36, 20, target.portals, 75)
      ) {
        continue;
      }

      // Match direct reciprocal portal first, or alias reciprocal portal (e.g. town -> southern_fort_market arrives by southern_fort_center door)
      const reciprocal =
        target.portals.find((tp) => tp.targetMap === mapId) ??
        (aliasSlug ? target.portals.find((tp) => tp.targetMap === aliasSlug) : undefined);

      let prefX = target.spawnX;
      let prefY = target.spawnY;
      if (reciprocal) {
        const dx = target.width / 2 - reciprocal.x;
        const dy = target.height / 2 - reciprocal.y;
        const len = Math.hypot(dx, dy) || 1;
        prefX = Math.round(reciprocal.x + (dx / len) * 115);
        prefY = Math.round(reciprocal.y + (dy / len) * 115);
      }

      const safeArrive = snapClearPos(prefX, prefY, target.obstacles, target.width, target.height, 24, target.portals, 88);
      pt.targetX = safeArrive.x;
      pt.targetY = safeArrive.y;
    }
  }

  return { maps, bridgeLinks };
}

export function buildGatheringNodesForMap(mapDef: MapDef): GatheringNodeEntity[] {
  if (mapDef.isSafeZone) return [];
  const lvMatch = mapDef.recommendedLevel.match(/\d+/);
  const baseLv = lvMatch ? Number(lvMatch[0]) : 10;
  const maxTier = baseLv >= 65 ? 5 : baseLv >= 45 ? 4 : baseLv >= 25 ? 3 : baseLv >= 10 ? 2 : 1;

  const spots: Array<{ profId: number; label: string; rx: number; ry: number; tierOffset: number }> = [
    { profId: 9003, label: 'สายแร่', rx: 0.25, ry: 0.24, tierOffset: 0 },
    { profId: 9002, label: 'กอสมุนไพร', rx: 0.76, ry: 0.26, tierOffset: 0 },
    { profId: 9006, label: 'ต้นไม้วัตถุดิบ', rx: 0.23, ry: 0.76, tierOffset: -1 },
    { profId: 9007, label: 'แปลงพืชผล', rx: 0.77, ry: 0.75, tierOffset: -1 },
    { profId: 9005, label: 'ผลึกอัญมณี', rx: 0.5, ry: 0.52, tierOffset: 1 },
  ];

  const hash = mapDef.id.split('').reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 11);

  return spots.map((sp, idx) => {
    const tierLevel = Math.max(1, Math.min(5, maxTier + sp.tierOffset));
    const jitterX = ((hash + idx * 97) % 110) - 55;
    const jitterY = ((hash + idx * 53) % 90) - 45;
    const rawX = Math.round(mapDef.width * sp.rx + jitterX);
    const rawY = Math.round(mapDef.height * sp.ry + jitterY);
    const pos = snapClearPos(rawX, rawY, mapDef.obstacles, mapDef.width, mapDef.height, 26, mapDef.portals, 65);

    return {
      uid: `node_${mapDef.id}_${idx}`,
      mapId: mapDef.id,
      profId: sp.profId,
      tierLevel,
      label: `${sp.label} Lv.${tierLevel}`,
      x: pos.x,
      y: pos.y,
      alive: true,
      respawnAt: 0,
    };
  });
}

