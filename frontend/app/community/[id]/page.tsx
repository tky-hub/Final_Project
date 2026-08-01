import { CommunityAuthGuard } from '@/features/community/CommunityAuthGuard';
import { CommunityDetailPage } from '@/features/community/CommunityDetailPage';

export default async function CommunityThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <CommunityAuthGuard>
      <CommunityDetailPage threadId={id} />
    </CommunityAuthGuard>
  );
}
