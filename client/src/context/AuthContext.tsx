import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  changePasswordApi,
  loginApi,
  logoutApi,
  meApi,
  refreshSessionApi,
  registerApi,
  updateProfileApi,
} from '../api/auth.api';
import {
  ApiClientError,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  tokenStorage,
} from '../api/client';
import type { User } from '../types/auth';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isPersistent: boolean;
  login: (input: {
    email: string;
    password: string;
    rememberMe?: boolean;
  }) => Promise<User>;
  register: (input: {
    username: string;
    email: string;
    password: string;
  }) => Promise<User>;
  updateProfile: (input: { username: string; email: string }) => Promise<User>;
  changePassword: (input: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<User>;
  refreshSession: () => Promise<User | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    if (!tokenStorage.get()) return null;
    return tokenStorage.getCachedUser<User>();
  });
  const [isLoading, setIsLoading] = useState<boolean>(() => {
    const hasToken = Boolean(tokenStorage.get());
    const hasCachedUser = Boolean(tokenStorage.getCachedUser<User>());
    return hasToken && !hasCachedUser;
  });
  const [isPersistent, setIsPersistent] = useState<boolean>(() =>
    tokenStorage.isPersistent(),
  );

  useEffect(() => {
    const token = tokenStorage.get();
    if (!token) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    meApi()
      .then((res) => {
        if (!cancelled) {
          const persistent = tokenStorage.isPersistent();
          setUser(res.user);
          setIsPersistent(persistent);
          tokenStorage.setCachedUser(res.user, persistent);
        }
      })
      .catch((err) => {
        // Only invalidate stored credentials on explicit auth/permission rejection;
        // preserve cached persistent sessions across transient cold starts or offline states.
        if (
          err instanceof ApiClientError &&
          (err.status === 401 || err.status === 403)
        ) {
          tokenStorage.clear();
          if (!cancelled) {
            setUser(null);
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key &&
        event.key !== TOKEN_STORAGE_KEY &&
        event.key !== USER_STORAGE_KEY
      ) {
        return;
      }
      const nextToken = tokenStorage.get();
      if (!nextToken) {
        setUser(null);
        setIsPersistent(true);
        return;
      }
      setIsPersistent(tokenStorage.isPersistent());
      const cached = tokenStorage.getCachedUser<User>();
      if (cached) {
        setUser(cached);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const persistSession = useCallback(
    (token: string, nextUser: User, remember: boolean) => {
      tokenStorage.set(token, remember);
      tokenStorage.setCachedUser(nextUser, remember);
      setIsPersistent(remember);
      setUser(nextUser);
    },
    [],
  );

  const login = useCallback(
    async (input: { email: string; password: string; rememberMe?: boolean }) => {
      const remember = input.rememberMe !== false;
      const res = await loginApi(input);
      persistSession(res.token, res.user, remember);
      return res.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (input: { username: string; email: string; password: string }) => {
      const res = await registerApi(input);
      persistSession(res.token, res.user, true);
      return res.user;
    },
    [persistSession],
  );

  const updateProfile = useCallback(
    async (input: { username: string; email: string }) => {
      const res = await updateProfileApi(input);
      persistSession(res.token, res.user, tokenStorage.isPersistent());
      return res.user;
    },
    [persistSession],
  );

  const changePassword = useCallback(
    async (input: { currentPassword: string; newPassword: string }) => {
      const res = await changePasswordApi(input);
      persistSession(res.token, res.user, tokenStorage.isPersistent());
      return res.user;
    },
    [persistSession],
  );

  const refreshSession = useCallback(async () => {
    if (!tokenStorage.get()) return null;
    const res = await refreshSessionApi();
    persistSession(res.token, res.user, res.persistent);
    return res.user;
  }, [persistSession]);

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.get()) {
        await logoutApi();
      }
    } catch {
      // Clear local session regardless of network failure
    } finally {
      tokenStorage.clear();
      setUser(null);
      setIsPersistent(true);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      isPersistent,
      login,
      register,
      updateProfile,
      changePassword,
      refreshSession,
      logout,
    }),
    [
      user,
      isLoading,
      isPersistent,
      login,
      register,
      updateProfile,
      changePassword,
      refreshSession,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
