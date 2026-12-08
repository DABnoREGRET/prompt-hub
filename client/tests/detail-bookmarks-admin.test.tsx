import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';

const ADMIN_USER = {
  id: 1,
  username: 'admin',
  email: 'admin@prompthub.dev',
  role: 'ADMIN' as const,
  isActive: true,
  createdAt: '2026-11-26T08:00:00.000Z',
};

const REGULAR_USER = {
  id: 3,
  username: 'phananh',
  email: 'phan@prompthub.dev',
  role: 'USER' as const,
  isActive: true,
  createdAt: '2026-11-26T08:00:00.000Z',
};

const SKILL_ENTRY = {
  id: 16,
  title: 'TDD Red-Green-Refactor Harness SKILL.md',
  entryType: 'SKILL' as const,
  language: 'markdown',
  description: 'Portable SKILL.md enforcing failing test first and green verification.',
  content: `---
name: test-driven-development
description: Drives logic implementation with strict red-green-refactor verification.
---

# Test-Driven Development

## Workflow
1. Write a failing test covering {{target_module}} edge cases.
2. Implement the minimal fix for {{target_module}}.`,
  visibility: 'PUBLIC' as const,
  authorId: 2,
  authorUsername: 'dabber',
  categoryId: 7,
  categoryName: 'Agent Skills',
  categorySlug: 'agent-skills',
  tags: ['skill-md', 'testing'],
  bookmarkCount: 4,
  isBookmarked: true,
  createdAt: '2026-11-28T08:00:00.000Z',
  updatedAt: '2026-11-28T08:00:00.000Z',
};

