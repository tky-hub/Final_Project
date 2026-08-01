import { LoadingState } from '@/components/community/CommunityAsyncState';
import { CommunityAuthGuard } from '@/features/community/CommunityAuthGuard';
import { CommunityListPage } from '@/features/community/CommunityListPage';
import { Suspense } from 'react';

export default function CommunityPage() {
  return (
    <CommunityAuthGuard>
      <Suspense fallback={<LoadingState title="コミュニティを準備しています" />}>
        <CommunityListPage />
      </Suspense>
    </CommunityAuthGuard>
  );
}
