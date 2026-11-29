import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export function createAuthRateLimiter(maxRequests?: number) {
  const limit = maxRequests ?? (env.NODE_ENV === 'test' ? 500 : 30);

  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: 'RATE_LIMITED',
          message: 'Too many authentication attempts, please try again later.',
        },
      });
    },
  });
}
