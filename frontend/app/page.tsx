// frontend/app/page.tsx
'use client';

import { CategoryFilter } from '@/features/home/CategoryFilter';
import { SafetyNotice } from '@/components/SafetyNotice';
import { AnnouncementsSection } from '@/features/home/AnnouncementsSection';
import { HomeFilterProvider } from '@/features/home/HomeFilterProvider';
import { MainMap } from '@/features/home/MainMap';
import { SearchBar } from '@/features/home/SearchBar';
import { SearchStatusMessage } from '@/features/home/SearchStatusMessage';
import { SacredPlaceModal } from '@/features/sacred-place/SacredPlaceModal';
import type { MapPin } from '@/types/map-pin';
import type { SacredPlace } from '@/types/sacred-place';
import { useState } from 'react';

export default function HomePage() {
  // クリックされた聖地情報。モーダルの開閉と表示内容はこのstateで管理する。
  const [selectedPin, setSelectedPin] = useState<MapPin | SacredPlace | null>(null);

  return (
    <HomeFilterProvider>
      <div className="flex flex-col gap-4 px-4 pt-4 pb-8">
        <SafetyNotice />
        <AnnouncementsSection />
        <SearchBar />
        <CategoryFilter />
        <SearchStatusMessage />
        <MainMap onPinClick={setSelectedPin} />
      </div>

      {/* 聖地情報プレビューモーダル（feature/modal-sacred-place）。
          selectedPin.id を使って GET /api/sacred-places/:id からモーダル用の詳細を取得する。 */}
      <SacredPlaceModal siteId={selectedPin?.id ?? null} onClose={() => setSelectedPin(null)} />
    </HomeFilterProvider>
  );
}
