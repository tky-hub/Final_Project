// frontend/app/sacred-places/[id]/page.tsx

import { SacredPlaceDetailView } from '@/features/sacred-place/SacredPlaceDetailView';

interface SacredPlaceDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function SacredPlaceDetailPage({ params }: SacredPlaceDetailPageProps) {
  const { id } = await params;
  return <SacredPlaceDetailView id={id} />;
}
