// frontend/features/home/MainMap.tsx
'use client';

import { useHomeFilter } from '@/features/home/HomeFilterProvider';
import { fetchMapPins } from '@/lib/api/map-pins';
import { authClient } from '@/lib/auth-client';
import { latLngToXY } from '@/lib/geo/lat-lng-to-xy';
import type { MapPin } from '@/types/map-pin';
import type { SacredPlace } from '@/types/sacred-place';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

const MIN_SCALE = 1;
const MAX_SCALE = 5;

// ほぼ同じ位置とみなす距離のしきい値（% 単位）
const POSITION_EPSILON = 0.3;

type MainMapProps = {
  onPinClick: (pin: MapPin | SacredPlace) => void;
};

export function MainMap({ onPinClick }: MainMapProps) {
  const { appliedKeyword, selectedCategoryId, places, highlightedPlaceIds } = useHomeFilter();
  const { data: session } = authClient.useSession();
  const [mapPins, setMapPins] = useState<MapPin[]>([]);
  const [pinErrorMessage, setPinErrorMessage] = useState<string | null>(null);
  const [isLoadingPins, setIsLoadingPins] = useState(true);

  const isFiltering = appliedKeyword !== '' || selectedCategoryId !== null;

  const loadPins = async () => {
    setIsLoadingPins(true);
    setPinErrorMessage(null);
    try {
      setMapPins(await fetchMapPins());
    } catch {
      setMapPins([]);
      setPinErrorMessage('ピン情報の取得に失敗しました。時間をおいて再度お試しください。');
    } finally {
      setIsLoadingPins(false);
    }
  };

  useEffect(() => {
    let active = true;

    fetchMapPins()
      .then((result) => {
        if (!active) return;
        setMapPins(result);
      })
      .catch(() => {
        if (!active) return;
        setMapPins([]);
        setPinErrorMessage('ピン情報の取得に失敗しました。時間をおいて再度お試しください。');
      })
      .finally(() => {
        if (active) setIsLoadingPins(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const isHighlightingRecommendations = highlightedPlaceIds.length > 0;
  const highlightedPlaceIdSet = new Set(highlightedPlaceIds);
  const displayedPins: (MapPin | SacredPlace)[] = isHighlightingRecommendations
    ? mapPins
    : isFiltering
      ? places
      : mapPins;

  // クリックされたピンを最前面に表示するためのID
  const [activePinId, setActivePinId] = useState<string | null>(null);

  // 地図上の描画位置(ピクセルY)が下にあるピンほど後に描画し、重なった際に手前に表示されるようにする。
  // ほぼ同じ位置にピンが重なっている場合は、isSeed:true のピンを優先して最前面(クリック対象)にする。
  // 直近クリックされたピン(activePinId)があれば、それを最優先で最前面にする。
  const sortedPins = [...displayedPins]
    .map((pin) => ({ pin, ...latLngToXY(pin.lat, pin.lng) }))
    .sort((a, b) => {
      if (a.pin.id === activePinId) return 1;
      if (b.pin.id === activePinId) return -1;

      const isOverlapping =
        Math.abs(a.x - b.x) < POSITION_EPSILON && Math.abs(a.y - b.y) < POSITION_EPSILON;

      if (isOverlapping && a.pin.isSeed !== b.pin.isSeed) {
        return a.pin.isSeed ? 1 : -1;
      }

      return a.y - b.y;
    })
    .map(({ pin }) => pin);

  // ---- ズーム・パン用の状態管理 ----
  const viewportRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState({ scale: 1, x: 0, y: 0 });
  const dragState = useRef<{
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const pinchState = useRef<{ startDistance: number; startScale: number } | null>(null);
  const didDrag = useRef(false);

  const clampTransform = (scale: number, x: number, y: number) => {
    const clampedScale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
    const viewport = viewportRef.current;
    if (!viewport) return { scale: clampedScale, x, y };

    const { width, height } = viewport.getBoundingClientRect();
    const maxOffsetX = (width * (clampedScale - 1)) / 2;
    const maxOffsetY = (height * (clampedScale - 1)) / 2;

    return {
      scale: clampedScale,
      x: Math.min(maxOffsetX, Math.max(-maxOffsetX, x)),
      y: Math.min(maxOffsetY, Math.max(-maxOffsetY, y)),
    };
  };

  // ページ全体のスクロールに巻き込まれないよう、{ passive: false } を指定した
  // ネイティブのイベントリスナーとして登録する
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleWheelNative = (e: WheelEvent) => {
      e.preventDefault();
      const delta = -e.deltaY * 0.0015;
      setTransform((prev) => clampTransform(prev.scale + prev.scale * delta, prev.x, prev.y));
    };

    viewport.addEventListener('wheel', handleWheelNative, { passive: false });
    return () => {
      viewport.removeEventListener('wheel', handleWheelNative);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    didDrag.current = false;
    dragState.current = {
      startX: e.clientX,
      startY: e.clientY,
      originX: transform.x,
      originY: transform.y,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragState.current) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didDrag.current = true;
    }
    setTransform((prev) =>
      clampTransform(prev.scale, dragState.current!.originX + dx, dragState.current!.originY + dy),
    );
  };

  const handlePointerUp = () => {
    dragState.current = null;
  };

  const getTouchDistance = (touches: React.TouchList) => {
    const [a, b] = [touches[0], touches[1]];
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchState.current = {
        startDistance: getTouchDistance(e.touches),
        startScale: transform.scale,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchState.current) {
      e.preventDefault();
      const distance = getTouchDistance(e.touches);
      const ratio = distance / pinchState.current.startDistance;
      setTransform((prev) =>
        clampTransform(pinchState.current!.startScale * ratio, prev.x, prev.y),
      );
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      pinchState.current = null;
    }
  };

  const handlePinButtonClick = (pin: MapPin | SacredPlace) => {
    if (didDrag.current) return;
    setActivePinId(pin.id);
    onPinClick(pin);
  };

  return (
    <div id="main-map" className="mx-auto w-full max-w-2xl" tabIndex={-1}>
      {isHighlightingRecommendations && (
        <p role="status" className="text-secondary mb-2 text-center text-sm font-bold">
          AI推薦に関連する聖地ピンを強調しています
        </p>
      )}
      <div
        ref={viewportRef}
        className="relative touch-none overflow-hidden rounded-xl select-none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <div
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            transformOrigin: 'center center',
          }}
          className="relative transition-transform duration-75 ease-out"
        >
          <Image
            src="/images/map.png"
            alt="日本地図"
            width={1408}
            height={768}
            className="h-auto w-full"
            draggable={false}
          />
          {sortedPins.map((pin) => {
            const { x, y } = latLngToXY(pin.lat, pin.lng);
            const isOwnPost = !!session && pin.authorId === session.user.id;
            const pinImageSrc = isOwnPost ? '/images/pin02.png' : '/images/pin01.png';
            const isHighlighted =
              highlightedPlaceIdSet.has(pin.id) ||
              ('siteIds' in pin && pin.siteIds.some((siteId) => highlightedPlaceIdSet.has(siteId)));

            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => handlePinButtonClick(pin)}
                onMouseEnter={() => setActivePinId(pin.id)}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-full rounded-full transition-all ${
                  isHighlighted
                    ? 'bg-accent/55 z-20 scale-150 p-1 ring-2 ring-white'
                    : isHighlightingRecommendations
                      ? 'opacity-25'
                      : ''
                }`}
                aria-label={pin.name}
                aria-current={isHighlighted ? 'true' : undefined}
              >
                <Image
                  src={pinImageSrc}
                  alt=""
                  width={32}
                  height={40}
                  className="h-8 w-5"
                  draggable={false}
                />
              </button>
            );
          })}
        </div>
      </div>

      {isLoadingPins && !isFiltering && (
        <p role="status" className="text-txt-main/70 mt-3 text-center text-sm">
          ピン情報を読み込んでいます…
        </p>
      )}
      {pinErrorMessage && !isFiltering && (
        <div
          role="alert"
          className="border-momiji/50 bg-momiji/10 mt-3 rounded-2xl border p-4 text-center"
        >
          <p className="text-txt-main/80 text-sm">{pinErrorMessage}</p>
          <button
            type="button"
            onClick={() => void loadPins()}
            disabled={isLoadingPins}
            className="bg-momiji text-txt-main mt-3 min-h-11 rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50"
          >
            {isLoadingPins ? '再読み込み中…' : 'もう一度試す'}
          </button>
        </div>
      )}
    </div>
  );
}
