import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import {
  getStudentDevices,
  issueEnrollmentCode,
  removeStudentDevice,
  removeStudentFingerprint,
  type DeviceView,
  type EnrollmentCode,
} from '@/features/biometric/api';
import {
  getStaffMemberDevices,
  issueStaffMemberCode,
  removeStaffMemberDevice,
  removeStaffMemberFingerprint,
} from '@/features/staffAdmin/api';
import { RequirePermission } from '@/shared/auth/AuthGate';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon } from '@/shared/components/Icon';
import { useAsync } from '@/shared/hooks/useAsync';
import { useGoBack } from '@/shared/navigation/useGoBack';
import { cardShadow, colors } from '@/shared/theme';
import { prettyDate } from '@/shared/utils/dates';

/**
 * Manages fingerprint (device) registration for a student, or (type=staff, administrators only) a staff member.
 * Entirely independent of face registration: nothing here touches the face template.
 */
export default function Route() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  return (
    <RequirePermission permission={type === 'staff' ? 'manageStaff' : 'manageStudents'}>
      <RegisterFingerprint />
    </RequirePermission>
  );
}

function RegisterFingerprint() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ studentId?: string; staffId?: string; type?: string; name?: string }>();
  const isStaff = params.type === 'staff';
  const who = isStaff ? 'staff member' : 'student';
  const personId = (isStaff ? params.staffId : params.studentId) ?? '';
  const personName = params.name || personId;
  const issueCode = (replace: boolean) =>
    isStaff ? issueStaffMemberCode(personId, replace) : issueEnrollmentCode(personId, replace);

  const state = useAsync<DeviceView[]>(() => (isStaff ? getStaffMemberDevices(personId) : getStudentDevices(personId)));
  const [code, setCode] = useState<EnrollmentCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Remembers which code was copied, so a newly generated one shows as not copied.
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const copyCode = async (value: string) => {
    setError(null);
    const copied = await Clipboard.setStringAsync(value).catch(() => false);
    if (copied) setCopiedCode(value);
    else setError('Could not copy the code. Press and hold it to copy it yourself.');
  };

  const active = (state.data ?? []).filter((device) => device.status === 'ACTIVE');
  const history = (state.data ?? []).filter((device) => device.status !== 'ACTIVE');

  const run = async (action: () => Promise<{ message: string } | EnrollmentCode>, done?: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await action();
      if ('code' in result) setCode(result);
      setNotice(done ?? ('message' in result ? result.message : null));
      state.reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Operation failed');
    } finally {
      setBusy(false);
    }
  };

  const confirm = (title: string, message: string, onConfirm: () => void) => {
    // react-native-web's Alert.alert ignores buttons, so use window.confirm on web.
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`${title}\n\n${message}`) ?? true) onConfirm();
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: onConfirm },
    ]);
  };

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Fingerprint Registration" subtitle={`${personName} · ${personId}`} onBack={goBack} />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <AsyncState loading={state.loading && !state.data} error={state.error} onRetry={state.reload}>
          <View className="gap-4">
            <View className="rounded-2xl bg-white p-4" style={cardShadow}>
              <View className="flex-row items-center">
                <Icon name="fingerprint" size={24} color={active.length > 0 ? colors.success : colors.warning} />
                <View className="ml-3 flex-1">
                  <Text className="text-sm font-semibold text-ink">
                    {active.length > 0 ? `${active.length} device(s) registered` : 'No device registered'}
                  </Text>
                  <Text className="mt-0.5 text-xs text-muted">
                    Face registration is separate and is not affected by anything here.
                  </Text>
                </View>
              </View>
            </View>

            {notice ? (
              <View className="flex-row items-center rounded-2xl bg-white p-4" style={cardShadow}>
                <Icon name="check" size={22} color={colors.success} />
                <Text className="ml-3 flex-1 text-sm font-semibold text-ink">{notice}</Text>
              </View>
            ) : null}
            {error ? (
              <View className="rounded-2xl px-4 py-3" style={{ backgroundColor: '#FDECEA' }}>
                <Text className="text-xs font-medium text-danger">{error}</Text>
              </View>
            ) : null}

            {code ? (
              <View className="items-center rounded-2xl bg-white p-5" style={cardShadow}>
                <Text className="text-xs uppercase tracking-wide text-muted">Enrollment code</Text>
                <View className="mt-2 flex-row items-center">
                  <Text className="text-3xl font-bold tracking-widest text-ink" selectable>
                    {code.code}
                  </Text>
                  <Pressable
                    onPress={() => void copyCode(code.code)}
                    accessibilityRole="button"
                    accessibilityLabel="Copy enrollment code"
                    hitSlop={8}
                    className="ml-3 h-10 w-10 items-center justify-center rounded-full"
                    style={{ backgroundColor: '#E8F1FE' }}>
                    <Icon
                      name={copiedCode === code.code ? 'check' : 'copy'}
                      size={20}
                      color={copiedCode === code.code ? colors.success : colors.primary}
                    />
                  </Pressable>
                </View>
                {copiedCode === code.code ? (
                  <Text className="mt-1 text-xs font-semibold" style={{ color: colors.success }}>
                    Copied
                  </Text>
                ) : null}
                <Text className="mt-2 text-center text-xs leading-5 text-muted">
                  {code.replaceExisting
                    ? 'Registering with this code replaces the current device(s). '
                    : ''}
                  The {who} enters it in their app under {isStaff ? 'My Attendance' : 'Profile → Fingerprint Attendance'}. It works once and expires at{' '}
                  {new Date(code.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
                </Text>
              </View>
            ) : null}

            <View className="rounded-2xl bg-white p-4" style={cardShadow}>
              <Text className="text-sm font-semibold text-ink">{active.length > 0 ? 'Update or remove' : 'Register'}</Text>
              <View className="mt-3 gap-3">
                {active.length === 0 ? (
                  <AppButton
                    label="Register fingerprint (generate code)"
                    loading={busy}
                    onPress={() => void run(() => issueCode(false), 'Enrollment code generated')}
                  />
                ) : (
                  <>
                    <AppButton
                      label="Update (replace device)"
                      loading={busy}
                      onPress={() => void run(() => issueCode(true), 'Update code generated')}
                    />
                    <AppButton
                      label="Add another device"
                      variant="secondary"
                      loading={busy}
                      onPress={() => void run(() => issueCode(false), 'Enrollment code generated')}
                    />
                    <AppButton
                      label="Remove fingerprint registration"
                      variant="outline"
                      loading={busy}
                      onPress={() =>
                        confirm(
                          'Remove fingerprint registration',
                          `${personName} will not be able to use fingerprint attendance until registered again. Face registration is not affected.`,
                          () => void run(() =>
                            isStaff ? removeStaffMemberFingerprint(personId) : removeStudentFingerprint(personId)),
                        )
                      }
                    />
                  </>
                )}
              </View>
            </View>

            {active.map((device) => (
              <View key={device.id} className="rounded-2xl bg-white p-4" style={cardShadow}>
                <View className="flex-row items-center">
                  <Icon name="shield" size={22} color={colors.success} />
                  <View className="ml-3 flex-1">
                    <Text className="text-sm font-semibold text-ink">{device.label || device.platform}</Text>
                    <Text className="mt-0.5 text-[11px] text-muted">
                      {device.platform} · registered {prettyDate(device.registeredAt.slice(0, 10))}
                      {device.lastUsedAt ? ` · last used ${prettyDate(device.lastUsedAt.slice(0, 10))}` : ''}
                    </Text>
                  </View>
                </View>
                <View className="mt-3">
                  <AppButton
                    label="Remove this device"
                    size="sm"
                    variant="outline"
                    loading={busy}
                    onPress={() =>
                      confirm(
                        'Remove device',
                        `${device.label || device.platform} will no longer work for fingerprint attendance.`,
                        () => void run(() =>
                          isStaff
                            ? removeStaffMemberDevice(personId, device.id)
                            : removeStudentDevice(personId, device.id)),
                      )
                    }
                  />
                </View>
              </View>
            ))}

            {history.length > 0 ? (
              <Text className="text-center text-[11px] text-muted">{history.length} previously removed device(s) kept for audit.</Text>
            ) : null}
          </View>
        </AsyncState>
      </ScrollView>
    </View>
  );
}
