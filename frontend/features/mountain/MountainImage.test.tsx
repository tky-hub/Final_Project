import {
  MOUNTAIN_PLACEHOLDER_SRC,
  MountainImage,
  resolveMountainImageSrc,
} from '@/features/mountain/MountainImage';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('MountainImage', () => {
  it.each([null, undefined, '', '   '])('画像URLが%pの場合は共通画像を使う', (photoUrl) => {
    expect(resolveMountainImageSrc(photoUrl)).toBe(MOUNTAIN_PLACEHOLDER_SRC);
  });

  it('投稿画像がある場合は投稿画像を優先する', () => {
    render(<MountainImage mountainName="高尾山" photoUrl="/uploads/takao.jpg" />);

    expect(screen.getByRole('img', { name: '高尾山の写真' })).toHaveAttribute(
      'src',
      '/uploads/takao.jpg',
    );
  });

  it('投稿画像の読み込みに失敗した場合は共通画像へ切り替える', () => {
    render(<MountainImage mountainName="富士山" photoUrl="/uploads/missing.jpg" />);
    const image = screen.getByRole('img', { name: '富士山の写真' });

    fireEvent.error(image);

    expect(image).toHaveAttribute('src', MOUNTAIN_PLACEHOLDER_SRC);
  });
});
