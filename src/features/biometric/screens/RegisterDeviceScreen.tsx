import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { registerThisDevice } from '@/features/biometric/flows';
import { checkDeviceSupport } from '@/features/biometric/deviceKey';
import { BiometricError, type DeviceSupport } from '@/features/biometric/deviceKey.types';
import { biometricOwner, selfConfig, type SelfKind } from '@/features/self/selfKind';
import { useAuth } from '@/shared/auth/AuthProvider';
import { AppButton } from '@/shared/components/AppButton';
import { AppInput } from '@/shared/components/AppInput';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon } from '@/shared/components/Icon';
import { useGoBack } from '@/shared/navigation/useGoBack';
import { cardShadow, colors } from '@/shared/theme';

/**
 * Binds THIS device to the signed-in student or staff member using a one-time code.
 * The code authorises the registration; the device then proves it holds a biometric-protected key.
 */
export function RegisterDeviceScreen({ kind }: { kind: SelfKind }) {
  const { approver } = selfConfig[kind];
  const goBack = useGoBack();
  const { session } = useAuth();
  const ownerId = biometricOwner(kind, session);
  const [code, setCode] = useState('');
  const [support, setSupport] = useState<DeviceSupport | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    checkDeviceSupport().then(setSupport, () => setSupport({ supported: false, reason: 'Unable to check biometrics.' }));
  }, []);

  const submit = async () => {
    if (!ownerId) {
      setError('Your session was not found. Please sign in again.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const device = await registerThisDevice(ownerId, code, kind);
      setDone(device.label ?? 'This device');
    } catch (failure) {
      if (failure instanceof BiometricError && failure.kind === 'cancelled') {
        setError('Registration cancelled. Enter the code again and confirm with your fingerprint.');
      } else {
        setError(failure instanceof Error ? failure.message : 'Registration failed');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Register this device" subtitle="Fingerprint attendance" onBack={goBack} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} keyboardShouldPersistTaps="handled">
        {done ? (
          <View className="items-center rounded-3xl bg-white p-6" style={cardShadow}>
            <View className="h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: '#E7F6EA' }}>
              <Icon name="check" size={36} color={colors.success} />
            </View>
            <Text className="mt-4 text-lg font-bold text-ink">Device registered</Text>
            <Text className="mt-1 text-center text-xs leading-5 text-muted">
              {done} is now linked to your {kind === 'student' ? 'student' : 'staff'} ID. You can use your fingerprint to mark attendance.
            </Text>
            <View className="mt-5 w-full">
              <AppButton label="Done" onPress={goBack} />
            </View>
          </View>
        ) : (
          <View className="gap-4">
            <View className="rounded-2xl bg-white p-4" style={cardShadow}>
              <Text className="text-sm font-semibold text-ink">How it works</Text>
              <Text className="mt-2 text-xs leading-5 text-muted">
                1. Ask {approver} to generate an enrollment code for you.{'\n'}
                2. Enter the 8-digit code here.{'\n'}
                3. Confirm with your fingerprint when your phone asks. Only a secure key is registered: your fingerprint
                never leaves this device.
              </Text>
              <Text className="mt-2 text-xs leading-5 text-muted">
                Anyone whose fingerprint is saved on this phone can unlock the key, so only register a phone you
                personally use.
              </Text>
            </View>

            {support && !support.supported ? (
              <View className="rounded-2xl px-4 py-3" style={{ backgroundColor: '#FEF5E7' }}>
                <Text className="text-xs leading-5 text-ink">{support.reason}</Text>
              </View>
            ) : null}

            <View className="rounded-2xl bg-white p-4" style={cardShadow}>
              <AppInput
                label="Enrollment code"
                value={code}
                onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 8))}
                placeholder="8-digit code"
                keyboardType="number-pad"
                maxLength={8}
                autoCorrect={false}
                error={error}
              />
              <AppButton
                label="Register this device"
                loading={busy}
                disabled={code.length !== 8 || (support !== null && !support.supported)}
                onPress={() => void submit()}
              />
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
