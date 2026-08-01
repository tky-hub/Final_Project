import { CommunityAuthGuard } from '@/features/community/CommunityAuthGuard';
import { ThreadForm } from '@/features/community/ThreadForm';

export default async function NewCommunityThreadPage({
  searchParams,
}: {
  searchParams: Promise<{ mountainId?: string }>;
}) {
  const { mountainId = '' } = await searchParams;
  return (
    <CommunityAuthGuard>
      <section className="px-4 pb-12 sm:px-6">
        <ThreadForm mode="create" initialMountainId={mountainId} />
      </section>
    </CommunityAuthGuard>
  );
}
