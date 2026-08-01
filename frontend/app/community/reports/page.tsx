import { CommunityAuthGuard } from '@/features/community/CommunityAuthGuard';
import { MyReportsPage } from '@/features/community/MyReportsPage';

export default function CommunityReportsPage() {
  return (
    <CommunityAuthGuard>
      <MyReportsPage />
    </CommunityAuthGuard>
  );
}
