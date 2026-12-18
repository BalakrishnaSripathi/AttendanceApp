import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';

import { getDailyToday } from '@/features/attendance/api';
import { SelfAttendancePanel } from '@/features/attendance/components/SelfAttendancePanel';
import { getMyDevices } from '@/features/biometric/api';
import { selfConfig } from '@/features/self/selfKind';
import { RequirePermission } from '@/shared/auth/AuthGate';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { useAsync } from '@/shared/hooks/useAsync';
import { colors } from '@/shared/theme';
import type { DailyToday } from '@/shared/types';
import { longToday } from '@/shared/utils/dates';

export default function Route() {
  return (
    <RequirePermission permission="selfAttendance">
      <MyAttendance />
    </RequirePermission>
  );
}

/** A Staff / Instructor's own attendance and leave, laid out like the student dashboard. */
function MyAttendance() {
  const state = useAsync<{ today: DailyToday; fingerprintRegistered: boolean }>(async () => {
    const [today, devices] = await Promise.all([
      getDailyToday('staff'),
      // Fingerprint status is optional here: a failure must not break the screen.
      getMyDevices('staff').catch(() => null),
    ]);
    return { today, fingerprintRegistered: (devices?.devices.length ?? 0) > 0 };
  });

  // Refresh when coming back from check-in / leave so the numbers update immediately.
  const firstFocus = useRef(true);
  const { reload } = state;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      reload();
    }, [reload]),
  );

  const data = state.data;
  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="My Attendance" subtitle={longToday()} />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={colors.primary} />}>
        <AsyncState loading={state.loading && !data} error={state.error} onRetry={reload}>
          {data ? (
            <View>
              <SelfAttendancePanel
                kind="staff"
                today={data.today}
                fingerprintRegistered={data.fingerprintRegistered}
              />
              <View className="mt-4">
                <AppButton
                  label={data.fingerprintRegistered ? 'Fingerprint: add this device' : 'Register fingerprint on this device'}
                  variant="outline"
                  onPress={() => router.push(selfConfig.staff.routes.registerDevice as never)}
                />
              </View>
            </View>
          ) : null}
        </AsyncState>
      </ScrollView>
    </View>
  );
}
