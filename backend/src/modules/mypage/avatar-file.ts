import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

const MIME_BY_EXTENSION = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
} as const;

type AvatarExtension = keyof typeof MIME_BY_EXTENSION;

export interface UploadedAvatarFile {
  buffer: Buffer;
  size: number;
  mimetype: string;
}

function detectExtension(buffer: Buffer): AvatarExtension | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'jpg';
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return 'png';
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }

  return null;
}

export function createAvatarObjectKey(file: UploadedAvatarFile): string {
  if (!file.buffer || file.size === 0) {
    throw new BadRequestException('アバター画像を選択してください');
  }

  if (file.size > AVATAR_MAX_BYTES) {
    throw new BadRequestException('アバター画像は5MB以下にしてください');
  }

  const extension = detectExtension(file.buffer);
  if (!extension) {
    throw new BadRequestException('JPEG、PNG、WebP形式の画像を選択してください');
  }

  if (file.mimetype !== MIME_BY_EXTENSION[extension]) {
    throw new BadRequestException('画像のMIMEタイプと実ファイル形式が一致しません');
  }

  return `avatars/${randomUUID()}.${extension}`;
}
