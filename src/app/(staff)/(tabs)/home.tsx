import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getDailyAttendance, getStaffLeaves, getStaffProfile } from '@/features/staff/api';
import { RequirePermission } from '@/shared/auth/AuthGate';
import { useAuth } from '@/shared/auth/AuthProvider';
import { rolesOf } from '@/shared/auth/roles';
import { AsyncState } from '@/shared/components/AsyncState';
import { FeatureCard } from '@/shared/components/FeatureCard';
import { Icon } from '@/shared/components/Icon';
import { ProfileDrawer, confirmLogout } from '@/shared/components/ProfileDrawer';
import { ProfileHeader } from '@/shared/components/ProfileHeader';
import { RoleSwitcher } from '@/shared/components/RoleSwitcher';
import { useAsync } from '@/shared/hooks/useAsync';
import { cardShadow, colors } from '@/shared/theme';
import type { LeaveView, StaffDailyAttendance, StaffProfile } from '@/shared/types';
import { longToday, todayIso } from '@/shared/utils/dates';

type StaffDashboardData = {
  profile: StaffProfile;
  daily: StaffDailyAttendance;
  pendingLeaves: LeaveView[];
};

export default function Route() {
  return (
    <RequirePermission permission="selfAttendance">
      <StaffHome />
    </RequirePermission>
  );
}

function StaffHome() {
  const { session, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const state = useAsync<StaffDashboardData>(async () => {
    const [profile, daily, pendingLeaves] = await Promise.all([
      getStaffProfile(),
      getDailyAttendance(todayIso()),
      getStaffLeaves('PENDING'),
    ]);
    return { profile, daily, pendingLeaves };
  });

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
  const fullName = profile ? `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || 'Staff' : '…';
  // Daily attendance across all enrolled students — not linked to any course or batch.
  const daily = data?.daily;
  const totalStudents = daily?.totalStudents ?? 0;
  const present = daily?.present ?? 0;
  const pendingRegistration = daily ? daily.totalStudents - daily.registered : 0;

  return (
    <View className="flex-1 bg-canvas">
      <ProfileHeader
        name={fullName}
        idLabel={profile ? `Staff ID: ${profile.staffId}` : ''}
        info={profile?.designation ?? profile?.roles.join(', ')}
        imageUri={profile?.profileImage}
        onMenu={() => setDrawerOpen(true)}
        onLogout={() => confirmLogout(signOut)}
        rightAction={rolesOf(session).length > 1 ? <RoleSwitcher /> : undefined}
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
              <View className="flex-row items-center rounded-2xl bg-white px-4 py-3" style={cardShadow}>
                <View className="h-9 w-9 items-center justify-center rounded-full bg-brand-soft">
                  <Icon name="calendar" size={18} color={colors.primary} />
                </View>
                <View className="ml-3 flex-1">
                  <Text className="text-[11px] text-muted">Today · {longToday()}</Text>
                  <Text className="mt-0.5 text-sm font-semibold text-ink">
                    {present}/{totalStudents} students present · {daily?.checkedOut ?? 0} checked out
                  </Text>
                </View>
              </View>

              <View className="mt-4 gap-3">
                <View className="flex-row gap-3">
                  <FeatureCard
                    icon="face"
                    label="Face Registration"
                    caption={
                      pendingRegistration > 0
                        ? `${pendingRegistration} student${pendingRegistration === 1 ? '' : 's'} not registered`
                        : 'All students registered'
                    }
                    accent={pendingRegistration > 0 ? colors.warning : colors.success}
                    onPress={() => router.push('/(staff)/face-registration' as never)}
                  />
                  <FeatureCard
                    icon="attendance"
                    label="Attendance"
                    caption={`In & Out times · ${present}/${totalStudents} today`}
                    accent={colors.teal}
                    onPress={() => router.push('/(staff)/attendance' as never)}
                  />
                </View>
                <View className="flex-row gap-3">
                  <FeatureCard
                    icon="leaves"
                    label="Leave Approvals"
                    caption={`${data.pendingLeaves.length} awaiting review`}
                    accent={data.pendingLeaves.length > 0 ? colors.warning : colors.success}
                    onPress={() => router.push('/(staff)/(tabs)/approvals' as never)}
                  />
                  <FeatureCard
                    icon="location"
                    label="Attendance Locations"
                    caption="Where students may mark attendance"
                    accent={colors.primary}
                    onPress={() => router.push('/(staff)/attendance-locations' as never)}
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
                idLabel: `Staff ID: ${profile.staffId}`,
                gender: profile.gender,
                info: [profile.designation, profile.roles.join(', ')].filter(Boolean).join(' · ') || null,
                imageUri: profile.profileImage,
              }
            : null
        }
      />
    </View>
  );
}
