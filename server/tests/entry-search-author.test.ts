import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, createPgliteClient, DbClient, setDbForTests } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';

describe('Entry search by author username', () => {
  let db: DbClient;
  let dabToken: string;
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
    dabToken = login.body.token;
  });

  afterAll(async () => {
    await closeDb();
  });

  it('returns posts by an author when searching for the author username', async () => {
    const created = await request(app)
      .post('/api/entries')
      .set('Authorization', `Bearer ${dabToken}`)
      .send({
        title: 'Unique Author Search Target',
        entryType: 'SNIPPET',
        language: 'typescript',
        description: 'No matching keyword in description',
        content: 'const unrelated = true;',
        visibility: 'PUBLIC',
        tags: [],
      });
    expect(created.status).toBe(201);
    const entryId = created.body.entry.id as number;

    const byAuthor = await request(app).get('/api/entries').query({ q: 'dabber', pageSize: 50 });
    expect(byAuthor.status).toBe(200);
    expect(byAuthor.body.data.some((entry: { id: number }) => entry.id === entryId)).toBe(true);
    expect(
      byAuthor.body.data.some(
        (entry: { id: number; authorUsername: string }) =>
          entry.id === entryId && entry.authorUsername === 'dabber',
      ),
    ).toBe(true);

    const caseInsensitive = await request(app)
      .get('/api/entries')
      .query({ q: 'DAB', pageSize: 50 });
    expect(caseInsensitive.status).toBe(200);
    expect(caseInsensitive.body.data.some((entry: { id: number }) => entry.id === entryId)).toBe(
      true,
    );

    const noMatch = await request(app)
      .get('/api/entries')
      .query({ q: 'no-such-author-name', pageSize: 50 });
    expect(noMatch.status).toBe(200);
    expect(noMatch.body.data.some((entry: { id: number }) => entry.id === entryId)).toBe(false);
  });
});
