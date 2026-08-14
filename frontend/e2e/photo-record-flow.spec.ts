import { expect, Page, Route, test } from '@playwright/test';
import path from 'node:path';

const postId = '77777777-7777-4777-8777-777777777777';
const siteId = '88888888-8888-4888-8888-888888888888';
const userId = '99999999-9999-4999-8999-999999999999';
const publishedAt = '2026-08-14T03:00:00.000Z';
const photoUrl = '/images/icon-192.png';
const caption = 'E2Eで残した山頂からの思い出';
const selectedCandidate = {
  normalizedName: 'E2E第二展望台',
  formattedAddress: '長野県松本市 E2E第二展望台',
  lat: 36.238,
  lng: 137.972,
};

type MockState = {
  created: boolean;
  deleted: boolean;
  uploaded: boolean;
};

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
}

function sacredPlace() {
  return {
    id: siteId,
    name: selectedCandidate.normalizedName,
    prefecture: '長野県',
    lat: selectedCandidate.lat,
    lng: selectedCandidate.lng,
    thumbnailUrl: photoUrl,
    categoryId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    mountainId: null,
    isSeed: false,
    authorId: userId,
  };
}

function detail(state: MockState) {
  return {
    id: siteId,
    name: selectedCandidate.normalizedName,
    prefecture: '長野県',
    description: 'E2Eで作成した聖地です。',
    photoUrl,
    category: {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      name: '展望台',
      sortOrder: 1,
    },
    annictWorkId: null,
    mountain: null,
    packingList: [],
    posts:
      state.created && !state.deleted
        ? [
            {
              id: postId,
              userId,
              nickname: 'E2E投稿者',
              photoUrl,
              caption,
              publishedAt,
            },
          ]
        : [],
  };
}

async function mockPhotoRecordApi(page: Page, state: MockState) {
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const { pathname } = url;

    if (pathname === '/api/auth/get-session') {
      await json(route, {
        session: { id: 'e2e-session', userId },
        user: {
          id: userId,
          email: 'photo-e2e@example.com',
          name: 'E2E投稿者',
          role: 'user',
          status: 'active',
        },
      });
      return;
    }
    if (pathname === '/api/posts/location/resolve' && request.method() === 'POST') {
      expect(request.postDataJSON()).toEqual({ prefecture: '長野県', placeName: 'E2E展望台' });
      await json(route, {
        candidates: [
          {
            normalizedName: 'E2E第一展望台',
            formattedAddress: '長野県松本市 E2E第一展望台',
            lat: 36.2,
            lng: 137.9,
          },
          selectedCandidate,
        ],
      });
      return;
    }
    if (pathname === '/api/posts/image' && request.method() === 'POST') {
      expect(request.headers()['content-type']).toContain('multipart/form-data');
      state.uploaded = true;
      await json(route, { photoUrl });
      return;
    }
    if (pathname === '/api/posts' && request.method() === 'POST') {
      expect(state.uploaded).toBe(true);
      expect(request.postDataJSON()).toEqual({
        location: { prefecture: '長野県', ...selectedCandidate },
        photoUrl,
        caption,
      });
      state.created = true;
      await json(route, { postId, siteId }, 201);
      return;
    }
    if (pathname === `/api/posts/${postId}` && request.method() === 'DELETE') {
      state.deleted = true;
      await route.fulfill({ status: 204 });
      return;
    }
    if (pathname === '/api/map/pins') {
      await json(route, state.created && !state.deleted ? [sacredPlace()] : []);
      return;
    }
    if (pathname === '/api/mypage/memories/summary') {
      const active = state.created && !state.deleted;
      await json(route, {
        recordCount: active ? 1 : 0,
        mountainCount: 0,
        siteCount: active ? 1 : 0,
        prefectureCount: active ? 1 : 0,
        lastRecordedAt: active ? publishedAt : null,
      });
      return;
    }
    if (pathname === '/api/mypage/memories') {
      const active = state.created && !state.deleted;
      await json(route, {
        items: active
          ? [
              {
                postId,
                photoUrl,
                caption,
                recordedAt: publishedAt,
                site: {
                  id: siteId,
                  name: selectedCandidate.normalizedName,
                  prefecture: '長野県',
                },
                mountain: null,
              },
            ]
          : [],
        page: 1,
        limit: 20,
        totalCount: active ? 1 : 0,
        hasNext: false,
      });
      return;
    }
    if (pathname === `/api/sacred-places/${siteId}/detail`) {
      await json(route, detail(state));
      return;
    }
    if (pathname === `/api/sacred-places/${siteId}`) {
      await json(route, {
        id: siteId,
        name: selectedCandidate.normalizedName,
        prefecture: '長野県',
        photoUrl,
        description: 'E2Eで作成した聖地です。',
        mountainId: null,
        latestPost: state.created && !state.deleted ? { id: postId, publishedAt } : null,
        isSeed: false,
      });
      return;
    }
    if (pathname === '/api/sacred-places') {
      const isCandidateLookup = url.searchParams.has('keyword');
      await json(route, isCandidateLookup ? [] : state.created ? [sacredPlace()] : []);
      return;
    }
    if (pathname === '/api/categories' || pathname === '/api/announcements') {
      await json(route, []);
      return;
    }

    await json(route, { error: { code: 'NOT_FOUND', message: `not mocked: ${pathname}` } }, 404);
  });
}

