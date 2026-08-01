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

// TODO: 動作確認用の仮ピン。/api/map/pins 実装完了後に削除する
const DEV_MOCK_PINS: MapPin[] = [
  {
    id: 'dev-mock-tokyo',
    name: '確認用ピン（東京駅）',
    prefecture: '東京都',
    lat: 35.6812,
    lng: 139.7671,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-onamiike',
    name: '確認用ピン（大浪池）',
    prefecture: '鹿児島県',
    lat: 31.922443,
    lng: 130.850268,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-akiyoshidai',
    name: '確認用ピン（秋吉台）',
    prefecture: '山口県',
    lat: 34.2431847,
    lng: 131.222805,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-shirayama',
    name: '確認用ピン（白山国立公園）',
    prefecture: '石川県',
    lat: 36.1188556,
    lng: 136.5301991,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-hirosakijyo',
    name: '確認用ピン（弘前城）',
    prefecture: '青森県',
    lat: 40.5928972,
    lng: 140.3591334,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-iwahashi',
    name: '確認用ピン（岩橋山）',
    prefecture: '奈良県',
    lat: 34.4933169,
    lng: 135.6792662,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-daisetsuzan',
    name: '確認用ピン（大雪山公園）',
    prefecture: '北海道',
    lat: 43.5083823,
    lng: 142.9843628,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-fuji',
    name: '確認用ピン（富士山）',
    prefecture: '静岡県',
    lat: 35.360688,
    lng: 138.6862494,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-tsukuba',
    name: '確認用ピン（筑波山）',
    prefecture: '茨城県',
    lat: 36.2265199,
    lng: 140.1005288,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-takao',
    name: '確認用ピン（高尾山）',
    prefecture: '東京都',
    lat: 35.6254121,
    lng: 139.2437385,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-ibuki',
    name: '確認用ピン（伊吹山）',
    prefecture: '滋賀県',
    lat: 35.4179013,
    lng: 136.4065165,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
  {
    id: 'dev-mock-yashima',
    name: '確認用ピン（屋島）',
    prefecture: '香川県',
    lat: 34.2660116,
    lng: 133.8424587,
    thumbnailUrl: null,
    isSeed: true,
    authorId: null,
  },
];

const MIN_SCALE = 1;
const MAX_SCALE = 5;

// ほぼ同じ位置とみなす距離のしきい値（% 単位）
const POSITION_EPSILON = 0.3;

type MainMapProps = {
  onPinClick: (pin: MapPin | SacredPlace) => void;
};

export function MainMap({ onPinClick }: MainMapProps) {
  const { keyword, selectedCategoryId, places } = useHomeFilter();
  const { data: session } = authClient.useSession();
  const [mapPins, setMapPins] = useState<MapPin[]>([]);
  const [pinErrorMessage, setPinErrorMessage] = useState<string | null>(null);

  const isFiltering = keyword !== '' || selectedCategoryId !== null;

  useEffect(() => {
    let ignore = false;

    fetchMapPins()
      .then((result) => {
        if (ignore) return;
        setMapPins(result);
      })
      .catch(() => {
        if (ignore) return;
        setMapPins(DEV_MOCK_PINS);
        setPinErrorMessage('ピン情報の取得に失敗しました（開発用の仮ピンを表示中）');
      });

    return () => {
      ignore = true;
    };
  }, []);

  const displayedPins: (MapPin | SacredPlace)[] = isFiltering ? places : mapPins;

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
    <div className="mx-auto w-full max-w-2xl">
      <div
        ref={viewportRef}
        className="relative touch-none overflow-hidden select-none"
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

            return (
              <button
                key={pin.id}
                type="button"
                onClick={() => handlePinButtonClick(pin)}
                onMouseEnter={() => setActivePinId(pin.id)}
                style={{ left: `${x}%`, top: `${y}%` }}
                className="absolute -translate-x-1/2 -translate-y-full"
                aria-label={pin.name}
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

      {pinErrorMessage && !isFiltering && (
        <p className="text-txt-main/80 mt-2 text-center text-sm">{pinErrorMessage}</p>
      )}
    </div>
  );
}
