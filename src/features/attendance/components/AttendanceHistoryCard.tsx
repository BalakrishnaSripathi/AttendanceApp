import { Text, View } from 'react-native';

import { cardShadow, colors } from '@/shared/theme';
import { numericDate, prettyTime, workingHours } from '@/shared/utils/dates';

export type DayAttendance = {
  date: string;
  inTime: string | null;
  outTime: string | null;
  classes: string[];
  status: string;
};

/** One day in the attendance timeline: login, logout and total hours. */
export function AttendanceHistoryCard({ day }: { day: DayAttendance }) {
  return (
    <View className="rounded-2xl bg-white p-4" style={cardShadow}>
      <View className="flex-row items-center justify-between">
        <Text className="text-sm font-bold text-ink">{numericDate(day.date)}</Text>
        <Text
          className="text-[10px] font-semibold uppercase tracking-wide"
          style={{ color: day.status === 'LATE' ? colors.warning : colors.success }}>
          {day.status}
        </Text>
      </View>
      {day.classes.length > 0 ? (
        <Text className="mt-0.5 text-[11px] text-muted" numberOfLines={1}>
          {day.classes.join(', ')}
        </Text>
      ) : null}

      <View className="mt-3">
        <TimelineRow color={colors.success} label="Login Time" value={prettyTime(day.inTime)} />
        <View className="ml-[5px] h-4 w-0.5 bg-line" />
        <TimelineRow color={colors.error} label="Logout Time" value={prettyTime(day.outTime)} />
      </View>

      <View className="mt-3 flex-row items-center justify-between border-t border-line pt-3">
        <Text className="text-xs font-medium text-muted">Total Hours</Text>
        <Text className="text-sm font-bold text-brand">{workingHours(day.inTime, day.outTime)}</Text>
      </View>
    </View>
  );
}

function TimelineRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View className="flex-row items-center">
      <View className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
      <Text className="ml-3 flex-1 text-xs text-ink">{label}</Text>
      <Text className="text-sm font-semibold text-ink">{value}</Text>
    </View>
  );
}
