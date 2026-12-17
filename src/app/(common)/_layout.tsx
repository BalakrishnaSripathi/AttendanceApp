import { Stack } from 'expo-router';

import { RequireAuth } from '@/shared/auth/AuthGate';

// Screens shared by students and staff (opened from the profile drawer).
export default function CommonLayout() {
  return (
    <RequireAuth>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F7F8FA' } }} />
    </RequireAuth>
  );
}
