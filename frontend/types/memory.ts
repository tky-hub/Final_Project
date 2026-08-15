export type MemorySort = 'desc' | 'asc';

export type MemoryItem = {
  postId: string;
  photoUrl: string | null;
  caption: string | null;
  recordedAt: string;
  placeType: 'mountain' | 'sacred_site';
  site: {
    id: string;
    name: string;
    prefecture: string;
  } | null;
  mountain: {
    id: string;
    name: string;
    prefecture?: string;
  } | null;
};

export type MemoriesResponse = {
  items: MemoryItem[];
  page: number;
  limit: number;
  totalCount: number;
  hasNext: boolean;
};

export type MemoriesSummary = {
  recordCount: number;
  mountainCount: number;
  siteCount: number;
  prefectureCount: number;
  lastRecordedAt: string | null;
};

export type MemoriesQuery = {
  yearMonth?: string;
  sort: MemorySort;
  page: number;
  limit?: number;
};
