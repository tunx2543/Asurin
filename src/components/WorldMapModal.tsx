import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Globe,
  Grid,
  Home,
  Layers,
  Loader2,
  Map as MapIcon,
  MapPin,
  Navigation,
  RotateCcw,
  Search,
  Skull,
  Train,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  toProxiedMapBigUrl,
  toProxiedMinimapUrl,
  toProxiedMonsterUrl,
  toProxiedNpcUrl,
} from '../shared/asuraAssetsCatalog';
import { MAPS, WORLD_BRIDGE_LINKS } from '../shared/gameData';
import type { MapId, PlayerState } from '../shared/types';
import { CORE_WIKI_ALIAS } from '../shared/worldBuilder';
import {
  getPlayableMapForWikiMap,
  WIKI_MAP_DIRECTORY,
  WORLD_MAP_BOUNDS,
  WORLD_MAP_CELLS,
  WORLD_MAP_ROUTES,
  WORLD_ZONES,
  type WikiDirectoryMap,
  type WorldMapCell,
} from '../shared/worldMapData';

interface WorldMapModalProps {
  self: PlayerState;
  initialTab?: 'world' | 'directory';
  initialSlug?: string | null;
  onClose: () => void;
  onWarpMap: (mapId: MapId) => void;
}

interface WikiMapDetail {
  slug: string;
  dimensions: string;
  bigImgUrl: string;
  minimapUrl: string;
  pins: Array<{
    kind: 'npc' | 'por';
    cell: string;
    ids: string;
    leftPct: number;
    topPct: number;
    label: string;
  }>;
  npcs: Array<{ key: string; name: string; role: string; coord: string; imgUrl: string }>;
  portals: Array<{ targetSlug: string; targetName: string; coord: string }>;
  monsters: Array<{ id: string; name: string; meta: string; imgUrl: string }>;
}

const ICONS_META: Record<string, { w: number; h: number; ox: number; oy: number; label: string }> = {
  icon_house_building: { w: 28, h: 26, ox: 2, oy: 3, label: 'พื้นที่ปลอดภัย' },
  icon_train: { w: 29, h: 28, ox: 2, oy: 1, label: 'มีบริการขนส่ง' },
  kind_boss: { w: 32, h: 31, ox: 0, oy: 1, label: 'บอสประจำพื้นที่' },
};

