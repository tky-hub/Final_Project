import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import { AUTH_SESSION_READER, AuthSessionReader } from '../src/auth/auth-session-reader';
import { BetterAuthGuard } from '../src/auth/better-auth.guard';
import { USER_STATUS_READER, UserStatusReader } from '../src/auth/user-status-reader';
import { PostsController } from '../src/modules/posts/posts.controller';
import { PostsService } from '../src/modules/posts/posts.service';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Post deletion authorization (e2e)', () => {
  let app: INestApplication<App>;
  const postId = '10000000-0000-4000-8000-000000000027';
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
      controllers: [PostsController],
      providers: [
        PostsService,
        BetterAuthGuard,
        { provide: AUTH_SESSION_READER, useValue: sessionReader },
        { provide: USER_STATUS_READER, useValue: statusReader },
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => app?.close());

  beforeEach(() => update.mockReset().mockResolvedValue({}));

  it('投稿者本人は自分の投稿を削除できる', async () => {
    await request(app.getHttpServer())
      .delete(`/api/posts/${postId}`)
      .set('Authorization', 'Bearer owner-session')
      .expect(204);

    expect(update).toHaveBeenCalledTimes(1);
    const input = update.mock.calls[0]?.[0] as {
      where: { id: string };
      data: { deletedAt: Date };
    };
    expect(input.where).toEqual({ id: postId });
    expect(input.data.deletedAt).toBeInstanceOf(Date);
  });

  it('第三者ユーザーは他人の投稿を削除できない', async () => {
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

    expect(update).toHaveBeenCalledTimes(1);
    const input = update.mock.calls[0]?.[0] as {
      where: { id: string };
      data: { deletedAt: Date };
    };
    expect(input.where).toEqual({ id: postId });
    expect(input.data.deletedAt).toBeInstanceOf(Date);
  });
});
