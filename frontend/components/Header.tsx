'use client';

import { useCallback, useState, useSyncExternalStore } from 'react';
import { Menu } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogoutConfirmDialog } from '@/components/auth/LogoutConfirmDialog';
import { useSidebar } from '@/components/SidebarProvider';
import { authClient } from '@/lib/auth-client';

export function Header() {
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const { toggle } = useSidebar();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const isSessionPending = !mounted || isPending;
  const isLoggedIn = mounted && !isPending && Boolean(session);

  function handleAuthButtonClick() {
    if (isLoggedIn) {
      setLogoutError('');
      setIsLogoutOpen(true);
      return;
    }

    router.push('/sign-in');
  }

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
    <>
      <header className="bg-primary/30 text-txt-main fixed z-40 grid h-20 w-full grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-1 px-2 sm:h-28 sm:grid-cols-[3.25rem_minmax(0,1fr)_auto] sm:gap-3 sm:px-4">
        <button
          type="button"
          onClick={toggle}
          aria-label="メニューを開く"
          className="flex size-11 items-center justify-center rounded transition-colors hover:bg-white/10"
        >
          <Menu className="size-7 sm:size-9" />
        </button>

        <Link href="/" className="flex min-w-0 items-center justify-center">
          <Image
            src="/images/Meguri_Musubi_logo.png"
            alt="めぐり結び"
            width={400}
            height={200}
            priority
            className="h-16 w-auto max-w-full object-contain sm:h-24"
          />
        </Link>

        <button
          type="button"
          onClick={handleAuthButtonClick}
          disabled={isSessionPending}
          className="bg-accent text-txt-main min-h-11 shrink-0 rounded-full px-2.5 py-1.5 text-xs font-medium transition-opacity disabled:opacity-50 sm:px-3 sm:text-sm"
        >
          {isSessionPending ? '確認中…' : isLoggedIn ? 'ログアウト' : 'ログイン'}
        </button>
      </header>

      <LogoutConfirmDialog
        isOpen={isLogoutOpen}
        isSubmitting={isSigningOut}
        errorMessage={logoutError}
        onCancel={closeLogoutDialog}
        onConfirm={handleSignOut}
      />
    </>
  );
}
