import { AuthGuard } from '@/features/mypage/AuthGuard';
import { FavoritesPage } from '@/features/mypage/FavoritesPage';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function MypageFavoritesPage() {
  return (
    <AuthGuard nextPath="/mypage/favorites">
      <FavoritesPage />
    </AuthGuard>
  );
}
