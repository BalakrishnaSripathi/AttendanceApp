import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { rolesOf, type AppRole } from '@/shared/auth/roles';
import { onUnauthorized, request, setAuthToken } from '@/shared/services/api';
import { clearSession, readSession, saveSession, type Session } from '@/shared/services/storage';
import type { LoginResponse } from '@/shared/types';

type AuthRole = 'STUDENT' | 'STAFF';

type LoginResult = {
  message: string;
  identifier: string;
};

type AuthContextValue = {
  session: Session | null;
  loading: boolean;
  signIn: (role: AuthRole, username: string, password: string) => Promise<LoginResult>;
  verifyOtp: (role: AuthRole, identifier: string, otp: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Switches between the roles received at login; any other value is ignored. */
  setActiveRole: (role: AppRole) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/** True when the JWT's `exp` claim is in the past. Undecodable tokens are left to the server (401). */
function isTokenExpired(token: string): boolean {
  try {
    const payload = token.split('.')[1];
    if (!payload) return false;
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const { exp } = JSON.parse(globalThis.atob(padded)) as { exp?: number };
    return typeof exp === 'number' && exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

function buildSession(role: AuthRole, response: LoginResponse): Session {
  const staffRoles =
    role === 'STAFF'
      ? Array.isArray(response.role)
        ? response.role
        : response.role
          ? [response.role]
          : ['STAFF']
      : ['STUDENT'];
  return {
    token: response.token ?? '',
    role,
    roles: staffRoles,
    studentId: response.studentId,
    staffId: response.staffId,
    email: response.email,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const signingOut = useRef(false);

  // Restore the persisted session before any protected screen renders (see AuthGate).
  useEffect(() => {
    let active = true;
    (async () => {
      const stored = await readSession();
      if (!active) return;
      if (stored?.token && !isTokenExpired(stored.token)) {
        setAuthToken(stored.token);
        setSession(stored);
      } else if (stored) {
        await clearSession();
      }
      if (active) setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  // Clearing the session is enough: the route guards (AuthGate) redirect to the login screen.
  // The ref stops several concurrent 401 responses from running sign-out more than once.
  const signOut = useCallback(async () => {
    if (signingOut.current) return;
    signingOut.current = true;
    try {
      setAuthToken(null);
      await clearSession();
      setSession(null);
    } finally {
      signingOut.current = false;
    }
  }, []);

  useEffect(() => {
    onUnauthorized(() => {
      void signOut();
    });
    return () => onUnauthorized(null);
  }, [signOut]);

  const signIn = useCallback(
    async (role: AuthRole, username: string, password: string): Promise<LoginResult> => {
      const path = role === 'STUDENT' ? '/api/student/login' : '/api/staff/login';
      const response = await request<LoginResponse>(path, {
        body: { username: username.trim(), password },
      });
      if (response.token) {
        const next = buildSession(role, response);
        setAuthToken(next.token);
        await saveSession(next);
        setSession(next);
      }
      return {
        message: response.message ?? 'Enter the OTP sent to you',
        identifier: response.email || response.mobileNum || username.trim(),
      };
    },
    [],
  );

  const verifyOtp = useCallback(
    async (role: AuthRole, identifier: string, otp: string): Promise<void> => {
      const path =
        role === 'STUDENT'
          ? '/api/student/verify-login-otp'
          : '/api/staff/login-verification-otp';
      const response = await request<LoginResponse>(path, {
        body: { emailIdOrMobileNo: identifier, otp: otp.trim() },
      });
      if (!response.token) {
        throw new Error('Login could not be completed. Please try again.');
      }
      const next = buildSession(role, response);
      setAuthToken(next.token);
      await saveSession(next);
      setSession(next);
    },
    [],
  );

  const setActiveRole = useCallback(
    async (role: AppRole) => {
      if (!session || !rolesOf(session).includes(role)) return;
      const next = { ...session, activeRole: role };
      await saveSession(next);
      setSession(next);
    },
    [session],
  );

  const value = useMemo(
    () => ({ session, loading, signIn, verifyOtp, signOut, setActiveRole }),
    [session, loading, signIn, verifyOtp, signOut, setActiveRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return value;
}
