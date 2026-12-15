import React, { useEffect, useRef, useState } from 'react';
import { getMapTitleBanner } from '../shared/mapTitleBanner';
import type { MapId } from '../shared/types';

interface MapTitleBannerProps {
  mapId: MapId;
  onDone?: () => void;
}

const BANNER_DURATION_MS = 3550;

export const MapTitleBanner: React.FC<MapTitleBannerProps> = ({ mapId, onDone }) => {
  const info = getMapTitleBanner(mapId);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [ready, setReady] = useState(() => !info.imageUrl);

  // If image was already cached in browser, mark ready immediately on mount
  useEffect(() => {
    if (!info.imageUrl) {
      setReady(true);
      return;
    }
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setReady(true);
      return;
    }
    // Safety fallback if network is slow so banner still plays gracefully
    const fallbackTimer = window.setTimeout(() => {
      setReady(true);
    }, 1500);
    return () => window.clearTimeout(fallbackTimer);
  }, [info.imageUrl, mapId]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      onDone?.();
    }, BANNER_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [ready, onDone]);

  const showImage = Boolean(info.imageUrl && !imgFailed);
  const metaParts: string[] = [];
  if (showImage && info.subLabel) metaParts.push(info.subLabel);
  if (info.recommendedLevel && info.recommendedLevel !== 'Field') {
    metaParts.push(info.recommendedLevel);
  }
  const metaText = metaParts.join(' • ');

  return (
    <div
      data-testid="map-title-banner"
      data-map-id={mapId}
      data-ready={ready ? 'true' : 'false'}
      aria-live="polite"
      className="fixed inset-x-0 top-[11%] sm:top-[13%] z-30 pointer-events-none flex flex-col items-center justify-center px-4 select-none"
    >
      <div
        className={`${ready ? 'map-title-banner-anim' : 'opacity-0'} flex flex-col items-center`}
      >
        {showImage && info.imageUrl ? (
          <img
            ref={imgRef}
            src={info.imageUrl}
            alt={info.mapName}
            draggable={false}
            fetchPriority="high"
            decoding="sync"
            onLoad={() => setReady(true)}
            onError={() => {
              setImgFailed(true);
              setReady(true);
            }}
            className="max-w-[64vw] sm:max-w-[340px] md:max-w-[400px] max-h-[25vh] sm:max-h-[220px] w-auto h-auto object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.88)]"
          />
        ) : (
          <div className="relative px-7 py-3.5 rounded-xl bg-gradient-to-b from-[#17130e]/92 via-[#111522]/90 to-[#0d1018]/92 border border-amber-400/55 shadow-[0_10px_32px_rgba(0,0,0,0.82)] text-center">
            <div className="w-24 h-[1px] mx-auto mb-2 bg-gradient-to-r from-transparent via-amber-400/80 to-transparent" />
            <div className="font-display text-lg sm:text-2xl font-bold tracking-wide text-amber-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
              {info.mapName}
            </div>
            <div className="w-24 h-[1px] mx-auto mt-2 bg-gradient-to-r from-transparent via-amber-400/80 to-transparent" />
          </div>
        )}

        {metaText && (
          <div className="mt-1 px-3 py-0.5 rounded-full bg-black/60 border border-amber-300/35 text-[11px] sm:text-xs font-semibold tracking-wide text-amber-100/95 shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            {metaText}
          </div>
        )}
      </div>
    </div>
  );
};
