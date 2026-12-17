import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  getScheduleAttendance,
  markManual,
} from '@/features/staff/api';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { Badge } from '@/shared/components/Badge';
import { Card } from '@/shared/components/Card';
import { Screen } from '@/shared/components/Screen';
import { useAsync } from '@/shared/hooks/useAsync';
import { prettyDate, todayIso } from '@/shared/utils/dates';
import type { StaffScheduleAttendance } from '@/shared/types';
import { useGoBack } from '@/shared/navigation/useGoBack';

function tone(status: string): string {
  if (status === 'PRESENT') return 'present';
  if (status === 'LATE') return 'late';
  return 'absent';
}

export default function StaffScheduleScreen() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const scheduleId = Number(params.id);
  const date = params.date ?? todayIso();
  const state = useAsync<StaffScheduleAttendance>(() =>
    getScheduleAttendance(scheduleId, date),
  );
  const [busyStudent, setBusyStudent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mark = async (studentId: string) => {
    setBusyStudent(studentId);
    setError(null);
    try {
      await markManual(scheduleId, studentId, 'PRESENT');
      state.reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to mark attendance');
    } finally {
      setBusyStudent(null);
    }
  };

  const data = state.data;

  return (
    <Screen>
      <View className="mt-4 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wide text-brand">
            Attendance
          </Text>
          <Text className="mt-1 text-2xl font-bold text-slate-900">
            {data?.className ?? 'Class'}
          </Text>
          <Text className="mt-1 text-xs text-slate-500">
            {prettyDate(data?.date ?? date)}
            {data ? ` · ${data.startTime} - ${data.endTime}` : ''}
          </Text>
        </View>
        <AppButton label="Back" variant="ghost" size="sm" fullWidth={false} onPress={goBack} />
      </View>

      {error ? (
        <View className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
          <Text className="text-xs text-rose-700">{error}</Text>
        </View>
      ) : null}

      <AsyncState loading={state.loading} error={state.error} onRetry={state.reload}>
        {data ? (
          <View className="mt-4">
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Card className="items-center">
                  <Text className="text-2xl font-bold text-slate-900">{data.totalStudents}</Text>
                  <Text className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">Total</Text>
                </Card>
              </View>
              <View className="flex-1">
                <Card className="items-center">
                  <Text className="text-2xl font-bold text-brand">{data.present}</Text>
                  <Text className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">
                    Present
                  </Text>
                </Card>
              </View>
              <View className="flex-1">
                <Card className="items-center">
                  <Text className="text-2xl font-bold text-rose-600">{data.absent}</Text>
                  <Text className="mt-1 text-[10px] uppercase tracking-wide text-slate-400">
                    Absent
                  </Text>
                </Card>
              </View>
            </View>

            <View className="mt-4 flex-row flex-wrap gap-2">
              <AppButton
                label="Scan student face"
                size="sm"
                fullWidth={false}
                onPress={() =>
                  router.push(`/(staff)/scan?scheduleId=${scheduleId}&date=${date}` as never)
                }
              />
              <AppButton
                label="Class location"
                size="sm"
                fullWidth={false}
                variant="outline"
                onPress={() =>
                  router.push(`/(staff)/location?scheduleId=${scheduleId}&date=${date}` as never)
                }
              />
              <AppButton
                label="Report"
                size="sm"
                fullWidth={false}
                variant="outline"
                onPress={() =>
                  router.push(`/(staff)/reports?batchId=${data.batchId}` as never)
                }
              />
              <AppButton
                label="Refresh"
                size="sm"
                fullWidth={false}
                variant="outline"
                onPress={state.reload}
              />
            </View>

            <View className="mt-6 mb-2">
              <Text className="text-base font-bold text-slate-900">Students</Text>
            </View>

            {data.students.length === 0 ? (
              <Card>
                <Text className="text-sm text-slate-500">No students are enrolled in this class.</Text>
              </Card>
            ) : (
              <View className="gap-3">
                {data.students.map((student) => (
                  <Card key={student.studentId}>
                    <View className="flex-row items-start justify-between">
                      <View className="flex-1 pr-3">
                        <Text className="text-sm font-semibold text-slate-900">{student.name}</Text>
                        <Text className="text-[11px] text-slate-400">{student.studentId}</Text>
                      </View>
                      <Badge label={student.status} tone={tone(student.status)} />
                    </View>
                    <View className="mt-2 flex-row gap-4">
                      <Text className="text-[11px] text-slate-500">
                        In: <Text className="font-semibold text-slate-700">{student.checkInTime ?? '—'}</Text>
                      </Text>
                      <Text className="text-[11px] text-slate-500">
                        Out:{' '}
                        <Text className="font-semibold text-slate-700">
                          {student.checkOutTime ?? '—'}
                        </Text>
                      </Text>
                      <Text className="text-[11px] text-slate-500">
                        {student.method ?? 'Not marked'}
                      </Text>
                    </View>
                    {student.status === 'ABSENT' ? (
                      <View className="mt-3">
                        <AppButton
                          label="Mark present manually"
                          size="sm"
                          fullWidth={false}
                          variant="secondary"
                          loading={busyStudent === student.studentId}
                          onPress={() => void mark(student.studentId)}
                        />
                      </View>
                    ) : null}
                  </Card>
                ))}
              </View>
            )}
          </View>
        ) : null}
      </AsyncState>
    </Screen>
  );
}
