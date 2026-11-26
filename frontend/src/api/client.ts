const BASE_URL = String(import.meta.env.VITE_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');

export interface FieldError {
  field: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: FieldError[];

  constructor(status: number, code: string, message: string, details?: FieldError[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH';
  body?: unknown;
  signal?: AbortSignal;
}

interface ErrorBody {
  error?: { code?: string; message?: string; details?: FieldError[] };
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal } = options;

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      "Can't reach the server. Check that the backend is running and try again.",
    );
  }

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    // empty or non-JSON body
  }

  if (!res.ok) {
    const e = (payload as ErrorBody | null)?.error;
    throw new ApiError(
      res.status,
      e?.code ?? 'UNKNOWN_ERROR',
      e?.message ?? 'Something went wrong. Please try again.',
      e?.details,
    );
  }

  return (payload as { data: T }).data;
}

export const getErrorMessage = (err: unknown): string =>
  err instanceof ApiError ? err.message : 'Something went wrong. Please try again.';