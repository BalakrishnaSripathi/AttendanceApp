import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Alert, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AttendanceSummary } from '@/features/attendance/components/AttendanceSummary';
import { AttendanceTimeCard } from '@/features/attendance/components/AttendanceTimeCard';
import { getDailyToday, getStudentProfile } from '@/features/attendance/api';
import { getMyDevices } from '@/features/biometric/api';
import { useAuth } from '@/shared/auth/AuthProvider';
import { AsyncState } from '@/shared/components/AsyncState';
import { FeatureCard } from '@/shared/components/FeatureCard';
import { ProfileDrawer, confirmLogout } from '@/shared/components/ProfileDrawer';
import { ProfileHeader } from '@/shared/components/ProfileHeader';
import { useAsync } from '@/shared/hooks/useAsync';
import { colors } from '@/shared/theme';
import type { DailyToday, StudentProfile } from '@/shared/types';

type DashboardData = {
  today: DailyToday;
  profile: StudentProfile;
  fingerprintRegistered: boolean;
};

export default function StudentDashboard() {
  const { signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const state = useAsync<DashboardData>(async () => {
    const [today, profile, devices] = await Promise.all([
      getDailyToday(),
      getStudentProfile(),
      // Fingerprint status is optional here: a failure must not break the dashboard.
      getMyDevices().catch(() => null),
    ]);
    return { today, profile, fingerprintRegistered: (devices?.devices.length ?? 0) > 0 };
  });

  // Refresh when coming back from check-in / enrollment so times update immediately.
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
  const profile = data?.profile;
  const fullName = profile ? `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || 'Student' : '…';

  const today = data?.today;
  // Either biometric is enough; face and fingerprint registrations are independent.
  const hasBiometric = !!today && (today.faceRegistered || !!data?.fingerprintRegistered);
  const canCheckIn = hasBiometric && !today.checkedIn;
  const canCheckOut = hasBiometric && !!today && today.checkedIn && !today.checkedOut;

  // Daily attendance: one In Time and one Out Time per day, not tied to any course or batch.
  const openFaceScan = (mode: 'in' | 'out') => {
    if (!today) return;
    if (!hasBiometric) {
      Alert.alert(
        'Not registered',
        'Neither your face nor your fingerprint has been registered yet. Please meet your staff to complete registration, then mark attendance.',
      );
      return;
    }
    if (mode === 'in' && today.checkedIn) {
      Alert.alert('In Time', 'Your In Time is already marked for today.');
      return;
    }
    if (mode === 'out' && !today.checkedIn) {
      Alert.alert('Out Time', 'Mark your In Time first.');
      return;
    }
    if (mode === 'out' && today.checkedOut) {
      Alert.alert('Out Time', 'Your Out Time is already marked for today.');
      return;
    }
    router.push(`/(student)/check-in?mode=${mode}` as never);
  };

  return (
    <View className="flex-1 bg-canvas">
      <ProfileHeader
        name={fullName}
        idLabel={profile ? `Student ID: ${profile.studentId}` : ''}
        info={profile?.email}
        imageUri={profile?.profileImage}
        onMenu={() => setDrawerOpen(true)}
        onLogout={() => confirmLogout(signOut)}
      />

      {/* Summary sits below the header in normal flow (no negative margin / overlap). */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={colors.primary} />}>
        <AsyncState loading={state.loading && !data} error={state.error} onRetry={reload}>
          {data ? (
            <View>
              <AttendanceSummary inTime={data.today.inTime} outTime={data.today.outTime} />

              <View className="mt-4 gap-3">
                <View className="flex-row gap-3">
                  <AttendanceTimeCard
                    kind="in"
                    time={data.today.inTime}
                    available={canCheckIn}
                    onPress={() => openFaceScan('in')}
                  />
                  <AttendanceTimeCard
                    kind="out"
                    time={data.today.outTime}
                    available={canCheckOut}
                    onPress={() => openFaceScan('out')}
                  />
                </View>
                <View className="flex-row gap-3">
                  <FeatureCard
                    icon="attendance"
                    label="Attendance"
                    caption={`${data.today.presentDaysThisMonth}/${data.today.workingDaysThisMonth} days · ${data.today.attendancePercent}%`}
                    onPress={() => router.push('/(student)/(tabs)/history' as never)}
                  />
                  <FeatureCard
                    icon="leaves"
                    label="Leaves"
                    caption={`${data.today.leavesPending} pending · ${data.today.leavesApproved} approved`}
                    accent={colors.teal}
                    onPress={() => router.push('/(student)/(tabs)/leaves' as never)}
                  />
                </View>
              </View>
            </View>
          ) : null}
        </AsyncState>
      </ScrollView>

      <ProfileDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        profile={
          profile
            ? {
                name: fullName,
                userId: profile.email,
                idLabel: `Student ID: ${profile.studentId}`,
                gender: profile.gender,
                info: null,
                imageUri: profile.profileImage,
              }
            : null
        }
      />
    </View>
  );
}
