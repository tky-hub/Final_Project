import { CommunityAuthGuard } from '@/features/community/CommunityAuthGuard';
import { ThreadEditPage } from '@/features/community/ThreadEditPage';

export default async function EditCommunityThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <CommunityAuthGuard>
      <section className="px-4 pb-12 sm:px-6">
        <ThreadEditPage threadId={id} />
      </section>
    </CommunityAuthGuard>
  );
}
