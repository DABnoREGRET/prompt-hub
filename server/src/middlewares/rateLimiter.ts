import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { logSecurityEvent } from '../utils/securityLogger.js';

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
