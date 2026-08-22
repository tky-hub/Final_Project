import { expect, Page, Route, test } from '@playwright/test';

const apiBaseUrl = 'http://localhost:3001';
const now = '2026-08-10T00:00:00.000Z';
const category = { id: '11111111-1111-4111-8111-111111111111', name: 'アニメ', sortOrder: 1 };

type MockState = { mountains: Record<string, unknown>[]; places: Record<string, unknown>[] };

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

async function mockAdminApi(page: Page, state: MockState) {
  await page.route(`${apiBaseUrl}/api/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === '/api/auth/get-session') {
      await json(route, {
        session: { id: 'admin-session', userId: 'admin-user' },
        user: {
          id: 'admin-user',
          email: 'admin@example.com',
          name: '運営管理者',
          role: 'admin',
          status: 'active',
        },
      });
      return;
    }
    if (path === '/api/categories') {
      await json(route, [category]);
      return;
    }
    if (path === '/api/admin/mountains' && request.method() === 'GET') {
      await json(route, state.mountains);
      return;
    }
    if (path === '/api/admin/sacred-places' && request.method() === 'GET') {
      await json(route, state.places);
      return;
    }
    if (path === '/api/admin/mountains' && request.method() === 'POST') {
      const input = request.postDataJSON();
      const saved = {
        ...input,
        id: '22222222-2222-4222-8222-222222222222',
        sacredPlaceCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      state.mountains.push(saved);
      await json(route, { data: saved, warnings: [] });
      return;
    }
    if (
      path === '/api/admin/mountains/22222222-2222-4222-8222-222222222222' &&
      request.method() === 'PATCH'
    ) {
      const input = request.postDataJSON();
      state.mountains[0] = { ...state.mountains[0], ...input, updatedAt: now };
      await json(route, { data: state.mountains[0], warnings: [] });
      return;
    }
    if (path === '/api/admin/sacred-places' && request.method() === 'POST') {
      const input = request.postDataJSON();
      const saved = {
        ...input,
        id: '33333333-3333-4333-8333-333333333333',
        category,
        mountain: state.mountains[0]
          ? { id: state.mountains[0].id, name: state.mountains[0].name }
          : null,
        createdAt: now,
        updatedAt: now,
      };
      state.places.push(saved);
      await json(route, { data: saved, warnings: [] });
      return;
    }
    if (
      path === '/api/admin/sacred-places/33333333-3333-4333-8333-333333333333' &&
      request.method() === 'PATCH'
    ) {
      const input = request.postDataJSON();
      state.places[0] = { ...state.places[0], ...input, updatedAt: now };
      await json(route, { data: state.places[0], warnings: [] });
      return;
    }
    await json(route, { error: { code: 'NOT_FOUND', message: 'not mocked', details: [] } }, 404);
  });
}

test('管理画面だけで山の検索属性・タグを登録して再編集できる', async ({ page }) => {
  const state: MockState = { mountains: [], places: [] };
  await mockAdminApi(page, state);
  await page.goto('/admin/places');
  await expect(page.getByRole('heading', { name: '山・聖地管理' })).toBeVisible();
  await page.getByRole('button', { name: /新規登録/ }).click();
  await page.getByLabel(/^山名必須$/).fill('高尾山');
  await page.getByLabel(/山名かな/).fill('たかおさん');
  await page.getByLabel(/都道府県/).fill('東京都');
  await page.getByLabel(/標高/).fill('599');
  await page.getByLabel(/緯度/).fill('35.625');
  await page.getByLabel(/経度/).fill('139.243');
  await page.getByLabel(/往復所要時間/).fill('180');
  await page.getByLabel(/属性情報の根拠URL/).fill('https://example.com/mountain');
  await page.getByLabel('紅葉タグを付ける').check();
  await page.getByLabel(/紅葉の根拠URL/).fill('https://example.com/autumn');
  const createRequest = page.waitForRequest(
    (request) =>
      request.method() === 'POST' && new URL(request.url()).pathname === '/api/admin/mountains',
  );
  await page.getByRole('button', { name: '入力内容を確認' }).click();
  await page.getByRole('button', { name: '保存する' }).click();
  const created = (await createRequest).postDataJSON();
  expect(created.searchAttributes).toMatchObject({
    roundTripMinutes: 180,
    dayTripSuitable: true,
    publicTransportAccess: 'good',
  });
  expect(created.featureTags).toEqual([expect.objectContaining({ tagCode: 'autumn_leaves' })]);
  await expect(page.getByText('山「高尾山」を保存しました。')).toBeVisible();
  await page.getByRole('button', { name: '編集' }).click();
  await page.getByLabel(/^山名必須$/).fill('高尾山（更新）');
  const updateRequest = page.waitForRequest(
    (request) =>
      request.method() === 'PATCH' &&
      new URL(request.url()).pathname.includes('/api/admin/mountains/'),
  );
  await page.getByRole('button', { name: '入力内容を確認' }).click();
  await page.getByRole('button', { name: '保存する' }).click();
  expect((await updateRequest).postDataJSON().name).toBe('高尾山（更新）');
});

test('管理画面だけで聖地を登録して再編集できる', async ({ page }) => {
  const state: MockState = {
    mountains: [
      {
        id: '22222222-2222-4222-8222-222222222222',
        name: '高尾山',
        nameKana: 'たかおさん',
        prefecture: '東京都',
        elevation: 599,
        difficulty: null,
        recommendedSeason: null,
        latitude: 35.625,
        longitude: 139.243,
        searchAttributes: null,
        featureTags: [],
        sacredPlaceCount: 0,
        createdAt: now,
        updatedAt: now,
      },
    ],
    places: [],
  };
  await mockAdminApi(page, state);
  await page.goto('/admin/places');
  await page.getByRole('tab', { name: /聖地/ }).click();
  await page.getByRole('button', { name: /新規登録/ }).click();
  await page.getByLabel(/聖地名/).fill('高尾山薬王院');
  await page.getByLabel(/都道府県/).fill('東京都');
  await page.getByLabel(/カテゴリ/).selectOption(category.id);
  await page.getByLabel(/関連する山/).selectOption('22222222-2222-4222-8222-222222222222');
  await page.getByLabel(/緯度/).fill('35.625');
  await page.getByLabel(/経度/).fill('139.25');
  await page.getByLabel(/座標・名称の出典URL/).fill('https://example.com/takao-yakuoin');
  const createRequest = page.waitForRequest(
    (request) =>
      request.method() === 'POST' && new URL(request.url()).pathname === '/api/admin/sacred-places',
  );
  await page.getByRole('button', { name: '入力内容を確認' }).click();
  await page.getByRole('button', { name: '保存する' }).click();
  expect((await createRequest).postDataJSON()).toMatchObject({
    name: '高尾山薬王院',
    categoryId: category.id,
    mountainId: '22222222-2222-4222-8222-222222222222',
  });
  await expect(page.getByText('聖地「高尾山薬王院」を保存しました。')).toBeVisible();
  await page.getByRole('button', { name: '編集' }).click();
  await page.getByLabel(/聖地名/).fill('高尾山薬王院（更新）');
  const updateRequest = page.waitForRequest(
    (request) =>
      request.method() === 'PATCH' &&
      new URL(request.url()).pathname.includes('/api/admin/sacred-places/'),
  );
  await page.getByRole('button', { name: '入力内容を確認' }).click();
  await page.getByRole('button', { name: '保存する' }).click();
  expect((await updateRequest).postDataJSON().name).toBe('高尾山薬王院（更新）');
});

test('一般ユーザーは管理画面を表示できない', async ({ page }) => {
  await page.route(`${apiBaseUrl}/api/auth/get-session`, (route) =>
    json(route, { session: { id: 'user-session' }, user: { id: 'user', role: 'user' } }),
  );
  await page.route(`${apiBaseUrl}/api/admin/**`, (route) =>
    route.fulfill({
      status: 403,
      contentType: 'application/json',
      headers: {
        'Access-Control-Allow-Origin': 'http://127.0.0.1:4173',
        'Access-Control-Allow-Credentials': 'true',
      },
      body: JSON.stringify({
        error: { code: 'FORBIDDEN', message: '管理者権限が必要です。', details: [] },
      }),
    }),
  );
  await page.goto('/admin/places');
  await expect(page.getByRole('heading', { name: '管理者専用の画面です' })).toBeVisible();
  await expect(page.getByText('403 Forbidden')).toBeVisible();

  const apiStatus = await page.evaluate(async () => {
    const response = await fetch('http://localhost:3001/api/admin/mountains', {
      credentials: 'include',
    });
    return response.status;
  });
  expect(apiStatus).toBe(403);
});
