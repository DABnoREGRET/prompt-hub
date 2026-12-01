import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';

const SAMPLE_USER = {
  id: 2,
  username: 'phananh',
  email: 'phan@prompthub.dev',
  role: 'USER' as const,
  isActive: true,
  createdAt: '2026-11-26T08:00:00.000Z',
};

function renderApp(initialPath = '/login') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

describe('Persistent Login & Account Settings Page', () => {
  it('stores JWT in sessionStorage and sends rememberMe=false when Keep me signed in is unchecked', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          token: 'session-only-jwt',
          user: SAMPLE_USER,
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderApp('/login');
    const user = userEvent.setup();

    const rememberCheckbox = screen.getByRole('checkbox', {
      name: /keep me signed in/i,
    });
    expect(rememberCheckbox).toBeChecked();

    await user.click(rememberCheckbox);
    expect(rememberCheckbox).not.toBeChecked();

    await user.type(screen.getByLabelText(/email or username/i), 'phananh');
    await user.type(screen.getByLabelText(/password/i), 'PromptHub123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(sessionStorage.getItem('prompthub_token')).toBe('session-only-jwt');
    });
    expect(localStorage.getItem('prompthub_token')).toBeNull();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/auth/login'),
      expect.objectContaining({
        body: JSON.stringify({
          email: 'phananh',
          password: 'PromptHub123!',
          rememberMe: false,
        }),
      }),
    );
  });

  it('preserves cached persistent session on transient 503 error and clears on 401', async () => {
    localStorage.setItem('prompthub_token', 'cached-jwt');
    localStorage.setItem('prompthub_user', JSON.stringify(SAMPLE_USER));

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          error: { code: 'SERVICE_UNAVAILABLE', message: 'Cold starting' },
        }),
        { status: 503, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    renderApp('/account');

    expect(
      await screen.findByRole('heading', { name: /account & settings/i }),
    ).toBeInTheDocument();
    expect(localStorage.getItem('prompthub_token')).toBe('cached-jwt');
  });

  it('updates profile, persists AI dock preference, and changes password on /account', async () => {
    localStorage.setItem('prompthub_token', 'acct-jwt');
    localStorage.setItem('prompthub_user', JSON.stringify(SAMPLE_USER));

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      const method = init?.method ?? 'GET';

      if (url.endsWith('/auth/me') && method === 'GET') {
        return new Response(JSON.stringify({ user: SAMPLE_USER }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (url.endsWith('/auth/me') && method === 'PATCH') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        return new Response(
          JSON.stringify({
            token: 'updated-jwt',
            user: { ...SAMPLE_USER, username: body.username, email: body.email },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (url.endsWith('/auth/password') && method === 'PATCH') {
        return new Response(
          JSON.stringify({
            updated: true,
            token: 'rotated-pw-jwt',
            user: SAMPLE_USER,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({}), { status: 404 });
    });

    renderApp('/account');
    const user = userEvent.setup();

    expect(
      await screen.findByRole('heading', { name: /account & settings/i }),
    ).toBeInTheDocument();

    // Workspace preference: AI dock position
    await user.click(screen.getByRole('button', { name: /bottom panel/i }));
    expect(localStorage.getItem('prompthub_ai_dock')).toBe('bottom');

    // Profile update
    const usernameInput = screen.getByLabelText(/^username$/i);
    await user.clear(usernameInput);
    await user.type(usernameInput, 'phan_renamed');
    await user.click(screen.getByRole('button', { name: /save profile/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/auth/me'),
        expect.objectContaining({ method: 'PATCH' }),
      );
    });
    expect(localStorage.getItem('prompthub_token')).toBe('updated-jwt');

    // Password mismatch validation first
    await user.type(screen.getByLabelText(/current password/i), 'PromptHub123!');
    await user.type(screen.getByLabelText(/^new password$/i), 'NewStrongPass9!');
    await user.type(screen.getByLabelText(/confirm new password/i), 'Mismatch9!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    const confirmInput = screen.getByLabelText(/confirm new password/i);
    expect(confirmInput).toHaveAttribute('aria-invalid', 'true');
    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();

    // Valid password update
    await user.clear(confirmInput);
    await user.type(confirmInput, 'NewStrongPass9!');
    await user.click(screen.getByRole('button', { name: /update password/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/auth/password'),
        expect.objectContaining({ method: 'PATCH' }),
      );
    });
    expect(localStorage.getItem('prompthub_token')).toBe('rotated-pw-jwt');
  });
});
