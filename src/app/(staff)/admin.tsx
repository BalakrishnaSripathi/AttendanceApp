import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getDailyAttendance, getStaffLeaves, getStaffProfile } from '@/features/staff/api';
import { getStaffMemberDay, getStaffMemberLeaves } from '@/features/staffAdmin/api';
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
import { longToday, todayIso } from '@/shared/utils/dates';

export default function Route() {
  return (
    <RequirePermission permission="manageStaff">
      <AdminHome />
    </RequirePermission>
  );
}

function AdminHome() {
  const { session, signOut } = useAuth();
  const insets = useSafeAreaInsets();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const state = useAsync(async () => {
    const [profile, students, studentLeaves, staff, staffLeaves] = await Promise.all([
      getStaffProfile(),
      getDailyAttendance(todayIso()),
      getStaffLeaves('PENDING'),
      // The staff figures must not take the whole dashboard down if they cannot be loaded.
      getStaffMemberDay(todayIso()).catch(() => null),
      getStaffMemberLeaves('PENDING').catch(() => null),
    ]);
    return { profile, students, studentLeaves, staff, staffLeaves };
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
  const fullName = profile ? `${profile.firstName ?? ''} ${profile.lastName ?? ''}`.trim() || 'Admin' : '…';
  const students = data?.students;
  const unregistered = students ? students.totalStudents - students.registered : 0;
  const staffSummary = data?.staff ? `${data.staff.present}/${data.staff.totalStaff} present` : 'Unavailable';
  const pending = (data?.studentLeaves.length ?? 0) + (data?.staffLeaves?.length ?? 0);
  const open = (path: string) => () => router.push(path as never);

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

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: insets.bottom + 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={false} onRefresh={reload} tintColor={colors.primary} />}>
        <AsyncState loading={state.loading && !data} error={state.error} onRetry={reload}>
          {data && students ? (
            <View>
              <View className="flex-row items-center rounded-2xl bg-white px-4 py-3" style={cardShadow}>
                <View className="h-9 w-9 items-center justify-center rounded-full bg-brand-soft">
                  <Icon name="calendar" size={18} color={colors.primary} />
                </View>
                <View className="ml-3 flex-1">
                  <Text className="text-[11px] text-muted">Today · {longToday()}</Text>
                  <Text className="mt-0.5 text-sm font-semibold text-ink">
                    {students.present}/{students.totalStudents} students present · Staff: {staffSummary}
                  </Text>
                </View>
              </View>

              <View className="mt-4 gap-3">
                <View className="flex-row gap-3">
                  <FeatureCard
                    icon="face"
                    label="Student Registration"
                    caption={unregistered > 0 ? `${unregistered} face not registered` : 'All faces registered'}
                    accent={unregistered > 0 ? colors.warning : colors.success}
                    onPress={open('/(staff)/face-registration')}
                  />
                  <FeatureCard
                    icon="attendance"
                    label="Student Attendance"
                    caption={`${students.present}/${students.totalStudents} today`}
                    accent={colors.teal}
                    onPress={open('/(staff)/attendance')}
                  />
                </View>
                <View className="flex-row gap-3">
                  <FeatureCard
                    icon="groups"
                    label="Staff Attendance"
                    caption={staffSummary}
                    accent={colors.teal}
                    onPress={open('/(staff)/staff-attendance')}
                  />
                  <FeatureCard
                    icon="leaves"
                    label="Leave Approvals"
                    caption={`${pending} awaiting review`}
                    accent={pending > 0 ? colors.warning : colors.success}
                    onPress={open('/(staff)/(tabs)/approvals')}
                  />
                </View>
                <View className="flex-row gap-3">
                  <FeatureCard
                    icon="location"
                    label="Attendance Locations"
                    caption="Where attendance can be marked"
                    onPress={open('/(staff)/attendance-locations')}
                  />
                  <FeatureCard
                    icon="attendance"
                    label="Attendance Settings"
                    caption="In / Out Time and late grace"
                    onPress={open('/(staff)/attendance-settings')}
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
