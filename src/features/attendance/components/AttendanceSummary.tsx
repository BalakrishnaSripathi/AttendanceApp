import { Text, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { cardShadow, colors } from '@/shared/theme';
import { longToday, prettyTime } from '@/shared/utils/dates';

type AttendanceSummaryProps = {
  inTime: string | null;
  outTime: string | null;
};

/** "Today: In 10:20 AM · Out --" strip shown at the top of the dashboard. */
export function AttendanceSummary({ inTime, outTime }: AttendanceSummaryProps) {
  return (
    <View className="flex-row items-center rounded-2xl bg-white px-4 py-3" style={cardShadow}>
      <View className="h-9 w-9 items-center justify-center rounded-full bg-brand-soft">
        <Icon name="calendar" size={18} color={colors.primary} />
      </View>
      <View className="ml-3 flex-1">
        <Text className="text-[11px] text-muted">Today · {longToday()}</Text>
        <Text className="mt-0.5 text-sm font-semibold text-ink">
          In <Text style={{ color: inTime ? colors.success : colors.textMuted }}>{prettyTime(inTime)}</Text>
          {'  ·  '}
          Out <Text style={{ color: outTime ? colors.error : colors.textMuted }}>{prettyTime(outTime)}</Text>
        </Text>
      </View>
    </View>
  );
}