const CURATED_SKILL_DETAIL = {
  id: 1,
  title: 'Anthropic Official Agent Skills',
  slug: 'anthropic-official-agent-skills',
  harness: 'Claude Code',
  category: 'Official Registry',
  description: 'Reference repository for SKILL.md specs and modular agent skill authoring.',
  repoUrl: 'https://github.com/anthropics/skills',
  docsUrl: 'https://agentskills.io',
  installCommand: 'npx skills add anthropics/skills',
  skillMdContent: `---
name: skill-creator
description: Create modular SKILL.md packages with crisp triggers and deterministic scripts.
---

# Skill Creator

1. Define narrow trigger phrases for {{domain}}.
2. Keep instructions concise.`,
  tags: ['skill-md', 'ai-harness'],
  isFeatured: true,
  createdBy: 1,
  createdAt: '2026-11-28T08:00:00.000Z',
  updatedAt: '2026-11-28T08:00:00.000Z',
};

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Structured Preview, Curated Skill Detail, Bookmarks & Admin Console', () => {
  it('renders structured YAML frontmatter preview, telemetry, and Raw Source toggle on /entries/:id', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/entries/16')) {
        return new Response(JSON.stringify({ entry: SKILL_ENTRY }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Not found' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    renderAt('/entries/16');
    const user = userEvent.setup();

    expect(
      await screen.findByText('SKILL.md Frontmatter Manifest'),
    ).toBeInTheDocument();
    expect(screen.getByText('test-driven-development')).toBeInTheDocument();
    expect(screen.getByText(/~\d+ tokens/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Prompt Playground')).toBeInTheDocument();

    const rawBtn = screen.getByRole('button', { name: /raw source/i });
    await user.click(rawBtn);
    expect(rawBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText('SKILL.md Frontmatter Manifest')).not.toBeInTheDocument();
    expect(screen.getAllByText(/name: test-driven-development/).length).toBeGreaterThanOrEqual(1);
  });

  it('opens Quick Preview modal on Explore cards and renders /skills/:slug detail page', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/health')) {
        return new Response(
          JSON.stringify({ status: 'ok', service: 'prompt-hub-api', db: 'connected', timestamp: '2026-11-29T10:00:00.000Z' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/categories')) {
        return new Response(JSON.stringify({ categories: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/comments')) {
        return new Response(JSON.stringify({ comments: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/entries')) {
        return new Response(
          JSON.stringify({
            data: [SKILL_ENTRY],
            pagination: { total: 1, page: 1, pageSize: 12, totalPages: 1 },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/curated-skills/anthropic-official-agent-skills')) {
        return new Response(JSON.stringify({ skill: CURATED_SKILL_DETAIL }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Not found' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const user = userEvent.setup();
    const { unmount } = renderAt('/');

    const previewBtn = await screen.findByRole('button', {
      name: /quick preview tdd red-green-refactor harness skill\.md/i,
    });
    await user.click(previewBtn);

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('SKILL.md Frontmatter Manifest')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /close preview/i }));
    unmount();

    renderAt('/skills/anthropic-official-agent-skills');
    expect(
      await screen.findByRole('heading', { name: /anthropic official agent skills/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Claude Code')).toBeInTheDocument();
    expect(screen.getByText('skill-creator')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: /open repository/i }),
    ).toHaveAttribute('href', 'https://github.com/anthropics/skills');
  });

  it('renders /bookmarks list and removes unbookmarked entries immediately', async () => {
    localStorage.setItem('prompthub_token', 'phan-jwt');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ user: REGULAR_USER }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/bookmarks')) {
        return new Response(JSON.stringify({ data: [SKILL_ENTRY] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/entries/16/bookmark') && method === 'DELETE') {
        return new Response(JSON.stringify({ bookmarked: false, bookmarkCount: 3 }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Not found' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    renderAt('/bookmarks');
    const user = userEvent.setup();

    expect(
      await screen.findByText('TDD Red-Green-Refactor Harness SKILL.md'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', {
        name: /remove bookmark for tdd red-green-refactor harness skill\.md/i,
      }),
    );

    await waitFor(() => {
      expect(
        screen.queryByText('TDD Red-Green-Refactor Harness SKILL.md'),
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText(/no bookmarked entries yet/i)).toBeInTheDocument();
  });

  it('renders platform metrics, topic management, and user status toggle on /admin', async () => {
    localStorage.setItem('prompthub_token', 'admin-jwt');
    let users = [ADMIN_USER, REGULAR_USER];
    let categories = [
      { id: 1, name: 'Agent Skills', slug: 'agent-skills', description: 'SKILL.md blueprints', entryCount: 3 },
    ];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ user: ADMIN_USER }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.includes('/curated-skills') && method === 'GET') {
        return new Response(JSON.stringify({ skills: [CURATED_SKILL_DETAIL] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/admin/stats')) {
        return new Response(
          JSON.stringify({
            stats: {
              totalUsers: 4,
              activeUsers: 4,
              totalEntries: 19,
              publicEntries: 17,
              privateEntries: 2,
              snippetCount: 10,
              promptCount: 6,
              skillCount: 3,
              totalCategories: 7,
              totalTags: 14,
              totalBookmarks: 5,
              totalCuratedSkills: 6,
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/admin/users') && method === 'GET') {
        return new Response(JSON.stringify({ users }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/admin/users/3/status') && method === 'PATCH') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        users = users.map((u) =>
          u.id === 3 ? { ...u, isActive: Boolean(body.isActive) } : u,
        );
        return new Response(JSON.stringify({ user: users.find((u) => u.id === 3) }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/categories') && method === 'GET') {
        return new Response(JSON.stringify({ categories }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/categories') && method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        const created = {
          id: 9,
          name: body.name,
          slug: 'observability',
          description: body.description ?? '',
          entryCount: 0,
        };
        categories = [...categories, created];
        return new Response(JSON.stringify({ category: created }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Not found' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    renderAt('/admin');
    const user = userEvent.setup();

    expect(await screen.findByText('Platform Telemetry')).toBeInTheDocument();
    expect(screen.getByText('19')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/topic name/i), 'Observability');
    await user.click(screen.getByRole('button', { name: /add topic/i }));
    expect(await screen.findByText('Observability')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /deactivate phananh/i }));
    expect(
      await screen.findByRole('button', { name: /activate phananh/i }),
    ).toBeInTheDocument();
  });
});
