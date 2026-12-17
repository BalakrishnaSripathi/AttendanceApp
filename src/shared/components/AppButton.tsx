import { ActivityIndicator, Pressable, Text } from 'react-native';

type Variant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';

type AppButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  size?: 'sm' | 'md';
};

const palette: Record<Variant, { container: string; text: string }> = {
  primary: { container: 'bg-brand', text: 'text-white' },
  secondary: { container: 'bg-brand-soft', text: 'text-brand' },
  outline: { container: 'border border-line bg-white', text: 'text-ink' },
  danger: { container: 'bg-danger', text: 'text-white' },
  ghost: { container: 'bg-transparent', text: 'text-brand' },
};

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  fullWidth = true,
  size = 'md',
}: AppButtonProps) {
  const colors = palette[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={isDisabled ? undefined : onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      className={`${colors.container} ${fullWidth ? 'w-full' : 'self-start'} ${
        size === 'sm' ? 'rounded-xl px-3 py-2' : 'rounded-2xl px-4 py-3.5'
      } flex-row items-center justify-center active:opacity-70 ${isDisabled ? 'opacity-50' : ''}`}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? '#ffffff' : '#1769AA'} />
      ) : (
        <Text className={`${colors.text} ${size === 'sm' ? 'text-xs' : 'text-sm'} font-semibold`}>
          {label}
        </Text>
      )}
    </Pressable>
  );
}
