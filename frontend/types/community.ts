export type ThreadStatus = 'open' | 'closed';

export interface CommunityAuthor {
  userId: string;
  nickname: string;
  avatarUrl: string | null;
}

export interface ThreadMountain {
  id: string;
  name: string;
  prefecture: string;
  elevation: number;
}

export interface ThreadSummary {
  id: string;
  title: string;
  description: string | null;
  commentCount: number;
  status: ThreadStatus;
  lastCommentedAt: string;
  createdAt: string;
  updatedAt: string;
  author: CommunityAuthor;
  mountain: ThreadMountain | null;
}

export interface ThreadDetail extends ThreadSummary {
  safetyNotice: string;
}

export interface CommentItem {
  id: string;
  threadId: string;
  content: string;
  createdAt: string;
  updatedAt: string;
  author: CommunityAuthor;
}

export interface PublicProfile {
  userId: string;
  nickname: string;
  avatarUrl: string | null;
  bio: string | null;
  profileRegistered: boolean;
}

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  limit: number;
  totalCount: number;
  hasNext: boolean;
}

export interface ThreadFilters {
  keyword?: string;
  status?: ThreadStatus;
  mountainId?: string;
  createdFrom?: string;
  createdTo?: string;
  page?: number;
  limit?: number;
}

export interface CreateThreadInput {
  title: string;
  description?: string | null;
  mountainId?: string | null;
}

export interface UpdateThreadInput extends CreateThreadInput {
  updatedAt: string;
}

export interface UpdateCommentInput {
  content: string;
  updatedAt: string;
}

export type ReportTargetType = 'thread' | 'comment';

export type ReportReasonCode =
  | 'nuisance'
  | 'defamation'
  | 'dangerous_information'
  | 'personal_information'
  | 'commercial_solicitation'
  | 'copyright'
  | 'other';

export interface CreateReportInput {
  targetType: ReportTargetType;
  targetId: string;
  reasonCode: ReportReasonCode;
  detail?: string;
}

export interface ReportItem {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reasonCode: ReportReasonCode;
  detail: string | null;
  status: string;
  createdAt: string;
}
