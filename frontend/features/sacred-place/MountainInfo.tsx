import type { RelatedMountain } from '@/types/sacred-place-detail';

interface MountainInfoProps {
  mountain: RelatedMountain | null;
}

export function MountainInfo({ mountain }: MountainInfoProps) {
  return (
    <section aria-labelledby="mountain-info-heading" data-testid="mountain-info-section">
      <h2 id="mountain-info-heading" className="text-txt-main text-lg font-bold">
        山情報
      </h2>
      {!mountain ? (
        <p className="text-txt-main/60 mt-2 text-sm">この聖地に紐づく山情報はありません。</p>
      ) : (
        <dl className="border-gray-scale mt-2 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 rounded-xl border bg-white p-4 text-sm">
          <dt className="text-txt-main/60">山名</dt>
          <dd className="text-txt-main font-bold">{mountain.name}</dd>
          <dt className="text-txt-main/60">標高</dt>
          <dd className="text-txt-main">{mountain.elevation.toLocaleString('ja-JP')} m</dd>
          <dt className="text-txt-main/60">難易度</dt>
          <dd className="text-txt-main">{mountain.difficulty ?? '未登録'}</dd>
          <dt className="text-txt-main/60">おすすめ時期</dt>
          <dd className="text-txt-main">{mountain.recommendedSeason ?? '未登録'}</dd>
        </dl>
      )}
    </section>
  );
}
