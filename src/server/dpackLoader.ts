import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dpackFilename = fileURLToPath(import.meta.url);
const __dpackDirname = path.dirname(__dpackFilename);
const EFFECTS_DAT_DIR = fs.existsSync(path.resolve(__dpackDirname, 'effects_dat'))
  ? path.resolve(__dpackDirname, 'effects_dat')
  : path.resolve(process.cwd(), 'src', 'server', 'effects_dat');

const DPACK_ROOT = path.resolve(process.cwd(), '.asura_cache', 'dpack');
const MAGIC = Buffer.from('D-PACK2\x1a', 'ascii');
const STEP_FRAME = 0x01106101;
const STEP_DIR_10 = 0x4528a141;
const STEP_DIR_20 = 0x8a514282;

export interface DpackTocEntry {
  index: number;
  hash: number;
  offset: number;
  compSize: number;
  uncompSize: number;
}

export interface DpackFrame {
  index: number;
  hash: number;
  w: number;
  h: number;
  ox: number;
  oy: number;
  cw: number;
  ch: number;
  bpp: 3 | 4;
  rgba: Buffer;
  empty: boolean;
}

export interface DpackGroup {
  frames: DpackFrame[];
  startHash: number;
}

export interface SynthesizedAtlas {
  json: {
    recs: Record<string, Record<string, unknown>>;
    anim?: Record<string, unknown> | null;
  };
  sheets: Map<string, Buffer>;
  rideMeta?: {
    action: string;
    dirs: number;
    dirs4: number[];
    dir4: number[][];
    snap: number[];
    rider_action: string[];
    rider_action_type: Record<string, number>;
    dir_map: number[];
    mirror: number[];
    rider_action_of_dir: string[];
    sit_rider_action: string;
    sit_action_type: number;
    sit_action_of_dir: string[];
    sit: { frames: number; dirs: number; anim: number[]; overlay: boolean };
  };
}

export interface EmoteAnimMeta {
  id: number;
  frameCount: number;
  cellW: number;
  cellH: number;
  name: string;
}

export interface DpackArchiveEntry {
  name: string;
  title: string;
  frameCount: number;
  width: number;
  height: number;
}

export interface DpackCatalog {
  counts: {
    dungeons: number;
    events: number;
    libraries: number;
    passes: number;
    stories: number;
    professions: number;
    emotions: number;
    stickers: number;
    guildIcons: number;
    weapons: number;
    extraHelmets: number;
    extraMasks: number;
    extraWings: number;
    extraRides: number;
  };
  dungeons: DpackArchiveEntry[];
  events: DpackArchiveEntry[];
  libraries: DpackArchiveEntry[];
  passes: DpackArchiveEntry[];
  stories: DpackArchiveEntry[];
  professions: DpackArchiveEntry[];
  emotions: EmoteAnimMeta[];
  stickers: EmoteAnimMeta[];
  weapons: DpackArchiveEntry[];
  extraHelmets: string[];
  extraMasks: string[];
  extraWings: string[];
  extraRides: string[];
}

