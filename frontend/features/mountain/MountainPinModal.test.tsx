import { MOUNTAIN_PLACEHOLDER_SRC } from '@/features/mountain/MountainImage';
import { MountainPinModal } from '@/features/mountain/MountainPinModal';
import type { MapPin } from '@/types/map-pin';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const basePin: Extract<MapPin, { kind: 'mountain' }> = {
  id: 'mountain-fuji',
  kind: 'mountain',
  mountainId: 'mountain-fuji',
  name: '富士山',
  prefecture: '山梨県 静岡県',
  elevation: 3776,
  lat: 35.360738,
  lng: 138.727373,
  siteId: null,
  siteIds: [],
  thumbnailUrl: null,
  isSeed: true,
  authorId: null,
};

describe('MountainPinModal', () => {
  it('投稿画像がない富士山にも共通画像を表示する', () => {
    render(<MountainPinModal pin={basePin} onClose={vi.fn()} />);

    expect(screen.getByRole('img', { name: '富士山の写真' })).toHaveAttribute(
      'src',
      MOUNTAIN_PLACEHOLDER_SRC,
    );
  });

  it('投稿画像がある山では投稿画像を表示する', () => {
    render(
      <MountainPinModal
        pin={{ ...basePin, name: '高尾山', thumbnailUrl: '/uploads/takao.jpg' }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('img', { name: '高尾山の写真' })).toHaveAttribute(
      'src',
      '/uploads/takao.jpg',
    );
  });
});
