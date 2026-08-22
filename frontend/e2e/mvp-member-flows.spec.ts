import { expect, Route, test } from '@playwright/test';

const apiBaseUrl = 'http://localhost:3001';
const userId = '11111111-1111-4111-8111-111111111111';
const mountainId = '22222222-2222-4222-8222-222222222222';
const siteId = '33333333-3333-4333-8333-333333333333';

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

function session() {
  return {
    session: { id: 'mvp-session', userId },
    user: {
      id: userId,
      email: 'mvp@example.com',
      name: 'MVPユーザー',
      role: 'user',
      status: 'active',
    },
  };
}

test('聖地詳細でお気に入りを登録し、マイページで解除できる', async ({ page }) => {
  let favorite = false;
  await page.route(`${apiBaseUrl}/api/**`, async (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;
    if (pathname === '/api/auth/get-session') return json(route, session());
    if (pathname === `/api/sacred-places/${siteId}/detail`) {
      return json(route, {
        id: siteId,
        name: '高尾山薬王院',
        prefecture: '東京都',
        description: '高尾山の聖地です。',
        photoUrl: null,
        category: { id: 'category', name: '神社・寺院', sortOrder: 1 },
        annictWorkId: null,
        mountain: {
          id: mountainId,
          name: '高尾山',
          elevation: 599,
          difficulty: 'beginner',
          recommendedSeason: 'autumn',
        },
        packingList: [],
        posts: [],
      });
    }
    if (pathname === '/api/favorites' && request.method() === 'GET') {
      return json(route, {
        favorites: favorite ? [{ mountainId, mountainName: '高尾山' }] : [],
        count: favorite ? 1 : 0,
      });
    }
    if (pathname === '/api/favorites' && request.method() === 'POST') {
      expect(request.postDataJSON()).toEqual({ mountainId });
      favorite = true;
      return json(route, { status: 'added' }, 201);
    }
    if (pathname === `/api/favorites/${mountainId}` && request.method() === 'DELETE') {
      favorite = false;
      return json(route, { status: 'removed' });
    }
    return json(route, { message: `not mocked: ${pathname}` }, 404);
  });

  await page.goto(`/sacred-places/${siteId}`);
  await page.getByRole('button', { name: 'お気に入りに登録' }).click();
  await expect(page.getByRole('button', { name: 'お気に入りから解除' })).toBeVisible();

  await page.goto('/mypage/favorites');
  await expect(page.getByRole('button', { name: /高尾山/ })).toBeVisible();
  await page.getByRole('button', { name: 'お気に入りを解除' }).click();
  await expect(page.getByText('まだお気に入りに登録した山はありません')).toBeVisible();
  expect(favorite).toBe(false);
});

test('記録一覧を年月で絞り込み、対象の記録を削除できる', async ({ page }) => {
  const memories = [
    {
      postId: '44444444-4444-4444-8444-444444444444',
      photoUrl: null,
      caption: '夏の高尾山',
      recordedAt: '2026-07-15T00:00:00.000Z',
      placeType: 'sacred_site',
      site: { id: siteId, name: '高尾山薬王院', prefecture: '東京都' },
      mountain: { id: mountainId, name: '高尾山', prefecture: '東京都' },
    },
    {
      postId: '55555555-5555-4555-8555-555555555555',
      photoUrl: null,
      caption: '春の筑波山',
      recordedAt: '2026-04-10T00:00:00.000Z',
      placeType: 'mountain',
      site: null,
      mountain: { id: 'mountain-tsukuba', name: '筑波山', prefecture: '茨城県' },
    },
  ];
  await page.route(`${apiBaseUrl}/api/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === '/api/auth/get-session') return json(route, session());
    if (url.pathname === '/api/mypage/memories/summary') {
      return json(route, {
        recordCount: memories.length,
        mountainCount: memories.length,
        siteCount: memories.some((item) => item.site) ? 1 : 0,
        prefectureCount: memories.length,
        lastRecordedAt: memories[0]?.recordedAt ?? null,
      });
    }
    if (url.pathname === '/api/mypage/memories') {
      const yearMonth = url.searchParams.get('yearMonth');
      const items = yearMonth
        ? memories.filter((item) => item.recordedAt.startsWith(yearMonth))
        : memories;
      return json(route, {
        items,
        page: 1,
        limit: 20,
        totalCount: items.length,
        hasNext: false,
      });
    }
    const deleting = url.pathname.match(/^\/api\/posts\/(.+)$/);
    if (deleting && request.method() === 'DELETE') {
      const index = memories.findIndex((item) => item.postId === deleting[1]);
      if (index >= 0) memories.splice(index, 1);
      return route.fulfill({ status: 204 });
    }
    return json(route, { message: `not mocked: ${url.pathname}` }, 404);
  });

  await page.goto('/mypage/memories');
  await expect(page.getByRole('heading', { name: '高尾山薬王院' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '筑波山' })).toBeVisible();

  await page.getByLabel('記録年月').fill('2026-07');
  await expect(page.getByRole('heading', { name: '高尾山薬王院' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '筑波山' })).toHaveCount(0);

  await page.getByRole('button', { name: '削除' }).click();
  await page
    .getByRole('dialog', { name: 'この記録を削除しますか？' })
    .getByRole('button', { name: '削除する' })
    .click();
  await expect(page.getByRole('heading', { name: '条件に一致する記録がありません' })).toBeVisible();
  expect(memories).toHaveLength(1);
});
