import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';

const SAMPLE_ENTRIES = [
  {
    id: 1,
    title: 'TDD Red-Green-Refactor Harness SKILL.md',
    entryType: 'SKILL' as const,
    language: 'markdown',
    description: 'Portable SKILL.md enforcing failing test first and green verification.',
    content: '---\nname: test-driven-development\ndescription: Drives TDD workflow\n---\n\n1. Write failing test',
    visibility: 'PUBLIC' as const,
    authorId: 2,
    authorUsername: 'dabber',
    categoryId: 1,
    categoryName: 'Agent Skills',
    categorySlug: 'agent-skills',
    tags: ['skill-md', 'testing'],
    bookmarkCount: 4,
    isBookmarked: false,
    createdAt: '2026-11-28T08:00:00.000Z',
    updatedAt: '2026-11-28T08:00:00.000Z',
  },
];

const SAMPLE_CURATED_SKILLS = [
  {
    id: 1,
    title: 'Anthropic Official Agent Skills',
    slug: 'anthropic-official-agent-skills',
    harness: 'Claude Code',
    category: 'Official Registry',
    description: 'Reference SKILL.md specs and document builders.',
    repoUrl: 'https://github.com/anthropics/skills',
    docsUrl: 'https://agentskills.io',
    installCommand: 'npx skills add anthropics/skills',
    skillMdContent: '---\nname: skill-creator\ndescription: Modular SKILL.md packages\n---\n\n1. Define crisp triggers.',
    tags: ['skill-md', 'ai-harness'],
    isFeatured: true,
    createdBy: 1,
    createdAt: '2026-11-28T08:00:00.000Z',
    updatedAt: '2026-11-28T08:00:00.000Z',
  },
];

function renderAppAt(path: string) {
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

function mockPublicApis() {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const url = String(input);
    if (url.endsWith('/health')) {
      return new Response(
        JSON.stringify({ status: 'ok', service: 'prompt-hub-api', db: 'connected', timestamp: '2026-12-01T00:00:00.000Z' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.endsWith('/categories')) {
      return new Response(
        JSON.stringify({
          categories: [
            { id: 1, name: 'Agent Skills', slug: 'agent-skills', description: 'Skills', entryCount: 1 },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.includes('/entries/1/comments')) {
      return new Response(JSON.stringify({ comments: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/entries/1')) {
      return new Response(JSON.stringify({ entry: SAMPLE_ENTRIES[0] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/entries')) {
      return new Response(
        JSON.stringify({
          data: SAMPLE_ENTRIES,
          pagination: { total: 1, page: 1, pageSize: 12, totalPages: 1 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    if (url.endsWith('/curated-skills')) {
      return new Response(JSON.stringify({ skills: SAMPLE_CURATED_SKILLS }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Not found' } }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

async function runAxe(container: HTMLElement) {
  const results = await axe.run(container, {
    rules: {
      // jsdom does not compute CSS layout/colors
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

describe('WCAG 2.2 AA Accessibility Engineering Verification', () => {
  it('passes axe-core checks on Explore, Curated Skills, Entry Detail, Login, and Register views', async () => {
    mockPublicApis();

    for (const route of ['/', '/skills', '/entries/1', '/login', '/register']) {
      const { container, unmount } = renderAppAt(route);
      if (route === '/') {
        await screen.findByText('TDD Red-Green-Refactor Harness SKILL.md');
      } else if (route === '/skills') {
        await screen.findByText('Anthropic Official Agent Skills');
      } else if (route === '/entries/1') {
        await screen.findByText('SKILL.md Frontmatter Manifest');
      }
      await runAxe(container);
      unmount();
    }
  });

  it('supports Escape close and focus restoration on Quick Preview modal dialog', async () => {
    mockPublicApis();
    const user = userEvent.setup();
    renderAppAt('/');

    const previewTrigger = await screen.findByRole('button', {
      name: /quick preview tdd red-green-refactor harness skill\.md/i,
    });
    previewTrigger.focus();
    await user.click(previewTrigger);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog.contains(document.activeElement)).toBe(true);

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(previewTrigger);
  });

  it('supports keyboard ArrowRight/ArrowLeft/Home/End navigation on hero specimen tabs and linked tabpanel', async () => {
    mockPublicApis();
    const user = userEvent.setup();
    renderAppAt('/');

    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(3);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[0]).toHaveAttribute('tabindex', '0');
    expect(tabs[1]).toHaveAttribute('tabindex', '-1');

    tabs[0].focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(tabs[1]);
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[1]).toHaveAttribute('aria-controls');

    const panel = screen.getByRole('tabpanel');
    expect(panel).toHaveAttribute('aria-labelledby', tabs[1].id);

    await user.keyboard('{End}');
    expect(document.activeElement).toBe(tabs[2]);
    expect(tabs[2]).toHaveAttribute('aria-selected', 'true');

    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(tabs[0]);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('wires aria-invalid, aria-describedby, main landmark tabIndex, and mobile menu Escape close', async () => {
    mockPublicApis();
    const user = userEvent.setup();
    renderAppAt('/login');

    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('id', 'main-content');
    expect(main).toHaveAttribute('tabindex', '-1');

    const menuToggle = screen.getByRole('button', { name: /toggle navigation menu/i });
    expect(menuToggle).toHaveAttribute('aria-controls', 'mobile-navigation');
    await user.click(menuToggle);
    expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: /mobile navigation/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    const identifierInput = screen.getByLabelText(/email or username/i);
    expect(identifierInput).toHaveAttribute('aria-invalid', 'true');
    const errorId = identifierInput.getAttribute('aria-describedby');
    expect(errorId).toBeTruthy();
    expect(document.getElementById(errorId!)).toHaveTextContent(/valid email or username/i);
  });
});
