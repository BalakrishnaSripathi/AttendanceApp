import { ActivityIndicator, Text, View } from 'react-native';

import { colors } from '@/shared/theme';

export function LoadingIndicator({ label = 'Loading…' }: { label?: string }) {
  return (
    <View className="items-center justify-center py-12">
      <ActivityIndicator color={colors.primary} size="large" />
      <Text className="mt-3 text-xs" style={{ color: colors.textMuted }}>
        {label}
      </Text>
    </View>
  );
}
