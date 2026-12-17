import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { changeStudentPassword, requestStaffPasswordReset } from '@/features/account/api';
import { useAuth } from '@/shared/auth/AuthProvider';
import { AppButton } from '@/shared/components/AppButton';
import { AppInput } from '@/shared/components/AppInput';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { cardShadow } from '@/shared/theme';
import { useGoBack } from '@/shared/navigation/useGoBack';

export default function ResetPasswordScreen() {
  const goBack = useGoBack();
  const { session } = useAuth();
  const isStudent = session?.role === 'STUDENT';

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Reset Password" onBack={goBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        <View className="rounded-2xl bg-white p-4" style={cardShadow}>
          {isStudent ? (
            <StudentChangePassword studentId={session?.studentId ?? ''} />
          ) : (
            <StaffResetLink email={session?.email ?? ''} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function StudentChangePassword({ studentId }: { studentId: string }) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setDone(null);
    if (!oldPassword || !newPassword) return setError('Fill in all fields.');
    if (newPassword.length < 6) return setError('New password must be at least 6 characters.');
    if (newPassword !== confirmPassword) return setError('New passwords do not match.');
    setBusy(true);
    try {
      const message = await changeStudentPassword({ studentId, oldPassword, newPassword, confirmPassword });
      setDone(typeof message === 'string' && message ? message : 'Password changed successfully');
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to change password');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <Text className="mb-4 text-xs leading-5 text-muted">Enter your current password and choose a new one.</Text>
      <AppInput label="Current password" secureTextEntry value={oldPassword} onChangeText={setOldPassword} />
      <AppInput label="New password" secureTextEntry value={newPassword} onChangeText={setNewPassword} />
      <AppInput label="Confirm new password" secureTextEntry value={confirmPassword} onChangeText={setConfirmPassword} />
      {error ? <Text className="mb-3 text-xs text-danger">{error}</Text> : null}
      {done ? <Text className="mb-3 text-xs text-success">{done}</Text> : null}
      <AppButton label="Update password" loading={busy} onPress={() => void submit()} />
    </View>
  );
}

function StaffResetLink({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const send = async () => {
    setError(null);
    setBusy(true);
    try {
      const message = await requestStaffPasswordReset(email);
      setDone(typeof message === 'string' && message ? message : 'Password reset link sent.');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to send reset link');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <Text className="text-sm font-semibold text-ink">Reset via email</Text>
      <Text className="mt-1 text-xs leading-5 text-muted">
        We will send a password reset link to {email || 'your registered email'}.
      </Text>
      {error ? <Text className="mt-3 text-xs text-danger">{error}</Text> : null}
      {done ? <Text className="mt-3 text-xs text-success">{done}</Text> : null}
      <View className="mt-4">
        <AppButton label="Send reset link" loading={busy} disabled={!email} onPress={() => void send()} />
      </View>
    </View>
  );
}
