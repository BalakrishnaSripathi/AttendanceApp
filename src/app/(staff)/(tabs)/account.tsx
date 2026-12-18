import { ScrollView, Text, View } from 'react-native';

import { getStaffProfile } from '@/features/staff/api';
import { useAuth } from '@/shared/auth/AuthProvider';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { Card } from '@/shared/components/Card';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { confirmLogout } from '@/shared/components/ProfileDrawer';
import { useAsync } from '@/shared/hooks/useAsync';
import type { StaffProfile } from '@/shared/types';
import { useGoHome } from '@/shared/navigation/useGoHome';

export default function StaffProfileScreen() {
  const goBackHome = useGoHome();
  const { signOut } = useAuth();
  const state = useAsync<StaffProfile>(getStaffProfile);
  const profile = state.data;

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Profile" subtitle={profile?.email} onBack={goBackHome} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
      <AsyncState loading={state.loading} error={state.error} onRetry={state.reload}>
        {profile ? (
          <View className="mt-5">
            <Card>
              <View className="flex-row items-center gap-3">
                <View className="h-14 w-14 items-center justify-center rounded-full bg-teal-100">
                  <Text className="text-lg font-bold text-brand">
                    {(profile.firstName?.[0] ?? 'S').toUpperCase()}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-base font-bold text-slate-900">
                    {profile.firstName} {profile.lastName}
                  </Text>
                  <Text className="text-xs text-slate-500">
                    {profile.designation ?? 'Staff'} · {profile.staffId}
                  </Text>
                </View>
              </View>
              <View className="mt-4 gap-2">
                <Row label="Email" value={profile.email} />
                <Row label="Mobile" value={profile.mobile} />
                <Row label="Roles" value={profile.roles.join(', ')} />
              </View>
            </Card>

            <Card className="mt-4">
              <Text className="text-sm font-semibold text-slate-900">Managing attendance</Text>
              <Text className="mt-1 text-xs leading-5 text-slate-500">
                Open a class to view students, scan a face, mark attendance manually, and set the
                class location. Students must complete face enrollment before scanning works.
              </Text>
            </Card>

            <View className="mt-6">
              <AppButton label="Logout" variant="danger" onPress={() => confirmLogout(signOut)} />
            </View>
          </View>
        ) : null}
      </AsyncState>
      </ScrollView>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-xs text-slate-400">{label}</Text>
      <Text className="text-xs font-medium text-slate-700">{value || '—'}</Text>
    </View>
  );
}
