export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1/generator';

export const BACKEND_PROXY_URL = API_BASE_URL.replace(/\/generator\/?$/, '');

const API_KEY_STORAGE_KEY = 'generator_api_key';

export const AUTH_REQUIRED_EVENT = 'generator:auth-required';

let authRequiredNotified = false;

function normalizeApiKey(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value.trim();
  if (!normalized) return null;
  // Fetch API rejects header values with line breaks or other control characters.
  if (/[\u0000-\u001f\u007f]/.test(normalized)) return null;
  return normalized;
}

export function getStoredApiKey(): string | null {
  const stored = localStorage.getItem(API_KEY_STORAGE_KEY);
  const normalized = normalizeApiKey(stored);
  if (stored !== null && normalized === null) {
    localStorage.removeItem(API_KEY_STORAGE_KEY);
  }
  return normalized;
}

export function setStoredApiKey(key: string): void {
  const normalized = normalizeApiKey(key);
  if (!normalized) {
    throw new Error('API key must be a non-empty single-line value');
  }
  localStorage.setItem(API_KEY_STORAGE_KEY, normalized);
  authRequiredNotified = false;
}

function resolveApiKey(): string | null {
  return getStoredApiKey() || normalizeApiKey(import.meta.env.VITE_GENERATOR_API_KEY);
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

  const url = `${baseUrl.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;

  try {
    const apiKey = resolveApiKey();
    if (apiKey) {
      headers.set('X-API-Key', apiKey);
    }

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
