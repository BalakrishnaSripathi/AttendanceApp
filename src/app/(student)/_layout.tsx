import { Stack } from 'expo-router';

import { RequireAuth } from '@/shared/auth/AuthGate';

export default function StudentLayout() {
  return (
    <RequireAuth role="STUDENT">
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#f8fafc' },
        }}
      />
    </RequireAuth>
  );
}
