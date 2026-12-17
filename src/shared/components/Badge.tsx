import { Text, View } from 'react-native';

const tones: Record<string, string> = {
  present: 'bg-teal-50 text-brand',
  absent: 'bg-rose-50 text-rose-600',
  late: 'bg-amber-50 text-amber-700',
  pending: 'bg-amber-50 text-amber-700',
  approved: 'bg-teal-50 text-brand',
  rejected: 'bg-rose-50 text-rose-600',
  cancelled: 'bg-slate-100 text-slate-500',
  neutral: 'bg-slate-100 text-slate-600',
};

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: string }) {
  const styles = (tones[tone.toLowerCase()] ?? tones.neutral).split(' ');
  return (
    <View className={`self-start rounded-full px-2.5 py-1 ${styles[0]}`}>
      <Text className={`text-[10px] font-semibold uppercase tracking-wide ${styles[1]}`}>{label}</Text>
    </View>
  );
}
