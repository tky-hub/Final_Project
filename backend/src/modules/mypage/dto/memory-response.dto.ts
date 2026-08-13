export class MemorySacredSiteDto {
  id!: string;
  name!: string;
  prefecture!: string;
}

export class MemoryMountainDto {
  id!: string;
  name!: string;
}

export class MemoryItemDto {
  postId!: string;
  photoUrl!: string | null;
  caption!: string | null;
  recordedAt!: string;
  site!: MemorySacredSiteDto;
  mountain!: MemoryMountainDto | null;
}

export class MemorySummaryDto {
  recordCount!: number;
  mountainCount!: number;
  siteCount!: number;
  prefectureCount!: number;
  lastRecordedAt!: string | null;
}
