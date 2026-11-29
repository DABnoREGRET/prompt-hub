import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { closeDb, createPgliteClient, setDbForTests } from '../src/db/client.js';
import { runMigrations } from '../src/db/migrate.js';
import { seedDatabase } from '../src/db/seed.js';
import {
  analyzeContentService,
  isFreeOpenRouterModel,
  resolveFreeOpenRouterModel,
} from '../src/services/ai.service.js';

describe('AI Vault Assistant API (/api/ai/analyze)', () => {
  let token: string;

  beforeAll(async () => {
    const db = createPgliteClient('memory://');
    setDbForTests(db);
    await runMigrations(db);
    await seedDatabase(db);

    const app = createApp();
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'dab@prompthub.dev',
      password: 'PromptHub123!',
    });
    token = loginRes.body.token;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await closeDb();
  });

  it('rejects unauthenticated requests with 401 and invalid payloads with 422', async () => {
    const app = createApp();

    const guestRes = await request(app).post('/api/ai/analyze').send({
      mode: 'explain',
      entryType: 'SNIPPET',
      language: 'typescript',
      content: 'export const add = (a: number, b: number) => a + b;',
    });
    expect(guestRes.status).toBe(401);

    const invalidRes = await request(app)
      .post('/api/ai/analyze')
      .set('Authorization', `Bearer ${token}`)
      .send({
        mode: 'rewrite-everything',
        entryType: 'SNIPPET',
        language: 'typescript',
        content: 'short',
      });
    expect(invalidRes.status).toBe(422);
    expect(invalidRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns deterministic heuristic analysis for explain, improve, and suggest-tags modes', async () => {
    const app = createApp();

    const explainRes = await request(app)
      .post('/api/ai/analyze')
      .set('Authorization', `Bearer ${token}`)
      .send({
        mode: 'explain',
        entryType: 'PROMPT',
        language: 'markdown',
        title: 'Security Reviewer',
        content:
          'You are a senior security engineer. Review {{language}} diff for {{service_name}} against OWASP Top 10 and list concrete fixes.',
      });

    expect(explainRes.status).toBe(200);
    expect(explainRes.body.analysis).toMatchObject({
      mode: 'explain',
      source: 'heuristic',
    });
    expect(explainRes.body.analysis.detectedVariables).toEqual([
      'language',
      'service_name',
    ]);
    expect(explainRes.body.analysis.summary.length).toBeGreaterThan(10);
    expect(Array.isArray(explainRes.body.analysis.suggestions)).toBe(true);
    expect(explainRes.body.analysis.suggestions.length).toBeGreaterThanOrEqual(1);

    const improveRes = await request(app)
      .post('/api/ai/analyze')
      .set('Authorization', `Bearer ${token}`)
      .send({
        mode: 'improve',
        entryType: 'PROMPT',
        language: 'markdown',
        title: 'Quick Bug Triage',
        content: 'Analyze error log {{error_message}} for our backend service.',
      });
    expect(improveRes.status).toBe(200);
    expect(improveRes.body.analysis.improvedContent).toContain('{{error_message}}');
    expect(improveRes.body.analysis.improvedContent.length).toBeGreaterThan(60);

    const tagsRes = await request(app)
      .post('/api/ai/analyze')
      .set('Authorization', `Bearer ${token}`)
      .send({
        mode: 'suggest-tags',
        entryType: 'SNIPPET',
        language: 'typescript',
        title: 'Postgres Zod Express Middleware',
        content:
          'import { z } from "zod"; export async function validateQuery(req, res, next) { next(); }',
      });
    expect(tagsRes.status).toBe(200);
    expect(tagsRes.body.analysis.suggestedTags.length).toBeGreaterThanOrEqual(2);
    expect(tagsRes.body.analysis.suggestedTags.length).toBeLessThanOrEqual(8);
    expect(tagsRes.body.analysis.suggestedTags).toContain('typescript');
  });

  it('enforces OpenRouter free-only model selection and parses OpenRouter JSON responses', async () => {
    expect(isFreeOpenRouterModel('openrouter/free')).toBe(true);
    expect(isFreeOpenRouterModel('meta-llama/llama-3.3-70b-instruct:free')).toBe(true);
    expect(isFreeOpenRouterModel('openai/gpt-4o')).toBe(false);
    expect(isFreeOpenRouterModel('anthropic/claude-3.5-sonnet')).toBe(false);

    expect(resolveFreeOpenRouterModel('openai/gpt-4o')).toBe('openrouter/free');
    expect(resolveFreeOpenRouterModel('google/gemma-3-27b-it:free')).toBe(
      'google/gemma-3-27b-it:free',
    );

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          model: 'meta-llama/llama-3.3-70b-instruct:free',
          choices: [
            {
              message: {
                content:
                  '```json\n{"summary":"Validates Express request bodies using Zod.","suggestions":["Keep error envelope standardized"],"suggestedTags":["express","zod","typescript"]}\n```',
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    const result = await analyzeContentService(
      {
        mode: 'explain',
        entryType: 'SNIPPET',
        language: 'typescript',
        title: 'Zod Body Validator',
        content: 'export const validate = (schema) => (req, res, next) => next();',
      },
      {
        openRouterApiKey: 'test-openrouter-key',
        openRouterModel: 'openai/gpt-4o',
      },
    );

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchSpy.mock.calls[0];
    expect(String(calledUrl)).toBe('https://openrouter.ai/api/v1/chat/completions');
    const sentBody = JSON.parse(String(init?.body ?? '{}')) as { model: string };
    expect(sentBody.model).toBe('openrouter/free');

    expect(result.source).toBe('openrouter');
    expect(result.summary).toContain('Zod');
    expect(result.suggestedTags).toContain('zod');

    // Tolerates null improvedContent and >6 suggestions from free models
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          model: 'particle-ai/particle-1:free',
          choices: [
            {
              message: {
                content: JSON.stringify({
                  summary: 'Concise security prompt.',
                  suggestions: ['s1', 's2', 's3', 's4', 's5', 's6', 's7'],
                  suggestedTags: ['security', 'owasp'],
                  improvedContent: null,
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );
    const resilient = await analyzeContentService(
      {
        mode: 'explain',
        entryType: 'PROMPT',
        language: 'markdown',
        title: 'Null Field Check',
        content: 'Review code changes for OWASP issues.',
      },
      { openRouterApiKey: 'test-openrouter-key' },
    );
    expect(resilient.source).toBe('openrouter');
    expect(resilient.suggestions).toHaveLength(6);
  });
});
