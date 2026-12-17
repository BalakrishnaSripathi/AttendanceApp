import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

import { getReports } from '@/features/staff/api';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { Card } from '@/shared/components/Card';
import { Screen } from '@/shared/components/Screen';
import { useAsync } from '@/shared/hooks/useAsync';
import { startOfMonthIso, todayIso } from '@/shared/utils/dates';
import type { StudentReportRow } from '@/shared/types';
import { useGoBack } from '@/shared/navigation/useGoBack';

export default function ReportsScreen() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ batchId?: string }>();
  const batchId = Number(params.batchId);
  const from = startOfMonthIso();
  const to = todayIso();
  const state = useAsync<StudentReportRow[]>(() => getReports(batchId, from, to));

  const rows = state.data ?? [];

  return (
    <Screen>
      <View className="mt-4 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wide text-brand">
            Reports
          </Text>
          <Text className="mt-1 text-2xl font-bold text-slate-900">This month</Text>
          <Text className="mt-1 text-xs text-slate-500">
            {from} → {to}
          </Text>
        </View>
        <AppButton label="Back" variant="ghost" size="sm" fullWidth={false} onPress={goBack} />
      </View>

      <View className="mt-5">
        <AsyncState
          loading={state.loading}
          error={state.error}
          onRetry={state.reload}
          empty={rows.length === 0}
          emptyLabel="No enrollment data for this class yet.">
          <View className="gap-3">
            {rows.map((row) => (
              <Card key={row.studentId}>
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-sm font-semibold text-slate-900">{row.name}</Text>
                    <Text className="text-[11px] text-slate-400">{row.studentId}</Text>
                  </View>
                  <Text className="text-base font-bold text-brand">{row.percent}%</Text>
                </View>
                <View className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <View
                    className="h-2 rounded-full bg-teal-600"
                    style={{ width: `${Math.min(row.percent, 100)}%` }}
                  />
                </View>
                <Text className="mt-1 text-[11px] text-slate-500">
                  {row.present} of {row.totalClasses} classes attended
                </Text>
              </Card>
            ))}
          </View>
        </AsyncState>
      </View>
    </Screen>
  );
}
