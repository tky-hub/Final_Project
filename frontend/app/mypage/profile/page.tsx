import { AuthGuard } from '@/features/mypage/AuthGuard';
import { ProfileView } from '@/features/mypage/ProfileView';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function MyProfilePage() {
  return (
    <AuthGuard>
      <ProfileView isOwnProfile />
    </AuthGuard>
  );
}
