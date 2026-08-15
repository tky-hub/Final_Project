// frontend/app/page.tsx
'use client';

import { SafetyNotice } from '@/components/SafetyNotice';
import { AnnouncementsSection } from '@/features/home/AnnouncementsSection';
import { HomeFilterProvider } from '@/features/home/HomeFilterProvider';
import { HomeSearch } from '@/features/home/HomeSearch';
import { MainMap } from '@/features/home/MainMap';
import { MountainPinModal } from '@/features/mountain/MountainPinModal';
import { SacredPlaceModal } from '@/features/sacred-place/SacredPlaceModal';
import type { MapPin } from '@/types/map-pin';
import type { SacredPlace } from '@/types/sacred-place';
import { useState } from 'react';

export default function HomePage() {
  // クリックされた聖地情報。モーダルの開閉と表示内容はこのstateで管理する。
  const [selectedPin, setSelectedPin] = useState<MapPin | SacredPlace | null>(null);
  const selectedMountainPin =
    selectedPin && 'kind' in selectedPin && selectedPin.kind === 'mountain' ? selectedPin : null;
  const selectedSacredPlaceId =
    selectedPin && (!('kind' in selectedPin) || selectedPin.kind === 'sacred-site')
      ? selectedPin.id
      : null;

  return (
    <HomeFilterProvider>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-3 pt-4 pb-8 sm:px-4">
        <SafetyNotice />
        <AnnouncementsSection />
        <HomeSearch />
        <MainMap onPinClick={setSelectedPin} />
      </div>

      <MountainPinModal pin={selectedMountainPin} onClose={() => setSelectedPin(null)} />
      <SacredPlaceModal siteId={selectedSacredPlaceId} onClose={() => setSelectedPin(null)} />
    </HomeFilterProvider>
  );
}
