import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, createPgliteClient, DbClient, setDbForTests } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';
import { getRecentSecurityEvents } from '../src/utils/securityLogger.js';

describe('Persistent Auth & Account Settings API', () => {
  let db: DbClient;

  beforeAll(async () => {
    db = createPgliteClient('memory://');
    setDbForTests(db);
    await runMigrations(db);
    await seedDatabase(db);
  });

  afterAll(async () => {
    await closeDb();
  });

  it('issues 30-day persistent JWT by default / rememberMe=true and 12-hour JWT when rememberMe=false', async () => {
    const app = createApp();

    const persistentRes = await request(app).post('/api/auth/login').send({
      email: 'dab@prompthub.dev',
      password: 'PromptHub123!',
      rememberMe: true,
    });

    expect(persistentRes.status).toBe(200);
    const persistentClaims = jwt.decode(persistentRes.body.token) as jwt.JwtPayload & {
      remember?: boolean;
    };
    expect(persistentClaims.remember).toBe(true);
    expect(Number(persistentClaims.exp) - Number(persistentClaims.iat)).toBeGreaterThanOrEqual(
      29 * 86400,
    );

    const sessionRes = await request(app).post('/api/auth/login').send({
      email: 'dab@prompthub.dev',
      password: 'PromptHub123!',
      rememberMe: false,
    });

    expect(sessionRes.status).toBe(200);
    const sessionClaims = jwt.decode(sessionRes.body.token) as jwt.JwtPayload & {
      remember?: boolean;
    };
    expect(sessionClaims.remember).toBe(false);
    const ttl = Number(sessionClaims.exp) - Number(sessionClaims.iat);
    expect(ttl).toBeLessThanOrEqual(13 * 3600);
    expect(ttl).toBeGreaterThanOrEqual(11 * 3600);
  });

  it('refreshes authenticated session with POST /api/auth/refresh and rejects guests', async () => {
    const app = createApp();

    const guestRes = await request(app).post('/api/auth/refresh');
    expect(guestRes.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'dabber',
      password: 'PromptHub123!',
      rememberMe: false,
    });
    expect(loginRes.status).toBe(200);

    const refreshRes = await request(app)
      .post('/api/auth/refresh')
      .set('Authorization', `Bearer ${loginRes.body.token}`);

    expect(refreshRes.status).toBe(200);
    expect(typeof refreshRes.body.token).toBe('string');
    expect(refreshRes.body.persistent).toBe(false);
    expect(refreshRes.body.user).toMatchObject({
      username: 'dabber',
      email: 'dab@prompthub.dev',
    });

    const refreshedClaims = jwt.decode(refreshRes.body.token) as jwt.JwtPayload & {
      remember?: boolean;
    };
    expect(refreshedClaims.remember).toBe(false);
  });

  it('updates username/email via PATCH /api/auth/me and rejects collisions with 409', async () => {
    const app = createApp();

    const regRes = await request(app).post('/api/auth/register').send({
      username: 'acct_owner',
      email: 'acct.owner@prompthub.dev',
      password: 'Password123!',
    });
    expect(regRes.status).toBe(201);
    const token = regRes.body.token as string;

    // Colliding with seeded user's email
    const emailConflict = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        username: 'acct_owner',
        email: 'dab@prompthub.dev',
      });
    expect(emailConflict.status).toBe(409);
    expect(emailConflict.body.error.code).toBe('EMAIL_TAKEN');

    // Colliding with seeded user's username
    const usernameConflict = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        username: 'dabber',
        email: 'acct.owner@prompthub.dev',
      });
    expect(usernameConflict.status).toBe(409);
    expect(usernameConflict.body.error.code).toBe('USERNAME_TAKEN');

    // Valid update (including keeping/changing own values)
    const updateRes = await request(app)
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        username: 'acct_updated',
        email: 'acct.updated@prompthub.dev',
      });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.user).toMatchObject({
      username: 'acct_updated',
      email: 'acct.updated@prompthub.dev',
    });
    expect(typeof updateRes.body.token).toBe('string');

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${updateRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user).toMatchObject({
      username: 'acct_updated',
      email: 'acct.updated@prompthub.dev',
    });
  });

  it('changes password via PATCH /api/auth/password after verifying current password', async () => {
    const app = createApp();

    const regRes = await request(app).post('/api/auth/register').send({
      username: 'pw_changer',
      email: 'pw.changer@prompthub.dev',
      password: 'OldPassword123!',
    });
    expect(regRes.status).toBe(201);
    const token = regRes.body.token as string;

    const wrongCurrent = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'WrongPassword1!',
        newPassword: 'NewPassword456!',
      });
    expect(wrongCurrent.status).toBe(401);
    expect(wrongCurrent.body.error.code).toBe('INVALID_CREDENTIALS');

    const samePassword = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'OldPassword123!',
        newPassword: 'OldPassword123!',
      });
    expect(samePassword.status).toBe(422);

    const changeRes = await request(app)
      .patch('/api/auth/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: 'OldPassword123!',
        newPassword: 'NewPassword456!',
      });
    expect(changeRes.status).toBe(200);
    expect(changeRes.body.updated).toBe(true);
    expect(typeof changeRes.body.token).toBe('string');
    expect(
      getRecentSecurityEvents().some((evt) => evt.event === 'AUTH_PASSWORD_CHANGED'),
    ).toBe(true);

    const oldLogin = await request(app).post('/api/auth/login').send({
      email: 'pw.changer@prompthub.dev',
      password: 'OldPassword123!',
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'pw_changer',
      password: 'NewPassword456!',
    });
    expect(newLogin.status).toBe(200);
  });
});