test('写真投稿が地図・聖地詳細・記録へ反映され、削除後は全画面から消える', async ({ page }) => {
  const state: MockState = { created: false, deleted: false, uploaded: false };
  await mockPhotoRecordApi(page, state);

  await page.goto('/posts/new');
  await page.getByRole('combobox', { name: /^都道府県/ }).selectOption('長野県');
  await page.getByRole('textbox', { name: /^聖地名/ }).fill('E2E展望台');
  await page.getByLabel(/AIによる表記/).check();
  await page.getByRole('checkbox', { name: /EXIF/ }).check();
  await page.getByRole('button', { name: '位置候補を確認する' }).click();

  const candidates = page.getByRole('radio');
  await expect(candidates).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'この内容で投稿する' })).toBeDisabled();
  await candidates.nth(1).check();
  await page
    .locator('input[type="file"]')
    .setInputFiles(path.join(process.cwd(), 'public', 'images', 'icon-192.png'));
  await page.getByRole('textbox', { name: /^コメント/ }).fill(caption);
  await page.getByRole('button', { name: 'この内容で投稿する' }).click();

  await expect(page.getByRole('heading', { name: '写真を投稿しました' })).toBeVisible();
  await expect(page.getByRole('link', { name: '自分の記録へ' })).toHaveAttribute(
    'href',
    '/mypage/memories',
  );

  await page.getByRole('link', { name: '地図で確認する' }).click();
  await page.getByRole('button', { name: selectedCandidate.normalizedName }).click();
  await expect(page.getByTestId('sacred-place-name')).toContainText(
    selectedCandidate.normalizedName,
  );
  await expect(page.getByTestId('sacred-place-latest-post')).toContainText('最新の投稿');
  await page.getByRole('link', { name: /詳しくは/ }).click();

  await expect(page).toHaveURL(new RegExp(`/sacred-places/${siteId}$`));
  await expect(page.getByText(caption)).toBeVisible();
  await expect(page.getByAltText('E2E投稿者さんの投稿写真')).toBeVisible();

  await page.goto('/mypage/memories');
  await expect(page.getByRole('heading', { name: '登山・聖地巡礼の記録' })).toBeVisible();
  await expect(page.getByRole('heading', { name: selectedCandidate.normalizedName })).toBeVisible();
  await expect(page.getByText('長野県')).toBeVisible();
  await expect(page.getByText(caption)).toBeVisible();
  await expect(
    page.getByAltText(`${selectedCandidate.normalizedName}で撮影した記録写真`),
  ).toBeVisible();
  await expect(page.getByText('1件')).toBeVisible();

  await page.getByRole('button', { name: '削除' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'この記録を削除しますか？' })).toBeVisible();
  await dialog.getByRole('button', { name: '削除する' }).click();
  await expect(page.getByText('まだ登山・聖地巡礼の記録がありません')).toBeVisible();
  await expect(page.getByText('0件')).toBeVisible();

  await page.goto('/');
  await expect(page.getByRole('button', { name: selectedCandidate.normalizedName })).toHaveCount(0);

  await page.goto(`/sacred-places/${siteId}`);
  await expect(page.getByText(caption)).toHaveCount(0);
  await expect(page.getByText('この聖地への投稿はまだありません。')).toBeVisible();

  await page.goto('/mypage/memories');
  await expect(page.getByRole('heading', { name: selectedCandidate.normalizedName })).toHaveCount(
    0,
  );
});
