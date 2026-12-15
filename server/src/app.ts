import crypto from 'node:crypto';
import cors from 'cors';
import express, { type RequestHandler } from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createApiRateLimiter } from './middlewares/rateLimiter.js';
import apiRouter from './routes/index.js';

export interface CreateAppOptions {
  beforeApi?: RequestHandler;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    const incomingId = req.headers['x-request-id'];
    const requestId =
      typeof incomingId === 'string' && /^[a-zA-Z0-9-]{8,64}$/.test(incomingId)
        ? incomingId
        : crypto.randomUUID();
    res.setHeader('X-Request-Id', requestId);
    next();
  });

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          baseUri: ["'self'"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          formAction: ["'self'"],
        },
      },
      frameguard: { action: 'deny' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        const normalized = origin?.replace(/\/+$/, '');
        if (!normalized || env.CORS_ORIGINS.includes(normalized)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: false,
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  if (options.beforeApi) {
    app.use('/api', options.beforeApi);
  }
  app.use('/api', createApiRateLimiter(), apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
