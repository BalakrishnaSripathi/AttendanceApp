import { router } from 'expo-router';
import { useCallback } from 'react';

import { homeRouteFor } from '@/shared/auth/AuthGate';
import { useAuth } from '@/shared/auth/AuthProvider';

/**
 * Back navigation that always works. After a web refresh or a deep link the stack has
 * no history, and a bare `router.back()` raises "GO_BACK was not handled" — in that case
 * fall back to the signed-in user's dashboard (or login when signed out).
 */
export function useGoBack(): () => void {
  const { session } = useAuth();
  return useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace((session ? homeRouteFor(session) : '/(auth)/login') as never);
  }, [session]);
}
