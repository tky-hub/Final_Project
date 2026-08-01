// frontend/features/home/SearchStatusMessage.tsx
'use client';

import { useHomeFilter } from '@/features/home/HomeFilterProvider';

export function SearchStatusMessage() {
  const { errorMessage } = useHomeFilter();

  if (!errorMessage) return null;

  return (
    <p className="text-txt-main/80 mx-auto px-4 pb-2 text-center text-sm whitespace-pre-line md:whitespace-normal">
      {errorMessage}
    </p>
  );
}
