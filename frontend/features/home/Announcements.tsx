// frontend/features/home/Announcements.tsx
'use client';

import { useAnnouncements } from '@/hooks/useAnnouncements';

interface DateParts {
  year: number;
  month: number;
  day: number;
}

function getDateParts(iso: string): DateParts {
  const date = new Date(iso);
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

/**
 * 公開日時を「年月日」の形式で表示する。
 * 年月日の数字は少し大きめ、「年」「月」「日」の漢字はそれより小さいサイズにする。
 * モバイル幅では3列分（1行まるごと）、sm以上では1列分を占有する。
 * 先頭のお知らせ（isFirst）以外は、上に余白を付けてお知らせ同士の区切りを作る。
 */
function AnnouncementDate({ iso, isFirst }: { iso: string; isFirst: boolean }) {
  const { year, month, day } = getDateParts(iso);

  return (
    <time
      dateTime={iso}
      className={[
        'text-txt-main col-span-3 text-sm font-bold whitespace-nowrap tabular-nums sm:col-span-1',
        isFirst ? '' : 'mt-3',
      ].join(' ')}
    >
      {year}
      <span className="text-[0.65rem]">年</span>
      {month}
      <span className="text-[0.65rem]">月</span>
      {day}
      <span className="text-[0.65rem]">日</span>
    </time>
  );
}

/**
 * Home画面上部の「お知らせ欄」。
 *
 * ここに表示するのは通行止め・火災・噴火・増水など、現地に行けなくなる／危険がある情報のみ。
 * 運営からの一般告知（新機能紹介やメンテナンス案内等）は入れてません。
 *
 * PC:お知らせ1つに対し1行表示の縦積み、SP:お知らせ1つに対し日付・内容の2段の表示
 * もし、カルーセル表示や他の表示が良ければ変更します。
 *
 * 場所（title）と内容（content）は同じ行に「場所　内容」の形で短く表示する
 * （例：「成田山　火災」）。詳しい説明文はここには置かず、
 * 出典元の名称（source）をリンクにして、詳細は出典元のページで確認してもらう。
 */
export function Announcements() {
  const { announcements, isLoading, error } = useAnnouncements();

  return (
    <section
      aria-label="お知らせ"
      className="bg-iwa/20 w-full rounded-lg p-4"
      data-testid="announcement-section"
    >
      <p className="text-momiji text-sm font-bold drop-shadow-[0_1px_1px_rgba(255,255,255)]">
        お知らせ
      </p>

      {isLoading && (
        <p className="text-txt-main/80 mt-1 text-base" data-testid="announcement-loading">
          読み込み中...
        </p>
      )}

      {!isLoading && error && (
        <p className="text-txt-main/90 mt-1 text-base" data-testid="announcement-error">
          {error}
        </p>
      )}

      {!isLoading && !error && announcements.length === 0 && (
        <p className="text-txt-main/80 mt-1 text-base" data-testid="announcement-empty">
          現在、通行止め等のお知らせはありません
        </p>
      )}

      {!isLoading && !error && announcements.length > 0 && (
        <ul
          className="mt-2 grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5"
          data-testid="announcement-list"
        >
          {announcements.map((announcement, index) => {
            return (
              <li key={announcement.id} className="contents" data-testid="announcement-line">
                <AnnouncementDate iso={announcement.publishedAt} isFirst={index === 0} />

                <span className="text-txt-main/80 font-zen-antique-soft col-span-2 text-[15px] leading-snug font-bold sm:col-span-1 md:text-base">
                  {announcement.title} {announcement.content}
                </span>

                <span
                  className="text-txt-main/70 text-left text-xs"
                  data-testid="announcement-source"
                >
                  出典：
                  <a
                    href={announcement.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-txt-main underline underline-offset-2"
                  >
                    {announcement.source}
                  </a>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
