// frontend/components/Sidebar.tsx
'use client';

import { AuthPromptModal } from '@/components/auth/AuthPromptModal';
import { useSidebar } from '@/components/SidebarProvider';
import { authClient } from '@/lib/auth-client';
import type { MypageSessionUser } from '@/types/mypage';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useSyncExternalStore } from 'react';

export function Sidebar() {
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const router = useRouter();
  const { isOpen, close } = useSidebar();
  const { data: session, isPending } = authClient.useSession();
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  const isSessionPending = !mounted || isPending;
  const isLoggedIn = mounted && !isPending && !!session;
  const currentUser = session?.user as MypageSessionUser | undefined;
  const isAdmin = isLoggedIn && currentUser?.role === 'admin';

  const handlePostClick = () => {
    close();
    if (isLoggedIn) {
      // 聖地未指定のまま投稿画面へ
      router.push('/posts/new');
    } else {
      setShowAuthPrompt(true);
    }
  };

  const handleSignOut = async () => {
    await authClient.signOut();
    close();
    router.replace('/');
    router.refresh();
  };

  return (
    <>
      {/* オーバーレイ：外側タップで閉じる */}
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/30" onClick={close} aria-hidden="true" />
      )}

      {/* サイドバー本体：左からスライドイン */}
      <aside
        aria-hidden={!isOpen}
        inert={!isOpen}
        className={`bg-bg/95 text-txt-main fixed top-0 left-0 z-50 h-full w-[min(85vw,16rem)] transform overflow-y-auto overscroll-contain shadow-lg transition-transform duration-300 ease-in-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <nav className="flex h-full flex-col gap-1 p-4">
          <button
            type="button"
            onClick={close}
            aria-label="メニューを閉じる"
            className="mb-4 self-end p-2 text-sm"
          >
            ✕
          </button>

          <Link href="/" onClick={close} className="rounded px-3 py-2 hover:bg-white/60">
            ホーム
          </Link>

          <button
            type="button"
            onClick={handlePostClick}
            className="rounded px-3 py-2 text-left hover:bg-white/60"
          >
            写真投稿
          </button>

          {/* マイページ・コミュニティは会員のみ表示 */}
          {isLoggedIn && (
            <>
              <Link href="/mypage" onClick={close} className="rounded px-3 py-2 hover:bg-white/60">
                マイページ
              </Link>
              <Link
                href="/community"
                onClick={close}
                className="rounded px-3 py-2 hover:bg-white/60"
              >
                コミュニティ
              </Link>
            </>
          )}

          {isAdmin && (
            <Link
              href="/admin/places"
              onClick={close}
              className="text-secondary rounded px-3 py-2 font-medium hover:bg-white/60"
            >
              山・聖地管理
            </Link>
          )}

          <Link href="/contact" onClick={close} className="rounded px-3 py-2 hover:bg-white/60">
            お問い合わせ
          </Link>
          <Link href="/terms" onClick={close} className="rounded px-3 py-2 hover:bg-white/60">
            利用について
          </Link>

          <div className="border-gray-scale mt-auto border-t pt-4">
            {isSessionPending ? null : isLoggedIn ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="bg-secondary text-txt-sub w-full rounded-full px-4 py-2 text-sm font-medium"
              >
                ログアウト
              </button>
            ) : (
              <div className="flex flex-col gap-2">
                <Link
                  href="/sign-up"
                  onClick={close}
                  className="bg-accent text-txt-main rounded-full px-4 py-2 text-center text-sm font-medium"
                >
                  新規登録
                </Link>
                <Link
                  href="/sign-in"
                  onClick={close}
                  className="bg-secondary text-txt-sub rounded-full px-4 py-2 text-center text-sm font-medium"
                >
                  ログイン
                </Link>
              </div>
            )}
          </div>
        </nav>
      </aside>

      <AuthPromptModal isOpen={showAuthPrompt} onClose={() => setShowAuthPrompt(false)} />
    </>
  );
}
