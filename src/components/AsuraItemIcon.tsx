import React from 'react';
import { Package } from 'lucide-react';
import { resolveItemSpriteRect, resolveSkillSpriteRect } from '../shared/asuraAssetsCatalog';

interface AsuraItemIconProps {
  itemId?: string | number | null;
  wikiId?: number | null;
  size?: number;
  className?: string;
  alt?: string;
  colorHint?: string;
}

export const AsuraItemIcon: React.FC<AsuraItemIconProps> = ({
  itemId,
  wikiId,
  size = 32,
  className = '',
  alt,
  colorHint,
}) => {
  const rect = resolveItemSpriteRect(itemId, wikiId);
  if (!rect) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded border border-white/15 bg-slate-900/75 shrink-0 ${className}`}
        style={{ width: size, height: size, color: colorHint ?? '#94a3b8' }}
        title={alt}
      >
        <Package style={{ width: Math.round(size * 0.56), height: Math.round(size * 0.56) }} />
      </span>
    );
  }

  const [atlasIdx, x, y, w, h, ox, oy] = rect;
  const scale = size / 32;

  return (
    <span
      className={`relative inline-block shrink-0 overflow-hidden select-none ${className}`}
      style={{ width: size, height: size }}
      role={alt ? 'img' : undefined}
      aria-label={alt}
      title={alt}
    >
      <span
        className="block absolute"
        style={{
          width: w,
          height: h,
          left: ox * scale,
          top: oy * scale,
          backgroundImage: `url(/api/asura-dress/item-sheet/small_${atlasIdx}.png)`,
          backgroundPosition: `-${x}px -${y}px`,
          backgroundRepeat: 'no-repeat',
          transform: scale !== 1 ? `scale(${scale})` : undefined,
          transformOrigin: 'top left',
          imageRendering: 'pixelated',
        }}
      />
    </span>
  );
};

interface AsuraSkillIconProps {
  skillId?: string | null;
  size?: number;
  className?: string;
  alt?: string;
}

export const AsuraSkillIcon: React.FC<AsuraSkillIconProps> = ({
  skillId,
  size = 32,
  className = '',
  alt,
}) => {
  const rect = resolveSkillSpriteRect(skillId);
  if (!rect) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded bg-slate-800 shrink-0 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  const [x, y, w, h] = rect;
  const scale = size / Math.max(w, h, 32);
  const scaledW = Math.round(w * scale);
  const scaledH = Math.round(h * scale);

  return (
    <span
      className={`relative inline-flex items-center justify-center shrink-0 overflow-hidden select-none ${className}`}
      style={{ width: size, height: size }}
      role={alt ? 'img' : undefined}
      aria-label={alt}
      title={alt}
    >
      <span className="relative block shrink-0" style={{ width: scaledW, height: scaledH }}>
        <span
          className="block"
          style={{
            width: w,
            height: h,
            backgroundImage: 'url(/api/asura-dress/buff-sheet/buff_0.png)',
            backgroundPosition: `-${x}px -${y}px`,
            backgroundRepeat: 'no-repeat',
            transform: scale !== 1 ? `scale(${scale})` : undefined,
            transformOrigin: 'top left',
            imageRendering: 'pixelated',
          }}
        />
      </span>
    </span>
  );
};
