import { AuthGuard } from '@/features/mypage/AuthGuard';
import { PlaceRequestStatusPage } from '@/features/posts/PlaceRequestStatusPage';

export default function MyPlaceRequestsPage() {
  return (
    <AuthGuard nextPath="/mypage/place-requests">
      <PlaceRequestStatusPage />
    </AuthGuard>
  );
}
