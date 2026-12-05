export const API_CACHE_TTL_MS = 60_000;
export const API_CACHE_PREFIX = 'mp:api-cache:v1:';

export type ApiCacheStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
};

export type CachedApiResponse = {
  status: number;
  body: string;
};

function cacheUrl(url: string): string {
  try {
    const u = new URL(url, 'http://local.invalid');
    return `${u.pathname}${u.search}`;
  } catch {
    return url;
  }
}

function storageKey(url: string): string {
  return `${API_CACHE_PREFIX}${cacheUrl(url)}`;
}

export function shouldCacheApiRequest(url: string, method = 'GET'): boolean {
  if (method.toUpperCase() !== 'GET') return false;
  const path = cacheUrl(url);
  if (!path.startsWith('/api/v1/')) return false;
  if (path.startsWith('/api/v1/payments')) return false;
  if (/^\/api\/v1\/auth\/(login|logout|google)/.test(path)) return false;
  if (path.startsWith('/api/v1/quotes/scrape')) return false;
  if (path.startsWith('/api/v1/exports')) return false;
  return true;
}

function defaultStorage(): ApiCacheStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function readCachedApiResponse(url: string, storage?: ApiCacheStorage | null): CachedApiResponse | null {
  const store = storage ?? defaultStorage();
  if (!store) return null;
  const raw = store.getItem(storageKey(url));
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as { exp: number; status: number; body: string };
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) {
      store.removeItem(storageKey(url));
      return null;
    }
    return { status: parsed.status, body: parsed.body };
  } catch {
    store.removeItem(storageKey(url));
    return null;
  }
}

export function writeCachedApiResponse(
  url: string,
  value: CachedApiResponse,
  ttlMs = API_CACHE_TTL_MS,
  storage?: ApiCacheStorage | null
): void {
  const store = storage ?? defaultStorage();
  if (!store) return;
  store.setItem(
    storageKey(url),
    JSON.stringify({
      exp: Date.now() + ttlMs,
      status: value.status,
      body: value.body,
    })
  );
}

export function invalidateApiCache(storage?: ApiCacheStorage | null): void {
  const store = storage ?? defaultStorage();
  if (!store) return;
  const keys: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k && k.startsWith(API_CACHE_PREFIX)) keys.push(k);
  }
  for (const k of keys) store.removeItem(k);
}

let installed = false;

export function installApiCache(): void {
  if (typeof window === 'undefined' || installed) return;
  installed = true;
  const orig = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url =
      typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const method = (
      init?.method ||
      (typeof input !== 'string' && !(input instanceof URL) ? input.method : 'GET') ||
      'GET'
    ).toUpperCase();

    if (shouldCacheApiRequest(url, method)) {
      const hit = readCachedApiResponse(url);
      if (hit) {
        return new Response(hit.body, {
          status: hit.status,
          headers: { 'content-type': 'application/json', 'x-mp-cache': 'hit' },
        });
      }
    }

    const res = await orig(input as RequestInfo, init);

    if (method !== 'GET' && cacheUrl(url).startsWith('/api/v1/')) {
      invalidateApiCache();
    } else if (shouldCacheApiRequest(url, method) && res.ok) {
      res
        .clone()
        .text()
        .then((body) => writeCachedApiResponse(url, { status: res.status, body }))
        .catch(() => {});
    }

    return res;
  };
}
