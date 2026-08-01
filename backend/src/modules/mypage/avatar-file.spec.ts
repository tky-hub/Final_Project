import { createAvatarObjectKey, AVATAR_MAX_BYTES, UploadedAvatarFile } from './avatar-file';

function createFile(buffer: Buffer, mimetype: string): UploadedAvatarFile {
  return {
    mimetype,
    size: buffer.length,
    buffer,
  };
}

describe('createAvatarObjectKey', () => {
  it.each([
    [Buffer.from([0xff, 0xd8, 0xff, 0x00]), 'image/jpeg', 'jpg'],
    [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), 'image/png', 'png'],
    [Buffer.from('RIFFxxxxWEBP'), 'image/webp', 'webp'],
  ])('%sを安全な%sキーへ変換する', (buffer, mime, extension) => {
    const key = createAvatarObjectKey(createFile(buffer, mime));

    expect(key).toMatch(
      new RegExp(
        `^avatars/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.${extension}$`,
      ),
    );
  });

  it('MIMEタイプと実ファイル形式が異なる場合は拒否する', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    expect(() => createAvatarObjectKey(createFile(png, 'image/jpeg'))).toThrow(
      'MIMEタイプと実ファイル形式が一致しません',
    );
  });

  it('未対応形式を拒否する', () => {
    expect(() =>
      createAvatarObjectKey(createFile(Buffer.from('not-an-image'), 'image/jpeg')),
    ).toThrow('JPEG、PNG、WebP形式');
  });

  it('5MBを超える画像を拒否する', () => {
    const buffer = Buffer.alloc(AVATAR_MAX_BYTES + 1);
    buffer.set([0xff, 0xd8, 0xff]);

    expect(() => createAvatarObjectKey(createFile(buffer, 'image/jpeg'))).toThrow('5MB以下');
  });
});
