
import {
  API_BASE_URL,
  API_PREFIX,
  API_TIMEOUT_MS,
} from '../constants/config';

export interface ApiErrorPayload {
  message?: string;
  error?: string;
  code?: string;
  errors?: unknown;
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;
  public readonly details?: unknown;

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

interface RequestOptions {
  body?: unknown;
  token?: string;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

function buildUrl(path: string): string {
  const cleanPath = path.startsWith('/')
    ? path
    : `/${path}`;

  // Prevent /api/api/... if the caller already included /api.
  const apiPath = cleanPath.startsWith('/api/')
    ? cleanPath.slice(4)
    : cleanPath;

  return `${API_BASE_URL}${API_PREFIX}${apiPath}`;
}

async function request<T>(
  method: HttpMethod,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const controller = new AbortController();

  const timeout = setTimeout(() => {
    controller.abort();
  }, options.timeoutMs ?? API_TIMEOUT_MS);

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...options.headers,
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  let response: Response;

  try {
    response = await fetch(buildUrl(path), {
      method,
      headers,
      body:
        options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
      signal: controller.signal,
    });
  } catch (error: unknown) {
    clearTimeout(timeout);

    if (
      error instanceof Error &&
      error.name === 'AbortError'
    ) {
      throw new ApiError(
        'The request timed out. Please try again.',
        0,
        'REQUEST_TIMEOUT',
      );
    }

    throw new ApiError(
      'Unable to connect to the server. Check your internet connection and try again.',
      0,
      'NETWORK_ERROR',
    );
  }

  clearTimeout(timeout);

  let data: unknown = null;

  try {
    const responseText = await response.text();

    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        data = responseText;
      }
    }
  } catch {
    throw new ApiError(
      'Unable to read the server response.',
      response.status,
      'INVALID_RESPONSE',
    );
  }

  if (!response.ok) {
    const payload =
      data && typeof data === 'object'
        ? (data as ApiErrorPayload)
        : undefined;

    const message =
      payload?.message ||
      payload?.error ||
      `Request failed with status ${response.status}.`;

    throw new ApiError(
      message,
      response.status,
      payload?.code,
      payload?.errors,
    );
  }

  return data as T;
}

export const api = {
  get<T>(path: string, token?: string): Promise<T> {
    return request<T>('GET', path, { token });
  },

  post<T>(
    path: string,
    body?: unknown,
    token?: string,
  ): Promise<T> {
    return request<T>('POST', path, { body, token });
  },

  put<T>(
    path: string,
    body?: unknown,
    token?: string,
  ): Promise<T> {
    return request<T>('PUT', path, { body, token });
  },

  patch<T>(
    path: string,
    body?: unknown,
    token?: string,
  ): Promise<T> {
    return request<T>('PATCH', path, { body, token });
  },

  delete<T>(path: string, token?: string): Promise<T> {
    return request<T>('DELETE', path, { token });
  },
};

export default api;
