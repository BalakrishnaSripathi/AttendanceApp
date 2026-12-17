import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/shared/auth/AuthProvider';
import type { Session } from '@/shared/services/storage';

export function homeRouteFor(session: Session): string {
  return session.role === 'STUDENT' ? '/(student)/(tabs)/home' : '/(staff)/(tabs)/home';
}

function AuthLoading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' }}>
      <ActivityIndicator color="#1769AA" />
    </View>
  );
}

/**
 * Guards a route group. While the stored session is being restored nothing below renders
 * (so screens never fire API calls without a token); afterwards it redirects to login when
 * there is no session, or to the user's own dashboard when the role does not match.
 */
export function RequireAuth({ role, children }: { role?: Session['role']; children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <AuthLoading />;
  if (!session) return <Redirect href={'/(auth)/login' as never} />;
  if (role && session.role !== role) return <Redirect href={homeRouteFor(session) as never} />;
  return <>{children}</>;
}

/** Guards the login/OTP screens: an already signed-in user goes straight to their dashboard. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) return <AuthLoading />;
  if (session) return <Redirect href={homeRouteFor(session) as never} />;
  return <>{children}</>;
}
