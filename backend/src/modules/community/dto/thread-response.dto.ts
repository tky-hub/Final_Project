export interface ThreadAuthorDto {
  userId: string;
  nickname: string;
  avatarUrl: string | null;
}

export interface ThreadMountainDto {
  id: string;
  name: string;
  prefecture: string;
  elevation: number;
}

export interface ThreadSummaryDto {
  id: string;
  title: string;
  description: string | null;
  commentCount: number;
  status: string;
  lastCommentedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  author: ThreadAuthorDto;
  mountain: ThreadMountainDto | null;
}

export interface ThreadDetailDto extends ThreadSummaryDto {
  safetyNotice: string;
}

export interface PublicProfileDto {
  userId: string;
  nickname: string;
  avatarUrl: string | null;
  bio: string | null;
  profileRegistered: boolean;
}
