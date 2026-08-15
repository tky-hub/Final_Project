import type {
  AdminCategory,
  AdminMountain,
  AdminSacredPlace,
  MountainInput,
  SacredPlaceInput,
  SaveResult,
  AdminPlaceRegistrationRequest,
} from '@/types/admin-place';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type ApiErrorBody = {
  error?: { code?: string; message?: string; details?: unknown[] };
  message?: string | string[];
};

export class AdminPlacesApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details: unknown[] = [],
  ) {
    super(message);
    this.name = 'AdminPlacesApiError';
  }
}

async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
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
    const fallback = Array.isArray(body?.message) ? body.message.join('、') : body?.message;
    throw new AdminPlacesApiError(
      body?.error?.message ?? fallback ?? '通信に失敗しました。',
      response.status,
      body?.error?.code,
      body?.error?.details,
    );
  }
  return body as T;
}

function keywordQuery(keyword: string) {
  const value = keyword.trim();
  return value ? `?keyword=${encodeURIComponent(value)}` : '';
}

export const adminPlacesApi = {
  findMountains(keyword = '') {
    return adminFetch<AdminMountain[]>(`/api/admin/mountains${keywordQuery(keyword)}`);
  },
  findMountain(id: string) {
    return adminFetch<AdminMountain>(`/api/admin/mountains/${id}`);
  },
  createMountain(input: MountainInput) {
    return adminFetch<SaveResult<AdminMountain>>('/api/admin/mountains', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  updateMountain(id: string, input: MountainInput) {
    return adminFetch<SaveResult<AdminMountain>>(`/api/admin/mountains/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  findSacredPlaces(keyword = '') {
    return adminFetch<AdminSacredPlace[]>(`/api/admin/sacred-places${keywordQuery(keyword)}`);
  },
  findSacredPlace(id: string) {
    return adminFetch<AdminSacredPlace>(`/api/admin/sacred-places/${id}`);
  },
  createSacredPlace(input: SacredPlaceInput) {
    return adminFetch<SaveResult<AdminSacredPlace>>('/api/admin/sacred-places', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },
  updateSacredPlace(id: string, input: SacredPlaceInput) {
    return adminFetch<SaveResult<AdminSacredPlace>>(`/api/admin/sacred-places/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },
  findCategories() {
    return adminFetch<AdminCategory[]>('/api/categories');
  },
  findPlaceRegistrationRequests(status = 'pending') {
    return adminFetch<AdminPlaceRegistrationRequest[]>(
      `/api/admin/place-registration-requests?status=${encodeURIComponent(status)}`,
    );
  },
  reviewPlaceRegistrationRequest(
    id: string,
    input: { status: 'approved'; approvedPlaceId: string } | { status: 'rejected'; rejectionReason: string },
  ) {
    return adminFetch<AdminPlaceRegistrationRequest>(
      `/api/admin/place-registration-requests/${id}`,
      { method: 'PATCH', body: JSON.stringify(input) },
    );
  },
};

export function adminPlacesErrorMessage(error: unknown) {
  return error instanceof AdminPlacesApiError
    ? error.message
    : '予期しないエラーが発生しました。時間をおいて再度お試しください。';
}
