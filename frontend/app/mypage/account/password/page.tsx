import { AuthGuard } from '@/features/mypage/AuthGuard';
import { PasswordChangeForm } from '@/features/mypage/PasswordChangeForm';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function PasswordChangePage() {
  return (
    <AuthGuard>
      <PasswordChangeForm />
    </AuthGuard>
  );
}
