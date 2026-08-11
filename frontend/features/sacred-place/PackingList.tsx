// frontend/features/sacred-place/PackingList.tsx

import type { PackingItem } from '@/types/sacred-place-detail';

interface PackingListProps {
  items: PackingItem[];
}

/**
 * あったほうが良い持ち物リスト。
 *
 * mountain_equipment（山単位のマスタデータ）を一覧表示するのみ。
 */
export function PackingList({ items }: PackingListProps) {
  if (items.length === 0) {
    return (
      <section aria-label="あったほうが良い持ち物" data-testid="packing-list-section">
        <h2 className="text-txt-main text-lg font-bold">あったほうが良い持ち物</h2>
        <p className="text-txt-main/60 mt-2 text-sm">この聖地の装備品情報は登録されていません。</p>
      </section>
    );
  }

  return (
    <section aria-label="あったほうが良い持ち物" data-testid="packing-list-section">
      <h2 className="text-txt-main text-lg font-bold">あったほうが良い持ち物</h2>
      <ul className="mt-2 flex flex-wrap gap-2" data-testid="packing-list">
        {items.map((item) => (
          <li
            key={item.equipmentName}
            className="border-gray-scale text-txt-main rounded-lg border bg-white px-2 py-1 text-xs"
          >
            {item.equipmentName}
            <span className="text-txt-main/50">・{item.requiredLevel}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
