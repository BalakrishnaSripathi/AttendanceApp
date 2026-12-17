import { Text, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { colors } from '@/shared/theme';

/** Banner shown on screens that still use mock data because no backend API exists yet. */
export function SampleDataNotice({ feature }: { feature: string }) {
  return (
    <View className="flex-row items-start rounded-xl px-3 py-2.5" style={{ backgroundColor: '#FEF5E7' }}>
      <Icon name="info" size={18} color={colors.warning} />
      <Text className="ml-2 flex-1 text-xs leading-5" style={{ color: '#9A6408' }}>
        Sample data — the {feature} service is not connected yet. Real data will appear here once the API is
        available.
      </Text>
    </View>
  );
}