function argbToRgba(v: string): string {
  const n = parseInt(String(v), 16) >>> 0;
  const a = ((n >>> 24) & 255) / 255;
  const r = (n >>> 16) & 255;
  const g = (n >>> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  self,
  initialTab = 'world',
  initialSlug = null,
  onClose,
  onWarpMap,
}) => {
  const [tab, setTab] = useState<'world' | 'directory'>(initialTab);
  const [zoneFilter, setZoneFilter] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [dirFilter, setDirFilter] = useState<'all' | 'safe' | 'boss' | 'transport' | 'npc' | 'mon'>('all');

  const [showRoutes, setShowRoutes] = useState(true);
  const [showIcons, setShowIcons] = useState(true);
  const [showLevels, setShowLevels] = useState(true);
  const [showGrid, setShowGrid] = useState(false);

  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialSlug);
  const [detail, setDetail] = useState<WikiMapDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailTab, setDetailTab] = useState<'npc' | 'por' | 'mon'>('npc');
  const [showNpcPins, setShowNpcPins] = useState(true);
  const [showPorPins, setShowPorPins] = useState(true);
  const [showFullMapImg, setShowFullMapImg] = useState(true);
  const [hoveredCell, setHoveredCell] = useState<{ cell: WorldMapCell; mx: number; my: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const camRef = useRef({ scale: 26, minScale: 8, ox: 0, oy: 0, fitted: false });
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; sox: number; soy: number; moved: boolean }>({
    active: false,
    sx: 0,
    sy: 0,
    sox: 0,
    soy: 0,
    moved: false,
  });
  const cellImgsRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const iconImgsRef = useRef<Record<string, HTMLImageElement>>({});
  const [renderTick, setRenderTick] = useState(0);

  const cellBySlug = useMemo(() => {
    const m = new Map<string, WorldMapCell>();
    for (const c of WORLD_MAP_CELLS) m.set(c.slug, c);
    return m;
  }, []);

  const dirBySlug = useMemo(() => {
    const m = new Map<string, WikiDirectoryMap>();
    for (const d of WIKI_MAP_DIRECTORY) m.set(d.slug, d);
    return m;
  }, []);

  const cellAtCoord = useMemo(() => {
    const m = new Map<string, WorldMapCell>();
    for (const c of WORLD_MAP_CELLS) m.set(`${c.x},${c.y}`, c);
    return m;
  }, []);

  const currentWorldSlug = CORE_WIKI_ALIAS[self.mapId] ?? self.mapId;

  // Extra direct portal edges between World Map cells not already drawn as same-zone cardinal grid bars or WORLD_MAP_ROUTES
  const extraPortalLinks = useMemo(() => {
    const routeKeys = new Set<string>();
    const cellById = new Map(WORLD_MAP_CELLS.map((c) => [c.id, c]));
    for (const r of WORLD_MAP_ROUTES) {
      const a = cellById.get(r.from);
      const b = cellById.get(r.to);
      if (!a || !b) continue;
      const k = a.slug < b.slug ? `${a.slug}|${b.slug}` : `${b.slug}|${a.slug}`;
      routeKeys.add(k);
    }
    const seen = new Set<string>();
    const links: Array<{ a: WorldMapCell; b: WorldMapCell }> = [];
    for (const c of WORLD_MAP_CELLS) {
      const mDef = MAPS[c.slug];
      if (!mDef) continue;
      for (const pt of mDef.portals) {
        const targetSlug = CORE_WIKI_ALIAS[pt.targetMap] ?? pt.targetMap;
        if (targetSlug === c.slug) continue;
        const nb = cellBySlug.get(targetSlug);
        if (!nb) continue;
        const k = c.slug < nb.slug ? `${c.slug}|${nb.slug}` : `${nb.slug}|${c.slug}`;
        if (seen.has(k) || routeKeys.has(k)) continue;
        const isSameZoneCardinal =
          nb.zone === c.zone && Math.abs(nb.x - c.x) + Math.abs(nb.y - c.y) === 1;
        if (isSameZoneCardinal) continue;
        seen.add(k);
        links.push({ a: c, b: nb });
      }
    }
    return links;
  }, [cellBySlug]);

  const matchedSearchCellIds = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return null;
    const set = new Set<number>();
    for (const c of WORLD_MAP_CELLS) {
      if (
        c.nameTh.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.npcs.some(([n, r]) => n.toLowerCase().includes(q) || r.toLowerCase().includes(q))
      ) {
        set.add(c.id);
      }
    }
    return set;
  }, [search]);

  // Load icon images once
  useEffect(() => {
    for (const key of Object.keys(ICONS_META)) {
      if (!iconImgsRef.current[key]) {
        const im = new Image();
        im.referrerPolicy = 'no-referrer';
        im.onload = () => setRenderTick((t) => t + 1);
        im.src = `/api/asura-dress/worldmap-icon/${key}.png`;
        iconImgsRef.current[key] = im;
      }
    }
  }, []);

  // Progressive image loader for world map cells
  useEffect(() => {
    if (tab !== 'world') return;
    let cancelled = false;
    for (const c of WORLD_MAP_CELLS) {
      if (cellImgsRef.current.has(c.id)) continue;
      const im = new Image();
      im.referrerPolicy = 'no-referrer';
      im.onload = () => {
        if (!cancelled) setRenderTick((t) => (t + 1) % 100000);
      };
      im.src = `/api/asura-dress/worldmap-cell/${c.file.replace(/^cell\//i, '')}`;
      cellImgsRef.current.set(c.id, im);
    }
    return () => {
      cancelled = true;
    };
  }, [tab]);

  // Fetch map detail from server when a map is selected
  useEffect(() => {
    if (!selectedSlug) {
      setDetail(null);
      return;
    }
    let cancelled = false;
    setDetailLoading(true);
    setShowFullMapImg(true);
    fetch(`/api/wiki-map/${encodeURIComponent(selectedSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: WikiMapDetail | null) => {
        if (!cancelled) {
          setDetail(data);
          setDetailLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSlug]);

  const fitCamera = (w: number, h: number) => {
    const b = WORLD_MAP_BOUNDS;
    const wc = b.x1 - b.x0 + 1;
    const hc = b.y1 - b.y0 + 1;
    const minS = Math.max(8, Math.min(w / wc, h / hc) * 0.94);
    camRef.current.minScale = minS;
    camRef.current.scale = minS;
    camRef.current.ox = (w - wc * minS) / 2 - b.x0 * minS;
    camRef.current.oy = (h - hc * minS) / 2 - b.y0 * minS;
    camRef.current.fitted = true;
  };

  // Focus camera on searched map if search narrows to 1 cell
  useEffect(() => {
    if (tab !== 'world' || !matchedSearchCellIds || matchedSearchCellIds.size !== 1) return;
    const onlyId = Array.from(matchedSearchCellIds)[0];
    const target = WORLD_MAP_CELLS.find((c) => c.id === onlyId);
    const stage = stageRef.current;
    if (!target || !stage) return;
    const rect = stage.getBoundingClientRect();
    const want = Math.max(camRef.current.scale, 56);
    camRef.current.scale = want;
    camRef.current.ox = rect.width / 2 - (target.x + 0.5) * want;
    camRef.current.oy = rect.height / 2 - (target.y + 0.5) * want;
    setRenderTick((t) => t + 1);
  }, [matchedSearchCellIds, tab]);

  // Draw World Map Canvas
  useEffect(() => {
    if (tab !== 'world') return;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const draw = () => {
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!camRef.current.fitted) {
        fitCamera(rect.width, rect.height);
      }

      const { scale: s, ox, oy } = camRef.current;
      ctx.fillStyle = '#080b12';
      ctx.fillRect(0, 0, rect.width, rect.height);

      const isVisible = (c: WorldMapCell) => {
        if (zoneFilter !== 0 && c.zone !== zoneFilter) return false;
        const x = ox + c.x * s;
        const y = oy + c.y * s;
        return !(x > rect.width || y > rect.height || x + s < 0 || y + s < 0);
      };

      ctx.imageSmoothingEnabled = s < 44;

      // 1. Route connections (World routes + same-zone grid links + bridge links)
      if (showRoutes) {
        const t = (s * 10) / 64;
        const half = (s - t) / 2;

        // Same-zone grid adjacency connectors
        ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
        for (const c of WORLD_MAP_CELLS) {
          if (zoneFilter !== 0 && c.zone !== zoneFilter) continue;
          const east = cellAtCoord.get(`${c.x + 1},${c.y}`);
          if (east && east.zone === c.zone) {
            ctx.fillRect(ox + c.x * s + half + t / 2, oy + c.y * s + half + t * 0.2, s, Math.max(2, t * 0.6));
          }
          const south = cellAtCoord.get(`${c.x},${c.y + 1}`);
          if (south && south.zone === c.zone) {
            ctx.fillRect(ox + c.x * s + half + t * 0.2, oy + c.y * s + half + t / 2, Math.max(2, t * 0.6), s);
          }
        }

        // Cross-zone world routes
        for (const r of WORLD_MAP_ROUTES) {
          if (zoneFilter !== 0 && r.fromZone !== zoneFilter && r.toZone !== zoneFilter) continue;
          ctx.fillStyle = argbToRgba(r.style);
          for (let p = 1; p < r.points.length; p += 1) {
            const [ax, ay] = r.points[p - 1];
            const [bx, by] = r.points[p];
            if (ax === bx) {
              ctx.fillRect(
                ox + ax * s + half,
                oy + Math.min(ay, by) * s + half + (ay > by ? t : 0),
                t,
                Math.abs(by - ay) * s,
              );
            } else if (ay === by) {
              ctx.fillRect(
                ox + Math.min(ax, bx) * s + half + (ax > bx ? t : 0),
                oy + ay * s + half,
                Math.abs(bx - ax) * s,
                t,
              );
            }
          }
        }

        // Extra direct portal links (diagonal town exits, cross-zone doors, etc.)
        if (extraPortalLinks.length > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(45, 212, 191, 0.32)';
          ctx.lineWidth = Math.max(1.5, t * 0.42);
          for (const lk of extraPortalLinks) {
            if (zoneFilter !== 0 && lk.a.zone !== zoneFilter && lk.b.zone !== zoneFilter) continue;
            ctx.beginPath();
            ctx.moveTo(ox + (lk.a.x + 0.5) * s, oy + (lk.a.y + 0.5) * s);
            ctx.lineTo(ox + (lk.b.x + 0.5) * s, oy + (lk.b.y + 0.5) * s);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Auto-bridged island links (dashed gold lines)
        if (zoneFilter === 0 && WORLD_BRIDGE_LINKS.length > 0) {
          const cellMap = new Map(WORLD_MAP_CELLS.map((c) => [c.id, c]));
          ctx.save();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
          ctx.lineWidth = Math.max(1.5, t * 0.45);
          ctx.setLineDash([4, 4]);
          for (const bl of WORLD_BRIDGE_LINKS) {
            const a = cellMap.get(bl.fromCellId);
            const b = cellMap.get(bl.toCellId);
            if (!a || !b) continue;
            ctx.beginPath();
            ctx.moveTo(ox + (a.x + 0.5) * s, oy + (a.y + 0.5) * s);
            ctx.lineTo(ox + (b.x + 0.5) * s, oy + (b.y + 0.5) * s);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // 2. Area border frame (3px scaled)
      const frameW = Math.max(1, (s * 3) / 64);
      for (const c of WORLD_MAP_CELLS) {
        if (!c.frame || !isVisible(c)) continue;
        const x0 = ox + c.x * s;
        const y0 = oy + c.y * s;
        ctx.fillStyle = argbToRgba(c.frame);
        ctx.fillRect(x0 - frameW, y0 - frameW, frameW, s + 2 * frameW);
        ctx.fillRect(x0, y0 - frameW, s, frameW);
        ctx.fillRect(x0 + s, y0 - frameW, frameW, s + 2 * frameW);
        ctx.fillRect(x0, y0 + s, s, frameW);
      }

      // 3. Cell images & icons
      const k = s / 64;
      for (const c of WORLD_MAP_CELLS) {
        if (!isVisible(c)) continue;
        const x0 = ox + c.x * s;
        const y0 = oy + c.y * s;
        const im = cellImgsRef.current.get(c.id);
        if (im && im.complete && im.naturalWidth > 0) {
          ctx.drawImage(im, x0, y0, s, s);
        } else {
          ctx.fillStyle = '#131a26';
          ctx.fillRect(x0, y0, s, s);
        }

        if (matchedSearchCellIds && !matchedSearchCellIds.has(c.id)) {
          ctx.fillStyle = 'rgba(6, 9, 15, 0.72)';
          ctx.fillRect(x0, y0, s, s);
        }

        if (showIcons && c.icons.length > 0) {
          c.icons.forEach((icName, idx) => {
            const meta = ICONS_META[icName];
            const iconIm = iconImgsRef.current[icName];
            if (!meta || !iconIm || !iconIm.complete || iconIm.naturalWidth === 0) return;
            const kk = (27 * k) / 32;
            ctx.drawImage(
              iconIm,
              x0 + idx * 27 * k + meta.ox * kk,
              y0 + 37 * k + meta.oy * kk,
              meta.w * kk,
              meta.h * kk,
            );
          });
        }
      }

      // 4. Level labels
      if (showLevels && s >= 28) {
        ctx.save();
        ctx.font = `600 ${Math.max(9, Math.round(12 * k))}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const c of WORLD_MAP_CELLS) {
          if (c.levelMin == null || !isVisible(c)) continue;
          const x0 = ox + c.x * s;
          const y0 = oy + c.y * s;
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.fillRect(x0 + 5 * k, y0 + 20 * k, 54 * k, 24 * k);
          const txt = `${c.levelMin} - ${c.levelMax ?? c.levelMin}`;
          ctx.fillStyle = 'rgba(0,0,0,0.85)';
          ctx.fillText(txt, x0 + 32 * k + 1, y0 + 32 * k + 1);
          ctx.fillStyle = '#f0f0f0';
          ctx.fillText(txt, x0 + 32 * k, y0 + 32 * k);
        }
        ctx.restore();
      }

      // 5. Grid overlay
      if (showGrid) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 1;
        for (const c of WORLD_MAP_CELLS) {
          if (!isVisible(c)) continue;
          ctx.strokeRect(Math.round(ox + c.x * s) + 0.5, Math.round(oy + c.y * s) + 0.5, Math.round(s), Math.round(s));
        }
        ctx.restore();
      }

      // 6. Highlight player's current playable region, active walkable portal neighbors, & selected/hovered cell
      const focusSlug = selectedSlug ?? currentWorldSlug;
      const focusCell = focusSlug ? cellBySlug.get(focusSlug) : undefined;
      const focusMapDef = focusSlug ? MAPS[focusSlug] : undefined;
      const focusNeighborSlugs = new Set<string>();
      if (focusCell && focusMapDef && showRoutes) {
        ctx.save();
        ctx.strokeStyle = selectedSlug ? 'rgba(34, 211, 238, 0.92)' : 'rgba(52, 211, 153, 0.85)';
        ctx.lineWidth = Math.max(2, (s * 4) / 64);
        for (const pt of focusMapDef.portals) {
          const tSlug = CORE_WIKI_ALIAS[pt.targetMap] ?? pt.targetMap;
          if (tSlug === focusCell.slug) continue;
          const nb = cellBySlug.get(tSlug);
          if (!nb) continue;
          if (zoneFilter !== 0 && nb.zone !== zoneFilter) continue;
          if (focusNeighborSlugs.has(tSlug)) continue;
          focusNeighborSlugs.add(tSlug);
          ctx.beginPath();
          ctx.moveTo(ox + (focusCell.x + 0.5) * s, oy + (focusCell.y + 0.5) * s);
          ctx.lineTo(ox + (nb.x + 0.5) * s, oy + (nb.y + 0.5) * s);
          ctx.stroke();
        }
        ctx.restore();
      }

      for (const c of WORLD_MAP_CELLS) {
        if (!isVisible(c)) continue;
        const x0 = ox + c.x * s;
        const y0 = oy + c.y * s;
        const isCurrentHere =
          c.slug === self.mapId ||
          c.slug === currentWorldSlug ||
          (!MAPS[self.mapId] && getPlayableMapForWikiMap(c.slug, c.zone, c.levelMin, c.saveZone) === self.mapId);
        if (isCurrentHere) {
          ctx.save();
          ctx.strokeStyle = 'rgba(52, 211, 153, 0.98)';
          ctx.lineWidth = 3;
          ctx.strokeRect(x0 + 1, y0 + 1, s - 2, s - 2);
          ctx.restore();
        } else if (focusNeighborSlugs.has(c.slug)) {
          ctx.save();
          ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x0 + 1, y0 + 1, s - 2, s - 2);
          ctx.restore();
        }
        if (selectedSlug === c.slug) {
          ctx.save();
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 3;
          ctx.strokeRect(x0 + 1.5, y0 + 1.5, s - 3, s - 3);
          ctx.restore();
        } else if (hoveredCell && hoveredCell.cell.id === c.id) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x0 + 1, y0 + 1, s - 2, s - 2);
          ctx.restore();
        }
      }
    };

    draw();
    const onResize = () => {
      camRef.current.fitted = false;
      draw();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [
    cellBySlug,
    currentWorldSlug,
    extraPortalLinks,
    hoveredCell,
    matchedSearchCellIds,
    renderTick,
    selectedSlug,
    self.mapId,
    showGrid,
    showIcons,
    showLevels,
    showRoutes,
    tab,
    zoneFilter,
  ]);

  const zoomBy = (factor: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const mx = rect.width / 2;
    const my = rect.height / 2;
    const oldS = camRef.current.scale;
    const nextS = Math.max(camRef.current.minScale, Math.min(130, oldS * factor));
    camRef.current.ox = mx - (mx - camRef.current.ox) * (nextS / oldS);
    camRef.current.oy = my - (my - camRef.current.oy) * (nextS / oldS);
    camRef.current.scale = nextS;
    setRenderTick((t) => t + 1);
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    const oldS = camRef.current.scale;
    const nextS = Math.max(camRef.current.minScale, Math.min(130, oldS * factor));
    camRef.current.ox = mx - (mx - camRef.current.ox) * (nextS / oldS);
    camRef.current.oy = my - (my - camRef.current.oy) * (nextS / oldS);
    camRef.current.scale = nextS;
    setRenderTick((t) => t + 1);
  };

  const getCellUnderPointer = (clientX: number, clientY: number): { cell: WorldMapCell | null; mx: number; my: number } => {
    const stage = stageRef.current;
    if (!stage) return { cell: null, mx: 0, my: 0 };
    const rect = stage.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const cx = Math.floor((mx - camRef.current.ox) / camRef.current.scale);
    const cy = Math.floor((my - camRef.current.oy) / camRef.current.scale);
    const found = cellAtCoord.get(`${cx},${cy}`) ?? null;
    if (found && zoneFilter !== 0 && found.zone !== zoneFilter) return { cell: null, mx, my };
    return { cell: found, mx, my };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      sx: e.clientX,
      sy: e.clientY,
      sox: camRef.current.ox,
      soy: camRef.current.oy,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.sx;
      const dy = e.clientY - dragRef.current.sy;
      if (!dragRef.current.moved && Math.hypot(dx, dy) > 8) {
        dragRef.current.moved = true;
      }
      if (dragRef.current.moved) {
        camRef.current.ox = dragRef.current.sox + dx;
        camRef.current.oy = dragRef.current.soy + dy;
        setHoveredCell(null);
        setRenderTick((t) => t + 1);
      }
      return;
    }
    const { cell, mx, my } = getCellUnderPointer(e.clientX, e.clientY);
    if (cell) {
      setHoveredCell({ cell, mx, my });
    } else if (hoveredCell) {
      setHoveredCell(null);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (!wasMoved) {
      const { cell } = getCellUnderPointer(e.clientX, e.clientY);
      if (cell) {
        setSelectedSlug(cell.slug);
      }
    }
  };

  // Filtered 250-map directory grouped by zone
  const groupedDirectory = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = new Map<number, { zoneId: number; zoneName: string; items: WikiDirectoryMap[] }>();

    for (const m of WIKI_MAP_DIRECTORY) {
      if (zoneFilter !== 0 && m.zoneId !== zoneFilter) continue;
      if (dirFilter === 'safe' && !m.saveZone) continue;
      if (dirFilter === 'boss' && !m.hasBoss) continue;
      if (dirFilter === 'transport' && !m.hasTransport) continue;
      if (dirFilter === 'npc' && m.npcCount <= 0) continue;
      if (dirFilter === 'mon' && m.monsterCount <= 0) continue;

      if (q) {
        const cell = cellBySlug.get(m.slug);
        const matchText =
          m.nameTh.toLowerCase().includes(q) ||
          m.nameEn.toLowerCase().includes(q) ||
          m.zoneName.toLowerCase().includes(q) ||
          m.slug.toLowerCase().includes(q) ||
          Boolean(cell?.npcs.some(([n, r]) => n.toLowerCase().includes(q) || r.toLowerCase().includes(q)));
        if (!matchText) continue;
      }

      let grp = groups.get(m.zoneId);
      if (!grp) {
        grp = { zoneId: m.zoneId, zoneName: m.zoneName || `โซน ${m.zoneId}`, items: [] };
        groups.set(m.zoneId, grp);
      }
      grp.items.push(m);
    }
    return Array.from(groups.values());
  }, [cellBySlug, dirFilter, search, zoneFilter]);

  const selectedCell = selectedSlug ? cellBySlug.get(selectedSlug) ?? null : null;
  const selectedDir = selectedSlug ? dirBySlug.get(selectedSlug) ?? null : null;
  const selectedZoneName =
    selectedDir?.zoneName ||
    WORLD_ZONES.find((z) => z.id === selectedCell?.zone)?.name ||
    'โลกอสุรา';

  const targetPlayableMapId: MapId | null = selectedSlug
    ? MAPS[selectedSlug]
      ? selectedSlug
      : getPlayableMapForWikiMap(
          selectedCell?.code ?? selectedSlug,
          selectedDir?.zoneId ?? selectedCell?.zone,
          selectedDir?.levelMin ?? selectedCell?.levelMin,
          selectedDir?.saveZone ?? selectedCell?.saveZone,
        )
    : null;
  const targetPlayableMap = targetPlayableMapId ? MAPS[targetPlayableMapId] : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="แผนที่โลกและสารบัญ 250 แมพ (Asura Wiki Maps)"
        className="w-full max-w-6xl h-[92vh] flex flex-col bg-[#121622] border border-[#a17c42] rounded-lg shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-[#1a1f2e] border-b border-stone-700">
          <div>
            <h2 className="text-base font-bold text-amber-200 flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-400" />
              แผนที่โลกอสุราออนไลน์ & สารบัญ 250 แมพ (Asura World Map)
            </h2>
            <p className="text-[11px] sm:text-xs text-stone-300">
              ผังโลกจริง 236 ช่อง · {WORLD_ZONES.length} โซน · 52 เส้นทางเชื่อม · 250 แมพ · แสดงจุด NPC, บอส และวาร์ปข้ามโซนในเกม
            </p>
          </div>
          <button
            type="button"
            aria-label="ปิดหน้าต่าง"
            onClick={onClose}
            className="p-1.5 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Top Controls & Tabs */}
        <div className="px-4 py-2.5 bg-[#0f131d] border-b border-stone-800 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('world')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                tab === 'world'
                  ? 'bg-sky-600 border-sky-400 text-white'
                  : 'bg-[#161b29] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              แผนที่โลก ({WORLD_MAP_CELLS.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('directory')}
              className={`px-3 py-1.5 rounded-md text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
                tab === 'directory'
                  ? 'bg-emerald-600 border-emerald-400 text-stone-950'
                  : 'bg-[#161b29] border-stone-700 text-stone-300 hover:border-stone-500'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              รายชื่อแมพแยกโซน ({WIKI_MAP_DIRECTORY.length})
            </button>
          </div>

          <select
            aria-label="กรองตามโซน"
            value={zoneFilter}
            onChange={(e) => setZoneFilter(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-md bg-[#161b29] border border-stone-700 text-xs text-stone-100 focus:outline-none max-w-[200px]"
          >
            <option value={0}>ทุกโซน ({WORLD_ZONES.length})</option>
            {WORLD_ZONES.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </select>

          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อแมพ โซน หรือชื่อ NPC..."
              className="w-full pl-8 pr-3 py-1.5 rounded-md bg-[#161b29] border border-stone-700 focus:border-sky-400 focus:outline-none text-xs text-stone-100"
            />
          </div>

          {tab === 'world' && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-300">
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={showRoutes} onChange={(e) => setShowRoutes(e.target.checked)} className="accent-sky-500" />
                เส้นทาง
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={showIcons} onChange={(e) => setShowIcons(e.target.checked)} className="accent-amber-500" />
                ไอคอน
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={showLevels} onChange={(e) => setShowLevels(e.target.checked)} className="accent-emerald-500" />
                เลเวล
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <input type="checkbox" checked={showGrid} onChange={(e) => setShowGrid(e.target.checked)} className="accent-stone-400" />
                <Grid className="w-3 h-3" />
              </label>
            </div>
          )}

          {tab === 'directory' && (
            <div className="flex flex-wrap items-center gap-1">
              {([
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'safe', label: 'ปลอดภัย' },
                { id: 'boss', label: 'มีบอส' },
                { id: 'transport', label: 'ขนส่ง' },
                { id: 'npc', label: 'มี NPC' },
                { id: 'mon', label: 'มีมอน' },
              ] as const).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDirFilter(f.id)}
                  className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                    dirFilter === f.id
                      ? 'bg-amber-500 border-amber-300 text-stone-950'
                      : 'bg-[#161b29] border-stone-700 text-stone-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main Workspace: Canvas/List + Map Inspector Side Drawer */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Main Area */}
          <div className="flex-1 min-w-0 min-h-0 relative flex flex-col">
            {tab === 'world' ? (
              <div ref={stageRef} className="relative flex-1 w-full h-full bg-[#080b12] overflow-hidden">
                <canvas
                  ref={canvasRef}
                  onWheel={handleCanvasWheel}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerLeave={() => {
                    dragRef.current.active = false;
                    setHoveredCell(null);
                  }}
                  className="block w-full h-full cursor-grab active:cursor-grabbing"
                />

                {/* Zoom & Legend Overlay */}
                <div className="absolute top-3 left-3 flex items-center gap-1 bg-[#111520]/90 border border-stone-700 rounded-md p-1 shadow-lg">
                  <button
                    type="button"
                    title="ซูมเข้า"
                    onClick={() => zoomBy(1.3)}
                    className="p-1.5 rounded hover:bg-stone-800 text-stone-200 cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="ซูมออก"
                    onClick={() => zoomBy(1 / 1.3)}
                    className="p-1.5 rounded hover:bg-stone-800 text-stone-200 cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="รีเซ็ตมุมมอง"
                    onClick={() => {
                      camRef.current.fitted = false;
                      setRenderTick((t) => t + 1);
                    }}
                    className="p-1.5 rounded hover:bg-stone-800 text-stone-200 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Map Legend */}
                <div className="hidden sm:flex absolute bottom-3 left-3 items-center gap-3 px-3 py-1.5 rounded-md bg-[#111520]/90 border border-stone-700/80 text-[10px] text-stone-300">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 border-2 border-emerald-400 inline-block" /> โซนปัจจุบันของคุณ
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Home className="w-3 h-3 text-sky-300" /> พื้นที่ปลอดภัย
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Train className="w-3 h-3 text-amber-300" /> ขนส่ง
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Skull className="w-3 h-3 text-red-400" /> บอสพื้นที่
                  </span>
                </div>

                {/* Hover Tooltip */}
                {hoveredCell && (
                  <div
                    className="pointer-events-none absolute z-20 max-w-[240px] px-2.5 py-2 rounded-md bg-[#0c1018]/95 border border-amber-500/70 shadow-xl text-xs space-y-0.5"
                    style={{
                      left: Math.min((stageRef.current?.clientWidth ?? 500) - 245, Math.max(8, hoveredCell.mx + 14)),
                      top: Math.min((stageRef.current?.clientHeight ?? 400) - 105, Math.max(8, hoveredCell.my + 14)),
                    }}
                  >
                    <div className="font-bold text-amber-200">{hoveredCell.cell.nameTh}</div>
                    <div className="text-[10px] font-mono-num text-stone-400">{hoveredCell.cell.code}</div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] pt-0.5">
                      {hoveredCell.cell.levelMin != null && (
                        <span className="text-emerald-300 font-mono-num">
                          Lv.{hoveredCell.cell.levelMin}-{hoveredCell.cell.levelMax ?? hoveredCell.cell.levelMin}
                        </span>
                      )}
                      {hoveredCell.cell.saveZone && <span className="text-sky-300">ปลอดภัย</span>}
                      {hoveredCell.cell.area >= 2 && <span className="text-red-400">เขตอันตราย</span>}
                      {hoveredCell.cell.hasBoss && <span className="text-rose-300">มีบอส</span>}
                      {hoveredCell.cell.npcs.length > 0 && (
                        <span className="text-amber-300">NPC {hoveredCell.cell.npcs.length} ตัว</span>
                      )}
                    </div>
                    <div className="text-[10px] text-sky-400">คลิกเพื่อดูแผนที่เต็ม & วาร์ป</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto rpg-scroll p-4 space-y-5 bg-[#0c1018]">
                {groupedDirectory.length === 0 ? (
                  <div className="text-center text-xs text-stone-400 py-10">ไม่พบแผนที่ที่ตรงกับเงื่อนไข</div>
                ) : (
                  groupedDirectory.map((grp) => (
                    <div key={grp.zoneId} className="space-y-2">
                      <div className="flex items-center justify-between border-b border-stone-800 pb-1">
                        <h3 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-sky-400" />
                          {grp.zoneName}
                        </h3>
                        <span className="text-[11px] font-mono-num text-stone-400">{grp.items.length} แมพ</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                        {grp.items.map((m) => (
                          <button
                            key={m.slug}
                            type="button"
                            onClick={() => setSelectedSlug(m.slug)}
                            className={`text-left flex items-center gap-3 p-2.5 rounded-md border cursor-pointer transition-colors ${
                              selectedSlug === m.slug
                                ? 'bg-[#1a2236] border-amber-400'
                                : 'bg-[#121622] border-stone-800 hover:border-stone-600'
                            }`}
                          >
                            <div className="w-14 h-14 rounded bg-[#090c12] border border-stone-700 overflow-hidden shrink-0 flex items-center justify-center">
                              <img
                                src={toProxiedMinimapUrl(m.slug)}
                                alt={m.nameTh}
                                loading="lazy"
                                referrerPolicy="no-referrer"
                                onError={(e) => {
                                  e.currentTarget.style.display = 'none';
                                }}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <div className="text-xs font-bold text-amber-100 truncate">{m.nameTh}</div>
                              <div className="text-[10px] text-stone-400 truncate">{m.nameEn}</div>
                              <div className="flex flex-wrap items-center gap-1 pt-0.5 text-[10px] font-mono-num">
                                {m.levelMin != null && (
                                  <span className="px-1 rounded bg-emerald-950 text-emerald-300 border border-emerald-700/50">
                                    Lv.{m.levelMin}-{m.levelMax ?? m.levelMin}
                                  </span>
                                )}
                                {m.npcCount > 0 && (
                                  <span className="px-1 rounded bg-stone-800 text-amber-200">NPC {m.npcCount}</span>
                                )}
                                {m.monsterCount > 0 && (
                                  <span className="px-1 rounded bg-stone-800 text-rose-300">มอน {m.monsterCount}</span>
                                )}
                                {m.saveZone && <span className="text-sky-300">ปลอดภัย</span>}
                                {m.hasBoss && <span className="text-red-400">บอส</span>}
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Right Map Detail Inspector Drawer */}
          {selectedSlug && (
            <div className="w-full lg:w-[400px] xl:w-[430px] max-h-[52vh] lg:max-h-none border-t lg:border-t-0 lg:border-l border-stone-700 bg-[#121622] flex flex-col overflow-hidden shrink-0">
              {/* Inspector Header */}
              <div className="flex items-start justify-between gap-2 px-4 py-3 bg-[#181d2c] border-b border-stone-700">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-amber-200 truncate">
                    {selectedDir?.nameTh ?? selectedCell?.nameTh ?? selectedSlug}
                  </div>
                  <div className="text-[11px] text-stone-400 truncate">
                    {selectedZoneName}
                    {selectedDir?.nameEn ? ` · ${selectedDir.nameEn}` : ''}
                    {detail?.dimensions ? ` · ${detail.dimensions}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="ปิดข้อมูลแมพ"
                  onClick={() => setSelectedSlug(null)}
                  className="p-1 rounded bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Warp to corresponding playable map */}
              {targetPlayableMap && targetPlayableMapId && (
                <div className="px-4 py-2 bg-[#0e131e] border-b border-stone-800 flex items-center justify-between gap-2">
                  <div className="text-[11px] text-sky-300 truncate">
                    โซนเล่นจริง: <strong className="text-amber-200">{targetPlayableMap.name}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onWarpMap(targetPlayableMapId);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Navigation className="w-3 h-3" />
                    วาร์ปเข้าสู่ดินแดนนี้
                  </button>
                </div>
              )}

              {/* Scrollable Inspector Content */}
              <div className="flex-1 overflow-y-auto rpg-scroll p-3.5 space-y-3">
                {/* Full Map / Minimap Preview with NPC & Portal Pins */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setShowFullMapImg(true)}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          showFullMapImg ? 'bg-sky-600 text-white font-bold' : 'bg-stone-800 text-stone-300'
                        }`}
                      >
                        ภาพแผนที่เต็ม
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowFullMapImg(false)}
                        className={`px-2 py-0.5 rounded cursor-pointer ${
                          !showFullMapImg ? 'bg-sky-600 text-white font-bold' : 'bg-stone-800 text-stone-300'
                        }`}
                      >
                        มินิแมพ
                      </button>
                    </div>
                    {showFullMapImg && (
                      <div className="flex items-center gap-2 text-[10px] text-stone-300">
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={showNpcPins} onChange={(e) => setShowNpcPins(e.target.checked)} className="accent-amber-400" />
                          หมุด NPC
                        </label>
                        <label className="inline-flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={showPorPins} onChange={(e) => setShowPorPins(e.target.checked)} className="accent-cyan-400" />
                          หมุดวาร์ป
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="relative rounded-md overflow-hidden border border-stone-700 bg-[#090c12] min-h-[160px] flex items-center justify-center">
                    <img
                      src={
                        showFullMapImg
                          ? toProxiedMapBigUrl(selectedSlug)
                          : toProxiedMinimapUrl(selectedSlug)
                      }
                      alt={selectedDir?.nameTh ?? selectedSlug}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto block object-contain"
                    />
                    {showFullMapImg &&
                      showNpcPins &&
                      detail?.pins
                        .filter((p) => p.kind === 'npc')
                        .map((pin, idx) => (
                          <div
                            key={`npc_${idx}`}
                            title={pin.label}
                            className="absolute w-2.5 h-2.5 rounded-full -translate-x-1/2 -translate-y-1/2 border border-white shadow bg-amber-400"
                            style={{ left: `${pin.leftPct}%`, top: `${pin.topPct}%` }}
                          />
                        ))}
                    {showFullMapImg &&
                      showPorPins &&
                      (targetPlayableMap && targetPlayableMap.portals.length > 0
                        ? targetPlayableMap.portals.map((pt) => (
                            <div
                              key={pt.id}
                              title={pt.label}
                              className="absolute w-3 h-3 rounded-full -translate-x-1/2 -translate-y-1/2 border border-white shadow-[0_0_6px_rgba(34,211,238,0.95)] bg-cyan-400"
                              style={{
                                left: `${Math.max(2, Math.min(98, (pt.x / targetPlayableMap.width) * 100))}%`,
                                top: `${Math.max(2, Math.min(98, (pt.y / targetPlayableMap.height) * 100))}%`,
                              }}
                            />
                          ))
                        : detail?.pins
                            .filter((p) => p.kind === 'por')
                            .map((pin, idx) => (
                              <div
                                key={`por_${idx}`}
                                title={pin.label}
                                className="absolute w-2.5 h-2.5 rounded-full -translate-x-1/2 -translate-y-1/2 border border-white shadow bg-cyan-400"
                                style={{ left: `${pin.leftPct}%`, top: `${pin.topPct}%` }}
                              />
                            )))}
                  </div>
                </div>

                {/* Inspector Sub-tabs: NPC / Portals / Monsters */}
                <div className="flex items-center gap-1.5 border-b border-stone-800 pb-2">
                  <button
                    type="button"
                    onClick={() => setDetailTab('npc')}
                    className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer flex items-center gap-1 ${
                      detailTab === 'npc' ? 'bg-amber-500 text-stone-950' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    <Users className="w-3 h-3" />
                    NPC ({detail?.npcs.length ?? selectedCell?.npcs.length ?? 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTab('por')}
                    className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer flex items-center gap-1 ${
                      detailTab === 'por' ? 'bg-cyan-500 text-stone-950' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    <Compass className="w-3 h-3" />
                    จุดเชื่อม ({targetPlayableMap?.portals.length ?? detail?.portals.length ?? 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailTab('mon')}
                    className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer flex items-center gap-1 ${
                      detailTab === 'mon' ? 'bg-rose-500 text-white' : 'bg-stone-800 text-stone-300'
                    }`}
                  >
                    <Skull className="w-3 h-3" />
                    มอน ({detail?.monsters.length ?? selectedDir?.monsterCount ?? 0})
                  </button>
                  {detailLoading && <Loader2 className="w-3.5 h-3.5 text-sky-400 animate-spin ml-auto" />}
                </div>

                {/* NPCs Tab */}
                {detailTab === 'npc' && (
                  <div className="space-y-1.5">
                    {detail && detail.npcs.length > 0 ? (
                      detail.npcs.map((n, i) => (
                        <div
                          key={`${n.key}_${i}`}
                          className="flex items-center justify-between gap-2 p-2 rounded bg-[#0e1119] border border-stone-800 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={toProxiedNpcUrl(n.imgUrl) ?? n.imgUrl}
                              alt={n.name}
                              referrerPolicy="no-referrer"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                              className="w-7 h-7 object-contain shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-semibold text-amber-100 truncate">{n.name}</div>
                              {n.role && <div className="text-[10px] text-sky-300 truncate">{n.role}</div>}
                            </div>
                          </div>
                          {n.coord && <span className="text-[10px] font-mono-num text-stone-400 shrink-0">{n.coord}</span>}
                        </div>
                      ))
                    ) : selectedCell && selectedCell.npcs.length > 0 ? (
                      selectedCell.npcs.map(([nName, nRole], i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-2 p-2 rounded bg-[#0e1119] border border-stone-800 text-xs"
                        >
                          <span className="font-semibold text-amber-100 truncate">{nName}</span>
                          {nRole && <span className="text-[10px] text-sky-300 shrink-0">{nRole}</span>}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-stone-500 py-4 text-center">ไม่มี NPC ในแมพนี้</p>
                    )}
                  </div>
                )}

                {/* Portals Tab */}
                {detailTab === 'por' && (
                  <div className="space-y-1.5">
                    {targetPlayableMap && targetPlayableMap.portals.length > 0 ? (
                      targetPlayableMap.portals.map((pt) => (
                        <div
                          key={pt.id}
                          className="w-full flex items-center justify-between gap-2 p-2 rounded bg-[#0e1119] border border-stone-800 hover:border-cyan-500 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (MAPS[pt.targetMap] && dirBySlug.has(pt.targetMap)) {
                                setSelectedSlug(pt.targetMap);
                              } else {
                                onWarpMap(pt.targetMap);
                                onClose();
                              }
                            }}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span className="font-semibold text-cyan-200 truncate">{pt.label}</span>
                          </button>
                          {MAPS[pt.targetMap] && (
                            <button
                              type="button"
                              onClick={() => {
                                onWarpMap(pt.targetMap);
                                onClose();
                              }}
                              className="px-2 py-1 rounded bg-cyan-600/25 hover:bg-cyan-500/40 border border-cyan-500/60 text-cyan-200 text-[11px] font-bold shrink-0 cursor-pointer"
                            >
                              วาร์ป
                            </button>
                          )}
                        </div>
                      ))
                    ) : detail && detail.portals.length > 0 ? (
                      detail.portals.map((p, i) => (
                        <div
                          key={`${p.targetSlug}_${i}`}
                          className="w-full flex items-center justify-between gap-2 p-2 rounded bg-[#0e1119] border border-stone-800 hover:border-cyan-500 text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedSlug(p.targetSlug)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                            <span className="font-semibold text-cyan-200 truncate">{p.targetName}</span>
                            {p.coord && (
                              <span className="text-[10px] font-mono-num text-stone-400 shrink-0">{p.coord}</span>
                            )}
                          </button>
                          {MAPS[p.targetSlug] ? (
                            <button
                              type="button"
                              onClick={() => {
                                onWarpMap(p.targetSlug);
                                onClose();
                              }}
                              className="px-2 py-1 rounded bg-cyan-600/25 hover:bg-cyan-500/40 border border-cyan-500/60 text-cyan-200 text-[11px] font-bold shrink-0 cursor-pointer"
                            >
                              วาร์ป
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSelectedSlug(p.targetSlug)}
                              className="text-[10px] font-mono-num text-stone-400 shrink-0 cursor-pointer"
                            >
                              ไปดู →
                            </button>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-stone-500 py-4 text-center">
                        {detailLoading ? 'กำลังโหลดจุดเชื่อมต่อ...' : 'ไม่มีจุดเชื่อมแผนที่'}
                      </p>
                    )}
                  </div>
                )}

                {/* Monsters Tab */}
                {detailTab === 'mon' && (
                  <div className="space-y-1.5">
                    {detail && detail.monsters.length > 0 ? (
                      detail.monsters.map((m, i) => (
                        <div
                          key={`${m.id}_${i}`}
                          className="flex items-center gap-2.5 p-2 rounded bg-[#0e1119] border border-stone-800 text-xs"
                        >
                          <img
                            src={toProxiedMonsterUrl(m.imgUrl) ?? m.imgUrl}
                            alt={m.name}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                            className="w-9 h-9 object-contain shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-amber-100 truncate">{m.name}</div>
                            <div className="text-[10px] text-rose-300 truncate">{m.meta}</div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-stone-500 py-4 text-center">
                        {detailLoading ? 'กำลังโหลดข้อมูลมอนสเตอร์...' : 'ไม่พบข้อมูลมอนสเตอร์ในแมพนี้'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
