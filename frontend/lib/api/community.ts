import type {
  CommentItem,
  CreateReportInput,
  CreateThreadInput,
  PaginatedResponse,
  PublicProfile,
  ReportItem,
  ThreadDetail,
  ThreadFilters,
  ThreadSummary,
  UpdateCommentInput,
  UpdateThreadInput,
} from '@/types/community';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type ApiErrorBody = {
  error?: { code?: string; message?: string; details?: unknown[] };
  message?: string | string[];
};

export class CommunityApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details: unknown[] = [],
  ) {
    super(message);
    this.name = 'CommunityApiError';
  }
}

async function communityFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });
  const isJson = response.headers.get('content-type')?.includes('application/json');
  const body = isJson ? ((await response.json()) as ApiErrorBody) : undefined;

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      const next = `${window.location.pathname}${window.location.search}`;
      window.location.assign(`/sign-in?next=${encodeURIComponent(next)}`);
    }
    const fallback = Array.isArray(body?.message) ? body.message.join('、') : body?.message;
    throw new CommunityApiError(
      body?.error?.message ?? fallback ?? '通信に失敗しました。',
      response.status,
      body?.error?.code,
      body?.error?.details,
    );
  }
  return body as T;
}

function toQuery(values: object): string {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  const query = params.toString();
  return query ? `?${query}` : '';
}

export const communityApi = {
  findThreads(filters: ThreadFilters) {
    return communityFetch<PaginatedResponse<ThreadSummary>>(
      `/api/community/threads${toQuery(filters)}`,
    );
  },
  findThread(id: string) {
    return communityFetch<ThreadDetail>(`/api/community/threads/${id}`);
  },
  createThread(input: CreateThreadInput) {
    return communityFetch<ThreadSummary>('/api/community/threads', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  updateThread(id: string, input: UpdateThreadInput) {
    return communityFetch<ThreadSummary>(`/api/community/threads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  removeThread(id: string) {
    return communityFetch<void>(`/api/community/threads/${id}`, { method: 'DELETE' });
  },
  findComments(threadId: string, page: number, limit: number) {
    return communityFetch<PaginatedResponse<CommentItem>>(
      `/api/community/threads/${threadId}/comments${toQuery({ page, limit })}`,
    );
  },
  createComment(threadId: string, content: string) {
    return communityFetch<CommentItem>(`/api/community/threads/${threadId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  },
  updateComment(id: string, input: UpdateCommentInput) {
    return communityFetch<CommentItem>(`/api/community/comments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  removeComment(id: string) {
    return communityFetch<void>(`/api/community/comments/${id}`, { method: 'DELETE' });
  },
  createReport(input: CreateReportInput) {
    return communityFetch<ReportItem>('/api/community/reports', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  findMyReports(page: number, limit: number) {
    return communityFetch<PaginatedResponse<ReportItem>>(
      `/api/community/reports/mine${toQuery({ page, limit })}`,
    );
  },
  findPublicProfile(userId: string) {
    return communityFetch<PublicProfile>(`/api/community/users/${userId}/profile`);
  },
};

export function communityErrorMessage(error: unknown): string {
  return error instanceof CommunityApiError ? error.message : '予期しないエラーが発生しました。';
}
