// frontend/features/mypage/MyPageTabs.tsx
'use client';

import { useState } from 'react';

type TabKey = 'profile' | 'favorites' | 'badges';

const TABS: { key: TabKey; label: string }[] = [
  { key: 'profile', label: 'プロフィール' },
  { key: 'favorites', label: 'お気に入り' },
  { key: 'badges', label: 'バッジ図鑑' },
];

export function MyPageTabs() {
  const [activeTab, setActiveTab] = useState<TabKey>('profile');

  return (
    <div className="mt-6">
      <div className="border-gray-scale flex border-b">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`flex-1 border-b-2 px-2 py-2 text-sm font-medium transition-colors ${
              activeTab === tab.key
                ? 'border-secondary text-secondary'
                : 'text-txt-main/60 border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="py-4">
        {/* プロフィールタブの中身は担当２。セクション枠のみ実装 */}
        {activeTab === 'profile' && <div className="min-h-[200px]" />}
        {/* お気に入りタブの中身は #45 で実装予定 */}
        {activeTab === 'favorites' && <div className="min-h-[200px]" />}
        {/* バッジ図鑑タブの中身は #41 で実装予定 */}
        {activeTab === 'badges' && <div className="min-h-[200px]" />}
      </div>
    </div>
  );
}
