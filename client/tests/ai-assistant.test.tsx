import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';

const DAB_USER = {
  id: 2,
  username: 'dabber',
  email: 'dab@prompthub.dev',
  role: 'USER' as const,
  isActive: true,
  createdAt: '2026-11-26T08:00:00.000Z',
};

describe('AI Assistant Panel Integration', () => {
  it('runs AI Suggest Tags & Improve in EntryFormPage and applies suggestions to editor fields', async () => {
    localStorage.setItem('prompthub_token', 'dab-jwt');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ user: DAB_USER }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/categories')) {
        return new Response(JSON.stringify({ categories: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/ai/analyze') && method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        if (body.mode === 'suggest-tags') {
          return new Response(
            JSON.stringify({
              analysis: {
                mode: 'suggest-tags',
                source: 'heuristic',
                summary: 'Detected TypeScript schema validation snippet.',
                suggestions: ['Tag with framework and runtime keywords for quick search.'],
                suggestedTags: ['zod', 'express', 'validation'],
                detectedVariables: [],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            analysis: {
              mode: 'improve',
              source: 'heuristic',
              summary: 'Added explicit JSDoc and stricter return typing.',
              suggestions: ['Add JSDoc header documenting parameters and error behavior.'],
              suggestedTags: ['typescript'],
              improvedContent:
                '/** Safely parses schema input */\nexport const parseSafe = (v: unknown) => v;',
              detectedVariables: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'Not found' } }), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    render(
      <MemoryRouter initialEntries={['/new']}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    const contentField = await screen.findByLabelText(/^content/i);
    fireEvent.change(contentField, {
      target: {
        value: 'export const parseSafe = (v: unknown) => v;',
      },
    });

    await user.click(screen.getByRole('button', { name: /suggest tags/i }));

    expect(
      await screen.findByText(/detected typescript schema validation snippet/i),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /apply suggested tags/i }));

    expect(screen.getByRole('button', { name: /remove tag zod/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /remove tag express/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^improve$/i }));
    await user.click(await screen.findByRole('button', { name: /apply improved content/i }));

    await waitFor(() => {
      expect(contentField).toHaveValue(
        '/** Safely parses schema input */\nexport const parseSafe = (v: unknown) => v;',
      );
    });
  });

  it('opens the dockable AI side/bottom panel, switches Left/Right/Bottom dock positions, and closes via Escape', async () => {
    localStorage.setItem('prompthub_token', 'dab-jwt');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ user: DAB_USER }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/categories')) {
        return new Response(JSON.stringify({ categories: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={['/new']}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    const launcher = await screen.findByRole('button', { name: /open ai assistant panel/i });
    const floatingDockBtn = screen.getByRole('button', {
      name: /dockable ai assistant launcher/i,
    });
    expect(floatingDockBtn).toHaveClass('fixed', 'bottom-4', 'right-4');
    expect(floatingDockBtn).not.toHaveClass('btn-tactile');
    expect(floatingDockBtn.className).not.toMatch(/\bhover:/);
    expect(launcher).toHaveAttribute('aria-expanded', 'false');

    await user.click(launcher);

    const drawer = await screen.findByRole('complementary', {
      name: /ai vault assistant/i,
    });
    expect(drawer).toHaveAttribute('data-dock', 'right');

    await user.click(screen.getByRole('button', { name: /dock left/i }));
    expect(drawer).toHaveAttribute('data-dock', 'left');
    expect(localStorage.getItem('prompthub_ai_dock')).toBe('left');

    await user.click(screen.getByRole('button', { name: /dock bottom/i }));
    expect(drawer).toHaveAttribute('data-dock', 'bottom');
    expect(localStorage.getItem('prompthub_ai_dock')).toBe('bottom');

    await user.click(screen.getByRole('button', { name: /dock right/i }));
    expect(drawer).toHaveAttribute('data-dock', 'right');
    expect(localStorage.getItem('prompthub_ai_dock')).toBe('right');

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(
        screen.queryByRole('complementary', { name: /ai vault assistant/i }),
      ).not.toBeInTheDocument();
    });

    // After switching dock to left and closing, the floating dock button stays bottom-right without hover classes
    await user.click(
      await screen.findByRole('button', { name: /open ai assistant panel/i }),
    );
    await user.click(await screen.findByRole('button', { name: /dock left/i }));
    await user.keyboard('{Escape}');
    const floatingAfterLeftDock = await screen.findByRole('button', {
      name: /dockable ai assistant launcher/i,
    });
    expect(floatingAfterLeftDock).toHaveClass('fixed', 'bottom-4', 'right-4');
    expect(floatingAfterLeftDock).not.toHaveClass('btn-tactile');
    expect(floatingAfterLeftDock.className).not.toMatch(/\bhover:/);
  });

  it('shows multi-stage progress indicator during AI analysis and supports cancelling in-flight requests', async () => {
    localStorage.setItem('prompthub_token', 'dab-jwt');

    let observedSignal: AbortSignal | undefined;

    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const url = String(input);
      if (url.endsWith('/auth/me')) {
        return Promise.resolve(
          new Response(JSON.stringify({ user: DAB_USER }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.endsWith('/categories')) {
        return Promise.resolve(
          new Response(JSON.stringify({ categories: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      }
      if (url.endsWith('/ai/analyze')) {
        observedSignal = init?.signal ?? undefined;
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('The operation was aborted', 'AbortError'));
          });
        });
      }
      return Promise.resolve(new Response(JSON.stringify({}), { status: 404 }));
    });

    render(
      <MemoryRouter initialEntries={['/new']}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    const contentField = await screen.findByLabelText(/^content/i);
    fireEvent.change(contentField, {
      target: { value: 'Summarize {{article}} for {{audience}} in bullet points.' },
    });

    await user.click(screen.getByRole('button', { name: /explain/i }));

    const progressbar = await screen.findByRole('progressbar', {
      name: /ai analysis progress/i,
    });
    expect(progressbar).toBeInTheDocument();
    expect(screen.getByText(/preparing context/i)).toBeInTheDocument();
    expect(screen.getByText(/querying ai model/i)).toBeInTheDocument();
    expect(screen.getByText(/formatting insights/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /cancel/i }));

    await waitFor(() => {
      expect(observedSignal?.aborted).toBe(true);
      expect(
        screen.queryByRole('progressbar', { name: /ai analysis progress/i }),
      ).not.toBeInTheDocument();
    });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('supports Copy Prompt, Copy Revision, Copy Summary, Copy Tags, history switching, and Clear', async () => {
    localStorage.setItem('prompthub_token', 'dab-jwt');

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.endsWith('/auth/me')) {
        return new Response(JSON.stringify({ user: DAB_USER }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/categories')) {
        return new Response(JSON.stringify({ categories: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/ai/analyze') && method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        if (body.mode === 'explain') {
          return new Response(
            JSON.stringify({
              analysis: {
                mode: 'explain',
                source: 'openrouter',
                summary: 'Structured system prompt for summarizing technical specs.',
                suggestions: ['Specify target output word limit.'],
                suggestedTags: ['summarizer', 'prompt'],
                detectedVariables: ['topic'],
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(
          JSON.stringify({
            analysis: {
              mode: 'improve',
              source: 'openrouter',
              summary: 'Added explicit constraints and formatting directives.',
              suggestions: ['Include fallback instructions for missing input.'],
              suggestedTags: ['prompt-engineering'],
              improvedContent: 'System: Summarize {{topic}} concisely in 3 bullets.',
              detectedVariables: ['topic'],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={['/new']}>
        <ToastProvider>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    const writeTextMock = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    const typeSelect = await screen.findByLabelText(/type/i);
    await user.selectOptions(typeSelect, 'PROMPT');

    const contentField = screen.getByLabelText(/^content/i);
    fireEvent.change(contentField, {
      target: { value: 'Summarize {{topic}} cleanly for engineering leads.' },
    });

    await user.click(screen.getByRole('button', { name: /open ai assistant panel/i }));

    // Copy Prompt directly from AI Dock utility bar
    await user.click(screen.getByRole('button', { name: /copy prompt/i }));
    expect(writeTextMock).toHaveBeenCalledWith(
      'Summarize {{topic}} cleanly for engineering leads.',
    );

    // Run Explain then Improve to populate history
    await user.click(screen.getByRole('button', { name: /^explain$/i }));
    expect(
      await screen.findByText(/structured system prompt for summarizing technical specs/i),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^improve$/i }));
    expect(
      await screen.findByText(/added explicit constraints and formatting directives/i),
    ).toBeInTheDocument();

    // Copy Summary, Copy Tags, and Copy Revision
    await user.click(screen.getByRole('button', { name: /copy summary/i }));
    expect(writeTextMock).toHaveBeenLastCalledWith(
      expect.stringContaining('Added explicit constraints and formatting directives.'),
    );

    await user.click(screen.getByRole('button', { name: /copy tags/i }));
    expect(writeTextMock).toHaveBeenLastCalledWith('#prompt-engineering');

    await user.click(screen.getByRole('button', { name: /copy revision/i }));
    expect(writeTextMock).toHaveBeenLastCalledWith(
      'System: Summarize {{topic}} concisely in 3 bullets.',
    );

    // Switch back to Explain history item
    await user.click(screen.getByRole('button', { name: /history: explain/i }));
    expect(
      screen.getByText(/structured system prompt for summarizing technical specs/i),
    ).toBeInTheDocument();

    // Clear results & history
    await user.click(screen.getByRole('button', { name: /clear/i }));
    expect(
      screen.queryByText(/structured system prompt for summarizing technical specs/i),
    ).not.toBeInTheDocument();
  });
});
