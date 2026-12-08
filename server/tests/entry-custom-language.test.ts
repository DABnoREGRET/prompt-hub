import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, createPgliteClient, DbClient, setDbForTests } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';

describe('Entry custom language', () => {
  let db: DbClient;
  let token: string;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    db = createPgliteClient('memory://');
    setDbForTests(db);
    await runMigrations(db);
    await seedDatabase(db);
    app = createApp();

    const login = await request(app).post('/api/auth/login').send({
      email: 'dab@prompthub.dev',
      password: 'PromptHub123!',
    });
    token = login.body.token;
  });

  afterAll(async () => {
    await closeDb();
  });

  it('accepts a custom language that is not in the predefined frontend list', async () => {
    const res = await request(app)
      .post('/api/entries')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Custom Language Snippet',
        entryType: 'SNIPPET',
        language: 'C++',
        content: 'int main() { return 0; }',
        visibility: 'PUBLIC',
        tags: [],
      });

    expect(res.status).toBe(201);
    expect(res.body.entry.language).toBe('c++');
  });
});
