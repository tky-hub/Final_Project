'use client';

import { useAnnouncements } from '@/hooks/useAnnouncements';

function formatPublishedAt(value: string): string {
  return new Intl.DateTimeFormat('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(value));
}

export function AnnouncementsSection() {
  const { announcements, isLoading, errorMessage } = useAnnouncements();

  return (
    <section aria-labelledby="announcements-heading" className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 id="announcements-heading" className="text-txt-main font-zen-antique-soft font-bold">
        運営からのお知らせ
      </h2>

      {isLoading && <p className="text-txt-main/60 mt-3 text-sm">お知らせを読み込んでいます...</p>}
      {!isLoading && errorMessage && (
        <p role="status" className="text-txt-main/60 mt-3 text-sm">
          {errorMessage}
        </p>
      )}
      {!isLoading && !errorMessage && announcements.length === 0 && (
        <p className="text-txt-main/60 mt-3 text-sm">現在、運営からのお知らせはありません。</p>
      )}
      {announcements.length > 0 && (
        <ul className="mt-3 divide-y divide-gray-200">
          {announcements.map((announcement) => (
            <li key={announcement.id} className="py-3 first:pt-0 last:pb-0">
              <time className="text-txt-main/60 text-xs" dateTime={announcement.publishedAt}>
                {formatPublishedAt(announcement.publishedAt)}
              </time>
              <h3 className="text-txt-main mt-1 text-sm font-bold">{announcement.title}</h3>
              {announcement.content && (
                <p className="text-txt-main/80 mt-1 text-sm leading-relaxed whitespace-pre-wrap">
                  {announcement.content}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
