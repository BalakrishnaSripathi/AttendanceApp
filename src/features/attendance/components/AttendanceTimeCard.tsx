import { FeatureCard } from '@/shared/components/FeatureCard';
import { colors } from '@/shared/theme';
import { prettyTime } from '@/shared/utils/dates';

type AttendanceTimeCardProps = {
  kind: 'in' | 'out';
  /** "HH:mm" from the API once attendance is marked, otherwise null. */
  time: string | null;
  /** Whether a face scan can be started right now. */
  available: boolean;
  onPress: () => void;
};

/** In Time / Out Time tile. Tapping opens the face scan; shows the time once marked. */
export function AttendanceTimeCard({ kind, time, available, onPress }: AttendanceTimeCardProps) {
  const marked = !!time;
  const caption = marked ? 'Marked with face' : available ? 'Tap to scan face' : 'Not available now';
  return (
    <FeatureCard
      icon={marked ? 'check' : 'faceScan'}
      label={kind === 'in' ? 'In Time' : 'Out Time'}
      value={marked ? prettyTime(time) : '--:--'}
      caption={caption}
      accent={marked ? colors.success : kind === 'in' ? colors.primary : colors.teal}
      onPress={onPress}
    />
  );
}
