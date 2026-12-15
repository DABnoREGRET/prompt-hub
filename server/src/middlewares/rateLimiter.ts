import rateLimit, {
  ipKeyGenerator,
  type ClientRateLimitInfo,
  type Options,
  type Store,
} from 'express-rate-limit';
import { env } from '../config/env.js';
import { logSecurityEvent } from '../utils/securityLogger.js';

/**
 * In-memory fixed-window rate-limit store without background `setInterval` timers,
 * making it safe to instantiate at module/app setup time in Cloudflare Workers.
 */
class TimerFreeMemoryStore implements Store {
  public readonly localKeys = true;
  private windowMs = 15 * 60 * 1000;
  private readonly hits = new Map<string, { totalHits: number; resetAt: number }>();

  init(options: Options): void {
    this.windowMs = options.windowMs;
  }

  private pruneIfNeeded(now: number): void {
    if (this.hits.size < 1000) return;
    for (const [key, entry] of this.hits) {
      if (entry.resetAt <= now) {
        this.hits.delete(key);
      }
    }
  }

  get(key: string): ClientRateLimitInfo | undefined {
    const now = Date.now();
    const existing = this.hits.get(key);
    if (!existing || existing.resetAt <= now) {
      if (existing) this.hits.delete(key);
      return undefined;
    }
    return {
      totalHits: existing.totalHits,
      resetTime: new Date(existing.resetAt),
    };
  }

  increment(key: string): ClientRateLimitInfo {
    const now = Date.now();
    this.pruneIfNeeded(now);
    const existing = this.hits.get(key);
    if (!existing || existing.resetAt <= now) {
      const resetAt = now + this.windowMs;
      this.hits.set(key, { totalHits: 1, resetAt });
      return { totalHits: 1, resetTime: new Date(resetAt) };
    }
    existing.totalHits += 1;
    return {
      totalHits: existing.totalHits,
      resetTime: new Date(existing.resetAt),
    };
  }

  decrement(key: string): void {
    const existing = this.hits.get(key);
    if (existing && existing.totalHits > 0) {
      existing.totalHits -= 1;
    }
  }

  resetKey(key: string): void {
    this.hits.delete(key);
  }

  resetAll(): void {
    this.hits.clear();
  }
}

function createScopedRateLimiter(options: {
  scope: string;
  windowMs: number;
  limit: number;
  message: string;
}) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: true,
    legacyHeaders: false,
    store: new TimerFreeMemoryStore(),
    keyGenerator: (req) => {
      const cfIp = req.headers['cf-connecting-ip'];
      if (typeof cfIp === 'string' && cfIp.trim()) {
        return ipKeyGenerator(cfIp.trim());
      }
      return req.ip ? ipKeyGenerator(req.ip) : 'unknown-client';
    },
    validate: {
      ip: false,
      xForwardedForHeader: false,
    },
    handler: (req, res) => {
      logSecurityEvent('RATE_LIMIT_EXCEEDED', {
        scope: options.scope,
        method: req.method,
        path: req.originalUrl,
        ip: req.ip,
      });
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: options.message,
        },
      });
    },
  });
}

export function createAuthRateLimiter(maxRequests?: number) {
  return createScopedRateLimiter({
    scope: 'auth',
    windowMs: 15 * 60 * 1000,
    limit: maxRequests ?? (env.NODE_ENV === 'test' ? 500 : 25),
    message: 'Too many authentication attempts, please try again later.',
  });
}

export function createAiRateLimiter(maxRequests?: number) {
  return createScopedRateLimiter({
    scope: 'ai',
    windowMs: 15 * 60 * 1000,
    limit: maxRequests ?? (env.NODE_ENV === 'test' ? 500 : 20),
    message: 'Too many AI analysis requests, please try again shortly.',
  });
}

export function createApiRateLimiter(maxRequests?: number) {
  return createScopedRateLimiter({
    scope: 'api',
    windowMs: 15 * 60 * 1000,
    limit: maxRequests ?? (env.NODE_ENV === 'test' ? 2000 : 300),
    message: 'Rate limit exceeded. Please slow down your requests.',
  });
}
