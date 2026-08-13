import { ConfigModule } from '@nestjs/config';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AUTH_SESSION_READER, AuthSessionReader } from '../../../auth/auth-session-reader';
import { USER_STATUS_READER, UserStatusReader } from '../../../auth/user-status-reader';
import { PrismaModule } from '../../../prisma/prisma.module';
import { PrismaService } from '../../../prisma/prisma.service';
import { ImageModule } from './image.module';
import { ImageService } from './image.service';

jest.mock('../../../auth/auth', () => ({
  auth: { api: { getSession: jest.fn() } },
}));

describe('ImageModule authentication boundary', () => {
  let app: INestApplication<App>;
  const uploadImage = jest.fn();
  const uploadPendingImage = jest.fn();

  beforeAll(async () => {
    const sessionReader: AuthSessionReader = {
      getSession: (headers) => {
        const authorization = headers.get('authorization');
        if (authorization === 'Bearer active-session') {
          return Promise.resolve({ user: { id: 'active-user', role: 'user' } });
        }
        if (authorization === 'Bearer withdrawn-session') {
          return Promise.resolve({ user: { id: 'withdrawn-user', role: 'user' } });
        }
        return Promise.resolve(null);
      },
    };
    const statusReader: UserStatusReader = {
      findStatus: (userId) => Promise.resolve(userId === 'withdrawn-user' ? 'withdrawn' : 'active'),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule, ImageModule],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(AUTH_SESSION_READER)
      .useValue(sessionReader)
      .overrideProvider(USER_STATUS_READER)
      .useValue(statusReader)
      .overrideProvider(ImageService)
      .useValue({ uploadImage, uploadPendingImage })
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    uploadImage.mockReset();
    uploadImage.mockResolvedValue('https://example.com/photo.jpg');
    uploadPendingImage.mockReset();
    uploadPendingImage.mockResolvedValue('https://example.com/pending-photo.jpg');
  });

  const endpoint = '/api/posts/10000000-0000-4000-8000-000000000001/image';

  it('未ログインユーザーを401で拒否する', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .attach('file', Buffer.from('image'), { filename: 'photo.png', contentType: 'image/png' })
      .expect(401);

    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('activeユーザーは画像投稿処理へ進める', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .set('Authorization', 'Bearer active-session')
      .attach('file', Buffer.from('image'), { filename: 'photo.png', contentType: 'image/png' })
      .expect(201)
      .expect({ photoUrl: 'https://example.com/photo.jpg' });

    expect(uploadImage).toHaveBeenCalledWith(
      '10000000-0000-4000-8000-000000000001',
      expect.objectContaining({ mimetype: 'image/png' }),
    );
  });

  it('withdrawnユーザーを403で拒否する', async () => {
    await request(app.getHttpServer())
      .post(endpoint)
      .set('Authorization', 'Bearer withdrawn-session')
      .attach('file', Buffer.from('image'), { filename: 'photo.png', contentType: 'image/png' })
      .expect(403);

    expect(uploadImage).not.toHaveBeenCalled();
  });

  it('activeユーザーは投稿作成前に画像をアップロードできる', async () => {
    await request(app.getHttpServer())
      .post('/api/posts/image')
      .set('Authorization', 'Bearer active-session')
      .attach('file', Buffer.from('image'), { filename: 'photo.png', contentType: 'image/png' })
      .expect(201)
      .expect({ photoUrl: 'https://example.com/pending-photo.jpg' });

    expect(uploadPendingImage).toHaveBeenCalledWith(
      expect.objectContaining({ mimetype: 'image/png' }),
    );
  });
});
