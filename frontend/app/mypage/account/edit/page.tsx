import { AuthGuard } from '@/features/mypage/AuthGuard';
import { AccountEditForm } from '@/features/mypage/AccountEditForm';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function AccountEditPage() {
  return (
    <AuthGuard>
      <AccountEditForm />
    </AuthGuard>
  );
}
