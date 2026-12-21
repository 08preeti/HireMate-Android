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
  signal?: AbortSignal;
}

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

let unauthorizedHandler: (() => void) | null = null;
let suspendedHandler: ((message: string) => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function setSuspendedHandler(handler: ((message: string) => void) | null): void {
  suspendedHandler = handler;
}

export function buildApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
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
  const externalSignal = options.signal;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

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
    response = await fetch(buildApiUrl(path), {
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
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }

    if (error instanceof Error && error.name === 'AbortError') {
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
  if (externalSignal) {
    externalSignal.removeEventListener('abort', onExternalAbort);
  }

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

    if (response.status === 401 && options.token) {
      unauthorizedHandler?.();
    }

    if (
      response.status === 403 &&
      payload?.code === 'ACCOUNT_SUSPENDED'
    ) {
      suspendedHandler?.(message);
    }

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
  get<T>(path: string, token?: string, options?: Omit<RequestOptions, 'body' | 'token'>): Promise<T> {
    return request<T>('GET', path, { ...options, token });
  },

  post<T>(
    path: string,
    body?: unknown,
    token?: string,
    options?: Omit<RequestOptions, 'body' | 'token'>,
  ): Promise<T> {
    return request<T>('POST', path, { ...options, body, token });
  },

  put<T>(
    path: string,
    body?: unknown,
    token?: string,
    options?: Omit<RequestOptions, 'body' | 'token'>,
  ): Promise<T> {
    return request<T>('PUT', path, { ...options, body, token });
  },

  patch<T>(
    path: string,
    body?: unknown,
    token?: string,
    options?: Omit<RequestOptions, 'body' | 'token'>,
  ): Promise<T> {
    return request<T>('PATCH', path, { ...options, body, token });
  },

  delete<T>(path: string, token?: string, options?: Omit<RequestOptions, 'body' | 'token'>): Promise<T> {
    return request<T>('DELETE', path, { ...options, token });
  },
};

export default api;
