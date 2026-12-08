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

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('EntryFormPage custom language', () => {
  it('allows choosing a custom language that is not in the predefined list', async () => {
    localStorage.setItem('prompthub_token', 'dab-jwt');
    let postBody: Record<string, unknown> | null = null;

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.endsWith('/auth/me')) {
        return jsonResponse({ user: DAB_USER });
      }
      if (url.endsWith('/categories')) {
        return jsonResponse({ categories: [] });
      }
      if (url.endsWith('/entries') && method === 'POST') {
        postBody = JSON.parse(String(init?.body ?? '{}'));
        return jsonResponse(
          {
            entry: {
              id: 77,
              ...(postBody ?? {}),
              authorId: 2,
              authorUsername: 'dabber',
              categoryId: null,
              categoryName: null,
              categorySlug: null,
              tags: [],
              bookmarkCount: 0,
              isBookmarked: false,
              createdAt: '2026-12-01T11:30:00.000Z',
              updatedAt: '2026-12-01T11:30:00.000Z',
            },
          },
          201,
        );
      }
      if (url.endsWith('/entries/77')) {
        return jsonResponse({
          entry: {
            id: 77,
            title: 'Custom Language Entry',
            entryType: 'SNIPPET',
            language: 'c++',
            description: '',
            content: 'int main() { return 0; }',
            visibility: 'PUBLIC',
            authorId: 2,
            authorUsername: 'dabber',
            categoryId: null,
            categoryName: null,
            categorySlug: null,
            tags: [],
            bookmarkCount: 0,
            isBookmarked: false,
            createdAt: '2026-12-01T11:30:00.000Z',
            updatedAt: '2026-12-01T11:30:00.000Z',
          },
        });
      }
      return jsonResponse({ error: { code: 'NOT_FOUND', message: 'Not found' } }, 404);
    });

    renderAt('/new');
    const user = userEvent.setup();

    expect(await screen.findByRole('heading', { name: /create new entry/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/^title/i), 'Custom Language Entry');
    await user.selectOptions(screen.getByLabelText(/^language$/i), '__custom__');
    await user.type(screen.getByLabelText(/custom language/i), 'C++');
    fireEvent.change(screen.getByLabelText(/^content/i), {
      target: { value: 'int main() { return 0; }' },
    });

    await user.click(screen.getByRole('button', { name: /save entry/i }));

    await waitFor(() => expect(postBody).not.toBeNull());
    expect(postBody).toMatchObject({ language: 'c++' });
  });
});
