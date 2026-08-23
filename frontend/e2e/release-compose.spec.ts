import { expect, test } from '@playwright/test';

const releaseSmokeEnabled = process.env.RELEASE_SMOKE === 'true';

test.describe('Docker Compose実結合スモーク', () => {
  test.skip(!releaseSmokeEnabled, 'Issue 22の検証専用Composeサービスでだけ実行する');

  test('ゲストが実データで都道府県検索を完了できる', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: '山・聖地を探す' })).toBeVisible();
    await expect(page.getByRole('button', { name: '富士山' })).toBeVisible();

    await page.getByPlaceholder('聖地名・都道府県・山名などで検索').fill('静岡県');
    await page.getByRole('button', { name: '検索', exact: true }).click();

    await expect(page.getByRole('button', { name: '富士山' })).toBeVisible();
  });

  test('一般ユーザーが実認証でログイン・ログアウトできる', async ({ page }) => {
    await page.goto('/sign-in');
    await page.getByLabel('メールアドレス').fill('user@meguri-musubi.test');
    await page.getByLabel('パスワード').fill('MeguriUser2026!');
    await page.locator('form').getByRole('button', { name: 'ログイン', exact: true }).click();

    await expect(page).toHaveURL(/\/mypage$/);
    await page.getByRole('banner').getByRole('button', { name: 'ログアウト', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'ログアウトしますか？' });
    await dialog.getByRole('button', { name: 'ログアウト', exact: true }).click();
    await expect(page).toHaveURL(/\/sign-in(?:\?|$)/);
  });

  test('管理者が実認証で管理画面とシード済み山一覧を閲覧できる', async ({ page }) => {
    await page.goto('/sign-in?next=%2Fadmin%2Fplaces');
    await page.getByLabel('メールアドレス').fill('admin@meguri-musubi.test');
    await page.getByLabel('パスワード').fill('MeguriAdmin2026!');
    await page.locator('form').getByRole('button', { name: 'ログイン', exact: true }).click();

    await expect(page).toHaveURL(/\/admin\/places$/);
    await expect(page.getByRole('heading', { name: '山・聖地管理' })).toBeVisible();
    await expect(page.getByRole('button', { name: /新規登録/ })).toBeVisible();
    await expect(page.getByText('富士山', { exact: true }).first()).toBeVisible();
  });
});
