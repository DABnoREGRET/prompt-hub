import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, createPgliteClient, DbClient, setDbForTests } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';

describe('Entry comments API', () => {
  let db: DbClient;
  let dabToken: string;
  let phanToken: string;
  let app: ReturnType<typeof createApp>;

  beforeAll(async () => {
    db = createPgliteClient('memory://');
    setDbForTests(db);
    await runMigrations(db);
    await seedDatabase(db);
    app = createApp();

    const [dabRes, phanRes] = await Promise.all([
      request(app).post('/api/auth/login').send({
        email: 'dab@prompthub.dev',
        password: 'PromptHub123!',
      }),
      request(app).post('/api/auth/login').send({
        email: 'phan@prompthub.dev',
        password: 'PromptHub123!',
      }),
    ]);
    dabToken = dabRes.body.token;
    phanToken = phanRes.body.token;
  });

  afterAll(async () => {
    await closeDb();
  });

  async function createPublicEntry(token: string, title = 'Commentable Entry') {
    const res = await request(app)
      .post('/api/entries')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title,
        entryType: 'SNIPPET',
        language: 'typescript',
        content: 'export const answer = 42;',
        visibility: 'PUBLIC',
        tags: [],
      });
    expect(res.status).toBe(201);
    return res.body.entry as { id: number; authorUsername: string };
  }

  it('lists comments publicly and lets authenticated users add trimmed comments', async () => {
    const entry = await createPublicEntry(dabToken);

    const empty = await request(app).get(`/api/entries/${entry.id}/comments`);
    expect(empty.status).toBe(200);
    expect(empty.body.comments).toEqual([]);

    const unauth = await request(app)
      .post(`/api/entries/${entry.id}/comments`)
      .send({ content: 'Hello' });
    expect(unauth.status).toBe(401);

    const created = await request(app)
      .post(`/api/entries/${entry.id}/comments`)
      .set('Authorization', `Bearer ${phanToken}`)
      .send({ content: '  Great snippet!  ' });
    expect(created.status).toBe(201);
    expect(created.body.comment).toMatchObject({
      entryId: entry.id,
      authorUsername: 'phananh',
      content: 'Great snippet!',
    });
    expect(created.body.comment.id).toEqual(expect.any(Number));
    expect(created.body.comment.createdAt).toEqual(expect.any(String));

    const listed = await request(app).get(`/api/entries/${entry.id}/comments`);
    expect(listed.status).toBe(200);
    expect(listed.body.comments).toHaveLength(1);
    expect(listed.body.comments[0]).toMatchObject({
      content: 'Great snippet!',
      authorUsername: 'phananh',
    });
  });

  it('rejects blank comments and comments on missing entries', async () => {
    const entry = await createPublicEntry(dabToken, 'Commentable Entry Blank');

    const blank = await request(app)
      .post(`/api/entries/${entry.id}/comments`)
      .set('Authorization', `Bearer ${dabToken}`)
      .send({ content: '   ' });
    expect(blank.status).toBe(422);

    const missing = await request(app)
      .post('/api/entries/999999/comments')
      .set('Authorization', `Bearer ${dabToken}`)
      .send({ content: 'Hello' });
    expect(missing.status).toBe(404);

    const missingList = await request(app).get('/api/entries/999999/comments');
    expect(missingList.status).toBe(404);
  });

  it('keeps comments on private entries restricted to people who can view the entry', async () => {
    const created = await request(app)
      .post('/api/entries')
      .set('Authorization', `Bearer ${dabToken}`)
      .send({
        title: 'Private Commentable Entry',
        entryType: 'SNIPPET',
        language: 'typescript',
        content: 'export const secret = true;',
        visibility: 'PRIVATE',
        tags: [],
      });
    expect(created.status).toBe(201);
    const entryId = created.body.entry.id as number;

    const anonymousList = await request(app).get(`/api/entries/${entryId}/comments`);
    expect(anonymousList.status).toBe(403);

    const otherUserList = await request(app)
      .get(`/api/entries/${entryId}/comments`)
      .set('Authorization', `Bearer ${phanToken}`);
    expect(otherUserList.status).toBe(403);

    const otherUserCreate = await request(app)
      .post(`/api/entries/${entryId}/comments`)
      .set('Authorization', `Bearer ${phanToken}`)
      .send({ content: 'Can I see this?' });
    expect(otherUserCreate.status).toBe(403);

    const authorCreate = await request(app)
      .post(`/api/entries/${entryId}/comments`)
      .set('Authorization', `Bearer ${dabToken}`)
      .send({ content: 'Author note' });
    expect(authorCreate.status).toBe(201);

    const authorList = await request(app)
      .get(`/api/entries/${entryId}/comments`)
      .set('Authorization', `Bearer ${dabToken}`);
    expect(authorList.status).toBe(200);
    expect(authorList.body.comments).toHaveLength(1);
  });

  it('handles GET and POST /api/entries/8/comments on seeded public entry 8', async () => {
    const initialList = await request(app).get('/api/entries/8/comments');
    expect(initialList.status).toBe(200);
    expect(Array.isArray(initialList.body.comments)).toBe(true);

    const created = await request(app)
      .post('/api/entries/8/comments')
      .set('Authorization', `Bearer ${dabToken}`)
      .send({ content: 'Great OpenAPI prompt template!' });
    expect(created.status).toBe(201);
    expect(created.body.comment).toMatchObject({
      entryId: 8,
      authorUsername: 'dabber',
      content: 'Great OpenAPI prompt template!',
    });

    const afterPost = await request(app).get('/api/entries/8/comments');
    expect(afterPost.status).toBe(200);
    expect(afterPost.body.comments).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          entryId: 8,
          content: 'Great OpenAPI prompt template!',
        }),
      ]),
    );
  });
});
