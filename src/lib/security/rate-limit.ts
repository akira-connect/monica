/**
 * In-memory sliding-window rate limiter.
 *
 * Designed for AWS Amplify Gen 3 (Lambda-backed Next.js). Each Lambda
 * instance maintains its own window, so the effective global limit is
 * `limit × concurrent_instances`. This is acceptable because:
 *
 *   1. The DB quota gate is the ultimate server-side protection.
 *   2. This limiter prevents burst abuse (100 requests in 1 second)
 *      that could slip past the quota gate due to concurrent in-flight
 *      requests all passing the count check before any completes.
 *   3. Zero external dependencies - no Redis, no Upstash, no DynamoDB.
 *
 * Usage:
 *   const limiter = createRateLimiter({ limit: 5, windowMs: 60_000 });
 *   if (!limiter.check(userId)) return new Response('Too many requests', { status: 429 });
 */

interface RateLimiterOptions {
  /** Maximum requests per window per key. */
  limit: number;
  /** Window duration in milliseconds. */
  windowMs: number;
  /** Maximum number of keys to track (LRU eviction). Default: 10_000. */
  maxKeys?: number;
}

interface RateLimiterEntry {
  timestamps: number[];
  lastAccess: number;
}

interface RateLimiter {
  /** Returns true if the request is allowed, false if rate-limited. */
  check: (key: string) => boolean;
  /** Returns remaining requests in the current window for a key. */
  remaining: (key: string) => number;
}

export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const { limit, windowMs, maxKeys = 10_000 } = options;
  const store = new Map<string, RateLimiterEntry>();

  // Periodic cleanup of expired entries (every 60s)
  const cleanupInterval = setInterval(() => {
    const now = Date.now();
    const cutoff = now - windowMs;
    for (const [key, entry] of store) {
      // Remove entries with no recent timestamps and no recent access
      if (entry.lastAccess < cutoff) {
        store.delete(key);
      }
    }
  }, 60_000);
  // Don't block Lambda shutdown
  if (cleanupInterval.unref) cleanupInterval.unref();

  function getValidTimestamps(key: string, now: number): number[] {
    const entry = store.get(key);
    if (!entry) return [];
    const cutoff = now - windowMs;
    return entry.timestamps.filter((t) => t > cutoff);
  }

  function evictIfNeeded(): void {
    if (store.size <= maxKeys) return;
    // Evict oldest-accessed entry
    let oldestKey: string | null = null;
    let oldestTime = Infinity;
    for (const [key, entry] of store) {
      if (entry.lastAccess < oldestTime) {
        oldestTime = entry.lastAccess;
        oldestKey = key;
      }
    }
    if (oldestKey) store.delete(oldestKey);
  }

  return {
    check(key: string): boolean {
      const now = Date.now();
      const timestamps = getValidTimestamps(key, now);

      if (timestamps.length >= limit) {
        // Update access time but don't add timestamp
        const entry = store.get(key);
        if (entry) entry.lastAccess = now;
        return false;
      }

      timestamps.push(now);
      store.set(key, { timestamps, lastAccess: now });
      evictIfNeeded();
      return true;
    },

    remaining(key: string): number {
      const now = Date.now();
      const timestamps = getValidTimestamps(key, now);
      return Math.max(0, limit - timestamps.length);
    },
  };
}

// ── Pre-configured limiters for credit-burning routes ──────

/** /api/generate - 5 requests per 60 seconds per user.
 *  Each request can create 1-4 Runway tasks + 1-4 Bedrock calls.
 *  At 4 variations × 5 requests = 20 images in 60s - that's generous. */
export const generateLimiter = createRateLimiter({
  limit: 5,
  windowMs: 60_000,
});

/** /api/caption - 10 requests per 60 seconds per user.
 *  Captions are cheap (single Bedrock call each) but still cost tokens. */
export const captionLimiter = createRateLimiter({
  limit: 10,
  windowMs: 60_000,
});
