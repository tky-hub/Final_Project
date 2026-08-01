import { CommunityAuthGuard } from '@/features/community/CommunityAuthGuard';
import { ReportFormPage } from '@/features/community/ReportFormPage';

export default async function NewCommunityReportPage({
  searchParams,
}: {
  searchParams: Promise<{ targetType?: string | string[]; targetId?: string | string[] }>;
}) {
  const query = await searchParams;
  return (
    <CommunityAuthGuard>
      <ReportFormPage
        targetType={typeof query.targetType === 'string' ? query.targetType : undefined}
        targetId={typeof query.targetId === 'string' ? query.targetId : undefined}
      />
    </CommunityAuthGuard>
  );
}
