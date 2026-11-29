import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { assertProductionSecrets } from '../src/config/env.js';
import { closeDb, createPgliteClient, setDbForTests } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';
import { createAiRateLimiter } from '../src/middlewares/rateLimiter.js';
import {
  clearSecurityEventsForTests,
  getRecentSecurityEvents,
  logSecurityEvent,
} from '../src/utils/securityLogger.js';
import { assertAllowedOutboundUrl, isSafePublicHttpUrl } from '../src/utils/urlSecurity.js';

describe('OWASP Top 10 Security Hardening Verification', () => {
  let adminToken: string;
  let userToken: string;

  beforeAll(async () => {
    const db = createPgliteClient('memory://');
    setDbForTests(db);
    await runMigrations(db);
    await seedDatabase(db);

    const app = createApp();
    const [adminRes, userRes] = await Promise.all([
      request(app).post('/api/auth/login').send({
        email: 'admin@prompthub.dev',
        password: 'Admin123!',
      }),
      request(app).post('/api/auth/login').send({
        email: 'son@prompthub.dev',
        password: 'PromptHub123!',
      }),
    ]);

    adminToken = adminRes.body.token;
    userToken = userRes.body.token;
  });

  afterAll(async () => {
    await closeDb();
  });

  it('A01/A05: sets strict CSP, X-Frame-Options, Referrer-Policy, X-Request-Id, and no-store on sensitive routes', async () => {
    const app = createApp();

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.headers['x-content-type-options']).toBe('nosniff');
    expect(health.headers['x-frame-options']).toBe('DENY');
    expect(health.headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(health.headers['content-security-policy']).toContain("default-src 'self'");
    expect(health.headers['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(health.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/i);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.headers['cache-control']).toContain('no-store');

    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.headers['cache-control']).toContain('no-store');
  });

  it('A02/A08: rejects alg:none forged JWTs and fails fast on weak production JWT_SECRET', async () => {
    const app = createApp();

    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString(
      'base64url',
    );
    const payload = Buffer.from(
      JSON.stringify({
        sub: '1',
        username: 'admin',
        email: 'admin@prompthub.dev',
        role: 'ADMIN',
      }),
    ).toString('base64url');
    const forgedToken = `${header}.${payload}.`;

    const res = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${forgedToken}`);
    expect(res.status).toBe(401);

    expect(() =>
      assertProductionSecrets({
        NODE_ENV: 'production',
        JWT_SECRET: 'dev-only-change-me-in-production-32-chars',
      }),
    ).toThrow(/JWT_SECRET/i);

    expect(() =>
      assertProductionSecrets({
        NODE_ENV: 'production',
        JWT_SECRET: 'short-secret',
      }),
    ).toThrow(/JWT_SECRET/i);

    expect(() =>
      assertProductionSecrets({
        NODE_ENV: 'production',
        JWT_SECRET: 'a-strong-randomly-generated-64-char-production-secret-key-012345',
      }),
    ).not.toThrow();
  });

  it('A04/LLM10: enforces AI endpoint rate limiting with 429 RATE_LIMITED', async () => {
    const aiApp = express();
    aiApp.post('/ai-probe', createAiRateLimiter(2), (_req, res) => {
      res.status(200).json({ ok: true });
    });

    expect((await request(aiApp).post('/ai-probe')).status).toBe(200);
    expect((await request(aiApp).post('/ai-probe')).status).toBe(200);

    const limited = await request(aiApp).post('/ai-probe');
    expect(limited.status).toBe(429);
    expect(limited.body.error.code).toBe('RATE_LIMITED');
  });

  it('A07/A09: records redacted security audit events for failed logins and RBAC denials', async () => {
    clearSecurityEventsForTests();
    const app = createApp();

    logSecurityEvent('AUTH_LOGIN_FAILED', {
      identifier: 'unknown_user',
      password: 'SuperSecretPassword123!',
      token: 'raw-jwt-token',
    });

    await request(app).post('/api/auth/login').send({
      email: 'nobody_here',
      password: 'WrongPassword1!',
    });

    await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${userToken}`);

    const events = getRecentSecurityEvents();
    const redactedEvent = events.find((e) => e.details.identifier === 'unknown_user');
    expect(redactedEvent?.details.password).toBe('[REDACTED]');
    expect(redactedEvent?.details.token).toBe('[REDACTED]');

    expect(events.some((e) => e.event === 'AUTH_LOGIN_FAILED')).toBe(true);
    expect(events.some((e) => e.event === 'RBAC_ACCESS_DENIED')).toBe(true);
  });

  it('A10/A03: blocks SSRF metadata/loopback/private URLs in curated skills and outbound fetches', async () => {
    expect(isSafePublicHttpUrl('https://github.com/anthropics/skills')).toBe(true);
    expect(isSafePublicHttpUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
    expect(isSafePublicHttpUrl('http://127.0.0.1:4000/api/health')).toBe(false);
    expect(isSafePublicHttpUrl('http://localhost:8080')).toBe(false);
    expect(isSafePublicHttpUrl('http://192.168.1.10/admin')).toBe(false);
    expect(isSafePublicHttpUrl('http://10.0.0.5/internal')).toBe(false);
    expect(isSafePublicHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafePublicHttpUrl('https://user:pass@github.com/org/repo')).toBe(false);

    expect(() =>
      assertAllowedOutboundUrl('https://169.254.169.254/latest', [
        'generativelanguage.googleapis.com',
      ]),
    ).toThrow(/not allowlisted/i);

    expect(
      assertAllowedOutboundUrl(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
        ['generativelanguage.googleapis.com'],
      ).hostname,
    ).toBe('generativelanguage.googleapis.com');

    const app = createApp();
    const ssrfAttempt = await request(app)
      .post('/api/curated-skills')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Internal Metadata Probe',
        harness: 'MCP',
        category: 'Security',
        description: 'Should be rejected by SSRF URL guard',
        repoUrl: 'http://169.254.169.254/latest/meta-data/',
        skillMdContent: '---\nname: ssrf-test\n---\nInstructions',
      });
    expect(ssrfAttempt.status).toBe(422);
    expect(ssrfAttempt.body.error.code).toBe('VALIDATION_ERROR');
  });
});
