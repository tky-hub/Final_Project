import { AuthGuard } from '@/features/mypage/AuthGuard';
import { MypageHome } from '@/features/mypage/MypageHome';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function MyPagePage() {
  return (
    <AuthGuard>
      <MypageHome />
    </AuthGuard>
  );
}
