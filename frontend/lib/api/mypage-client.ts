const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

type ApiErrorBody = {
  error?: {
    code?: string;
    message?: string;
    details?: unknown;
  };
  message?: string | string[];
};

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function mypageFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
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
    const fallbackMessage = Array.isArray(body?.message) ? body.message.join('、') : body?.message;

    throw new ApiError(
      body?.error?.message ?? fallbackMessage ?? '通信に失敗しました。',
      response.status,
      body?.error?.code,
      body?.error?.details,
    );
  }

  return body as T;
}
