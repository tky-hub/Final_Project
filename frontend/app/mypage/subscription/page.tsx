import { AuthGuard } from '@/features/mypage/AuthGuard';
import { SubscriptionPageContent } from '@/features/mypage/SubscriptionPageContent';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export default function SubscriptionPage() {
  return (
    <AuthGuard>
      <SubscriptionPageContent />
    </AuthGuard>
  );
}
