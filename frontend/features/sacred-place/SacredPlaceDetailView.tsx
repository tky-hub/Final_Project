'use client';

import { CtaButtons } from '@/features/sacred-place/CtaButtons';
import { SafetyNotice } from '@/components/SafetyNotice';
import { IntroductionSection } from '@/features/sacred-place/IntroductionSection';
import { MountainInfo } from '@/features/sacred-place/MountainInfo';
import { PackingList } from '@/features/sacred-place/PackingList';
import { SacredPlacePhoto } from '@/features/sacred-place/SacredPlacePhoto';
import { SacredPlacePosts } from '@/features/sacred-place/SacredPlacePosts';
import { useSacredPlaceDetail } from '@/hooks/useSacredPlaceDetail';
import Link from 'next/link';
import { FavoriteButton } from '@/components/favorites/FavoriteButton';

interface SacredPlaceDetailViewProps {
  id: string;
}

export function SacredPlaceDetailView({ id }: SacredPlaceDetailViewProps) {
  const { detail, isLoading, errorMessage } = useSacredPlaceDetail(id);

  if (isLoading) {
    return (
      <main className="mx-auto w-full max-w-2xl p-4" aria-busy="true">
        <p className="text-txt-main/70 py-16 text-center">聖地情報を読み込んでいます...</p>
      </main>
    );
  }

  if (!detail) {
    return (
      <main className="mx-auto w-full max-w-2xl p-4">
        <section className="bg-gray-light rounded-2xl p-8 text-center" role="alert">
          <h1 className="text-txt-main text-xl font-bold">聖地情報を表示できません</h1>
          <p className="text-txt-main/70 mt-3 text-sm">
            {errorMessage ?? '聖地情報が見つかりませんでした。'}
          </p>
          <Link
            href="/"
            className="bg-secondary text-txt-sub mt-6 inline-block rounded-full px-6 py-2 text-sm font-bold"
          >
            Homeへ戻る
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-7 p-4">
      <SafetyNotice />

      <div>
        <div className="text-txt-main/60 mb-2 flex flex-wrap gap-2 text-xs">
          <span>{detail.prefecture}</span>
          <span aria-hidden="true">・</span>
          <span>{detail.category.name}</span>
        </div>
        <div className="flex items-start justify-between gap-4">
          <IntroductionSection name={detail.name} description={detail.description} />
          {detail.mountain ? (
            <FavoriteButton mountainId={detail.mountain.id} />
          ) : (
            <p className="text-txt-main/60 max-w-36 text-right text-xs">
              山に紐づかない聖地はお気に入り登録できません
            </p>
          )}
        </div>
      </div>

      <figure>
        <div
          className="bg-gray-light aspect-video overflow-hidden rounded-2xl"
          data-testid="sacred-place-hero-photo"
        >
          <SacredPlacePhoto src={detail.photoUrl} alt={`${detail.name}の代表写真`} />
        </div>
        <figcaption className="text-txt-main/60 mt-2 text-center text-xs">代表写真</figcaption>
      </figure>

      <MountainInfo mountain={detail.mountain} />
      <PackingList items={detail.packingList} />
      <SacredPlacePosts posts={detail.posts} />
      <CtaButtons
        siteId={detail.id}
        communityUrl={
          detail.mountain
            ? `/community?mountainId=${encodeURIComponent(detail.mountain.id)}`
            : '/community'
        }
      />

      <Link href="/" className="text-txt-main/70 hover:text-txt-main text-center text-sm">
        ← Homeへ戻る
      </Link>
    </main>
  );
}
