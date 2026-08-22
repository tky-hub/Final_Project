import { expect, Page, Route, test } from '@playwright/test';

const apiBaseUrl = 'http://localhost:3001';
const siteId = '11111111-1111-4111-8111-111111111111';

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

async function mockHomeApi(page: Page) {
  await page.route(`${apiBaseUrl}/api/**`, async (route) => {
    const pathname = new URL(route.request().url()).pathname;

    if (pathname.includes('/api/auth/')) {
      await json(route, { session: null, user: null });
      return;
    }
    if (pathname === '/api/map/pins') {
      const category = new URL(route.request().url()).searchParams.get('category');
      await json(
        route,
        category === 'category-temple'
          ? [
              {
                id: siteId,
                kind: 'sacred-site',
                mountainId: '22222222-2222-4222-8222-222222222222',
                name: 'カテゴリー確認用聖地',
                prefecture: '東京都',
                lat: 35.626,
                lng: 139.245,
                siteId,
                thumbnailUrl: null,
                isSeed: true,
                authorId: null,
              },
            ]
          : [
              {
                id: '22222222-2222-4222-8222-222222222222',
                kind: 'mountain',
                mountainId: '22222222-2222-4222-8222-222222222222',
                name: 'レスポンシブ確認用の長い山名称',
                prefecture: '東京都',
                elevation: 599,
                lat: 35.625,
                lng: 139.244,
                siteId,
                siteIds: [siteId],
                thumbnailUrl: null,
                isSeed: true,
                authorId: null,
              },
            ],
      );
      return;
    }
    if (pathname === '/api/categories') {
      await json(route, [
        { id: 'category-temple', name: '神社・寺院', sortOrder: 10 },
        { id: 'category-nature', name: '自然・景勝地', sortOrder: 20 },
      ]);
      return;
    }
    if (pathname === '/api/sacred-places') {
      await json(route, [
        {
          id: siteId,
          name: 'カテゴリー確認用聖地',
          prefecture: '東京都',
          lat: 35.626,
          lng: 139.245,
          thumbnailUrl: null,
          categoryId: 'category-temple',
          mountainId: '22222222-2222-4222-8222-222222222222',
          isSeed: true,
          authorId: null,
        },
      ]);
      return;
    }
    if (pathname === `/api/sacred-places/${siteId}/detail`) {
      await json(route, {
        id: siteId,
        name: 'カテゴリー確認用聖地',
        prefecture: '東京都',
        description: 'カテゴリー選択後の聖地詳細です。',
        photoUrl: null,
        category: { id: 'category-temple', name: '神社・寺院', sortOrder: 10 },
        annictWorkId: null,
        mountain: {
          id: '22222222-2222-4222-8222-222222222222',
          name: 'レスポンシブ確認用の長い山名称',
          elevation: 599,
          difficulty: 'beginner',
          recommendedSeason: 'autumn',
        },
        packingList: [],
        posts: [],
      });
      return;
    }
    if (pathname === `/api/sacred-places/${siteId}`) {
      await json(route, {
        id: siteId,
        name: 'カテゴリー確認用聖地',
        prefecture: '東京都',
        photoUrl: null,
        description: 'カテゴリー選択後のピン詳細です。',
        mountainId: '22222222-2222-4222-8222-222222222222',
        latestPost: null,
        isSeed: true,
      });
      return;
    }
    if (pathname === '/api/announcements') {
      await json(route, []);
      return;
    }

    await json(route, { error: { code: 'NOT_FOUND', message: 'not mocked' } }, 404);
  });
}

async function expectNoHorizontalOverflow(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.documentElement.scrollWidth <= window.innerWidth &&
          document.body.scrollWidth <= window.innerWidth,
      ),
    )
    .toBe(true);
}

for (const viewport of [
  { name: 'スマートフォン', width: 375, height: 812 },
  { name: 'PC', width: 1280, height: 900 },
]) {
  test(`${viewport.name}幅でHomeの主要導線が重ならず横にはみ出さない`, async ({ page }) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await mockHomeApi(page);
    await page.goto('/');

    await expect(page.getByRole('img', { name: 'めぐり結び' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'メニューを開く' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'ログイン' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'レスポンシブ確認用の長い山名称' }),
    ).toBeVisible();
    await expect(page.getByText('ピン情報の取得に失敗しました')).toHaveCount(0);
    await expectNoHorizontalOverflow(page);

    const menuBox = await page.getByRole('button', { name: 'メニューを開く' }).boundingBox();
    const logoBox = await page.getByRole('img', { name: 'めぐり結び' }).boundingBox();
    const loginBox = await page.getByRole('button', { name: 'ログイン' }).boundingBox();
    expect(menuBox).not.toBeNull();
    expect(logoBox).not.toBeNull();
    expect(loginBox).not.toBeNull();
    expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(logoBox!.x);
    expect(logoBox!.x + logoBox!.width).toBeLessThanOrEqual(loginBox!.x);

    await page.getByRole('button', { name: 'メニューを開く' }).click();
    await expect(page.getByRole('button', { name: 'メニューを閉じる' })).toBeVisible();
    await expect(page.getByRole('link', { name: '新規登録' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });
}

test('カテゴリー選択後も絞り込みを維持して聖地ピン詳細を表示する', async ({ page }) => {
  await mockHomeApi(page);
  await page.goto('/');

  await page.getByRole('button', { name: '神社・寺院' }).click();
  await expect(page.getByRole('button', { name: '神社・寺院' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: 'カテゴリー確認用聖地' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'レスポンシブ確認用の長い山名称' })).toHaveCount(0);

  await page.getByRole('button', { name: 'カテゴリー確認用聖地' }).click();

  await expect(page.getByRole('dialog', { name: '聖地情報プレビュー' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'カテゴリー確認用聖地' })).toBeVisible();
  await expect(page.getByRole('button', { name: '神社・寺院' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: 'レスポンシブ確認用の長い山名称' })).toHaveCount(0);

  await page.getByRole('link', { name: /詳しくは/ }).click();
  await expect(page).toHaveURL(new RegExp(`/sacred-places/${siteId}$`));
  await expect(page.getByRole('heading', { name: 'カテゴリー確認用聖地' })).toBeVisible();
});

test('320px幅でも認証・規約画面の主要操作が表示領域に収まる', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await mockHomeApi(page);

  for (const route of ['/sign-in', '/sign-up', '/contact', '/terms']) {
    await page.goto(route);
    await expectNoHorizontalOverflow(page);
  }

  await expect(page.getByRole('heading', { name: '利用規約・プライバシーポリシー' })).toBeVisible();
});
