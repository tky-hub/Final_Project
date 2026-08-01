'use client';

import type { CommunityAuthor } from '@/types/community';
import { UserRound } from 'lucide-react';

export function UserAvatar({
  author,
  onOpenProfile,
  size = 'md',
}: {
  author: CommunityAuthor;
  onOpenProfile: (author: CommunityAuthor) => void;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dimensions = size === 'sm' ? 'size-9' : size === 'lg' ? 'size-16' : 'size-12';
  return (
    <button
      type="button"
      onClick={() => onOpenProfile(author)}
      aria-label={`${author.nickname}さんの公開プロフィールを表示`}
      className={`${dimensions} bg-primary/30 border-secondary/20 focus-visible:ring-secondary shrink-0 overflow-hidden rounded-full border focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none`}
    >
      {author.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={author.avatarUrl}
          alt={`${author.nickname}さんのアバター`}
          className="size-full object-cover"
        />
      ) : (
        <span
          className="text-secondary flex size-full items-center justify-center"
          aria-hidden="true"
        >
          <UserRound className={size === 'lg' ? 'size-8' : 'size-6'} />
        </span>
      )}
    </button>
  );
}
