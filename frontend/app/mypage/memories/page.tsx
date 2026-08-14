import { MemoriesPage } from '@/features/memories/MemoriesPage';
import { AuthGuard } from '@/features/mypage/AuthGuard';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function MypageMemoriesPage() {
  return (
    <AuthGuard nextPath="/mypage/memories">
      <MemoriesPage />
    </AuthGuard>
  );
}
