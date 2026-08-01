// frontend/app/sacred-places/[id]/page.tsx

import { CtaButtons } from '@/features/sacred-place/CtaButtons';
import { IntroductionSection } from '@/features/sacred-place/IntroductionSection';
import { PackingList } from '@/features/sacred-place/PackingList';
import { WeatherSection } from '@/features/sacred-place/WeatherSection';
import { getMockSacredPlaceDetail } from '@/lib/mock/sacred-place-detail';
import Link from 'next/link';

interface SacredPlaceDetailPageProps {
  params: Promise<{ id: string }>;
}

/**
 * 聖地情報詳細ページの骨組み。
 *
 * 天気セクション（feature/detail-weather）・紹介文/CTA群（feature/detail-cta）を実装済み。
 * メイン写真・コメントボックス・みんなの投稿（グリッド）等、他のセクションは#38等で実装予定のため
 * プレースホルダーにしている。
 * 参照: ui-design-modal-detail-post.md 2-3（ワイヤーフレーム構成・上から順）
 */
export default async function SacredPlaceDetailPage({ params }: SacredPlaceDetailPageProps) {
  const { id } = await params;
  // TODO(#38): ページ全体をuseSacredPlaceDetail経由の実データに統一する
  const detail = getMockSacredPlaceDetail(id);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4">
      <WeatherSection siteId={id} />

      {/* TODO(#38): メイン写真・コメントボックス */}

      <IntroductionSection name={detail.name} description={detail.description} />

      <PackingList items={detail.packingList} />

      {/* TODO(#38): みんなの投稿（グリッド）・投稿一覧へのリンク */}

      <CtaButtons siteId={id} communityUrl={detail.communityUrl} />

      <Link href="/" className="text-txt-main/70 hover:text-txt-main text-center text-sm">
        ← Homeへ戻る
      </Link>
    </main>
  );
}
