import { ProfileView } from '@/features/mypage/ProfileView';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

type Props = {
  params: Promise<{ userId: string }>;
};

export default async function OtherUserMyPagePage({ params }: Props) {
  const { userId } = await params;
  return <ProfileView isOwnProfile={false} userId={userId} />;
}
