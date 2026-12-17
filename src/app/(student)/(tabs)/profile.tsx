import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';

import { getStudentProfile } from '@/features/attendance/api';
import { getMyDevices, type MyDevices } from '@/features/biometric/api';
import { getEnrollmentStatus } from '@/features/face/recognition/api';
import { useAuth } from '@/shared/auth/AuthProvider';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { Avatar } from '@/shared/components/Avatar';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon, type IconName } from '@/shared/components/Icon';
import { confirmLogout } from '@/shared/components/ProfileDrawer';
import { useAsync } from '@/shared/hooks/useAsync';
import { cardShadow, colors } from '@/shared/theme';
import type { EnrollmentStatus, StudentProfile } from '@/shared/types';
import { prettyDate } from '@/shared/utils/dates';

export default function StudentProfileScreen() {
  const { signOut } = useAuth();
  const state = useAsync<{ profile: StudentProfile; enrollment: EnrollmentStatus; devices: MyDevices | null }>(async () => {
    const [profile, enrollment, devices] = await Promise.all([
      getStudentProfile(),
      getEnrollmentStatus(),
      getMyDevices().catch(() => null),
    ]);
    return { profile, enrollment, devices };
  });

  const data = state.data;
  const name = data ? `${data.profile.firstName ?? ''} ${data.profile.lastName ?? ''}`.trim() : '';

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Profile" onBack={() => router.navigate('/(student)/(tabs)/home' as never)}>
        {data ? (
          <View className="mt-4 items-center">
            <Avatar uri={data.profile.profileImage} name={name} size={84} ring />
            <Text className="mt-3 text-lg font-bold text-white">{name || 'Student'}</Text>
            <Text className="text-xs text-white/85">Student ID: {data.profile.studentId}</Text>
          </View>
        ) : null}
      </GradientHeader>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <AsyncState loading={state.loading} error={state.error} onRetry={state.reload}>
          {data ? (
            <View className="gap-4">
              <View className="rounded-2xl bg-white px-4 py-2" style={cardShadow}>
                <Row icon="profile" label="User ID" value={data.profile.email} />
                <Row icon="info" label="Mobile" value={data.profile.mobile} />
                <Row icon="profile" label="Gender" value={titleCase(data.profile.gender)} last />
              </View>

              <View className="rounded-2xl bg-white p-4" style={cardShadow}>
                <View className="flex-row items-center">
                  <View
                    className="h-11 w-11 items-center justify-center rounded-full"
                    style={{ backgroundColor: data.enrollment.enrolled ? '#E7F6EA' : '#FEF5E7' }}>
                    <Icon
                      name="face"
                      size={22}
                      color={data.enrollment.enrolled ? colors.success : colors.warning}
                    />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-sm font-semibold text-ink">Face Registration</Text>
                    <Text className="mt-0.5 text-xs text-muted">
                      {data.enrollment.enrolled
                        ? `Registered${data.enrollment.registeredAt ? ` on ${prettyDate(data.enrollment.registeredAt.slice(0, 10))}` : ''}`
                        : 'Not registered yet'}
                    </Text>
                  </View>
                </View>
                <Text className="mt-3 text-xs leading-5 text-muted">
                  {data.enrollment.enrolled
                    ? 'To update or remove your face registration, please contact your staff.'
                    : 'Face registration is done by your staff. Please meet them to register your face before marking attendance.'}
                </Text>
              </View>

              <View className="rounded-2xl bg-white p-4" style={cardShadow}>
                <View className="flex-row items-center">
                  <View
                    className="h-11 w-11 items-center justify-center rounded-full"
                    style={{ backgroundColor: (data.devices?.devices.length ?? 0) > 0 ? '#E7F6EA' : '#FEF5E7' }}>
                    <Icon
                      name="fingerprint"
                      size={22}
                      color={(data.devices?.devices.length ?? 0) > 0 ? colors.success : colors.warning}
                    />
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-sm font-semibold text-ink">Fingerprint Attendance</Text>
                    <Text className="mt-0.5 text-xs text-muted">
                      {data.devices === null
                        ? 'Status unavailable'
                        : data.devices.devices.length > 0
                          ? `${data.devices.devices.length} device(s) registered`
                          : 'No device registered yet'}
                    </Text>
                  </View>
                </View>
                <Text className="mt-3 text-xs leading-5 text-muted">
                  Ask your staff for a one-time enrollment code, then register this phone. Removing or replacing a device is done by your staff.
                </Text>
                <View className="mt-3">
                  <AppButton
                    label="Register this device"
                    size="sm"
                    variant="outline"
                    onPress={() => router.push('/(student)/register-device' as never)}
                  />
                </View>
              </View>

              <AppButton label="Logout" variant="danger" onPress={() => confirmLogout(signOut)} />
            </View>
          ) : null}
        </AsyncState>
      </ScrollView>
    </View>
  );
}

function titleCase(value?: string | null): string {
  if (!value) return '—';
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function Row({ icon, label, value, last }: { icon: IconName; label: string; value: string; last?: boolean }) {
  return (
    <View className={`flex-row items-center py-3 ${last ? '' : 'border-b border-line'}`}>
      <Icon name={icon} size={18} color={colors.primary} />
      <Text className="ml-3 w-28 text-xs text-muted">{label}</Text>
      <Text className="flex-1 text-right text-sm font-medium text-ink" numberOfLines={1}>
        {value || '—'}
      </Text>
    </View>
  );
}
