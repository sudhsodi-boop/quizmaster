/**
 * Bounded image preloader / cache.
 *
 * Limits (mirrors the reference implementation):
 *  - 24 MiB estimated cache budget
 *  - 32 cached buffers
 *  - 2 concurrent fills
 *  - 10 minute TTL
 */

export interface ImageDiagnostic {
  url: string;
  status: 'pending' | 'loaded' | 'error';
  ms?: number;
  at: number;
}

const MAX_BYTES = 24 * 1024 * 1024;
const MAX_ENTRIES = 32;
const MAX_INFLIGHT = 2;
const TTL_MS = 10 * 60 * 1000;
const ESTIMATED_BYTES = 512 * 1024; // conservative per-image estimate
const LOAD_TIMEOUT_MS = 12000;

interface CacheEntry {
  url: string;
  loadedAt: number;
  bytes: number;
  status: 'loaded' | 'error';
  ms: number;
}

const cache = new Map<string, CacheEntry>();
const diagnostics = new Map<string, ImageDiagnostic>();
let inflight = 0;
const queue: Array<() => void> = [];

function isCacheable(url: string): boolean {
  return !!url && !url.startsWith('data:') && !url.startsWith('blob:');
}

function evictIfNeeded(): void {
  const now = Date.now();
  for (const [url, entry] of cache.entries()) {
    if (now - entry.loadedAt > TTL_MS) cache.delete(url);
  }
  let bytes = 0;
  for (const entry of cache.values()) bytes += entry.bytes;
  // Map preserves insertion order: oldest first
  while ((cache.size > MAX_ENTRIES || bytes > MAX_BYTES) && cache.size > 0) {
    const oldestKey = cache.keys().next().value as string | undefined;
    if (!oldestKey) break;
    const removed = cache.get(oldestKey);
    if (removed) bytes -= removed.bytes;
    cache.delete(oldestKey);
  }
}

function acquireSlot(): Promise<void> {
  if (inflight < MAX_INFLIGHT) {
    inflight += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    queue.push(() => {
      inflight += 1;
      resolve();
    });
  });
}

function releaseSlot(): void {
  inflight = Math.max(0, inflight - 1);
  const next = queue.shift();
  if (next) next();
}

function loadOne(url: string): Promise<ImageDiagnostic> {
  const existing = cache.get(url);
  if (existing && Date.now() - existing.loadedAt < TTL_MS) {
    const diag: ImageDiagnostic = {
      url,
      status: existing.status,
      ms: existing.ms,
      at: existing.loadedAt,
    };
    diagnostics.set(url, diag);
    return Promise.resolve(diag);
  }

  const started = Date.now();
  diagnostics.set(url, { url, status: 'pending', at: started });

  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = (status: 'loaded' | 'error') => {
      if (settled) return;
      settled = true;
      const ms = Date.now() - started;
      cache.set(url, {
        url,
        loadedAt: Date.now(),
        bytes: ESTIMATED_BYTES,
        status,
        ms,
      });
      evictIfNeeded();
      const diag: ImageDiagnostic = { url, status, ms, at: Date.now() };
      diagnostics.set(url, diag);
      resolve(diag);
    };

    const timer = setTimeout(() => finish('error'), LOAD_TIMEOUT_MS);
    img.onload = () => {
      clearTimeout(timer);
      finish('loaded');
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish('error');
    };
    img.src = url;
  });
}

/** Preload a list of image URLs with bounded concurrency. */
export async function preloadImages(urls: string[]): Promise<ImageDiagnostic[]> {
  const unique = Array.from(new Set(urls.filter(isCacheable)));
  const results: ImageDiagnostic[] = [];
  for (const url of unique) {
    await acquireSlot();
    try {
      results.push(await loadOne(url));
    } finally {
      releaseSlot();
    }
  }
  return results;
}

export function getImageDiagnostics(): ImageDiagnostic[] {
  return Array.from(diagnostics.values()).sort((a, b) => b.at - a.at);
}

export function clearImageCache(): void {
  cache.clear();
  diagnostics.clear();
}

export function getCacheStats(): { entries: number; estimatedBytes: number; inflight: number } {
  let bytes = 0;
  for (const entry of cache.values()) bytes += entry.bytes;
  return { entries: cache.size, estimatedBytes: bytes, inflight };
}
