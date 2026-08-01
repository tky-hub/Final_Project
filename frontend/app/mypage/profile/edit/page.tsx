import { AuthGuard } from '@/features/mypage/AuthGuard';
import { ProfileEditForm } from '@/features/mypage/ProfileEditForm';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function EditMyProfilePage() {
  return (
    <AuthGuard>
      <ProfileEditForm />
    </AuthGuard>
  );
}
