import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, createPgliteClient, setDbForTests } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';
import { createAuthRateLimiter } from '../src/middlewares/rateLimiter.js';

describe('Admin API, Curated Skill Detail & Security Hardening', () => {
  let adminToken: string;
  let userToken: string;
  let adminUserId: number;
  let regularUserId: number;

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
    adminUserId = adminRes.body.user.id;
    userToken = userRes.body.token;
    regularUserId = userRes.body.user.id;
  });

  afterAll(async () => {
    await closeDb();
  });

  it('sets helmet security headers and enforces auth rate limiting', async () => {
    const app = createApp();
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.headers['x-content-type-options']).toBe('nosniff');

    const limitedApp = express();
    limitedApp.post('/limited', createAuthRateLimiter(2), (_req, res) => {
      res.status(200).json({ ok: true });
    });

    const r1 = await request(limitedApp).post('/limited');
    const r2 = await request(limitedApp).post('/limited');
    const r3 = await request(limitedApp).post('/limited');
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.body.error.code).toBe('RATE_LIMITED');
  });

  it('fetches curated skill detail by slug and numeric ID, returning 404 when missing', async () => {
    const app = createApp();

    const bySlug = await request(app).get(
      '/api/curated-skills/anthropic-official-agent-skills',
    );
    expect(bySlug.status).toBe(200);
    expect(bySlug.body.skill.slug).toBe('anthropic-official-agent-skills');
    expect(bySlug.body.skill.repoUrl).toBe('https://github.com/anthropics/skills');

    const byId = await request(app).get(`/api/curated-skills/${bySlug.body.skill.id}`);
    expect(byId.status).toBe(200);
    expect(byId.body.skill.title).toBe(bySlug.body.skill.title);

    const missing = await request(app).get('/api/curated-skills/does-not-exist-slug');
    expect(missing.status).toBe(404);
  });

  it('enforces ADMIN RBAC on /api/admin/stats and returns accurate platform counts', async () => {
    const app = createApp();

    const guestRes = await request(app).get('/api/admin/stats');
    expect(guestRes.status).toBe(401);

    const userRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userRes.status).toBe(403);

    const adminRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.stats).toMatchObject({
      totalUsers: 4,
      activeUsers: 4,
      totalEntries: 19,
      publicEntries: 17,
      privateEntries: 2,
      totalCategories: 7,
      totalTags: 14,
      totalCuratedSkills: 6,
    });
    expect(adminRes.body.stats.skillCount).toBeGreaterThanOrEqual(3);
    expect(adminRes.body.stats.promptCount).toBeGreaterThanOrEqual(5);
    expect(adminRes.body.stats.snippetCount).toBeGreaterThanOrEqual(5);
  });

  it('lists users without password hashes and toggles active status with self-protection', async () => {
    const app = createApp();

    const listRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.users).toHaveLength(4);
    for (const u of listRes.body.users) {
      expect(u).not.toHaveProperty('password_hash');
      expect(u).not.toHaveProperty('passwordHash');
    }

    const selfDeactivate = await request(app)
      .patch(`/api/admin/users/${adminUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(selfDeactivate.status).toBe(400);
    expect(selfDeactivate.body.error.code).toBe('SELF_DEACTIVATION_FORBIDDEN');

    const deactivateUser = await request(app)
      .patch(`/api/admin/users/${regularUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });
    expect(deactivateUser.status).toBe(200);
    expect(deactivateUser.body.user.isActive).toBe(false);

    const blockedMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(blockedMe.status).toBe(403);

    const reactivateUser = await request(app)
      .patch(`/api/admin/users/${regularUserId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: true });
    expect(reactivateUser.status).toBe(200);
    expect(reactivateUser.body.user.isActive).toBe(true);

    const restoredMe = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(restoredMe.status).toBe(200);
  });
});
