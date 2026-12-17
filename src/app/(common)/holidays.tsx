import { ScrollView, Text, View } from 'react-native';

import { HOLIDAYS_ARE_MOCK, getHolidays, type Holiday } from '@/features/holidays/mockHolidays';
import { AsyncState } from '@/shared/components/AsyncState';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon } from '@/shared/components/Icon';
import { SampleDataNotice } from '@/shared/components/SampleDataNotice';
import { useAsync } from '@/shared/hooks/useAsync';
import { cardShadow, colors } from '@/shared/theme';
import { parseIso, todayIso } from '@/shared/utils/dates';
import { useGoBack } from '@/shared/navigation/useGoBack';

export default function HolidaysScreen() {
  const goBack = useGoBack();
  const state = useAsync<Holiday[]>(getHolidays);
  const today = todayIso();
  const upcoming = (state.data ?? []).filter((holiday) => holiday.date >= today);

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Holidays" onBack={goBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}>
        {HOLIDAYS_ARE_MOCK ? <SampleDataNotice feature="holidays" /> : null}
        <AsyncState
          loading={state.loading}
          error={state.error}
          onRetry={state.reload}
          empty={upcoming.length === 0}
          emptyIcon="holiday"
          emptyLabel="No upcoming holidays.">
          <View className="gap-3">
            {upcoming.map((holiday) => {
              const date = parseIso(holiday.date);
              return (
                <View key={holiday.date} className="flex-row items-center rounded-2xl bg-white p-4" style={cardShadow}>
                  <View className="h-14 w-14 items-center justify-center rounded-2xl" style={{ backgroundColor: '#F4ECF7' }}>
                    <Text className="text-lg font-bold" style={{ color: colors.holiday }}>
                      {date.getDate()}
                    </Text>
                    <Text className="text-[10px] font-semibold uppercase" style={{ color: colors.holiday }}>
                      {date.toLocaleDateString(undefined, { month: 'short' })}
                    </Text>
                  </View>
                  <View className="ml-4 flex-1">
                    <Text className="text-sm font-semibold text-ink">{holiday.name}</Text>
                    <Text className="mt-0.5 text-xs text-muted">
                      {date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric' })}
                    </Text>
                  </View>
                  <Icon name="holiday" size={20} color={colors.holiday} />
                </View>
              );
            })}
          </View>
        </AsyncState>
      </ScrollView>
    </View>
  );
}
