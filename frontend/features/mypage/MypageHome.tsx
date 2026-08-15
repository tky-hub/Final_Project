'use client';

import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogoutConfirmDialog } from '@/components/auth/LogoutConfirmDialog';
import { authClient } from '@/lib/auth-client';

const PRIMARY_MENU_ITEMS = [
  {
    href: '/mypage/profile',
    title: '公開プロフィール',
    description: 'アバター、ニックネーム、自己紹介を確認・編集します。',
  },
  {
    href: '/mypage/favorites',
    title: 'お気に入り',
    description: 'お気に入りに登録した山と関連する聖地を確認します。',
  },
  {
    href: '/mypage/memories',
    title: '登山・聖地巡礼の記録',
    description: '投稿した写真や感想を、記録として振り返ります。',
  },
] as const;

const SECONDARY_MENU_ITEMS = [
  { href: '/mypage/account', label: '登録情報' },
  { href: '/mypage/subscription', label: '契約情報' },
  { href: '/community', label: 'コミュニティ' },
] as const;

export function MypageHome() {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const closeLogoutDialog = useCallback(() => {
    if (isSigningOut) return;
    setIsLogoutOpen(false);
    setLogoutError('');
  }, [isSigningOut]);

  async function handleSignOut() {
    if (isSigningOut) return;
    setIsSigningOut(true);
    setLogoutError('');

    try {
      const { error } = await authClient.signOut();
      if (error) {
        setLogoutError('ログアウトに失敗しました。もう一度お試しください。');
        return;
      }
      setIsLogoutOpen(false);
      router.replace('/sign-in');
      router.refresh();
    } catch {
      setLogoutError('通信に失敗しました。時間をおいてもう一度お試しください。');
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8">
      <section className="border-gray-scale bg-gray-light rounded-3xl border p-6 shadow-sm sm:p-8">
        <p className="text-secondary text-sm font-semibold">マイページ</p>
        <h1 className="text-txt-main mt-2 text-2xl font-bold">
          {session?.user.name ? `${session.user.name}さん` : 'アカウントメニュー'}
        </h1>
        <p className="text-txt-main/70 mt-2 text-sm">
          プロフィール、お気に入り、登山・聖地巡礼の記録をまとめて確認できます。
        </p>

        <nav aria-label="マイページの主要メニュー" className="mt-7 grid gap-4 sm:grid-cols-3">
          {PRIMARY_MENU_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="border-gray-scale bg-bg hover:border-secondary focus-visible:ring-primary rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:outline-none"
            >
              <span className="text-txt-main block font-bold">{item.title}</span>
              <span className="text-txt-main/70 mt-2 block text-sm leading-6">
                {item.description}
              </span>
              <span className="text-secondary mt-3 block text-sm font-semibold">確認する →</span>
            </Link>
          ))}
        </nav>

        <nav
          aria-label="アカウントとコミュニティのメニュー"
          className="border-gray-scale mt-7 flex flex-wrap gap-x-5 gap-y-3 border-t pt-5"
        >
          {SECONDARY_MENU_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-secondary text-sm font-semibold underline-offset-4 hover:underline"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setIsLogoutOpen(true)}
          className="border-momiji text-txt-main hover:bg-momiji/10 mt-7 w-full rounded-xl border px-4 py-3 font-semibold transition"
        >
          ログアウト
        </button>
      </section>

      <LogoutConfirmDialog
        isOpen={isLogoutOpen}
        isSubmitting={isSigningOut}
        errorMessage={logoutError}
        onCancel={closeLogoutDialog}
        onConfirm={handleSignOut}
      />
    </main>
  );
}
