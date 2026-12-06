export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1/generator';

export const BACKEND_PROXY_URL = API_BASE_URL.replace(/\/generator\/?$/, '');

const API_KEY_STORAGE_KEY = 'generator_api_key';

export const AUTH_REQUIRED_EVENT = 'generator:auth-required';

let authRequiredNotified = false;

export function getStoredApiKey(): string | null {
  return localStorage.getItem(API_KEY_STORAGE_KEY);
}

export function setStoredApiKey(key: string): void {
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
  authRequiredNotified = false;
}

function resolveApiKey(): string | null {
  return getStoredApiKey() || import.meta.env.VITE_GENERATOR_API_KEY || null;
}

function notifyAuthRequired(): void {
  if (authRequiredNotified) return;
  authRequiredNotified = true;
  window.dispatchEvent(new CustomEvent(AUTH_REQUIRED_EVENT));
}

export interface ApiResponse<T = unknown> {
  data: T;
  success: boolean;
  message?: string;
  timestamp?: string;
}

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {},
  useBackendProxy: boolean = false
): Promise<T> {
  const baseUrl = useBackendProxy ? BACKEND_PROXY_URL : API_BASE_URL;

  const headers = new Headers(options.headers || {});

  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const apiKey = resolveApiKey();
  if (apiKey) {
    headers.set('X-API-Key', apiKey);
  }

  const url = `${baseUrl.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 403) {
        notifyAuthRequired();
        throw new ApiError('API key is required or invalid', response.status, errorBody);
      }
      throw new ApiError(
        errorBody?.message || `HTTP Error ${response.status}: ${response.statusText}`,
        response.status,
        errorBody
      );
    }

    authRequiredNotified = false;

    if (response.status === 204) {
      return {} as T;
    }

    return (await response.json()) as T;
  } catch (err: unknown) {
    if (err instanceof ApiError) {
      throw err;
    }
    const message = err instanceof Error ? err.message : 'Unknown network error';
    throw new ApiError(message, 0);
  }
}