import type { ApiErrorBody } from '../types/api';

export const TOKEN_STORAGE_KEY = 'prompthub_token';
export const USER_STORAGE_KEY = 'prompthub_user';
export const REMEMBER_STORAGE_KEY = 'prompthub_remember';

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api'
).replace(/\/+$/, '');

function readStorage(store: Storage | undefined, key: string): string | null {
  if (!store) return null;
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(
  store: Storage | undefined,
  key: string,
  value: string,
): void {
  if (!store) return;
  try {
    store.setItem(key, value);
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

function removeStorage(store: Storage | undefined, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    // Ignore storage removal errors
  }
}

function getLocal(): Storage | undefined {
  return typeof localStorage === 'undefined' ? undefined : localStorage;
}

function getSession(): Storage | undefined {
  return typeof sessionStorage === 'undefined' ? undefined : sessionStorage;
}

export const tokenStorage = {
  get(): string | null {
    return (
      readStorage(getLocal(), TOKEN_STORAGE_KEY) ??
      readStorage(getSession(), TOKEN_STORAGE_KEY)
    );
  },
  isPersistent(): boolean {
    const localToken = readStorage(getLocal(), TOKEN_STORAGE_KEY);
    if (localToken) return true;
    const sessionToken = readStorage(getSession(), TOKEN_STORAGE_KEY);
    if (sessionToken) return false;
    return readStorage(getLocal(), REMEMBER_STORAGE_KEY) !== 'false';
  },
  set(token: string, remember = true): void {
    const local = getLocal();
    const session = getSession();
    if (remember) {
      writeStorage(local, TOKEN_STORAGE_KEY, token);
      writeStorage(local, REMEMBER_STORAGE_KEY, 'true');
      removeStorage(session, TOKEN_STORAGE_KEY);
    } else {
      writeStorage(session, TOKEN_STORAGE_KEY, token);
      writeStorage(local, REMEMBER_STORAGE_KEY, 'false');
      removeStorage(local, TOKEN_STORAGE_KEY);
      removeStorage(local, USER_STORAGE_KEY);
    }
  },
  getCachedUser<T>(): T | null {
    const raw =
      readStorage(getLocal(), USER_STORAGE_KEY) ??
      readStorage(getSession(), USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  },
  setCachedUser(user: unknown, remember?: boolean): void {
    const persist = remember ?? tokenStorage.isPersistent();
    const serialized = JSON.stringify(user);
    const local = getLocal();
    const session = getSession();
    if (persist) {
      writeStorage(local, USER_STORAGE_KEY, serialized);
      removeStorage(session, USER_STORAGE_KEY);
    } else {
      writeStorage(session, USER_STORAGE_KEY, serialized);
      removeStorage(local, USER_STORAGE_KEY);
    }
  },
  clear(): void {
    const local = getLocal();
    const session = getSession();
    removeStorage(local, TOKEN_STORAGE_KEY);
    removeStorage(local, USER_STORAGE_KEY);
    removeStorage(local, REMEMBER_STORAGE_KEY);
    removeStorage(session, TOKEN_STORAGE_KEY);
    removeStorage(session, USER_STORAGE_KEY);
  },
};

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: Record<string, string[] | undefined>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: Record<string, string[] | undefined>,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = tokenStorage.get();
  const headers = new Headers(options.headers);

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...options,
    headers,
  });

  if (!response) {
    throw new ApiClientError(0, 'NETWORK_ERROR', 'Unable to reach server');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let payload: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  }

  if (!response.ok) {
    const errBody = payload as ApiErrorBody | null;
    throw new ApiClientError(
      response.status,
      errBody?.error?.code || 'REQUEST_FAILED',
      errBody?.error?.message || `Request failed with status ${response.status}`,
      errBody?.error?.details,
    );
  }

  return payload as T;
}
