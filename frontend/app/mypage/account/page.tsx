import { Suspense } from 'react';
import { AuthGuard } from '@/features/mypage/AuthGuard';
import { AccountOverview } from '@/features/mypage/AccountOverview';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function AccountPage() {
  return (
    <AuthGuard>
      <Suspense fallback={null}>
        <AccountOverview />
      </Suspense>
    </AuthGuard>
  );
}
