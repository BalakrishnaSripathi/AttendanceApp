import { Text, TextInput, View } from 'react-native';
import type { TextInputProps } from 'react-native';

type AppInputProps = TextInputProps & {
  label?: string;
  error?: string | null;
};

export function AppInput({ label, error, className, ...props }: AppInputProps) {
  return (
    <View className="mb-4">
      {label ? <Text className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</Text> : null}
      <TextInput
        {...props}
        placeholderTextColor="#94a3b8"
        className={`rounded-xl border bg-white px-4 py-3 text-sm text-slate-900 ${
          error ? 'border-rose-400' : 'border-slate-200'
        } ${className ?? ''}`}
      />
      {error ? <Text className="mt-1 text-xs text-rose-600">{error}</Text> : null}
    </View>
  );
}
