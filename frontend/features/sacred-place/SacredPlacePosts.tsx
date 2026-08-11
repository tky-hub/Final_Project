import { SacredPlacePhoto } from '@/features/sacred-place/SacredPlacePhoto';
import type { SacredPlacePost } from '@/types/sacred-place-detail';

interface SacredPlacePostsProps {
  posts: SacredPlacePost[];
}

function formatPublishedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('ja-JP', { dateStyle: 'medium' }).format(date);
}

export function SacredPlacePosts({ posts }: SacredPlacePostsProps) {
  return (
    <section aria-labelledby="sacred-place-posts-heading" data-testid="sacred-place-posts">
      <div className="flex items-end justify-between gap-3">
        <h2 id="sacred-place-posts-heading" className="text-txt-main text-lg font-bold">
          みんなの投稿
        </h2>
        {posts.length > 0 && <span className="text-txt-main/60 text-xs">{posts.length}件</span>}
      </div>

      {posts.length === 0 ? (
        <p className="text-txt-main/60 mt-2 text-sm">この聖地への投稿はまだありません。</p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {posts.map((post) => (
            <article
              key={post.id}
              className="border-gray-scale overflow-hidden rounded-xl border bg-white"
              data-testid="sacred-place-post"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <SacredPlacePhoto src={post.photoUrl} alt={`${post.nickname}さんの投稿写真`} />
              </div>
              <div className="p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-txt-main font-bold">{post.nickname}</span>
                  <time className="text-txt-main/60" dateTime={post.publishedAt}>
                    {formatPublishedAt(post.publishedAt)}
                  </time>
                </div>
                {post.caption && (
                  <p className="text-txt-main/80 mt-2 text-sm leading-relaxed">{post.caption}</p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
