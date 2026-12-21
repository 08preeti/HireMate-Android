import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import api, {
  setSuspendedHandler,
  setUnauthorizedHandler,
} from '../services/api';
import {
  getAuthToken,
  saveAuthToken,
  removeAuthToken,
} from '../services/tokenStorage';

import type {
  Employer,
  UserRole,
  Worker,
} from '../types';

export type { UserRole };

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
  suspended: boolean;
  suspendedMessage: string;

  session: AuthSession | null;
  role: UserRole | null;
  user: Worker | Employer | null;
  token: string | null;

  worker: Worker | null;
  employer: Employer | null;

  login: (session: AuthSession) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setWorker: (worker: Worker) => void;
  setEmployer: (employer: Employer) => void;
}

const AuthContext = createContext<
  AuthContextValue | undefined
>(undefined);

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [session, setSession] =
    useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [suspended, setSuspended] = useState(false);
  const [suspendedMessage, setSuspendedMessage] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);

    try {
      const token = await getAuthToken();

      if (!token) {
        setSession(null);
        setSuspended(false);
        setSuspendedMessage('');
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

      const isUserSuspended = response.user.status === 'suspended';
      setSuspended(isUserSuspended);
      if (!isUserSuspended) {
        setSuspendedMessage('');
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
      setSuspended(false);
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(
    async (nextSession: AuthSession) => {
      if (!nextSession.token) {
        throw new Error('Authentication token is missing.');
      }

      await saveAuthToken(nextSession.token);
      setSession(nextSession);
      setSuspended(nextSession.user?.status === 'suspended');
      setSuspendedMessage('');
      setLoading(false);
    },
    [],
  );

  const logout = useCallback(async () => {
    await removeAuthToken();
    setSession(null);
    setSuspended(false);
    setSuspendedMessage('');
    setLoading(false);
  }, []);

  const setWorker = useCallback((worker: Worker) => {
    setSession((prev) =>
      prev && prev.role === 'worker'
        ? { ...prev, user: worker }
        : prev,
    );
  }, []);

  const setEmployer = useCallback((employer: Employer) => {
    setSession((prev) =>
      prev && prev.role === 'employer'
        ? { ...prev, user: employer }
        : prev,
    );
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      void logout();
    });
    setSuspendedHandler((message) => {
      setSuspended(true);
      setSuspendedMessage(message);
    });
    return () => {
      setUnauthorizedHandler(null);
      setSuspendedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status: loading
        ? 'loading'
        : session
          ? 'authenticated'
          : 'unauthenticated',

      loading,
      authenticated: Boolean(session),
      suspended,
      suspendedMessage,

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
      setWorker,
      setEmployer,
    }),
    [
      session,
      loading,
      suspended,
      suspendedMessage,
      login,
      logout,
      refresh,
      setWorker,
      setEmployer,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used inside AuthProvider.',
    );
  }

  return context;
}
