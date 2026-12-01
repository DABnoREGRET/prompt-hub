import {
  KeyRound,
  Moon,
  PanelBottom,
  PanelLeft,
  PanelRight,
  RefreshCw,
  ShieldCheck,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiClientError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  getAiDockPreference,
  setAiDockPreference,
  type AiDockPosition,
} from '../utils/aiDockPreference';
import {
  changePasswordFormSchema,
  updateProfileFormSchema,
} from '../validation/auth.schema';

export function AccountPage() {
  const { user, isPersistent, updateProfile, changePassword, refreshSession, logout } =
    useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [username, setUsername] = useState(user?.username ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [profileErrors, setProfileErrors] = useState<{
    username?: string;
    email?: string;
  }>({});
  const [profileServerError, setProfileServerError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordErrors, setPasswordErrors] = useState<{
    currentPassword?: string;
    newPassword?: string;
    confirmNewPassword?: string;
  }>({});
  const [passwordServerError, setPasswordServerError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [refreshingSession, setRefreshingSession] = useState(false);
  const [aiDock, setAiDock] = useState<AiDockPosition>(() => getAiDockPreference());

  useEffect(() => {
    if (user) {
      setUsername(user.username);
      setEmail(user.email);
    }
  }, [user]);

  const handleDockSelect = (next: AiDockPosition) => {
    setAiDock(next);
    setAiDockPreference(next);
    showToast(
      `AI Assistant panel default set to ${
        next === 'bottom' ? 'Bottom panel' : next === 'left' ? 'Left side' : 'Right side'
      }`,
      'info',
    );
  };

  const handleProfileSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProfileServerError(null);

    const parsed = updateProfileFormSchema.safeParse({ username, email });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setProfileErrors({
        username: flat.username?.[0],
        email: flat.email?.[0],
      });
      return;
    }

    setProfileErrors({});
    setSavingProfile(true);
    try {
      await updateProfile(parsed.data);
      showToast('Account profile updated', 'success');
    } catch (err) {
      setProfileServerError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update profile settings.',
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordServerError(null);

    const parsed = changePasswordFormSchema.safeParse({
      currentPassword,
      newPassword,
      confirmNewPassword,
    });
    if (!parsed.success) {
      const flat = parsed.error.flatten().fieldErrors;
      setPasswordErrors({
        currentPassword: flat.currentPassword?.[0],
        newPassword: flat.newPassword?.[0],
        confirmNewPassword: flat.confirmNewPassword?.[0],
      });
      return;
    }

    setPasswordErrors({});
    setSavingPassword(true);
    try {
      await changePassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      showToast('Password updated and session refreshed', 'success');
    } catch (err) {
      setPasswordServerError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to update password right now.',
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRefreshSession = async () => {
    setRefreshingSession(true);
    try {
      await refreshSession();
      showToast('Session token renewed', 'success');
    } catch (err) {
      showToast(
        err instanceof ApiClientError ? err.message : 'Could not refresh session',
        'error',
      );
    } finally {
      setRefreshingSession(false);
    }
  };

  const joinedLabel = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Unknown';

  return (
    <div className="space-y-8">
      <section className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-widest text-[var(--p-muted)]">
              Identity &amp; Workspace Preferences
            </p>
            <h1 className="font-display text-3xl font-normal text-[var(--p-ink)]">
              Account &amp; Settings
            </h1>
            <p className="text-sm text-[var(--p-muted)]">
              Manage your Prompt Hub identity, session persistence, studio appearance, and credentials.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-1 font-mono text-xs text-[var(--p-ink)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--p-accent)]" aria-hidden="true" />
              Role: {user?.role ?? 'USER'}
            </span>
            <span className="rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-1 font-mono text-xs text-[var(--p-muted)]">
              Joined {joinedLabel}
            </span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--p-hairline)] pt-4">
          <div className="flex items-center gap-2 text-xs text-[var(--p-muted)]">
            <UserCheck className="h-4 w-4 text-[var(--p-accent)]" aria-hidden="true" />
            <span>
              Session mode:{' '}
              <strong className="font-medium text-[var(--p-ink)]">
                {isPersistent ? 'Persistent (30-day session)' : 'This browser session only (12h)'}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={refreshingSession}
              onClick={() => void handleRefreshSession()}
              className="btn-tactile inline-flex min-h-[36px] items-center gap-1.5 rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-1.5 text-xs font-medium text-[var(--p-ink)] hover:border-[var(--p-accent)] disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshingSession ? 'motion-safe:animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh Session
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              className="btn-tactile inline-flex min-h-[36px] items-center rounded border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 py-1.5 text-xs font-medium text-[var(--p-ink)] hover:border-rose-500/60"
            >
              Sign out
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="profile-settings-heading"
          className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-surface)] p-6"
        >
          <h2
            id="profile-settings-heading"
            className="font-display text-xl font-normal text-[var(--p-ink)]"
          >
            Profile Details
          </h2>
          <p className="mt-1 text-xs text-[var(--p-muted)]">
            Update the username and email attached to your entries and sign-in identifier.
          </p>

          {profileServerError ? (
            <div
              role="alert"
              className="mt-4 rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
            >
              {profileServerError}
            </div>
          ) : null}

          <form onSubmit={handleProfileSubmit} noValidate className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="account-username"
                className="block text-sm font-medium text-[var(--p-ink)]"
              >
                Username
              </label>
              <input
                id="account-username"
                type="text"
                autoComplete="username"
                aria-invalid={Boolean(profileErrors.username)}
                aria-describedby={
                  profileErrors.username ? 'account-username-error' : undefined
                }
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 block h-10 w-full rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 text-sm text-[var(--p-ink)] focus:border-[var(--p-accent)]"
              />
              {profileErrors.username ? (
                <p
                  id="account-username-error"
                  className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  {profileErrors.username}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="account-email"
                className="block text-sm font-medium text-[var(--p-ink)]"
              >
                Email
              </label>
              <input
                id="account-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(profileErrors.email)}
                aria-describedby={
                  profileErrors.email ? 'account-email-error' : undefined
                }
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 block h-10 w-full rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 text-sm text-[var(--p-ink)] focus:border-[var(--p-accent)]"
              />
              {profileErrors.email ? (
                <p
                  id="account-email-error"
                  className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  {profileErrors.email}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="btn-tactile inline-flex h-10 items-center rounded-md bg-[var(--p-accent)] px-4 text-sm font-medium text-[var(--p-accent-ink)] disabled:opacity-60"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>
        </section>

        <section
          aria-labelledby="password-settings-heading"
          className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-surface)] p-6"
        >
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-[var(--p-accent)]" aria-hidden="true" />
            <h2
              id="password-settings-heading"
              className="font-display text-xl font-normal text-[var(--p-ink)]"
            >
              Change Password
            </h2>
          </div>
          <p className="mt-1 text-xs text-[var(--p-muted)]">
            Must be 8–72 characters with at least one letter and one number.
          </p>

          {passwordServerError ? (
            <div
              role="alert"
              className="mt-4 rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300"
            >
              {passwordServerError}
            </div>
          ) : null}

          <form onSubmit={handlePasswordSubmit} noValidate className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="account-current-password"
                className="block text-sm font-medium text-[var(--p-ink)]"
              >
                Current Password
              </label>
              <input
                id="account-current-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(passwordErrors.currentPassword)}
                aria-describedby={
                  passwordErrors.currentPassword ? 'account-current-pw-error' : undefined
                }
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1 block h-10 w-full rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 text-sm text-[var(--p-ink)] focus:border-[var(--p-accent)]"
              />
              {passwordErrors.currentPassword ? (
                <p
                  id="account-current-pw-error"
                  className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  {passwordErrors.currentPassword}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="account-new-password"
                className="block text-sm font-medium text-[var(--p-ink)]"
              >
                New Password
              </label>
              <input
                id="account-new-password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(passwordErrors.newPassword)}
                aria-describedby={
                  passwordErrors.newPassword ? 'account-new-pw-error' : undefined
                }
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1 block h-10 w-full rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 text-sm text-[var(--p-ink)] focus:border-[var(--p-accent)]"
              />
              {passwordErrors.newPassword ? (
                <p
                  id="account-new-pw-error"
                  className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  {passwordErrors.newPassword}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="account-confirm-new-password"
                className="block text-sm font-medium text-[var(--p-ink)]"
              >
                Confirm New Password
              </label>
              <input
                id="account-confirm-new-password"
                type="password"
                autoComplete="new-password"
                aria-invalid={Boolean(passwordErrors.confirmNewPassword)}
                aria-describedby={
                  passwordErrors.confirmNewPassword ? 'account-confirm-pw-error' : undefined
                }
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="mt-1 block h-10 w-full rounded-md border border-[var(--p-hairline)] bg-[var(--p-bg)] px-3 text-sm text-[var(--p-ink)] focus:border-[var(--p-accent)]"
              />
              {passwordErrors.confirmNewPassword ? (
                <p
                  id="account-confirm-pw-error"
                  className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-300"
                >
                  {passwordErrors.confirmNewPassword}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={savingPassword}
              className="btn-tactile inline-flex h-10 items-center rounded-md bg-[var(--p-accent)] px-4 text-sm font-medium text-[var(--p-accent-ink)] disabled:opacity-60"
            >
              {savingPassword ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </section>
      </div>

      <section
        aria-labelledby="workspace-preferences-heading"
        className="rounded-md border border-[var(--p-hairline)] bg-[var(--p-surface)] p-6"
      >
        <h2
          id="workspace-preferences-heading"
          className="font-display text-xl font-normal text-[var(--p-ink)]"
        >
          Basic Workspace Settings
        </h2>
        <p className="mt-1 text-xs text-[var(--p-muted)]">
          Customize your studio color theme and default AI Vault Assistant panel dock placement.
        </p>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div className="space-y-2">
            <span className="block text-sm font-medium text-[var(--p-ink)]">
              Studio Theme
            </span>
            <div role="group" aria-label="Studio theme" className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={theme === 'dark'}
                onClick={() => setTheme('dark')}
                className={`btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${
                  theme === 'dark'
                    ? 'border-[var(--p-accent)] bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                    : 'border-[var(--p-hairline)] bg-[var(--p-bg)] text-[var(--p-ink)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                Dark Studio
              </button>
              <button
                type="button"
                aria-pressed={theme === 'light'}
                onClick={() => setTheme('light')}
                className={`btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${
                  theme === 'light'
                    ? 'border-[var(--p-accent)] bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                    : 'border-[var(--p-hairline)] bg-[var(--p-bg)] text-[var(--p-ink)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                Light Editorial
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-medium text-[var(--p-ink)]">
              Default AI Assistant Dock
            </span>
            <div
              role="group"
              aria-label="Default AI Assistant dock position"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                aria-pressed={aiDock === 'left'}
                onClick={() => handleDockSelect('left')}
                className={`btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${
                  aiDock === 'left'
                    ? 'border-[var(--p-accent)] bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                    : 'border-[var(--p-hairline)] bg-[var(--p-bg)] text-[var(--p-ink)]'
                }`}
              >
                <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Left Side
              </button>
              <button
                type="button"
                aria-pressed={aiDock === 'right'}
                onClick={() => handleDockSelect('right')}
                className={`btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${
                  aiDock === 'right'
                    ? 'border-[var(--p-accent)] bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                    : 'border-[var(--p-hairline)] bg-[var(--p-bg)] text-[var(--p-ink)]'
                }`}
              >
                <PanelRight className="h-3.5 w-3.5" aria-hidden="true" />
                Right Side
              </button>
              <button
                type="button"
                aria-pressed={aiDock === 'bottom'}
                onClick={() => handleDockSelect('bottom')}
                className={`btn-tactile inline-flex min-h-[38px] items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-medium ${
                  aiDock === 'bottom'
                    ? 'border-[var(--p-accent)] bg-[var(--p-accent)] text-[var(--p-accent-ink)]'
                    : 'border-[var(--p-hairline)] bg-[var(--p-bg)] text-[var(--p-ink)]'
                }`}
              >
                <PanelBottom className="h-3.5 w-3.5" aria-hidden="true" />
                Bottom Panel
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
