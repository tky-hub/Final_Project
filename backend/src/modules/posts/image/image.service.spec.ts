import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { ImageService } from './image.service';
import { PrismaService } from '../../../prisma/prisma.service';
import { AppException } from '../../../common/exceptions/app-exception';

// @aws-sdk/client-s3 の S3Client をモック化する。
// 実際にAWSへリクエストを送らず、send()メソッドの戻り値だけを制御する
const mockSend = jest.fn();
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({
    send: mockSend,
  })),
  PutObjectCommand: jest.fn().mockImplementation((input: unknown) => input),
  DeleteObjectCommand: jest.fn().mockImplementation((input: unknown) => input),
}));

describe('ImageService', () => {
  let service: ImageService;
  let prisma: {
    post: { findUnique: jest.Mock; update: jest.Mock };
  };
  let configValues: Record<string, string>;

  beforeEach(async () => {
    jest.clearAllMocks();

    prisma = {
      post: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };

    configValues = {
      AWS_REGION: 'ap-northeast-1',
      AWS_S3_BUCKET_NAME: 'test-bucket',
      AWS_ACCESS_KEY_ID: 'dummy-key',
      AWS_SECRET_ACCESS_KEY: 'dummy-secret',
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ImageService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) => configValues[key],
          },
        },
      ],
    }).compile();

    service = module.get<ImageService>(ImageService);
  });

  // 1x1ピクセルの最小限の有効なPNG画像（sharpが実際に処理できるダミーデータ）
  const MINIMAL_PNG_BASE64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  const createMockFile = (): Express.Multer.File =>
    ({
      buffer: Buffer.from(MINIMAL_PNG_BASE64, 'base64'),
      mimetype: 'image/png',
      originalname: 'test.png',
    }) as Express.Multer.File;

  //   const createMockFile = (): Express.Multer.File =>
  //     ({
  //       buffer: Buffer.from('fake-image-data'),
  //       mimetype: 'image/jpeg',
  //       originalname: 'test.jpg',
  //     }) as Express.Multer.File;

  it('投稿が存在する場合、S3へアップロードしてphotoUrlを返す', async () => {
    prisma.post.findUnique.mockResolvedValue({ id: 'post-1', deletedAt: null });
    mockSend.mockResolvedValue({});
    prisma.post.update.mockResolvedValue({});

    const result = await service.uploadImage('post-1', createMockFile());

    expect(result).toContain('test-bucket.s3.ap-northeast-1.amazonaws.com');
    expect(prisma.post.update).toHaveBeenCalledWith({
      where: { id: 'post-1' },
      data: { photoUrl: result },
    });
  });

  it('投稿が存在しない場合、404を投げる', async () => {
    prisma.post.findUnique.mockResolvedValue(null);

    await expect(service.uploadImage('not-exist', createMockFile())).rejects.toThrow(AppException);
  });

  it('削除済みの投稿の場合、404を投げる', async () => {
    prisma.post.findUnique.mockResolvedValue({ id: 'post-1', deletedAt: new Date() });

    await expect(service.uploadImage('post-1', createMockFile())).rejects.toThrow(AppException);
  });

  it('S3へのアップロードに失敗した場合、500エラーを投げる', async () => {
    prisma.post.findUnique.mockResolvedValue({ id: 'post-1', deletedAt: null });
    mockSend.mockRejectedValue(new Error('S3 upload failed'));

    await expect(service.uploadImage('post-1', createMockFile())).rejects.toThrow(AppException);
  });

  it('DB更新に失敗した場合、S3のオブジェクトを削除してロールバックする', async () => {
    prisma.post.findUnique.mockResolvedValue({ id: 'post-1', deletedAt: null });
    mockSend
      .mockResolvedValueOnce({}) // 1回目の呼び出し(PutObjectCommand)は成功
      .mockResolvedValueOnce({}); // 2回目の呼び出し(DeleteObjectCommand)は成功
    prisma.post.update.mockRejectedValue(new Error('DB update failed'));

    await expect(service.uploadImage('post-1', createMockFile())).rejects.toThrow(AppException);

    // PutObjectCommand(アップロード)とDeleteObjectCommand(削除)、
    // 合わせて2回 s3Client.send() が呼ばれているはず
    expect(mockSend).toHaveBeenCalledTimes(2);
  });
});
