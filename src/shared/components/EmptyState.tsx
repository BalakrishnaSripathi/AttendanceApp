import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { Icon, type IconName } from '@/shared/components/Icon';
import { colors } from '@/shared/theme';

type EmptyStateProps = {
  title: string;
  message?: string;
  icon?: IconName;
  tone?: 'neutral' | 'error';
  action?: ReactNode;
};

export function EmptyState({ title, message, icon = 'info', tone = 'neutral', action }: EmptyStateProps) {
  const accent = tone === 'error' ? colors.error : colors.primary;
  return (
    <View className="items-center rounded-3xl bg-white px-6 py-10">
      <View
        className="h-14 w-14 items-center justify-center rounded-full"
        style={{ backgroundColor: tone === 'error' ? '#FDECEA' : colors.iconBg }}>
        <Icon name={icon} size={28} color={accent} />
      </View>
      <Text className="mt-4 text-center text-base font-semibold" style={{ color: colors.text }}>
        {title}
      </Text>
      {message ? (
        <Text className="mt-1 text-center text-xs leading-5" style={{ color: colors.textMuted }}>
          {message}
        </Text>
      ) : null}
      {action ? <View className="mt-4">{action}</View> : null}
    </View>
  );
}
