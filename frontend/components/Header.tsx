'use client';

import { useCallback, useState } from 'react';
import { Menu } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogoutConfirmDialog } from '@/components/auth/LogoutConfirmDialog';
import { useSidebar } from '@/components/SidebarProvider';
import { authClient } from '@/lib/auth-client';

export function Header() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const { toggle } = useSidebar();
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  const isLoggedIn = !isPending && Boolean(session);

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
      <header className="bg-primary/30 text-txt-main fixed z-40 flex h-28 w-full items-center justify-between px-4">
        <button
          type="button"
          onClick={toggle}
          aria-label="メニューを開く"
          className="-ml-2 rounded p-2 transition-colors hover:bg-white/10"
        >
          <Menu size={36} />
        </button>

        <Link href="/" className="flex items-center">
          <Image
            src="/images/Meguri_Musubi_logo.png"
            alt="めぐり結び"
            width={400}
            height={200}
            priority
            className="h-24 w-auto"
          />
        </Link>

        <button
          type="button"
          onClick={handleAuthButtonClick}
          disabled={isPending}
          className="bg-accent text-txt-main rounded-full px-3 py-1.5 text-sm font-medium transition-opacity disabled:opacity-50"
        >
          {isPending ? '確認中…' : isLoggedIn ? 'ログアウト' : 'ログイン'}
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
