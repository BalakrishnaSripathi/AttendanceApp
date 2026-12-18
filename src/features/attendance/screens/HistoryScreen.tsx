import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import {
  AttendanceHistoryCard,
  type DayAttendance,
} from '@/features/attendance/components/AttendanceHistoryCard';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { DateField } from '@/shared/components/DateField';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { useAsync } from '@/shared/hooks/useAsync';
import { cardShadow, colors } from '@/shared/theme';
import type { DailyRecord, DailySummary } from '@/shared/types';
import { startOfMonthIso, todayIso } from '@/shared/utils/dates';

type Range = { from: string; to: string };

const defaultRange = (): Range => ({ from: startOfMonthIso(), to: todayIso() });


type HistoryScreenProps = {
  title?: string;
  subtitle?: string;
  onBack: () => void;
  load: (from: string, to: string) => Promise<{ summary: DailySummary; records: DailyRecord[] }>;
};

/** Date-range attendance history: a student's own, a staff member's own, or one member seen by an admin. */
export function HistoryScreen({
  title = 'Attendance Details',
  subtitle = 'Face-verified login and logout times',
  onBack,
  load,
}: HistoryScreenProps) {
  const [draft, setDraft] = useState<Range>(defaultRange);
  const [applied, setApplied] = useState<Range>(defaultRange);
  const [filterError, setFilterError] = useState<string | null>(null);

  // Daily attendance: one record per day with In Time and Out Time (no course / batch).
  const state = useAsync<{ summary: DailySummary; days: DayAttendance[] }>(async () => {
    const { summary, records } = await load(applied.from, applied.to);
    const days: DayAttendance[] = records.map((record) => ({
      date: record.date,
      inTime: record.inTime,
      outTime: record.outTime,
      classes: [],
      status: record.status,
    }));
    return { summary, days };
  });

  const apply = () => {
    if (draft.from > draft.to) {
      setFilterError('From date must be before To date.');
      return;
    }
    setFilterError(null);
    setApplied(draft);
    state.reload();
  };

  const clear = () => {
    const range = defaultRange();
    setFilterError(null);
    setDraft(range);
    setApplied(range);
    state.reload();
  };

  const data = state.data;

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader
        title={title}
        subtitle={subtitle}
        onBack={onBack}
      />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <View className="rounded-2xl bg-white p-4" style={cardShadow}>
          <View className="flex-row gap-3">
            <DateField label="From Date" value={draft.from} onChange={(from) => setDraft((r) => ({ ...r, from }))} />
            <DateField label="To Date" value={draft.to} onChange={(to) => setDraft((r) => ({ ...r, to }))} />
          </View>
          {filterError ? <Text className="mt-2 text-xs text-danger">{filterError}</Text> : null}
          <View className="mt-3 flex-row gap-3">
            <View className="flex-1">
              <AppButton label="Clear" variant="outline" size="sm" onPress={clear} />
            </View>
            <View className="flex-1">
              <AppButton label="Apply" size="sm" onPress={apply} />
            </View>
          </View>
        </View>

        {data ? (
          <View className="mt-4 flex-row gap-3">
            <Stat label="Attendance" value={`${data.summary.percent}%`} color={colors.primary} />
            <Stat label="Present" value={String(data.summary.present)} color={colors.success} />
            <Stat label="Late" value={String(data.summary.late)} color={colors.warning} />
            <Stat label="Absent" value={String(data.summary.absent)} color={colors.error} />
          </View>
        ) : null}

        <View className="mt-4">
          <AsyncState
            loading={state.loading}
            error={state.error}
            onRetry={state.reload}
            empty={!!data && data.days.length === 0}
            emptyIcon="attendance"
            emptyLabel="No attendance records for these dates.">
            <View className="gap-3">
              {data?.days.map((day) => <AttendanceHistoryCard key={day.date} day={day} />)}
            </View>
          </AsyncState>
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl bg-white py-3" style={cardShadow}>
      <Text className="text-base font-bold" style={{ color }}>
        {value}
      </Text>
      <Text className="mt-0.5 text-[10px] uppercase tracking-wide text-muted">{label}</Text>
    </View>
  );
}
