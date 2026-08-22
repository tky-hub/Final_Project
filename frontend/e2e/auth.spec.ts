import { expect, Page, test } from '@playwright/test';

const apiBaseUrl = 'http://localhost:3001';

async function mockSuccessfulAuth(page: Page) {
  await page.route(`${apiBaseUrl}/api/**`, async (route) => {
    const path = new URL(route.request().url()).pathname;

    if (path === '/api/auth/get-session') {
      await route.fulfill({
        json: {
          session: { id: 'e2e-session', userId: 'e2e-user' },
          user: {
            id: 'e2e-user',
            email: 'e2e@example.com',
            name: 'E2Eユーザー',
            role: 'user',
            status: 'active',
          },
        },
      });
      return;
    }

    await route.fulfill({
      json: {
        token: 'e2e-session-token',
        user: {
          id: 'e2e-user',
          email: 'e2e@example.com',
          name: 'E2Eユーザー',
          role: 'user',
          status: 'active',
        },
      },
    });
  });
}

test('ログインフォームから認証APIへ送信できる', async ({ page }) => {
  await mockSuccessfulAuth(page);
  await page.goto('/sign-in');

  await expect(page.getByRole('heading', { name: 'ログイン' })).toBeVisible();
  await page.getByLabel('メールアドレス').fill('e2e@example.com');
  await page.getByLabel('パスワード').fill('password123');

  const signInRequest = page.waitForRequest(
    (request) =>
      request.method() === 'POST' && new URL(request.url()).pathname === '/api/auth/sign-in/email',
  );
  await page.getByRole('button', { name: 'ログイン' }).click();

  const request = await signInRequest;
  expect(request.postDataJSON()).toMatchObject({
    email: 'e2e@example.com',
    password: 'password123',
  });
  await expect(page).toHaveURL(/\/mypage$/);
});

test('新規登録フォームから認証APIへ安全な入力だけを送信できる', async ({ page }) => {
  await mockSuccessfulAuth(page);
  await page.goto('/sign-up');

  await expect(page.getByRole('heading', { name: '新規会員登録' })).toBeVisible();
  await page.getByLabel('表示名').fill('E2Eユーザー');
  await page.getByLabel('メールアドレス').fill('new-e2e@example.com');
  await page.locator('input[name="password"]').fill('password123');
  await page.locator('input[name="confirmation"]').fill('password123');

  const signUpRequest = page.waitForRequest(
    (request) =>
      request.method() === 'POST' && new URL(request.url()).pathname === '/api/auth/sign-up/email',
  );
  await page.getByRole('button', { name: '会員登録する' }).click();

  const request = await signUpRequest;
  const body = request.postDataJSON();
  expect(body).toMatchObject({
    name: 'E2Eユーザー',
    email: 'new-e2e@example.com',
    password: 'password123',
  });
  expect(body).not.toHaveProperty('role');
  expect(body).not.toHaveProperty('status');
  await expect(page).toHaveURL(/\/mypage$/);
});

test('ログイン済みユーザーが確認ダイアログからログアウトできる', async ({ page }) => {
  let loggedIn = true;
  await page.route(`${apiBaseUrl}/api/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === '/api/auth/get-session') {
      await route.fulfill({
        json: loggedIn
          ? {
              session: { id: 'e2e-session', userId: 'e2e-user' },
              user: {
                id: 'e2e-user',
                email: 'e2e@example.com',
                name: 'E2Eユーザー',
                role: 'user',
                status: 'active',
              },
            }
          : { session: null, user: null },
      });
      return;
    }
    if (path === '/api/auth/sign-out' && request.method() === 'POST') {
      loggedIn = false;
      await route.fulfill({ json: { success: true } });
      return;
    }
    if (path === '/api/map/pins' || path === '/api/categories' || path === '/api/announcements') {
      await route.fulfill({ json: [] });
      return;
    }
    await route.fulfill({ status: 404, json: { message: 'not mocked' } });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'ログアウト', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'ログアウトしますか？' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'ログアウト', exact: true }).click();

  await expect(page).toHaveURL(/\/sign-in$/);
  expect(loggedIn).toBe(false);
});
