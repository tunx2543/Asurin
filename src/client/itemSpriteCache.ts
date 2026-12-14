import {
  resolveItemSpriteRect,
  resolveSkillSpriteRect,
  toProxiedMapBigUrl,
  toProxiedNpcUrl,
} from '../shared/asuraAssetsCatalog';

const itemSheets = new Map<number, HTMLImageElement>();
let buffSheet: HTMLImageElement | null = null;
const npcImages = new Map<string, HTMLImageElement>();
const mapImages = new Map<string, HTMLImageElement>();
const shadowImages = new Map<'player' | 'medium', HTMLImageElement>();

export function getItemAtlasImage(atlasIdx = 0): HTMLImageElement {
  const existing = itemSheets.get(atlasIdx);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = `/api/asura-dress/item-sheet/small_${atlasIdx}.png`;
  itemSheets.set(atlasIdx, img);
  return img;
}

export function getBuffAtlasImage(): HTMLImageElement {
  if (buffSheet) return buffSheet;
  const img = new Image();
  img.decoding = 'async';
  img.src = '/api/asura-dress/buff-sheet/buff_0.png';
  buffSheet = img;
  return img;
}

export function getShadowSpriteImage(kind: 'player' | 'medium'): HTMLImageElement {
  const existing = shadowImages.get(kind);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = `/api/asura-dress/shadow/${kind}.png`;
  shadowImages.set(kind, img);
  return img;
}

export function getNpcSpriteImage(url?: string): HTMLImageElement | null {
  const proxied = toProxiedNpcUrl(url);
  if (!proxied) return null;
  const existing = npcImages.get(proxied);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = proxied;
  npcImages.set(proxied, img);
  return img;
}

export function getMapBigSpriteImage(mapId: string): HTMLImageElement {
  const existing = mapImages.get(mapId);
  if (existing) return existing;
  const img = new Image();
  img.decoding = 'async';
  img.src = toProxiedMapBigUrl(mapId);
  mapImages.set(mapId, img);
  return img;
}

export function drawAsuraItemOnCanvas(
  ctx: CanvasRenderingContext2D,
  itemId: string | number | null | undefined,
  wikiId: number | null | undefined,
  centerX: number,
  centerY: number,
  boxSize = 28,
): boolean {
  const rect = resolveItemSpriteRect(itemId, wikiId);
  if (!rect) return false;
  const [atlasIdx, x, y, w, h, ox, oy] = rect;
  const sheet = getItemAtlasImage(atlasIdx);
  if (!sheet.complete || sheet.naturalWidth === 0) return false;

  const scale = boxSize / 32;
  const left = centerX - boxSize / 2 + ox * scale;
  const top = centerY - boxSize / 2 + oy * scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, x, y, w, h, left, top, w * scale, h * scale);
  ctx.restore();
  return true;
}

export function drawAsuraSkillOnCanvas(
  ctx: CanvasRenderingContext2D,
  skillId: string,
  centerX: number,
  centerY: number,
  size = 28,
): boolean {
  const rect = resolveSkillSpriteRect(skillId);
  if (!rect) return false;
  const [x, y, w, h] = rect;
  const sheet = getBuffAtlasImage();
  if (!sheet.complete || sheet.naturalWidth === 0) return false;

  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sheet, x, y, w, h, centerX - size / 2, centerY - size / 2, size, size);
  ctx.restore();
  return true;
}
