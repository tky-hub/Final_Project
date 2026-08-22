import { expect, Page, Route, test } from '@playwright/test';

const apiBaseUrl = 'http://localhost:3001';

const takaoPin = {
  id: 'mountain-takao',
  kind: 'mountain',
  mountainId: 'mountain-takao',
  name: '高尾山',
  prefecture: '東京都',
  elevation: 599,
  lat: 35.625,
  lng: 139.244,
  siteId: null,
  siteIds: [],
  thumbnailUrl: null,
  isSeed: true,
  authorId: null,
};

const fujiPin = {
  id: 'mountain-fuji',
  kind: 'mountain',
  mountainId: 'mountain-fuji',
  name: '富士山',
  prefecture: '山梨県 静岡県',
  elevation: 3776,
  lat: 35.360738,
  lng: 138.727373,
  siteId: null,
  siteIds: [],
  thumbnailUrl: null,
  isSeed: true,
  authorId: null,
};

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

async function mockHomeApi(page: Page, initialPins: unknown[], searchedUrls: string[]) {
  await page.route(`${apiBaseUrl}/api/**`, async (route) => {
    const url = new URL(route.request().url());

    if (url.pathname.includes('/api/auth/')) {
      await json(route, { session: null, user: null });
      return;
    }
    if (url.pathname === '/api/categories') {
      await json(route, []);
      return;
    }
    if (url.pathname === '/api/announcements') {
      await json(route, []);
      return;
    }
    if (url.pathname === '/api/map/pins') {
      const keyword = url.searchParams.get('keyword');
      if (keyword) searchedUrls.push(url.toString());
      await json(route, keyword === '静岡県' ? [fujiPin] : initialPins);
      return;
    }
    if (url.pathname === '/api/mountains/recommend') {
      const query = route.request().postDataJSON()?.query;
      if (query === '日帰り・公共交通・紅葉・展望') {
        await json(route, {
          interpretedConditions: {
            area: null,
            difficulty: null,
            season: 'autumn',
            minElevation: null,
            maxElevation: null,
            maxRoundTripMinutes: 360,
            dayTrip: true,
            publicTransport: 'required',
            features: ['autumn_leaves', 'scenic_view'],
            sacredSiteTypes: [],
            workTitle: null,
            hasSacredSites: null,
          },
          recommendations: [
            {
              mountainId: 'mountain-takao',
              mountainName: '高尾山',
              matchedConditions: ['日帰り可', '公共交通', '紅葉', '展望'],
              facts: {
                prefecture: '東京都',
                elevation: 599,
                difficulty: 'beginner',
                recommendedSeason: 'autumn',
                roundTripMinutes: 180,
                dayTripSuitable: true,
                publicTransportAccess: 'good',
                publicTransportNotes: '駅から登山口へ徒歩で移動できます。',
                featureTags: ['autumn_leaves', 'scenic_view'],
                verifiedAt: '2026-08-01T00:00:00.000Z',
                sources: [],
              },
              reason: '登録済み属性とタグがすべての条件に一致します。',
              sacredPlaces: [],
            },
          ],
          fallback: null,
          disclaimer: '最新の公式情報を確認してください。',
        });
        return;
      }
      if (query === '属性欠損') {
        await json(route, {
          interpretedConditions: {
            area: null,
            difficulty: null,
            season: null,
            minElevation: null,
            maxElevation: null,
            maxRoundTripMinutes: null,
            dayTrip: null,
            publicTransport: null,
            features: [],
            sacredSiteTypes: [],
            workTitle: null,
            hasSacredSites: null,
          },
          recommendations: [
            {
              mountainId: 'mountain-unknown',
              mountainName: '属性確認中の山',
              matchedConditions: [],
              facts: {
                prefecture: '長野県',
                elevation: null,
                difficulty: null,
                recommendedSeason: null,
                roundTripMinutes: null,
                dayTripSuitable: null,
                publicTransportAccess: null,
                publicTransportNotes: null,
                featureTags: [],
                verifiedAt: null,
                sources: [],
              },
              reason: '確認済みの情報だけを表示します。',
              sacredPlaces: [],
            },
          ],
          fallback: null,
          disclaimer: '未登録の属性は推定しません。',
        });
        return;
      }
      if (query === '該当なし') {
        await json(route, {
          interpretedConditions: null,
          recommendations: [],
          fallback: {
            useNormalSearch: true,
            reason: 'NO_MATCHES',
            keyword: '該当なし',
            endpoint: '/api/map/pins',
          },
          disclaimer: '登録済みデータだけを検索します。',
        });
        return;
      }
      await json(route, {
        interpretedConditions: {
          area: '静岡県',
          difficulty: null,
          season: null,
          minElevation: null,
          maxElevation: null,
          maxRoundTripMinutes: null,
          dayTrip: null,
          publicTransport: null,
          features: [],
          sacredSiteTypes: [],
          workTitle: null,
          hasSacredSites: null,
        },
        recommendations: [
          {
            mountainId: 'mountain-fuji',
            mountainName: '富士山',
            matchedConditions: ['エリア:山梨県 静岡県'],
            facts: {
              prefecture: '山梨県 静岡県',
              elevation: 3776,
              difficulty: 'advanced',
              recommendedSeason: '夏',
              roundTripMinutes: 600,
              dayTripSuitable: true,
              publicTransportAccess: 'limited',
              publicTransportNotes: null,
              featureTags: [],
              verifiedAt: '2026-08-01T00:00:00.000Z',
              sources: [],
            },
            reason: '登録済みの構造化情報で、静岡県の条件に一致します。',
            sacredPlaces: [],
          },
        ],
        fallback: null,
        disclaimer: '最新情報を確認してください。',
      });
      return;
    }

    await json(route, { error: { code: 'NOT_FOUND', message: 'not mocked' } }, 404);
  });
}

