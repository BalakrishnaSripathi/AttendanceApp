import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/shared/auth/AuthProvider';

export default function Index() {
  const { session, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace('/(auth)/login' as never);
    } else if (session.role === 'STUDENT') {
      router.replace('/(student)/(tabs)/home' as never);
    } else {
      router.replace('/(staff)/(tabs)/home' as never);
    }
  }, [loading, session]);

  return (
    <View className="flex-1 items-center justify-center bg-canvas">
      <ActivityIndicator color="#1769AA" />
    </View>
  );
}
