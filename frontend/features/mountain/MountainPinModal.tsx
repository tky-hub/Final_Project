'use client';

import { MountainImage } from '@/features/mountain/MountainImage';
import type { MapPin } from '@/types/map-pin';
import Link from 'next/link';

type MountainPinModalProps = {
  pin: Extract<MapPin, { kind: 'mountain' }> | null;
  onClose: () => void;
};

export function MountainPinModal({ pin, onClose }: MountainPinModalProps) {
  if (!pin) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="山情報"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-gray-light relative w-full max-w-md rounded-2xl p-5 shadow-lg sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          aria-label="閉じる"
          onClick={onClose}
          className="text-txt-main/70 hover:text-txt-main absolute top-4 right-4 min-h-11 min-w-11 text-2xl"
        >
          ×
        </button>

        <div className="bg-gray-light mb-4 aspect-video w-full overflow-hidden rounded-xl">
          <MountainImage mountainName={pin.name} photoUrl={pin.thumbnailUrl} />
        </div>
        <p className="text-txt-main/60 pr-12 text-sm">{pin.prefecture}</p>
        <h2 className="font-zen-antique-soft mt-1 pr-12 text-xl font-bold">{pin.name}</h2>
        <p className="mt-3 text-sm">標高 {pin.elevation.toLocaleString('ja-JP')}m</p>

        {pin.siteId ? (
          <Link
            href={`/sacred-places/${pin.siteId}`}
            className="bg-secondary text-txt-sub mt-5 block min-h-11 rounded-full px-5 py-3 text-center text-sm font-bold"
          >
            関連する聖地を見る
          </Link>
        ) : (
          <p className="text-txt-main/70 mt-5 rounded-xl bg-white p-3 text-sm">
            この山の聖地情報は準備中です。
          </p>
        )}
      </div>
    </div>
  );
}
