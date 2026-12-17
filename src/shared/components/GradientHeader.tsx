import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, iconSize, type IconName } from '@/shared/components/Icon';
import { brandGradient, colors } from '@/shared/theme';

type GradientHeaderProps = {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  rightIcon?: IconName;
  onRightPress?: () => void;
  /** Custom content rendered below (or instead of) the title row. */
  children?: ReactNode;
  rounded?: boolean;
};

/** Full-width blue→teal header that also handles the status bar and top safe area. */
export function GradientHeader({
  title,
  subtitle,
  onBack,
  rightIcon,
  onRightPress,
  children,
  rounded = true,
}: GradientHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <LinearGradient
      colors={brandGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        paddingTop: insets.top + 10,
        paddingBottom: children ? 28 : 18,
        paddingHorizontal: 18,
        borderBottomLeftRadius: rounded ? 28 : 0,
        borderBottomRightRadius: rounded ? 28 : 0,
      }}>
      <StatusBar style="light" />
      {title || onBack || rightIcon ? (
        <View className="flex-row items-center">
          {onBack ? (
            <HeaderButton icon="back" onPress={onBack} label="Go back" />
          ) : null}
          <View className={`flex-1 ${onBack ? 'ml-3' : ''}`}>
            {title ? <Text className="text-lg font-bold text-white">{title}</Text> : null}
            {subtitle ? <Text className="mt-0.5 text-xs text-white/80">{subtitle}</Text> : null}
          </View>
          {rightIcon ? (
            <HeaderButton icon={rightIcon} onPress={onRightPress} label={rightIcon} />
          ) : null}
        </View>
      ) : null}
      {children}
    </LinearGradient>
  );
}

export function HeaderButton({
  icon,
  onPress,
  label,
}: {
  icon: IconName;
  onPress?: () => void;
  label: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      className="h-10 w-10 items-center justify-center rounded-full bg-white/20 active:bg-white/35">
      <Icon name={icon} size={icon === 'back' ? iconSize.back : iconSize.header} color={colors.white} />
    </Pressable>
  );
}
