import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthModule } from '../../auth/auth.module';
import { AUTH_SESSION_READER, AuthSessionReader } from '../../auth/auth-session-reader';
import { USER_STATUS_READER, UserStatusReader } from '../../auth/user-status-reader';
import { PrismaService } from '../../prisma/prisma.service';
import { PostsController } from './posts.controller';
import { PostsService } from './posts.service';

jest.mock('../../auth/auth', () => ({ auth: { api: { getSession: jest.fn() } } }));

describe('PostsController delete authorization', () => {
  let app: INestApplication<App>;
  const postId = '10000000-0000-4000-8000-000000000001';
  const update = jest.fn();

  beforeAll(async () => {
    const prisma = {
      post: {
        findUnique: jest.fn().mockResolvedValue({
          id: postId,
          userId: 'owner-user',
          deletedAt: null,
        }),
        update,
      },
    };
    const sessionReader: AuthSessionReader = {
      getSession: (headers) => {
        const token = headers.get('authorization');
        if (token === 'Bearer owner-session') {
          return Promise.resolve({ user: { id: 'owner-user', role: 'user' } });
        }
        if (token === 'Bearer other-session') {
          return Promise.resolve({ user: { id: 'other-user', role: 'user' } });
        }
        if (token === 'Bearer admin-session') {
          return Promise.resolve({ user: { id: 'admin-user', role: 'admin' } });
        }
        return Promise.resolve(null);
      },
    };
    const statusReader: UserStatusReader = { findStatus: () => Promise.resolve('active') };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AuthModule],
      controllers: [PostsController],
      providers: [PostsService],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .overrideProvider(AUTH_SESSION_READER)
      .useValue(sessionReader)
      .overrideProvider(USER_STATUS_READER)
      .useValue(statusReader)
      .compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => app?.close());

  beforeEach(() => update.mockReset().mockResolvedValue({}));

  it('投稿者本人は削除できる', async () => {
    await request(app.getHttpServer())
      .delete(`/api/posts/${postId}`)
      .set('Authorization', 'Bearer owner-session')
      .expect(204);
    expect(update).toHaveBeenCalled();
  });

  it('別ユーザーは403で削除を拒否される', async () => {
    await request(app.getHttpServer())
      .delete(`/api/posts/${postId}`)
      .set('Authorization', 'Bearer other-session')
      .expect(403);
    expect(update).not.toHaveBeenCalled();
  });

  it('管理者は他ユーザーの投稿を削除できる', async () => {
    await request(app.getHttpServer())
      .delete(`/api/posts/${postId}`)
      .set('Authorization', 'Bearer admin-session')
      .expect(204);
    expect(update).toHaveBeenCalled();
  });
});
