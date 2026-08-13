import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { ImageService } from './image.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AppException } from '../../../common/exceptions/app-exception';

describe('ImageService', () => {
  let service: ImageService;
  let storageRoot: string;
  let prisma: {
    post: { findUnique: jest.Mock; update: jest.Mock };
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    storageRoot = await mkdtemp(join(tmpdir(), 'meguri-post-images-'));
    prisma = {
      post: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    const configValues: Record<string, string> = {
      POST_IMAGE_STORAGE_DIR: storageRoot,
      POST_IMAGE_PUBLIC_BASE_URL: 'http://localhost:3001/uploads',
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ImageService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: { get: (key: string) => configValues[key] },
        },
      ],
    }).compile();

    service = module.get<ImageService>(ImageService);
  });

  afterEach(async () => {
    await rm(storageRoot, { recursive: true, force: true });
  });

  const MINIMAL_PNG_BASE64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  const createMockFile = (): Express.Multer.File =>
    ({
      buffer: Buffer.from(MINIMAL_PNG_BASE64, 'base64'),
      mimetype: 'image/png',
      originalname: 'test.png',
    }) as Express.Multer.File;

  const filePathFromUrl = (url: string): string => {
    const key = new URL(url).pathname.replace(/^\/uploads\//, '');
    return join(storageRoot, ...key.split('/'));
  };

  it('投稿が存在する場合、ローカルへJPEG保存してphotoUrlを更新する', async () => {
    prisma.post.findUnique.mockResolvedValue({ id: 'post-1', deletedAt: null });
    prisma.post.update.mockResolvedValue({});

    const result = await service.uploadImage('post-1', createMockFile());

    expect(result).toMatch(/^http:\/\/localhost:3001\/uploads\/posts\/post-1\/.+\.jpg$/);
    expect(prisma.post.update).toHaveBeenCalledWith({
      where: { id: 'post-1' },
      data: { photoUrl: result },
    });
    const metadata = await sharp(await readFile(filePathFromUrl(result))).metadata();
    expect(metadata.format).toBe('jpeg');
    expect(metadata.exif).toBeUndefined();
  });

  it('投稿が存在しない場合、404を投げる', async () => {
    prisma.post.findUnique.mockResolvedValue(null);

    await expect(service.uploadImage('not-exist', createMockFile())).rejects.toThrow(AppException);
  });

  it('削除済みの投稿の場合、404を投げる', async () => {
    prisma.post.findUnique.mockResolvedValue({ id: 'post-1', deletedAt: new Date() });

    await expect(service.uploadImage('post-1', createMockFile())).rejects.toThrow(AppException);
  });

  it('投稿作成前の画像をEXIF除去済みJPEGとしてpendingへ保存する', async () => {
    const result = await service.uploadPendingImage(createMockFile());

    expect(result).toMatch(/^http:\/\/localhost:3001\/uploads\/posts\/pending\/.+\.jpg$/);
    const metadata = await sharp(await readFile(filePathFromUrl(result))).metadata();
    expect(metadata.format).toBe('jpeg');
    expect(metadata.exif).toBeUndefined();
    expect(prisma.post.findUnique).not.toHaveBeenCalled();
    expect(prisma.post.update).not.toHaveBeenCalled();
  });

  it('画像として処理できないファイルは400にする', async () => {
    const invalidFile = {
      ...createMockFile(),
      buffer: Buffer.from('not-an-image'),
    } as Express.Multer.File;

    await expect(service.uploadPendingImage(invalidFile)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
      status: 400,
    });
  });

  it('DB更新に失敗した場合、保存済み画像を削除する', async () => {
    prisma.post.findUnique.mockResolvedValue({ id: 'post-1', deletedAt: null });
    let savedUrl = '';
    prisma.post.update.mockImplementation((input: { data: { photoUrl: string } }) => {
      savedUrl = input.data.photoUrl;
      return Promise.reject(new Error('DB update failed'));
    });

    await expect(service.uploadImage('post-1', createMockFile())).rejects.toBeInstanceOf(
      AppException,
    );

    expect(savedUrl).not.toBe('');
    await expect(stat(filePathFromUrl(savedUrl))).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
