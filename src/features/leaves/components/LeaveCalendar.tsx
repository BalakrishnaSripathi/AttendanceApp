import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { colors } from '@/shared/theme';
import { isoDate, parseIso, todayIso } from '@/shared/utils/dates';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

type LeaveCalendarProps = {
  /** ISO date → marker color (approved / pending / rejected / holiday). */
  markers?: Record<string, string>;
  selected?: string | null;
  onSelect?: (iso: string) => void;
  /** ISO date that starts the visible month. Defaults to the selected date or today. */
  initialMonth?: string;
  minDate?: string;
  showLegend?: boolean;
};

export const calendarLegend = [
  { label: 'Approved', color: colors.success },
  { label: 'Awaiting', color: colors.warning },
  { label: 'Rejected', color: colors.error },
  { label: 'Holiday', color: colors.holiday },
];

/** Month calendar with prev/next navigation, a selected day and colored day markers. */
export function LeaveCalendar({
  markers = {},
  selected,
  onSelect,
  initialMonth,
  minDate,
  showLegend = true,
}: LeaveCalendarProps) {
  const start = parseIso(initialMonth ?? selected ?? todayIso());
  const [month, setMonth] = useState(new Date(start.getFullYear(), start.getMonth(), 1));
  const today = todayIso();

  const cells = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const list: (string | null)[] = Array(first.getDay()).fill(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      list.push(isoDate(new Date(month.getFullYear(), month.getMonth(), day)));
    }
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [month]);

  const shift = (delta: number) =>
    setMonth((current) => new Date(current.getFullYear(), current.getMonth() + delta, 1));

  const title = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  return (
    <View>
      <View className="flex-row items-center justify-between">
        <Pressable onPress={() => shift(-1)} hitSlop={10} className="h-9 w-9 items-center justify-center rounded-full bg-brand-soft" accessibilityLabel="Previous month">
          <Icon name="chevronLeft" size={20} color={colors.primary} />
        </Pressable>
        <Text className="text-base font-bold text-ink">{title}</Text>
        <Pressable onPress={() => shift(1)} hitSlop={10} className="h-9 w-9 items-center justify-center rounded-full bg-brand-soft" accessibilityLabel="Next month">
          <Icon name="chevronRight" size={20} color={colors.primary} />
        </Pressable>
      </View>

      <View className="mt-3 flex-row">
        {WEEKDAYS.map((day, index) => (
          <Text key={`${day}-${index}`} className="flex-1 text-center text-[11px] font-semibold text-muted">
            {day}
          </Text>
        ))}
      </View>

      <View className="mt-1 flex-row flex-wrap">
        {cells.map((iso, index) => {
          if (!iso) return <View key={`empty-${index}`} style={{ width: `${100 / 7}%` }} className="h-10" />;
          const marker = markers[iso];
          const isSelected = iso === selected;
          const isToday = iso === today;
          const disabled = !!minDate && iso < minDate;
          return (
            <View key={iso} style={{ width: `${100 / 7}%` }} className="h-10 items-center justify-center">
              <Pressable
                disabled={disabled || !onSelect}
                onPress={() => onSelect?.(iso)}
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{
                  backgroundColor: isSelected ? colors.primary : marker ? `${marker}26` : 'transparent',
                  borderWidth: isToday && !isSelected ? 1.5 : 0,
                  borderColor: colors.primary,
                  opacity: disabled ? 0.3 : 1,
                }}>
                <Text
                  className="text-xs font-semibold"
                  style={{ color: isSelected ? colors.white : marker ?? colors.text }}>
                  {Number(iso.slice(8, 10))}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      {showLegend ? (
        <View className="mt-3 flex-row flex-wrap justify-between gap-y-2 border-t border-line pt-3">
          {calendarLegend.map((item) => (
            <View key={item.label} className="flex-row items-center">
              <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />
              <Text className="ml-1.5 text-[11px] text-muted">{item.label}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
