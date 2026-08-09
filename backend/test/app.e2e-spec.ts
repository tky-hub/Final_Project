import { Controller, Get, INestApplication, Req, UseGuards } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AdminGuard } from '../src/auth/admin.guard';
import { AUTH_SESSION_READER, AuthSessionReader } from '../src/auth/auth-session-reader';
import { AuthenticatedRequest } from '../src/auth/authenticated-request';
import { BetterAuthGuard } from '../src/auth/better-auth.guard';
import { USER_ROLE_READER, UserRoleReader } from '../src/auth/user-role-reader';
import { USER_STATUS_READER, UserStatusReader } from '../src/auth/user-status-reader';

const AUTHORIZATION_TO_USER_ID = new Map([
  ['Bearer active-user-session', 'active-user'],
  ['Bearer withdrawn-user-session', 'withdrawn-user'],
  ['Bearer admin-user-session', 'admin-user'],
]);

@Controller('test/auth-boundary')
class AuthBoundaryController {
  @Get('member')
  @UseGuards(BetterAuthGuard)
  member(@Req() request: AuthenticatedRequest) {
    return { userId: request.auth?.userId };
  }

  @Get('admin')
  @UseGuards(AdminGuard)
  admin(@Req() request: AuthenticatedRequest) {
    return request.auth;
  }
}

describe('Authentication boundaries (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const sessionReader: AuthSessionReader = {
      getSession: (headers) => {
        const userId = AUTHORIZATION_TO_USER_ID.get(headers.get('authorization') ?? '');
        return Promise.resolve(userId ? { user: { id: userId, role: 'user' } } : null);
      },
    };
    const statusReader: UserStatusReader = {
      findStatus: (userId) => Promise.resolve(userId === 'withdrawn-user' ? 'withdrawn' : 'active'),
    };
    const roleReader: UserRoleReader = {
      findRole: (userId) => Promise.resolve(userId === 'admin-user' ? 'admin' : 'user'),
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AuthBoundaryController],
      providers: [
        BetterAuthGuard,
        AdminGuard,
        { provide: AUTH_SESSION_READER, useValue: sessionReader },
        { provide: USER_STATUS_READER, useValue: statusReader },
        { provide: USER_ROLE_READER, useValue: roleReader },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('loads the Better Auth ESM package in the Jest E2E environment', async () => {
    const betterAuth = await import('better-auth');

    expect(betterAuth.betterAuth).toEqual(expect.any(Function));
  });

  it('rejects an unauthenticated request', async () => {
    await request(app.getHttpServer()).get('/api/test/auth-boundary/member').expect(401);
  });

  it('allows an active member', async () => {
    await request(app.getHttpServer())
      .get('/api/test/auth-boundary/member')
      .set('Authorization', 'Bearer active-user-session')
      .expect(200)
      .expect({ userId: 'active-user' });
  });

  it('rejects a withdrawn member', async () => {
    await request(app.getHttpServer())
      .get('/api/test/auth-boundary/member')
      .set('Authorization', 'Bearer withdrawn-user-session')
      .expect(403);
  });

  it('rejects a non-admin from an admin endpoint', async () => {
    await request(app.getHttpServer())
      .get('/api/test/auth-boundary/admin')
      .set('Authorization', 'Bearer active-user-session')
      .expect(403);
  });

  it('allows an administrator', async () => {
    await request(app.getHttpServer())
      .get('/api/test/auth-boundary/admin')
      .set('Authorization', 'Bearer admin-user-session')
      .expect(200)
      .expect({ userId: 'admin-user', role: 'admin' });
  });
});
