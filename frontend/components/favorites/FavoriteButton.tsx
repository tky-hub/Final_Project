// frontend/components/favorites/FavoriteButton.tsx
'use client';

/**
 * お気に入り登録ボタン（#46と連携予定）。
 *
 * 現時点ではUIの設置のみ行い、実際の登録・解除ロジックは#46で実装する。
 * 聖地情報モーダル（features/sacred-place）だけでなく、マイページのお気に入り
 * 一覧（features/mypage）等、他画面でも使い回す想定のため components/favorites/ に配置している。
 *
 * お気に入りはfavorite_mountains（山単位）で管理されるが、
 * 聖地情報モーダルが持つデータ（sacred_places/:id のレスポンス）にはmountainIdが
 * 含まれていないため、#46実装時にAPIレスポンスへのmountainId追加が必要になる。
 */
export function FavoriteButton() {
  return (
    <button
      type="button"
      aria-label="お気に入りに登録"
      aria-pressed="false"
      disabled
      title="お気に入り機能は近日対応予定です"
      className="text-txt-main/60 border-gray-scale flex h-9 w-9 items-center justify-center rounded-full border bg-white"
      data-testid="favorite-button"
    >
      ♡
    </button>
  );
}
