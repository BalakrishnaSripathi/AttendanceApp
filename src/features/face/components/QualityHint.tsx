import { Text, View } from 'react-native';

export function QualityHint({ message, tone = 'neutral' }: { message: string; tone?: 'neutral' | 'error' | 'success' }) {
  const palette =
    tone === 'error'
      ? 'border-rose-200 bg-rose-50 text-rose-700'
      : tone === 'success'
        ? 'border-teal-200 bg-teal-50 text-brand'
        : 'border-slate-200 bg-white text-slate-600';
  return (
    <View className={`mb-3 rounded-xl border px-3 py-2 ${palette.split(' ').slice(0, 2).join(' ')}`}>
      <Text className={`text-xs ${palette.split(' ')[2]}`}>{message}</Text>
    </View>
  );
}
