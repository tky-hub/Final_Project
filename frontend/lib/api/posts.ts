const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export type LocationCandidate = {
  normalizedName: string;
  lat: number;
  lng: number;
  formattedAddress: string;
};

export type RegisteredSite = {
  id: string;
  name: string;
  prefecture: string;
  lat: number;
  lng: number;
};

type ApiErrorBody = {
  error?: { message?: string };
  message?: string | string[];
};

export class PostApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'PostApiError';
  }
}

async function postFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
    cache: 'no-store',
  });
  const contentType = response.headers.get('content-type');
  const body = contentType?.includes('application/json')
    ? ((await response.json()) as ApiErrorBody)
    : undefined;

  if (!response.ok) {
    const message = Array.isArray(body?.message) ? body.message.join('、') : body?.message;
    throw new PostApiError(
      body?.error?.message ?? message ?? '通信に失敗しました。',
      response.status,
    );
  }

  return body as T;
}

export async function resolvePostLocation(prefecture: string, placeName: string) {
  return postFetch<{ candidates: LocationCandidate[] }>('/api/posts/location/resolve', {
    method: 'POST',
    body: JSON.stringify({ prefecture, placeName }),
  });
}

export async function fetchRegisteredSites(keyword: string): Promise<RegisteredSite[]> {
  const query = new URLSearchParams();
  if (keyword) query.set('keyword', keyword);
  const suffix = query.size > 0 ? `?${query}` : '';
  return postFetch<RegisteredSite[]>(`/api/sacred-places${suffix}`);
}

export async function fetchRegisteredSite(id: string): Promise<RegisteredSite | null> {
  const sites = await fetchRegisteredSites('');
  return sites.find((site) => site.id === id) ?? null;
}

export async function uploadPostPhoto(file: File): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  const result = await postFetch<{ photoUrl: string }>('/api/posts/image', {
    method: 'POST',
    body: form,
  });
  return result.photoUrl;
}

type CreatePostInput = {
  photoUrl: string;
  caption?: string;
} & (
  | { siteId: string; location?: never }
  | {
      siteId?: never;
      location: LocationCandidate & { prefecture: string };
    }
);

export async function createPost(input: CreatePostInput) {
  return postFetch<{ postId: string; siteId: string }>('/api/posts', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}
