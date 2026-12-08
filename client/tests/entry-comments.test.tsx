import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { EntryComments } from '../src/components/entries/EntryComments';

const EXISTING_COMMENT = {
  id: 10,
  entryId: 1,
  authorId: 2,
  authorUsername: 'dabber',
  content: 'This snippet saved me an hour.',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function renderComments(isAuthenticated = true) {
  return render(
    <MemoryRouter>
      <EntryComments entryId={1} isAuthenticated={isAuthenticated} />
    </MemoryRouter>,
  );
}

describe('EntryComments', () => {
  it('loads and renders comments for a post', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/entries/1/comments')) {
        return jsonResponse({ comments: [EXISTING_COMMENT] });
      }
      return jsonResponse({ error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
    });

    renderComments();

    expect(await screen.findByText('This snippet saved me an hour.')).toBeInTheDocument();
    expect(screen.getByText('@dabber')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /comments/i })).toBeInTheDocument();
  });

  it('lets authenticated users submit a comment', async () => {
    let postedBody: Record<string, unknown> | null = null;
    let comments = [] as typeof EXISTING_COMMENT[];

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      if (url.includes('/entries/1/comments') && method === 'GET') {
        return jsonResponse({ comments });
      }
      if (url.includes('/entries/1/comments') && method === 'POST') {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        postedBody = body;
        const created = {
          ...EXISTING_COMMENT,
          id: 11,
          content: String(body.content ?? ''),
        };
        comments = [...comments, created];
        return jsonResponse({ comment: created }, 201);
      }
      return jsonResponse({ error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
    });

    renderComments();
    const user = userEvent.setup();

    const textarea = await screen.findByLabelText(/add a comment/i);
    await user.type(textarea, 'Thanks for sharing!');
    await user.click(screen.getByRole('button', { name: /post comment/i }));

    await waitFor(() => expect(postedBody).not.toBeNull());
    expect(postedBody!).toEqual({ content: 'Thanks for sharing!' });
    expect(await screen.findByText('Thanks for sharing!')).toBeInTheDocument();
    expect(textarea).toHaveValue('');
  });

  it('does not submit blank comments', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/entries/1/comments')) {
        return jsonResponse({ comments: [] });
      }
      return jsonResponse({ error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
    });

    renderComments();
    const user = userEvent.setup();

    const textarea = await screen.findByLabelText(/add a comment/i);
    await user.type(textarea, '   ');
    await user.click(screen.getByRole('button', { name: /post comment/i }));

    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('/entries/1/comments'),
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('asks unauthenticated users to sign in instead of showing a comment form', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/entries/1/comments')) {
        return jsonResponse({ comments: [] });
      }
      return jsonResponse({ error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
    });

    renderComments(false);

    expect(await screen.findByText(/no comments yet/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/add a comment/i)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
  });
});
