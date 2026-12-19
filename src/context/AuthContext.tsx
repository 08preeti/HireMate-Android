import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import api from '../services/api';
import {
  getAuthToken,
  saveAuthToken,
  removeAuthToken,
} from '../services/tokenStorage';

import type {
  Worker,
  Employer,
} from '../services/auth';

// --------------------------------------------------
// Types
// --------------------------------------------------

export type UserRole = 'worker' | 'employer';

export interface WorkerSession {
  role: 'worker';
  token: string;
  user: Worker;
}

export interface EmployerSession {
  role: 'employer';
  token: string;
  user: Employer;
}

export type AuthSession = WorkerSession | EmployerSession;

export type AuthStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated';

interface CurrentUserResponse {
  role: UserRole;
  user: Worker | Employer;
}

interface AuthContextValue {
  status: AuthStatus;
  loading: boolean;
  authenticated: boolean;

  session: AuthSession | null;
  role: UserRole | null;
  user: Worker | Employer | null;
  token: string | null;

  worker: Worker | null;
  employer: Employer | null;

  login: (session: AuthSession) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<
  AuthContextValue | undefined
>(undefined);

// --------------------------------------------------
// Authentication Provider
// --------------------------------------------------

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] =
    useState<AuthSession | null>(null);

  const [loading, setLoading] = useState(true);

  // ------------------------------------------------
  // Restore and verify saved session
  // ------------------------------------------------

  const refresh = useCallback(async () => {
    setLoading(true);

    try {
      const token = await getAuthToken();

      if (!token) {
        setSession(null);
        return;
      }

      const response = await api.get<CurrentUserResponse>(
        '/auth/me',
        token,
      );

      if (
        response.role !== 'worker' &&
        response.role !== 'employer'
      ) {
        throw new Error('Unsupported account role.');
      }

      if (!response.user || !response.user._id) {
        throw new Error('Invalid account information.');
      }

      if (response.role === 'worker') {
        setSession({
          role: 'worker',
          token,
          user: response.user as Worker,
        });
      } else {
        setSession({
          role: 'employer',
          token,
          user: response.user as Employer,
        });
      }
    } catch (error) {
      console.error('Session restoration failed:', error);

      await removeAuthToken();
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // ------------------------------------------------
  // Login
  // ------------------------------------------------

  const login = useCallback(
    async (nextSession: AuthSession) => {
      if (!nextSession.token) {
        throw new Error('Authentication token is missing.');
      }

      await saveAuthToken(nextSession.token);
      setSession(nextSession);
      setLoading(false);
    },
    [],
  );

  // ------------------------------------------------
  // Logout
  // ------------------------------------------------

  const logout = useCallback(async () => {
    await removeAuthToken();
    setSession(null);
    setLoading(false);
  }, []);

  // ------------------------------------------------
  // Initial session restoration
  // ------------------------------------------------

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // ------------------------------------------------
  // Context value
  // ------------------------------------------------

  const value = useMemo<AuthContextValue>(
    () => ({
      status: loading
        ? 'loading'
        : session
          ? 'authenticated'
          : 'unauthenticated',

      loading,
      authenticated: Boolean(session),

      session,
      role: session?.role ?? null,
      user: session?.user ?? null,
      token: session?.token ?? null,

      worker:
        session?.role === 'worker'
          ? session.user
          : null,

      employer:
        session?.role === 'employer'
          ? session.user
          : null,

      login,
      logout,
      refresh,
    }),
    [session, loading, login, logout, refresh],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// --------------------------------------------------
// useAuth Hook
// --------------------------------------------------

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider.',
    );
  }

  return context;
}
