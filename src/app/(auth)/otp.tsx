import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { AppButton } from '@/shared/components/AppButton';
import { AppInput } from '@/shared/components/AppInput';
import { Screen } from '@/shared/components/Screen';
import { useAuth } from '@/shared/auth/AuthProvider';

type Role = 'STUDENT' | 'STAFF';

export default function OtpScreen() {
  const params = useLocalSearchParams<{ role?: string; identifier?: string; message?: string }>();
  const role: Role = params.role === 'STAFF' ? 'STAFF' : 'STUDENT';
  const identifier = params.identifier ?? '';
  const { verifyOtp } = useAuth();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (otp.trim().length < 4) {
      setError('Enter the code sent to you.');
      return;
    }
    setBusy(true);
    try {
      // Saving the session is enough: the (auth) layout's GuestOnly guard redirects to the dashboard.
      await verifyOtp(role, identifier, otp);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View className="mt-8">
        <Text className="text-xs font-semibold uppercase tracking-wide text-brand">
          Verify your login
        </Text>
        <Text className="mt-2 text-2xl font-bold text-slate-900">Enter the one-time code</Text>
        <Text className="mt-2 text-sm leading-6 text-slate-500">
          {params.message || 'We sent a code to your registered contact.'}
        </Text>
        {identifier ? (
          <Text className="mt-1 text-xs font-medium text-slate-400">{identifier}</Text>
        ) : null}

        <View className="mt-6">
          <AppInput
            label="OTP"
            value={otp}
            onChangeText={setOtp}
            keyboardType="number-pad"
            maxLength={8}
            placeholder="Enter OTP"
          />
          {error ? (
            <View className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
              <Text className="text-xs text-rose-700">{error}</Text>
            </View>
          ) : null}
          <AppButton label="Verify and sign in" onPress={submit} loading={busy} />
          <View className="mt-3">
            <AppButton
              label="Back to sign in"
              variant="ghost"
              onPress={() => router.replace('/(auth)/login' as never)}
            />
          </View>
        </View>
      </View>
    </Screen>
  );
}