// --- CRC32 & Pure-Node PNG Encoder ---
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.allocUnsafe(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.allocUnsafe(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function encodeRgbaPng(rgba: Buffer, width: number, height: number): Buffer {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const rowBytes = w * 4;
  const raw = Buffer.allocUnsafe((rowBytes + 1) * h);
  for (let y = 0; y < h; y += 1) {
    const outOff = y * (rowBytes + 1);
    raw[outOff] = 0; // filter None
    const srcOff = y * rowBytes;
    if (srcOff + rowBytes <= rgba.length) {
      rgba.copy(raw, outOff + 1, srcOff, srcOff + rowBytes);
    } else {
      raw.fill(0, outOff + 1, outOff + 1 + rowBytes);
    }
  }
  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- Binary D-PACK2 Reader ---
export function getDpackPath(...parts: string[]): string {
  return path.join(DPACK_ROOT, ...parts);
}

export function hasDpackRoot(): boolean {
  return fs.existsSync(DPACK_ROOT);
}

function decompressFrameBuffer(comp: Buffer, uncompSize: number): Buffer {
  if (comp.length === uncompSize && uncompSize >= 12) {
    return comp;
  }
  try {
    return zlib.inflateSync(comp);
  } catch {
    return zlib.inflateRawSync(comp);
  }
}

export function parseDpackHeader(filePath: string): { count: number; toc: DpackTocEntry[]; buf: Buffer } | null {
  if (!fs.existsSync(filePath)) return null;
  const buf = fs.readFileSync(filePath);
  if (buf.length < 16 || !buf.subarray(0, 8).equals(MAGIC)) return null;
  const count = buf.readUInt32LE(8);
  if (count === 0 || buf.length < 16 + count * 16) return null;
  const toc: DpackTocEntry[] = [];
  for (let i = 0; i < count; i += 1) {
    const base = 16 + i * 16;
    toc.push({
      index: i,
      hash: buf.readUInt32LE(base),
      offset: buf.readUInt32LE(base + 4),
      compSize: buf.readUInt32LE(base + 8),
      uncompSize: buf.readUInt32LE(base + 12),
    });
  }
  return { count, toc, buf };
}

function decodeSingleEntry(buf: Buffer, entry: DpackTocEntry): DpackFrame | null {
  if (entry.offset + entry.compSize > buf.length) return null;
  const raw = decompressFrameBuffer(buf.subarray(entry.offset, entry.offset + entry.compSize), entry.uncompSize);
  if (raw.length < 12) return null;
  const wRaw = raw.readUInt16LE(0);
  const h = raw.readUInt16LE(2);
  const ox = raw.readInt16LE(4);
  const oy = raw.readInt16LE(6);
  const cw = raw.readUInt16LE(8);
  const ch = raw.readUInt16LE(10);
  const bpp: 3 | 4 = (wRaw & 0x8000) !== 0 ? 4 : 3;
  const w = wRaw & 0x7fff;
  if (w === 0 || h === 0) {
    return {
      index: entry.index,
      hash: entry.hash,
      w: 1,
      h: 1,
      ox,
      oy,
      cw: cw || 1,
      ch: ch || 1,
      bpp,
      rgba: Buffer.alloc(4, 0),
      empty: true,
    };
  }
  const rgba = Buffer.allocUnsafe(w * h * 4);
  const pixels = raw.subarray(12);
  let hasVisiblePixel = false;
  if (bpp === 4) {
    const pxCount = Math.min(w * h, Math.floor(pixels.length / 4));
    for (let i = 0; i < pxCount; i += 1) {
      const s = i * 4;
      const d = i * 4;
      const b = pixels[s];
      const g = pixels[s + 1];
      const r = pixels[s + 2];
      const a = pixels[s + 3];
      rgba[d] = r;
      rgba[d + 1] = g;
      rgba[d + 2] = b;
      rgba[d + 3] = a;
      if (a > 0) hasVisiblePixel = true;
    }
  } else {
    const pxCount = Math.min(w * h, Math.floor(pixels.length / 3));
    for (let i = 0; i < pxCount; i += 1) {
      const s = i * 3;
      const d = i * 4;
      const b = pixels[s];
      const g = pixels[s + 1];
      const r = pixels[s + 2];
      const isKey = b === 0 && g === 0 && r === 0;
      rgba[d] = r;
      rgba[d + 1] = g;
      rgba[d + 2] = b;
      rgba[d + 3] = isKey ? 0 : 255;
      if (!isKey) hasVisiblePixel = true;
    }
  }
  const empty = !hasVisiblePixel || (w === cw && h === ch && ox === 0 && oy === 0 && !hasVisiblePixel);
  return {
    index: entry.index,
    hash: entry.hash,
    w,
    h,
    ox,
    oy,
    cw: cw || w,
    ch: ch || h,
    bpp,
    rgba,
    empty,
  };
}

export function parseDpackFrames(filePath: string): DpackFrame[] {
  const parsed = parseDpackHeader(filePath);
  if (!parsed) return [];
  const frames: DpackFrame[] = [];
  for (const entry of parsed.toc) {
    const f = decodeSingleEntry(parsed.buf, entry);
    if (f) frames.push(f);
  }
  return frames;
}

export function groupFramesByHashStep(frames: DpackFrame[]): DpackGroup[] {
  const groups: DpackGroup[] = [];
  let cur: DpackFrame[] = [];
  for (const f of frames) {
    if (cur.length === 0) {
      cur.push(f);
      continue;
    }
    const prevHash = cur[cur.length - 1].hash;
    const diff = (f.hash - prevHash) >>> 0;
    if (diff === STEP_FRAME) {
      cur.push(f);
    } else {
      groups.push({ frames: cur, startHash: cur[0].hash });
      cur = [f];
    }
  }
  if (cur.length > 0) {
    groups.push({ frames: cur, startHash: cur[0].hash });
  }
  return groups;
}

// --- Sprite Sheet Packing ---
function packFramesIntoSheet(frames: DpackFrame[]): {
  png: Buffer;
  coords: Map<number, { x: number; y: number }>;
} {
  const nonEmpty = frames.filter((f) => !f.empty && f.w > 0 && f.h > 0);
  if (nonEmpty.length === 0) {
    return { png: encodeRgbaPng(Buffer.alloc(4, 0), 1, 1), coords: new Map() };
  }
  const sorted = [...nonEmpty].sort((a, b) => b.h - a.h || b.w - a.w);
  const maxW = Math.max(256, Math.min(2048, sorted.reduce((m, f) => Math.max(m, f.w), 64) * 4));
  let curX = 0;
  let curY = 0;
  let rowH = 0;
  let sheetW = 1;
  let sheetH = 1;
  const placements: Array<{ frame: DpackFrame; x: number; y: number }> = [];

  for (const f of sorted) {
    if (curX + f.w > maxW && curX > 0) {
      curX = 0;
      curY += rowH;
      rowH = 0;
    }
    placements.push({ frame: f, x: curX, y: curY });
    sheetW = Math.max(sheetW, curX + f.w);
    sheetH = Math.max(sheetH, curY + f.h);
    curX += f.w;
    rowH = Math.max(rowH, f.h);
  }

  const canvas = Buffer.alloc(sheetW * sheetH * 4, 0);
  const coords = new Map<number, { x: number; y: number }>();
  for (const { frame, x, y } of placements) {
    coords.set(frame.index, { x, y });
    for (let row = 0; row < frame.h; row += 1) {
      const srcOff = row * frame.w * 4;
      const dstOff = ((y + row) * sheetW + x) * 4;
      frame.rgba.copy(canvas, dstOff, srcOff, srcOff + frame.w * 4);
    }
  }
  return { png: encodeRgbaPng(canvas, sheetW, sheetH), coords };
}

function findDirRuns(groups: DpackGroup[], minDirs = 2): Array<{ step: number; groups: DpackGroup[] }> {
  const runs: Array<{ step: number; groups: DpackGroup[] }> = [];
  let i = 0;
  while (i < groups.length) {
    let bestRun = [groups[i]];
    let bestStep = 0;
    for (const step of [STEP_DIR_10, STEP_DIR_20]) {
      const run = [groups[i]];
      let j = i + 1;
      while (j < groups.length) {
        const diff = (groups[j].startHash - run[run.length - 1].startHash) >>> 0;
        if (diff === step) {
          run.push(groups[j]);
          j += 1;
        } else {
          break;
        }
      }
      if (run.length > bestRun.length) {
        bestRun = run;
        bestStep = step;
      }
    }
    if (bestRun.length >= minDirs) {
      runs.push({ step: bestStep, groups: bestRun });
      i += bestRun.length;
    } else {
      runs.push({ step: 0, groups: [groups[i]] });
      i += 1;
    }
  }
  return runs;
}

const ANGLES_8 = ['00', '10', '20', '30', '40', '50', '60', '70'] as const;
const ANGLES_4 = ['10', '30', '50', '70'] as const;

const atlasCache = new Map<string, SynthesizedAtlas>();
const singlePngCache = new Map<string, Buffer>();

export function buildLocalAtlas(kind: string, fileName: string): SynthesizedAtlas | null {
  const cacheKey = `${kind}:${fileName}`;
  const existing = atlasCache.get(cacheKey);
  if (existing) return existing;

  let datPath = '';
  const cleanName = fileName.replace(/^.*\//, '');
  if (kind === 'helmet' || kind === 'mask' || kind === 'wing' || kind === 'hair' || kind === 'weapon') {
    datPath = getDpackPath('component', kind, `${cleanName}.dat`);
  } else if (kind === 'ride') {
    datPath = getDpackPath('monster', `${cleanName}.dat`);
  } else if (kind === 'body') {
    datPath = getDpackPath('player', `${cleanName}.dat`);
  }
  if (!datPath || !fs.existsSync(datPath)) return null;

  const frames = parseDpackFrames(datPath);
  if (frames.length === 0) return null;

  const groups = groupFramesByHashStep(frames);
  const packed = packFramesIntoSheet(frames);
  const gChar = kind === 'ride' ? 'r' : kind === 'body' ? 'b' : 's';
  const sheetMap = new Map<string, Buffer>([[gChar, packed.png]]);
  const recs: Record<string, Record<string, unknown>> = {};
  let anim: Record<string, unknown> | null = null;
  let rideMeta: SynthesizedAtlas['rideMeta'];

  const emitRec = (
    key: string,
    frame: DpackFrame,
    opts: { refx: number; refy: number; layer: number; action: string; seat?: [number, number] },
  ) => {
    const pos = packed.coords.get(frame.index) ?? { x: 0, y: 0 };
    recs[key] = {
      w: frame.empty ? 0 : frame.w,
      h: frame.empty ? 0 : frame.h,
      ox: frame.ox,
      oy: frame.oy,
      cw: frame.cw,
      ch: frame.ch,
      refx: opts.refx,
      refy: opts.refy,
      layer: opts.layer,
      action: opts.action,
      g: gChar,
      x: pos.x,
      y: pos.y,
      ...(opts.seat ? { seat: opts.seat } : {}),
    };
  };

  if (kind === 'helmet' || kind === 'mask') {
    const runs = findDirRuns(groups, 2);
    // Prefer the 8-direction stand run, or longest run
    const standRun =
      runs.find((r) => r.groups.length === 8) ??
      runs.find((r) => r.groups.length >= 4) ??
      runs[runs.length - 1];
    const layer = kind === 'mask' ? 2 : 3;
    const prefix = `${kind}:${fileName}:`;

    if (standRun && standRun.groups.length >= 4) {
      const angList = standRun.groups.length === 8 ? ANGLES_8 : ANGLES_4;
      const maxF = Math.max(...standRun.groups.map((g) => g.frames.length));
      standRun.groups.forEach((grp, idx) => {
        const ang = angList[idx % angList.length];
        grp.frames.forEach((fr, fIdx) => {
          const rKey = fIdx === 0 ? `${prefix}stand${ang}` : `${prefix}stand${ang}:f${fIdx}`;
          emitRec(rKey, fr, {
            refx: Math.floor(fr.cw / 2) - 1,
            refy: Math.floor(fr.ch / 2) - 1,
            layer,
            action: 'stand',
          });
        });
      });
      if (maxF > 1) {
        const seq: number[] = [];
        for (let fi = 0; fi < maxF; fi += 1) seq.push(fi, fi, fi, fi);
        anim = { frames: maxF, anim: seq };
      }
    } else {
      // Single animated or static sequence -> bind across all 8 angles
      const baseFrames = groups[0]?.frames ?? frames;
      for (const ang of ANGLES_8) {
        baseFrames.forEach((fr, fIdx) => {
          const rKey = fIdx === 0 ? `${prefix}stand${ang}` : `${prefix}stand${ang}:f${fIdx}`;
          emitRec(rKey, fr, {
            refx: Math.floor(fr.cw / 2) - 1,
            refy: Math.floor(fr.ch / 2) - 1,
            layer,
            action: 'stand',
          });
        });
      }
      if (baseFrames.length > 1) {
        const seq: number[] = [];
        for (let fi = 0; fi < baseFrames.length; fi += 1) seq.push(fi, fi, fi, fi);
        anim = { frames: baseFrames.length, anim: seq };
      }
    }
  } else if (kind === 'wing') {
    const runs = findDirRuns(groups, 2);
    const standRun =
      runs.find((r) => r.groups.length === 8) ??
      runs.find((r) => r.groups.length === 4) ??
      runs[runs.length - 1];
    const prefix = `wing:${fileName}:`;
    if (standRun && standRun.groups.length >= 2) {
      const angList = standRun.groups.length === 8 ? ANGLES_8 : standRun.groups.length === 4 ? ANGLES_4 : ['10', '30'];
      const maxF = Math.max(...standRun.groups.map((g) => g.frames.length));
      standRun.groups.forEach((grp, idx) => {
        const ang = angList[idx % angList.length];
        grp.frames.forEach((fr, fIdx) => {
          const rKey = fIdx === 0 ? `${prefix}stand${ang}` : `${prefix}stand${ang}:f${fIdx}`;
          emitRec(rKey, fr, {
            refx: Math.floor(fr.cw / 2) - 1,
            refy: Math.floor(fr.ch / 2) - 10,
            layer: 3,
            action: 'stand',
          });
        });
      });
      if (maxF > 1) {
        const seq: number[] = [];
        for (let fi = 0; fi < maxF; fi += 1) seq.push(fi, fi, fi, fi);
        anim = { frames: maxF, anim: seq };
      }
    }
  } else if (kind === 'ride') {
    // 2-direction pairs separated by STEP_DIR_20 (10 & 30)
    const pairs: Array<[DpackGroup, DpackGroup]> = [];
    for (let i = 0; i < groups.length; i += 1) {
      if (i + 1 < groups.length) {
        const diff = (groups[i + 1].startHash - groups[i].startHash) >>> 0;
        if (diff === STEP_DIR_20 || diff === STEP_DIR_10) {
          pairs.push([groups[i], groups[i + 1]]);
          i += 1;
          continue;
        }
      }
      pairs.push([groups[i], groups[i]]);
    }
    const pairScore = (p: [DpackGroup, DpackGroup]) => {
      const visFrames = p[0].frames.filter((f) => !f.empty).length + p[1].frames.filter((f) => !f.empty).length;
      const avgArea =
        p[0].frames.reduce((acc, f) => acc + (f.empty ? 0 : f.w * f.h), 0) / Math.max(1, p[0].frames.length);
      return { visFrames, totalLen: p[0].frames.length, avgArea };
    };
    const viable = pairs
      .map((p, idx) => ({ p, idx, ...pairScore(p) }))
      .filter((x) => x.visFrames > 0);
    // Pick largest main sprite pairs for stand & walk & sit
    const sortedByBody = [...viable].sort((a, b) => b.avgArea - a.avgArea || b.totalLen - a.totalLen);
    const standPair = sortedByBody[0] ?? viable[0];
    const walkPair = sortedByBody.find((x) => x.idx !== standPair?.idx && x.totalLen >= 4) ?? standPair;
    const sitPair = [...viable].reverse().find((x) => x.totalLen <= 2 && x.avgArea > 400) ?? standPair;

    const prefix = `ride:${fileName}:`;
    const sampleFr = standPair?.p[0].frames.find((f) => !f.empty) ?? frames[0];
    const seatY = -Math.max(24, Math.round((sampleFr?.h ?? 90) * 0.38));
    const emitPair = (pose: 'stand' | 'walk' | 'sit', pair: [DpackGroup, DpackGroup]) => {
      pair.forEach((grp, dIdx) => {
        const ang = dIdx === 0 ? '10' : '30';
        grp.frames.forEach((fr, fIdx) => {
          const rKey = fIdx === 0 ? `${prefix}${pose}${ang}` : `${prefix}${pose}${ang}:f${fIdx}`;
          emitRec(rKey, fr, {
            refx: Math.round(fr.cw / 2),
            refy: Math.round(fr.ch * 0.72),
            layer: 1,
            action: pose,
            seat: [0, seatY],
          });
        });
      });
    };
    const makeSeq = (len: number) => {
      const n = Math.max(1, len);
      const out: number[] = [];
      for (let i = 0; i < n; i += 1) out.push(i, i, i, i);
      return out;
    };
    if (standPair) emitPair('stand', standPair.p);
    if (walkPair) emitPair('walk', walkPair.p);
    if (sitPair) emitPair('sit', sitPair.p);
    const stLen = standPair?.p[0].frames.length ?? 1;
    const wkLen = walkPair?.p[0].frames.length ?? 1;
    anim = {
      stand: { frames: stLen, dirs: 2, anim: makeSeq(stLen), overlay: false },
      walk: { frames: wkLen, dirs: 2, anim: makeSeq(wkLen), overlay: false },
      sit: { frames: 1, dirs: 2, anim: [0, 0, 0, 0], overlay: false },
    };
    rideMeta = {
      action: 'stand',
      dirs: 2,
      dirs4: [0, 1, 2, 3],
      dir4: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      snap: [0, 1, 2, 3, 3, 0, 2, 3],
      rider_action: ['ride', 'ride', 'ride', 'ride'],
      rider_action_type: { ride: 7, sit: 1, ready: 4, stand: 0 },
      dir_map: [0, 1, 1, 0, 0, 0, 1, 0],
      mirror: [0, 0, 1, 1, 1, 0, 1, 1],
      rider_action_of_dir: ['ride', 'ride', 'ride', 'ride', 'ride', 'ride', 'ride', 'ride'],
      sit_rider_action: 'sit',
      sit_action_type: 1,
      sit_action_of_dir: ['sit', 'sit', 'sit', 'sit', 'sit', 'sit', 'sit', 'sit'],
      sit: { frames: 1, dirs: 2, anim: [0, 0, 0, 0], overlay: false },
    };
  } else if (kind === 'body' || kind === 'weapon') {
    const runs = findDirRuns(groups, 4);
    const fourRuns = runs.filter((r) => r.groups.length === 4);
    const prefix = `${kind}:${fileName}:`;
    const standRun = fourRuns.find((r) => r.groups[0].frames.length === 1) ?? fourRuns[0];
    const walkRun = fourRuns.find((r) => r.groups[0].frames.length >= 4) ?? fourRuns[1] ?? standRun;
    const sitRun = fourRuns.find((r) => r !== standRun && r !== walkRun && r.groups[0].frames.length === 1) ?? standRun;

    const emitFour = (pose: string, run: typeof standRun) => {
      if (!run) return;
      run.groups.forEach((grp, idx) => {
        const ang = ANGLES_4[idx % 4];
        grp.frames.forEach((fr, fIdx) => {
          const rKey = fIdx === 0 ? `${prefix}${pose}${ang}` : `${prefix}${pose}${ang}:f${fIdx}`;
          emitRec(rKey, fr, {
            refx: Math.round(fr.cw / 2),
            refy: Math.round(fr.ch * 0.72),
            layer: kind === 'weapon' ? 4 : 1,
            action: pose,
          });
        });
      });
    };
    emitFour('stand', standRun);
    emitFour('walk', walkRun);
    emitFour('sit', sitRun);
    const wkF = walkRun?.groups[0]?.frames.length ?? 1;
    const wkSeq: number[] = [];
    for (let i = 0; i < wkF; i += 1) wkSeq.push(i, i, i, i);
    anim = {
      stand: { frames: 1, dirs: 4, anim: [0, 0, 0, 0] },
      walk: { frames: wkF, dirs: 4, anim: wkSeq },
      sit: { frames: 1, dirs: 4, anim: [0, 0, 0, 0] },
    };
  }

  const out: SynthesizedAtlas = { json: { recs, anim }, sheets: sheetMap, rideMeta };
  if (atlasCache.size >= 160) {
    const first = atlasCache.keys().next().value;
    if (first) atlasCache.delete(first);
  }
  atlasCache.set(cacheKey, out);
  return out;
}

// --- Catalog & Preview Helpers ---
function prettifyDatName(raw: string): string {
  return raw
    .replace(/\.dat$/i, '')
    .replace(/^(dungeon_|event_|library_|pack_battle_pass_?|story_ep01_|professional_npc_|ride_|weapon_)/i, '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .trim();
}

const DUNGEON_TH_NAMES: Record<string, string> = {
  dungeon_ancienttomb: 'ดันเจี้ยนสุสานโบราณ',
  dungeon_mouse: 'ดันเจี้ยนปีชวด (หนู)',
  dungeon_cow: 'ดันเจี้ยนปีฉลู (วัว)',
  dungeon_tiger: 'ดันเจี้ยนปีขาล (เสือ)',
  dungeon_rabbit: 'ดันเจี้ยนปีเถาะ (กระต่าย)',
  dungeon_dragon: 'ดันเจี้ยนปีมะโรง (มังกร)',
  dungeon_snake: 'ดันเจี้ยนปีมะเส็ง (งู)',
  dungeon_horse: 'ดันเจี้ยนปีมะเมีย (ม้า)',
  dungeon_goat: 'ดันเจี้ยนปีมะแม (แพะ)',
  dungeon_monkey: 'ดันเจี้ยนปีวอก (ลิง)',
  dungeon_chicken: 'ดันเจี้ยนปีระกา (ไก่)',
  dungeon_dog: 'ดันเจี้ยนปีจอ (หมา)',
  dungeon_pig: 'ดันเจี้ยนปีกุน (หมู)',
  dungeon_chinesegirl: 'ดันเจี้ยนสตรีแดนมังกร',
};

const EVENT_TH_NAMES: Record<string, string> = {
  event_august: 'กิจกรรมวันแม่สิงหาคม',
  event_basic_reset: 'กิจกรรมรีเซ็ตสเตตัสพื้นฐาน',
  event_boss_world: 'กิจกรรมล่าบอสโลก',
  event_campfire: 'กิจกรรมตั้งแคมป์รอบกองไฟ',
  event_china_new_year: 'กิจกรรมตรุษจีนแดนมังกร',
  event_defeat_pirate: 'กิจกรรมปราบโจรสลัดแห่งเร้ดคลิฟ',
  event_defend_southern_fort: 'กิจกรรมปกป้องป้อมปราการใต้',
  event_fashion_week: 'กิจกรรมสัปดาห์แฟชั่นอสุรา',
  event_game_of_throne: 'กิจกรรมศึกชิงบัลลังก์',
  event_guild_war: 'กิจกรรมสงครามชิงปราสาทกิลด์',
  event_halloween: 'กิจกรรมฮาโลวีนคืนปล่อยผี',
  event_matchcard: 'กิจกรรมจับคู่การ์ดมหัศจรรย์',
  event_no_smoky: 'กิจกรรมรณรงค์ปลอดควัน',
  event_protect_village: 'กิจกรรมพิทักษ์หมู่บ้าน',
  event_rain_storm: 'กิจกรรมฤดูมรสุมสายฝน',
  event_random_ride: 'กิจกรรมสุ่มสัตว์ขี่นำโชค',
  event_songkran_festival: 'กิจกรรมเทศกาลสงกรานต์อสุรา',
  event_sorian_war: 'กิจกรรมมหาสงครามโซเรียน',
  event_story_event: 'กิจกรรมเนื้อเรื่องพิเศษอสุรา',
  event_water_day: 'กิจกรรมวันอนุรักษ์สายน้ำ',
  event_white_mine: 'กิจกรรมเหมืองแร่สีขาว',
  event_x_mas: 'กิจกรรมเทศกาลคริสต์มาส',
};

const LIBRARY_TH_NAMES: Record<string, string> = {
  library_buff: 'สารานุกรมบัฟและสถานะ',
  library_equipment: 'สารานุกรมอุปกรณ์สวมใส่',
  library_fashion: 'สารานุกรมชุดแฟชั่น',
  library_guide: 'คู่มือนักผจญภัยอสุรา',
  library_monster: 'สารานุกรมมอนสเตอร์และบอส',
  library_pet: 'สารานุกรมสัตว์เลี้ยง',
  library_skill: 'สารานุกรมทักษะอาชีพ',
  library_vehicle: 'สารานุกรมพาหนะสัตว์ขี่',
  library_wiki: 'คลังข้อมูล Asura Wiki',
};

const JOB_DAT_FILE_MAP: Record<string, string> = {
  // Human Race (14 jobs)
  cadet: 'cadet_human_b.dat',
  fighter: 'asura_fighter.dat',
  ranger: 'npc_job_001.dat',
  caster: 'asura_caster.dat',
  berserker: 'npc_job_h_berserker.dat',
  paladin: 'npc_job_h_paladin.dat',
  blademaster: 'npc_job_h_blademaster.dat',
  assassin: 'npc_job_h_assassin.dat',
  sharpshooter: 'npc_job_h_sharpshooter.dat',
  treasurehunter: 'npc_job_h_treasurehunter.dat',
  wizard: 'npc_job_h_wizard.dat',
  cleric: 'npc_job_h_cleric.dat',
  warlock: 'npc_job_h_warlock.dat',
  centurion: 'npc_job_h_centurion.dat',
  // Asura Race (8 jobs)
  apprentice: 'cadet_asura_b.dat',
  warrior: 'npc_job_a_warrior.dat',
  magician: 'npc_job_a_magician.dat',
  warlord: 'npc_job_a_warlord.dat',
  champion: 'npc_job_a_champion.dat',
  oracle: 'npc_job_a_oracle.dat',
  necrolyte: 'npc_job_a_necrolyte.dat',
  shaman: 'npc_job_a_shaman.dat',
};

export function renderSingleFramePng(relPath: string, frameIndex = 0): Buffer | null {
  const safeRel = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const cacheKey = `frame:${safeRel}:${frameIndex}`;
  const cached = singlePngCache.get(cacheKey);
  if (cached) return cached;

  const fullPath = path.join(DPACK_ROOT, safeRel);
  const parsed = parseDpackHeader(fullPath);
  if (!parsed || parsed.toc.length === 0) return null;
  const idx = Math.max(0, Math.min(parsed.toc.length - 1, frameIndex));
  const fr = decodeSingleEntry(parsed.buf, parsed.toc[idx]);
  if (!fr) return null;
  const png = encodeRgbaPng(fr.rgba, fr.w, fr.h);
  if (singlePngCache.size >= 400) {
    const first = singlePngCache.keys().next().value;
    if (first) singlePngCache.delete(first);
  }
  singlePngCache.set(cacheKey, png);
  return png;
}

export function renderJobPortraitPng(jobId: string): Buffer | null {
  const normalized = jobId.toLowerCase().trim();
  const candidates = [
    JOB_DAT_FILE_MAP[normalized],
    `npc_job_h_${normalized}.dat`,
    `npc_job_a_${normalized}.dat`,
    `npc_job_${normalized}.dat`,
    `${normalized}.dat`,
  ].filter(Boolean) as string[];

  for (const file of candidates) {
    const png = renderSingleFramePng(path.join('image', file), 0);
    if (png) return png;
  }
  return null;
}

let cachedEmoteGroups: DpackGroup[] | null = null;
let cachedStickerGroups: DpackGroup[] | null = null;

function getEmotionGroups(): DpackGroup[] {
  if (cachedEmoteGroups) return cachedEmoteGroups;
  const frames = parseDpackFrames(getDpackPath('effect', 'emotion.dat'));
  cachedEmoteGroups = groupFramesByHashStep(frames).filter((g) => g.frames.some((f) => !f.empty));
  return cachedEmoteGroups;
}

function getStickerGroups(): DpackGroup[] {
  if (cachedStickerGroups) return cachedStickerGroups;
  const frames = parseDpackFrames(getDpackPath('etc', 'sticker.dat'));
  const groups = groupFramesByHashStep(frames)
    .map((g) => ({
      ...g,
      // Prefer full sticker frames (>= 40px), keeping single frame if that's all a group has
      frames: g.frames.filter((f) => !f.empty && f.w >= 40).length > 0
        ? g.frames.filter((f) => !f.empty && f.w >= 40)
        : g.frames.filter((f) => !f.empty),
    }))
    .filter((g) => g.frames.length > 0 && g.frames[0].w >= 40);
  cachedStickerGroups = groups;
  return cachedStickerGroups;
}

function renderGroupStripPng(cacheKey: string, group: DpackGroup): Buffer {
  const existing = singlePngCache.get(cacheKey);
  if (existing) return existing;
  const cellW = Math.max(16, ...group.frames.map((f) => f.w));
  const cellH = Math.max(16, ...group.frames.map((f) => f.h));
  const totalW = cellW * group.frames.length;
  const canvas = Buffer.alloc(totalW * cellH * 4, 0);
  group.frames.forEach((f, idx) => {
    const dx = idx * cellW + Math.floor((cellW - f.w) / 2);
    const dy = Math.floor((cellH - f.h) / 2);
    for (let y = 0; y < f.h; y += 1) {
      const srcOff = y * f.w * 4;
      const dstOff = ((dy + y) * totalW + dx) * 4;
      f.rgba.copy(canvas, dstOff, srcOff, srcOff + f.w * 4);
    }
  });
  const png = encodeRgbaPng(canvas, totalW, cellH);
  if (singlePngCache.size >= 400) {
    const first = singlePngCache.keys().next().value;
    if (first) singlePngCache.delete(first);
  }
  singlePngCache.set(cacheKey, png);
  return png;
}

export function renderEmotionStripPng(id: number): Buffer | null {
  const groups = getEmotionGroups();
  if (id < 0 || id >= groups.length) return null;
  return renderGroupStripPng(`emote-strip:${id}`, groups[id]);
}

export function renderStickerStripPng(id: number): Buffer | null {
  const groups = getStickerGroups();
  if (id < 0 || id >= groups.length) return null;
  return renderGroupStripPng(`sticker-strip:${id}`, groups[id]);
}

export function renderGuildIconPng(id: number): Buffer | null {
  return renderSingleFramePng(path.join('etc', 'guildicon.dat'), id);
}

let cachedCatalog: DpackCatalog | null = null;
let cachedExtras: {
  helmets: string[];
  masks: string[];
  wings: string[];
  rides: string[];
  weapons: string[];
} | null = null;

export function listLocalAssetNames(): {
  helmets: string[];
  masks: string[];
  wings: string[];
  rides: string[];
  weapons: string[];
} {
  if (cachedExtras) return cachedExtras;
  const listDir = (parts: string[]) => {
    const dir = path.join(DPACK_ROOT, ...parts);
    if (!fs.existsSync(dir)) return [] as string[];
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.dat'))
      .map((f) => f.slice(0, -4))
      .sort();
  };
  cachedExtras = {
    helmets: listDir(['component', 'helmet']),
    masks: listDir(['component', 'mask']),
    wings: listDir(['component', 'wing']),
    rides: listDir(['monster']).filter((f) => f.startsWith('ride_')),
    weapons: listDir(['component', 'weapon']),
  };
  return cachedExtras;
}

function scanImageEntries(
  prefix: string,
  titleMap: Record<string, string> = {},
  excludeSuffix?: string,
): DpackArchiveEntry[] {
  const imgDir = getDpackPath('image');
  if (!fs.existsSync(imgDir)) return [];
  const files = fs
    .readdirSync(imgDir)
    .filter((f) => f.endsWith('.dat') && f.startsWith(prefix) && (!excludeSuffix || !f.slice(0, -4).endsWith(excludeSuffix)))
    .sort();
  const out: DpackArchiveEntry[] = [];
  for (const f of files) {
    const full = path.join(imgDir, f);
    const parsed = parseDpackHeader(full);
    if (!parsed || parsed.toc.length === 0) continue;
    const first = decodeSingleEntry(parsed.buf, parsed.toc[0]);
    if (!first || first.empty) continue;
    const base = f.slice(0, -4);
    out.push({
      name: base,
      title: titleMap[base] ?? prettifyDatName(f),
      frameCount: parsed.count,
      width: first.w,
      height: first.h,
    });
  }
  return out;
}

export function buildDpackCatalog(coreSheets?: Record<string, string>): DpackCatalog {
  if (cachedCatalog) return cachedCatalog;
  const dungeons = scanImageEntries('dungeon_', DUNGEON_TH_NAMES);
  const events = scanImageEntries('event_', EVENT_TH_NAMES);
  const libraries = scanImageEntries('library_', LIBRARY_TH_NAMES, '_bg');
  const passes = [
    ...scanImageEntries('pack_battle_pass'),
    ...scanImageEntries('vip_pass'),
    ...scanImageEntries('welcomepass'),
  ];
  const stories = scanImageEntries('story_ep01_');
  const professions = scanImageEntries('professional_npc_');

  const emotionGroups = getEmotionGroups();
  const emotions: EmoteAnimMeta[] = emotionGroups.map((g, idx) => ({
    id: idx,
    frameCount: g.frames.length,
    cellW: Math.max(16, ...g.frames.map((f) => f.w)),
    cellH: Math.max(16, ...g.frames.map((f) => f.h)),
    name: `อิโมจิ #${idx + 1}`,
  }));

  const stickerGroups = getStickerGroups();
  const stickers: EmoteAnimMeta[] = stickerGroups.map((g, idx) => ({
    id: idx,
    frameCount: g.frames.length,
    cellW: Math.max(32, ...g.frames.map((f) => f.w)),
    cellH: Math.max(32, ...g.frames.map((f) => f.h)),
    name: `สติกเกอร์ #${idx + 1}`,
  }));

  const guildHdr = parseDpackHeader(getDpackPath('etc', 'guildicon.dat'));
  const guildIcons = guildHdr ? guildHdr.count : 0;

  const local = listLocalAssetNames();
  const hasCore = Boolean(coreSheets && Object.keys(coreSheets).length > 0);
  const extraHelmets = hasCore ? local.helmets.filter((n) => !coreSheets![`helmet:${n}`]) : local.helmets;
  const extraMasks = hasCore ? local.masks.filter((n) => !coreSheets![`mask:${n}`]) : local.masks;
  const extraWings = hasCore ? local.wings.filter((n) => !coreSheets![`wing:${n}`]) : local.wings;
  const extraRides = hasCore ? local.rides.filter((n) => !coreSheets![`ride:${n}`]) : local.rides;

  const weapons: DpackArchiveEntry[] = local.weapons.map((wName) => {
    const parsed = parseDpackHeader(getDpackPath('component', 'weapon', `${wName}.dat`));
    const fr = parsed && parsed.toc.length > 0 ? decodeSingleEntry(parsed.buf, parsed.toc[0]) : null;
    return {
      name: wName,
      title: prettifyDatName(wName),
      frameCount: parsed?.count ?? 0,
      width: fr?.w ?? 32,
      height: fr?.h ?? 32,
    };
  });

  cachedCatalog = {
    counts: {
      dungeons: dungeons.length,
      events: events.length,
      libraries: libraries.length,
      passes: passes.length,
      stories: stories.length,
      professions: professions.length,
      emotions: emotions.length,
      stickers: stickers.length,
      guildIcons,
      weapons: weapons.length,
      extraHelmets: extraHelmets.length,
      extraMasks: extraMasks.length,
      extraWings: extraWings.length,
      extraRides: extraRides.length,
    },
    dungeons,
    events,
    libraries,
    passes,
    stories,
    professions,
    emotions,
    stickers,
    weapons,
    extraHelmets,
    extraMasks,
    extraWings,
    extraRides,
  };
  return cachedCatalog;
}

export function patchDressCoreWithLocalDpacks(rawCore: {
  ver: string;
  drawn_full: string[];
  sheets: Record<string, string>;
  meta: Record<string, unknown>;
}) {
  const local = listLocalAssetNames();
  const sheets = { ...rawCore.sheets };
  const meta = { ...rawCore.meta } as Record<string, unknown>;
  const itemPart = { ...((meta.item_part as Record<string, string>) ?? {}) };
  const itemBody = { ...((meta.item_body as Record<string, Array<string | null>>) ?? {}) };
  const rides = { ...((meta.rides as Record<string, unknown>) ?? {}) };

  const extraHelmets = local.helmets.filter((n) => !sheets[`helmet:${n}`]);
  const extraMasks = local.masks.filter((n) => !sheets[`mask:${n}`]);
  const extraWings = local.wings.filter((n) => !sheets[`wing:${n}`]);
  const extraRides = local.rides.filter((n) => !sheets[`ride:${n}`]);

  extraHelmets.forEach((n, idx) => {
    sheets[`helmet:${n}`] = 's';
    itemPart[String(90001 + idx)] = `helmet:${n}`;
  });
  extraMasks.forEach((n, idx) => {
    sheets[`mask:${n}`] = 's';
    itemPart[String(91001 + idx)] = `mask:${n}`;
  });
  extraWings.forEach((n, idx) => {
    sheets[`wing:${n}`] = 's';
    itemPart[String(92001 + idx)] = `wing:${n}`;
  });
  extraRides.forEach((n) => {
    sheets[`ride:${n}`] = 'r';
    const built = buildLocalAtlas('ride', n);
    if (built?.rideMeta) {
      rides[n] = built.rideMeta;
    }
  });
  for (const wName of local.weapons) {
    if (!sheets[`weapon:${wName}`]) {
      sheets[`weapon:${wName}`] = 's';
    }
  }

  // Patch human/aiyara body from player/aiyara.dat
  if (fs.existsSync(getDpackPath('player', 'aiyara.dat'))) {
    sheets['body:aiyara'] = 'b';
    const existing1343 = itemBody['1343'];
    if (Array.isArray(existing1343)) {
      itemBody['1343'] = [
        existing1343[0] ?? 'aiyara',
        existing1343[1] ?? 'aiyara',
        existing1343[2] ?? 'aiyara',
        existing1343[3] ?? 'aiyara',
      ];
    }
    itemBody['94001'] = ['aiyara', 'aiyara', 'aiyara', 'aiyara'];
  }

  meta.item_part = itemPart;
  meta.item_body = itemBody;
  meta.rides = rides;

  return {
    ver: rawCore.ver,
    drawn_full: rawCore.drawn_full,
    sheets,
    meta,
  };
}

// --- Local Skill Popup Effect (.dat -> effect.json + sheet.png) ---
const STEP_FRAME_2 = (STEP_FRAME * 2) >>> 0;
const STEP_9_TO_10 = 0x3b953838;
const STEP_8_TO_10 = 0x3ca59939;
const STEP_PLUS_2 = (STEP_DIR_10 * 2) >>> 0;
const STEP_PAIR_GLOW = 0x39e6202b;

export interface SynthesizedPopupEffect {
  json: {
    name: string;
    script: string;
    canvas: [number, number];
    layer: number;
    frame_count: number;
    sheet: string;
    images: Array<{
      index: number;
      file: string;
      sx: number;
      sy: number;
      w: number;
      h: number;
      ox: number;
      oy: number;
      cw: number;
      ch: number;
    }>;
    frames: Array<{
      index: number;
      repeat: number;
      parts: Array<{
        index: number;
        ref_x: number;
        ref_y: number;
        layer: number;
        alpha: number;
        lighten: number;
        over_head: number;
        zoom: number;
        rotation: number;
      }>;
    }>;
  };
  sheetPng: Buffer;
}

const popupEffectCache = new Map<string, SynthesizedPopupEffect>();

function getEffectDatPath(name: string): string | null {
  const safe = name.trim();
  if (!/^[a-z0-9_.-]+$/i.test(safe)) return null;
  const localPath = path.join(EFFECTS_DAT_DIR, `${safe}.dat`);
  if (fs.existsSync(localPath)) return localPath;
  const cachePath = getDpackPath('effect', 'popup', `${safe}.dat`);
  if (fs.existsSync(cachePath)) return cachePath;
  return null;
}

export function hasLocalSkillEffect(name: string): boolean {
  return getEffectDatPath(name) !== null;
}

export function listLocalSkillEffectNames(): string[] {
  if (!fs.existsSync(EFFECTS_DAT_DIR)) return [];
  return fs
    .readdirSync(EFFECTS_DAT_DIR)
    .filter((f) => f.endsWith('.dat'))
    .map((f) => f.slice(0, -4))
    .sort();
}

function isSequentialEffectStep(diff: number): boolean {
  return (
    diff === STEP_FRAME ||
    diff === STEP_DIR_10 ||
    diff === STEP_FRAME_2 ||
    diff === STEP_PLUS_2 ||
    diff === STEP_9_TO_10 ||
    diff === STEP_8_TO_10
  );
}

function groupPopupRuns(frames: DpackFrame[]): DpackFrame[][] {
  if (frames.length === 0) return [];
  const runs: DpackFrame[][] = [];
  let cur: DpackFrame[] = [frames[0]];
  for (let i = 1; i < frames.length; i += 1) {
    const prev = cur[cur.length - 1];
    const f = frames[i];
    const diff = (f.hash - prev.hash) >>> 0;
    const sameLayerSpec = prev.cw === f.cw && prev.ch === f.ch && prev.bpp === f.bpp;
    if (sameLayerSpec && isSequentialEffectStep(diff)) {
      cur.push(f);
    } else {
      runs.push(cur);
      cur = [f];
    }
  }
  if (cur.length > 0) runs.push(cur);

  // Merge lexicographically split "1", "10..1N", "2..9" sequences
  const merged: DpackFrame[][] = [];
  const used = new Set<number>();
  for (let i = 0; i < runs.length; i += 1) {
    if (used.has(i)) continue;
    used.add(i);
    let combined = [...runs[i]];
    // Look ahead for a matching "2..9" continuation of a single-frame "1"
    if (combined.length === 1) {
      const f1 = combined[0];
      for (let j = i + 1; j < runs.length; j += 1) {
        if (used.has(j)) continue;
        const nextRun = runs[j];
        const f2 = nextRun[0];
        const diff = (f2.hash - f1.hash) >>> 0;
        if (
          f1.cw === f2.cw &&
          f1.ch === f2.ch &&
          f1.bpp === f2.bpp &&
          (diff === STEP_FRAME || diff === STEP_DIR_10)
        ) {
          used.add(j);
          combined = [...combined, ...nextRun];
          // If intermediate runs between i and j were 10..1N with same spec, append them after 2..9
          for (let k = i + 1; k < j; k += 1) {
            if (used.has(k)) continue;
            const midRun = runs[k];
            const fm = midRun[0];
            if (fm.cw === f1.cw && fm.ch === f1.ch && fm.bpp === f1.bpp) {
              used.add(k);
              combined = [...combined, ...midRun];
            }
          }
          break;
        }
      }
    }
    merged.push(combined);
  }
  return merged;
}

export function synthesizePopupEffect(name: string): SynthesizedPopupEffect | null {
  const existing = popupEffectCache.get(name);
  if (existing) return existing;

  const datPath = getEffectDatPath(name);
  if (!datPath) return null;

  const allFrames = parseDpackFrames(datPath);
  const nonEmpty = allFrames.filter((f) => !f.empty && f.w > 0 && f.h > 0);
  if (nonEmpty.length === 0) return null;

  const packed = packFramesIntoSheet(nonEmpty);
  const frameIndexToImageIdx = new Map<number, number>();
  let maxCw = 128;
  let maxCh = 128;

  const images = nonEmpty.map((fr, imgIdx) => {
    frameIndexToImageIdx.set(fr.index, imgIdx);
    const pos = packed.coords.get(fr.index) ?? { x: 0, y: 0 };
    const cw = fr.cw || fr.w;
    const ch = fr.ch || fr.h;
    maxCw = Math.max(maxCw, cw);
    maxCh = Math.max(maxCh, ch);
    return {
      index: imgIdx,
      file: 'sheet.png',
      sx: pos.x,
      sy: pos.y,
      w: fr.w,
      h: fr.h,
      ox: fr.ox,
      oy: fr.oy,
      cw,
      ch,
    };
  });

  const makePart = (fr: DpackFrame, layer: number) => ({
    index: frameIndexToImageIdx.get(fr.index) ?? 0,
    ref_x: 0,
    ref_y: 0,
    layer,
    alpha: 0,
    lighten: fr.bpp === 3 ? 1 : 0,
    over_head: 2,
    zoom: 0,
    rotation: 0,
  });

  // Case 1: Alternating (bpp=4 base + bpp=3 glow) frame pairs (e.g. wizard_a_cold_storm)
  let isAlternatingPairs = nonEmpty.length >= 4 && nonEmpty.length % 2 === 0;
  if (isAlternatingPairs) {
    let pairMatches = 0;
    for (let i = 0; i < nonEmpty.length; i += 2) {
      const a = nonEmpty[i];
      const b = nonEmpty[i + 1];
      const diff = (b.hash - a.hash) >>> 0;
      if (a.cw === b.cw && a.ch === b.ch && a.bpp !== b.bpp && (diff === STEP_PAIR_GLOW || a.bpp === 4)) {
        pairMatches += 1;
      }
    }
    if (pairMatches < nonEmpty.length / 2) isAlternatingPairs = false;
  }

  let frameGroups: Array<Array<{ fr: DpackFrame; layer: number }>> = [];
  if (isAlternatingPairs) {
    for (let i = 0; i < nonEmpty.length; i += 2) {
      const a = nonEmpty[i];
      const b = nonEmpty[i + 1];
      frameGroups.push([
        { fr: a, layer: 0 },
        { fr: b, layer: 1 },
      ]);
    }
  } else {
    const runs = groupPopupRuns(nonEmpty);
    // Check if runs represent multi-layer simultaneous tracks vs sequential stages
    const staticAnchors = runs.filter((r) => r.length === 1);
    const animRuns = runs.filter((r) => r.length > 1);

    if (
      animRuns.length >= 2 &&
      animRuns.length <= 4 &&
      (nonEmpty.length > 26 || animRuns.every((r) => Math.abs(r.length - animRuns[0].length) <= 3))
    ) {
      // Composite simultaneous layers across max length of animation tracks
      const maxLen = Math.max(...animRuns.map((r) => r.length));
      for (let t = 0; t < maxLen; t += 1) {
        const parts: Array<{ fr: DpackFrame; layer: number }> = [];
        for (const sr of staticAnchors) {
          parts.push({ fr: sr[0], layer: 0 });
        }
        animRuns.forEach((ar, idx) => {
          const fi = Math.min(ar.length - 1, Math.floor((t * ar.length) / maxLen));
          parts.push({ fr: ar[fi], layer: ar[fi].bpp === 3 ? idx + 1 : idx });
        });
        frameGroups.push(parts);
      }
    } else if (animRuns.length > 4 && nonEmpty.length > 48) {
      // Large multi-stage effects (e.g. warlock_dark_rain / asura_oracle_amageddon):
      // Group into 2-3 layered streams so the full visual complexity plays cleanly within ~1s
      const stride = Math.ceil(animRuns.length / 2);
      const streamA = animRuns.slice(0, stride).flat();
      const streamB = animRuns.slice(stride).flat();
      const maxLen = Math.max(streamA.length, streamB.length);
      for (let t = 0; t < maxLen; t += 1) {
        const parts: Array<{ fr: DpackFrame; layer: number }> = [];
        for (const sr of staticAnchors) parts.push({ fr: sr[0], layer: 0 });
        if (streamA.length > 0) parts.push({ fr: streamA[t % streamA.length], layer: 0 });
        if (streamB.length > 0) parts.push({ fr: streamB[t % streamB.length], layer: 1 });
        frameGroups.push(parts);
      }
    } else {
      // Play runs sequentially (keeping any single-frame ground ring under all frames if paired with an anim run)
      const seqFrames = animRuns.length > 0 ? animRuns.flat() : runs.flat();
      for (const fr of seqFrames) {
        const parts: Array<{ fr: DpackFrame; layer: number }> = [];
        if (animRuns.length > 0 && staticAnchors.length === 1) {
          parts.push({ fr: staticAnchors[0][0], layer: 0 });
        }
        parts.push({ fr, layer: fr.bpp === 3 ? 1 : 0 });
        frameGroups.push(parts);
      }
    }
  }

  const repeat = frameGroups.length >= 24 ? 1 : frameGroups.length >= 12 ? 2 : 3;
  const framesOut = frameGroups.map((parts, idx) => ({
    index: idx,
    repeat,
    parts: parts.map((p) => makePart(p.fr, p.layer)),
  }));

  const hasLighten = nonEmpty.some((f) => f.bpp === 3);
  const out: SynthesizedPopupEffect = {
    json: {
      name,
      script: `effect/popup/${name}`,
      canvas: [maxCw, maxCh],
      layer: hasLighten ? 1 : 0,
      frame_count: framesOut.length * repeat,
      sheet: 'sheet.png',
      images,
      frames: framesOut,
    },
    sheetPng: packed.png,
  };

  if (popupEffectCache.size >= 140) {
    const first = popupEffectCache.keys().next().value;
    if (first) popupEffectCache.delete(first);
  }
  popupEffectCache.set(name, out);
  return out;
}

