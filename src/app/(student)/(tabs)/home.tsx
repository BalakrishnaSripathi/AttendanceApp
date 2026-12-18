import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SelfAttendancePanel } from '@/features/attendance/components/SelfAttendancePanel';
import { getDailyToday, getStudentProfile } from '@/features/attendance/api';
import { getMyDevices } from '@/features/biometric/api';
import { useAuth } from '@/shared/auth/AuthProvider';
import { AsyncState } from '@/shared/components/AsyncState';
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
            <SelfAttendancePanel
              kind="student"
              today={data.today}
              fingerprintRegistered={data.fingerprintRegistered}
            />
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
