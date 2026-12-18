import { router } from 'expo-router';

import { homeRouteFor } from '@/shared/auth/AuthGate';
import { useAuth } from '@/shared/auth/AuthProvider';

/** Returns to the dashboard of the active role (Admin and Staff / Instructor have different ones). */
export function useGoHome() {
  const { session } = useAuth();
  return () => router.navigate((session ? homeRouteFor(session) : '/') as never);
}
