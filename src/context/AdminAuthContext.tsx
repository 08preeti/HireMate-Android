
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import {
  adminAuth,
  type AdminUser,
} from '../services/adminAuth';

export type AdminAuthStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated';

interface AdminAuthContextValue {
  admin: AdminUser | null;
  status: AdminAuthStatus;
  setSession: (admin: AdminUser) => void;
  restoreSession: () => Promise<AdminUser | null>;
  signOut: () => Promise<void>;
}

const AdminAuthContext =
  createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [status, setStatus] =
    useState<AdminAuthStatus>('unauthenticated');

  const setSession = useCallback((nextAdmin: AdminUser) => {
    setAdmin(nextAdmin);
    setStatus('authenticated');
  }, []);

  const restoreSession = useCallback(async () => {
    setStatus('loading');

    try {
      const session = await adminAuth.restore();
      setAdmin(session.admin);
      setStatus('authenticated');
      return session.admin;
    } catch {
      adminAuth.clearSession();
      setAdmin(null);
      setStatus('unauthenticated');
      return null;
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await adminAuth.logout();
    } finally {
      setAdmin(null);
      setStatus('unauthenticated');
    }
  }, []);

  const value = useMemo(
    () => ({
      admin,
      status,
      setSession,
      restoreSession,
      signOut,
    }),
    [admin, status, setSession, restoreSession, signOut],
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);

  if (!context) {
    throw new Error(
      'useAdminAuth must be used inside AdminAuthProvider.',
    );
  }

  return context;
}
