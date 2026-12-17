import { Stack } from 'expo-router';

import { GuestOnly } from '@/shared/auth/AuthGate';

export default function AuthLayout() {
  return (
    <GuestOnly>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#f8fafc' } }} />
    </GuestOnly>
  );
}
