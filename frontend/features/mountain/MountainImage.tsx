'use client';

import { useState } from 'react';

export const MOUNTAIN_PLACEHOLDER_SRC = '/images/mountain-placeholder.png';

export function resolveMountainImageSrc(photoUrl: string | null | undefined): string {
  return photoUrl?.trim() || MOUNTAIN_PLACEHOLDER_SRC;
}

type MountainImageProps = {
  mountainName: string;
  photoUrl: string | null | undefined;
  className?: string;
};

export function MountainImage({ mountainName, photoUrl, className = '' }: MountainImageProps) {
  const resolvedSrc = resolveMountainImageSrc(photoUrl);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = failedSrc === resolvedSrc ? MOUNTAIN_PLACEHOLDER_SRC : resolvedSrc;

  return (
    // 投稿画像はバックエンドの公開URLも取り得るため、Next.jsの外部画像設定に依存させない。
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={`${mountainName}の写真`}
      className={`h-full w-full object-cover ${className}`}
      onError={() => {
        if (src !== MOUNTAIN_PLACEHOLDER_SRC) setFailedSrc(resolvedSrc);
      }}
    />
  );
}
