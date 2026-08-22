import { expect, Page, Route, test } from '@playwright/test';

const apiBaseUrl = 'http://localhost:3001';
const userId = '11111111-1111-4111-8111-111111111111';
const threadId = '66666666-6666-4666-8666-666666666666';
const foreignCommentId = '77777777-7777-4777-8777-777777777777';
const now = '2026-08-20T03:00:00.000Z';

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

async function mockCommunityApi(page: Page) {
  const comments = [
    {
      id: foreignCommentId,
      threadId,
      content: '危険な近道を案内するコメント',
      createdAt: now,
      updatedAt: now,
      author: {
        userId: '88888888-8888-4888-8888-888888888888',
        nickname: '別ユーザー',
        avatarUrl: null,
      },
    },
  ];
  const thread = {
    id: threadId,
    title: '高尾山の安全な歩き方',
    description: '初心者向けの情報を共有します。',
    commentCount: comments.length,
    status: 'open',
    lastCommentedAt: now,
    createdAt: now,
    updatedAt: now,
    author: { userId, nickname: 'MVPユーザー', avatarUrl: null },
    mountain: null,
    safetyNotice: '公式情報と現地の案内を確認してください。',
  };

  await page.route(`${apiBaseUrl}/api/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const { pathname } = url;
    if (pathname === '/api/auth/get-session') {
      return json(route, {
        session: { id: 'community-session', userId },
        user: {
          id: userId,
          email: 'mvp@example.com',
          name: 'MVPユーザー',
          role: 'user',
          status: 'active',
        },
      });
    }
    if (pathname === '/api/community/threads' && request.method() === 'POST') {
      expect(request.postDataJSON()).toEqual({
        title: thread.title,
        description: thread.description,
        mountainId: null,
      });
      return json(route, thread, 201);
    }
    if (pathname === `/api/community/threads/${threadId}` && request.method() === 'GET') {
      thread.commentCount = comments.length;
      return json(route, thread);
    }
    if (pathname === `/api/community/threads/${threadId}/comments` && request.method() === 'GET') {
      return json(route, {
        items: comments,
        page: 1,
        limit: 20,
        totalCount: comments.length,
        hasNext: false,
      });
    }
    if (pathname === `/api/community/threads/${threadId}/comments` && request.method() === 'POST') {
      const comment = {
        id: '99999999-9999-4999-8999-999999999999',
        threadId,
        content: request.postDataJSON().content,
        createdAt: now,
        updatedAt: now,
        author: { userId, nickname: 'MVPユーザー', avatarUrl: null },
      };
      comments.push(comment);
      return json(route, comment, 201);
    }
    if (pathname === '/api/community/reports' && request.method() === 'POST') {
      expect(request.postDataJSON()).toMatchObject({
        targetType: 'comment',
        targetId: foreignCommentId,
        reasonCode: 'dangerous_information',
      });
      return json(
        route,
        {
          id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
          ...request.postDataJSON(),
          detail: request.postDataJSON().detail ?? null,
          status: 'pending',
          createdAt: now,
        },
        201,
      );
    }
    return json(route, { message: `not mocked: ${pathname}` }, 404);
  });

  return { comments };
}

test('コミュニティでスレッド作成・コメント・通報を完了できる', async ({ page }) => {
  const state = await mockCommunityApi(page);
  await page.goto('/community/new');
  await page.getByLabel(/タイトル/).fill('高尾山の安全な歩き方');
  await page.getByLabel('説明（任意）').fill('初心者向けの情報を共有します。');
  await page.getByRole('button', { name: '作成する' }).click();

  await expect(page).toHaveURL(new RegExp(`/community/${threadId}$`));
  await expect(page.getByRole('heading', { name: '高尾山の安全な歩き方' })).toBeVisible();
  await page.getByLabel('コメントを投稿').fill('安全情報ありがとうございます。');
  await page.getByRole('button', { name: '投稿する' }).click();
  await expect(page.getByText('安全情報ありがとうございます。')).toBeVisible();
  expect(state.comments).toHaveLength(2);

  await page.getByRole('link', { name: 'コメントを通報' }).click();
  await page.getByLabel(/通報理由/).selectOption('dangerous_information');
  await page.getByLabel(/詳細/).fill('安全上の懸念がある案内です。');
  await page.getByRole('button', { name: '通報を送信する' }).click();
  await expect(page.getByRole('heading', { name: '通報を受け付けました' })).toBeVisible();
});