test('静岡県の通常検索で富士山のピンだけを表示する', async ({ page }) => {
  const searchedUrls: string[] = [];
  await mockHomeApi(page, [takaoPin], searchedUrls);
  await page.goto('/');

  await expect(page.getByRole('button', { name: '高尾山' })).toBeVisible();
  await page.getByPlaceholder('聖地名・都道府県・山名などで検索').fill('静岡県');
  await page.getByRole('button', { name: '検索', exact: true }).click();

  await expect(page.getByRole('button', { name: '富士山' })).toBeVisible();
  await expect(page.getByRole('button', { name: '高尾山' })).toHaveCount(0);
  expect(searchedUrls).toHaveLength(1);
  expect(new URL(searchedUrls[0]).searchParams.get('keyword')).toBe('静岡県');
});

test('静岡県のAI推薦で富士山カードと山ピンを連携する', async ({ page }) => {
  await mockHomeApi(page, [takaoPin, fujiPin], []);
  await page.goto('/');

  await page.getByRole('button', { name: 'AIにおすすめを聞く' }).click();
  await page.getByLabel('どんな山に行きたいですか？').fill('静岡県');
  await page.getByRole('button', { name: 'おすすめを探す' }).click();

  await expect(page.getByRole('heading', { name: '富士山' })).toBeVisible();
  await expect(page.getByRole('button', { name: '地域：静岡県を条件から外す' })).toBeVisible();
  await page.getByRole('button', { name: /地図で見る/ }).click();
  await expect(page.getByRole('button', { name: '富士山' })).toHaveAttribute(
    'aria-current',
    'true',
  );
});

test('AI推薦は複合条件に一致する登録済み属性だけを返す', async ({ page }) => {
  await mockHomeApi(page, [takaoPin, fujiPin], []);
  await page.goto('/');
  await page.getByRole('button', { name: 'AIにおすすめを聞く' }).click();
  await page.getByLabel('どんな山に行きたいですか？').fill('日帰り・公共交通・紅葉・展望');
  await page.getByRole('button', { name: 'おすすめを探す' }).click();

  await expect(page.getByRole('heading', { name: '高尾山' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '富士山' })).toHaveCount(0);
  for (const condition of ['日帰り可', '公共交通でアクセス可', '紅葉', '展望']) {
    await expect(page.getByRole('button', { name: `${condition}を条件から外す` })).toBeVisible();
  }
  await expect(page.getByText('アクセス良好')).toBeVisible();
});

test('AI推薦の属性欠損・タグなし・0件を安全に表示して通常検索へ戻せる', async ({ page }) => {
  const searchedUrls: string[] = [];
  await mockHomeApi(page, [takaoPin], searchedUrls);
  await page.goto('/');
  await page.getByRole('button', { name: 'AIにおすすめを聞く' }).click();

  const query = page.getByLabel('どんな山に行きたいですか？');
  await query.fill('属性欠損');
  await page.getByRole('button', { name: 'おすすめを探す' }).click();
  await expect(page.getByRole('heading', { name: '属性確認中の山' })).toBeVisible();
  await expect(page.getByText('関連聖地は登録されていません。')).toBeVisible();
  await expect(
    page.getByText('往復所要時間').locator('..').getByText('未登録', { exact: true }),
  ).toBeVisible();

  await query.fill('該当なし');
  await page.getByRole('button', { name: 'おすすめを探す' }).click();
  await expect(page.getByText('条件に合う登録済みの山が見つかりませんでした。')).toBeVisible();
  await page.getByRole('button', { name: 'この言葉で通常検索する' }).click();
  await expect(page.getByPlaceholder('聖地名・都道府県・山名などで検索')).toHaveValue('該当なし');
  await page.getByRole('button', { name: '検索', exact: true }).click();
  await expect.poll(() => searchedUrls.some((value) => value.includes('keyword='))).toBe(true);
});
