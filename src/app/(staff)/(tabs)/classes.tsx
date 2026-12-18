import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { getStaffSchedules } from '@/features/staff/api';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { Badge } from '@/shared/components/Badge';
import { Card } from '@/shared/components/Card';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { useAsync } from '@/shared/hooks/useAsync';
import { daysAgoIso, isoDate, prettyDate, todayIso } from '@/shared/utils/dates';
import type { StaffSchedule } from '@/shared/types';
import { useGoHome } from '@/shared/navigation/useGoHome';

type DayChoice = 'yesterday' | 'today' | 'tomorrow';

function chooseDate(choice: DayChoice): string {
  if (choice === 'yesterday') return daysAgoIso(1);
  if (choice === 'tomorrow') {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return isoDate(date);
  }
  return todayIso();
}

export default function StaffDashboard() {
  const goBackHome = useGoHome();
  const [day, setDay] = useState<DayChoice>('today');
  const date = chooseDate(day);
  const state = useAsync<StaffSchedule[]>(() => getStaffSchedules(date));

  const changeDay = (next: DayChoice) => {
    setDay(next);
    state.reload();
  };

  const schedules = state.data ?? [];

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="My Classes" subtitle={prettyDate(date)} onBack={goBackHome} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
      <View className="flex-row gap-2">
        {(['yesterday', 'today', 'tomorrow'] as DayChoice[]).map((option) => {
          const active = day === option;
          return (
            <Pressable
              key={option}
              onPress={() => changeDay(option)}
              className={`flex-1 items-center rounded-full px-3 py-2 ${
                active ? 'bg-brand' : 'border border-line bg-white'
              }`}>
              <Text
                className={`text-[11px] font-semibold capitalize ${
                  active ? 'text-white' : 'text-slate-500'
                }`}>
                {option}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="mt-5">
        <AsyncState
          loading={state.loading}
          error={state.error}
          onRetry={state.reload}
          empty={schedules.length === 0}
          emptyLabel="No classes assigned for this day.">
          <View className="gap-3">
            {schedules.map((schedule) => (
              <Card key={schedule.scheduleId}>
                <View className="flex-row items-start justify-between">
                  <View className="flex-1 pr-3">
                    <Text className="text-sm font-semibold text-slate-900">
                      {schedule.className}
                    </Text>
                    <Text className="mt-1 text-xs text-slate-500">
                      {schedule.startTime} - {schedule.endTime} · {schedule.mode}
                      {schedule.location ? ` · ${schedule.location}` : ''}
                    </Text>
                  </View>
                  <Badge
                    label={schedule.status}
                    tone={schedule.status === 'COMPLETED' ? 'neutral' : 'approved'}
                  />
                </View>

                <View className="mt-3 flex-row gap-4">
                  <View>
                    <Text className="text-[10px] uppercase tracking-wide text-slate-400">Students</Text>
                    <Text className="text-sm font-semibold text-slate-700">
                      {schedule.totalStudents}
                    </Text>
                  </View>
                  <View>
                    <Text className="text-[10px] uppercase tracking-wide text-slate-400">Present</Text>
                    <Text className="text-sm font-semibold text-brand">{schedule.present}</Text>
                  </View>
                  <View>
                    <Text className="text-[10px] uppercase tracking-wide text-slate-400">Location</Text>
                    <Text className="text-sm font-semibold text-slate-700">
                      {schedule.geofenceConfigured ? 'Set' : 'Not set'}
                    </Text>
                  </View>
                </View>

                <View className="mt-3 flex-row flex-wrap gap-2">
                  <AppButton
                    label="Attendance"
                    size="sm"
                    fullWidth={false}
                    onPress={() =>
                      router.push(
                        `/(staff)/schedule/${schedule.scheduleId}?date=${schedule.date}` as never,
                      )
                    }
                  />
                  <AppButton
                    label="Class location"
                    size="sm"
                    fullWidth={false}
                    variant="outline"
                    onPress={() =>
                      router.push(
                        `/(staff)/location?scheduleId=${schedule.scheduleId}&date=${schedule.date}` as never,
                      )
                    }
                  />
                </View>
              </Card>
            ))}
          </View>
        </AsyncState>
      </View>
      </ScrollView>
    </View>
  );
}
