import { Pressable, Text, View } from 'react-native';

import { Icon, iconSize, type IconName } from '@/shared/components/Icon';
import { cardShadow, colors } from '@/shared/theme';

type FeatureCardProps = {
  icon: IconName;
  label: string;
  /** Optional big value (e.g. a time) shown under the label. */
  value?: string;
  caption?: string;
  onPress?: () => void;
  accent?: string;
  disabled?: boolean;
};

/** Square dashboard tile with a circular icon badge. Used in a two-column grid. */
export function FeatureCard({
  icon,
  label,
  value,
  caption,
  onPress,
  accent = colors.primary,
  disabled = false,
}: FeatureCardProps) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        cardShadow,
        { transform: [{ scale: pressed ? 0.97 : 1 }], opacity: disabled ? 0.55 : 1 },
      ]}
      className="h-[148px] flex-1 justify-between rounded-3xl bg-white p-4">
      <View
        className="items-center justify-center rounded-full"
        style={{ width: 56, height: 56, backgroundColor: `${accent}1A` }}>
        <Icon name={icon} size={iconSize.card} color={accent} />
      </View>
      <View>
        <Text className="text-sm font-semibold text-ink" numberOfLines={1}>
          {label}
        </Text>
        {value ? (
          <Text className="mt-0.5 text-base font-bold" numberOfLines={1} style={{ color: accent }}>
            {value}
          </Text>
        ) : null}
        {caption ? (
          <Text className="mt-0.5 text-[11px] text-muted" numberOfLines={1}>
            {caption}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
}
