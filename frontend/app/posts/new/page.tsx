import { Suspense } from 'react';
import { AuthGuard } from '@/features/mypage/AuthGuard';
import { PostCreateForm } from '@/features/posts/PostCreateForm';

export default async function NewPostPage({
  searchParams,
}: {
  searchParams: Promise<{ siteId?: string }>;
}) {
  const { siteId } = await searchParams;
  const nextPath = siteId ? `/posts/new?siteId=${encodeURIComponent(siteId)}` : '/posts/new';

  return (
    <AuthGuard nextPath={nextPath}>
      <Suspense fallback={<p className="px-4 py-12 text-center">投稿画面を準備しています…</p>}>
        <PostCreateForm />
      </Suspense>
    </AuthGuard>
  );
}
