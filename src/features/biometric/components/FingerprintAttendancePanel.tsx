import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { fingerprintAttendance, fingerprintReadiness, NotRegisteredError, type FingerprintReadiness } from '@/features/biometric/flows';
import { BiometricError } from '@/features/biometric/deviceKey.types';
import { selfConfig, type SelfKind } from '@/features/self/selfKind';
import { AppButton } from '@/shared/components/AppButton';
import { Icon } from '@/shared/components/Icon';
import { cardShadow, colors } from '@/shared/theme';
import type { DailyAction } from '@/shared/types';
import type { Coords } from '@/shared/utils/location';
import { failureFromError, locationRejection } from '@/features/location/geofence';
import { LocationError } from '@/shared/utils/locationError';

type Props = {
  /** Key owner id on this device (see biometricOwner). */
  studentId: string;
  kind?: SelfKind;
  purpose: 'CHECK_IN' | 'CHECK_OUT';
  /** Shown above the button, e.g. the "use fingerprint" message after face attempts fail. */
  notice?: string | null;
  onSuccess: (action: DailyAction) => void;
  /** A fresh GPS fix for this submission (the server checks it against the approved locations). */
  getCoords: () => Promise<Partial<Coords>>;
};

const MAX_ATTEMPTS = 3;

/**
 * Fingerprint attendance. The phone's biometric prompt only unlocks a key that signs a server challenge;
 * attendance is recorded by the backend after it verifies that signature for this user.
 */
export function FingerprintAttendancePanel({
  studentId,
  kind = 'student',
  purpose,
  notice,
  onSuccess,
  getCoords,
}: Props) {
  const { approver, routes } = selfConfig[kind];
  const [readiness, setReadiness] = useState<FingerprintReadiness | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [failures, setFailures] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fingerprintReadiness(studentId, kind)
      .then((result) => active && setReadiness(result))
      .catch((error) => active && setLoadError(error instanceof Error ? error.message : 'Unable to check fingerprint status'));
    return () => {
      active = false;
    };
  }, [studentId, kind]);

  const inFlight = useRef(false);

  const verify = async () => {
    if (inFlight.current) return; // one submission at a time, whether started automatically or by the button
    inFlight.current = true;
    setBusy(true);
    setMessage(null);
    try {
      const fix = await getCoords();
      const action = await fingerprintAttendance(studentId, purpose, fix, kind);
      onSuccess(action);
    } catch (error) {
      if (error instanceof LocationError) {
        // Not a fingerprint failure: no attempt is used up.
        setMessage(failureFromError(error).message);
      } else if (error instanceof BiometricError) {
        if (error.kind === 'cancelled') {
          setMessage('Fingerprint check cancelled. Tap the button to try again.');
        } else if (error.kind === 'unsupported' || error.kind === 'key-invalid') {
          setReadiness(error.kind === 'unsupported' ? { state: 'unsupported', reason: error.message } : { state: 'not-registered' });
        } else {
          setFailures((count) => count + 1);
          setMessage(error.message);
        }
      } else if (error instanceof NotRegisteredError) {
        setReadiness({ state: 'not-registered' });
      } else {
        const text = error instanceof Error ? error.message : 'Fingerprint verification failed';
        // Only a failed verification burns an attempt; "already marked", network errors etc. do not.
        if (text.toLowerCase().includes('verification failed')) setFailures((count) => count + 1);
        if (text.toLowerCase().includes('no longer registered')) setReadiness({ state: 'not-registered' });
        setMessage(locationRejection(text)?.message ?? text);
      }
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };

  // Ask for the fingerprint as soon as this device is known to be ready. Only once: retries use the button.
  const autoStarted = useRef(false);
  const verifyRef = useRef(verify);
  useEffect(() => {
    verifyRef.current = verify;
  });
  useEffect(() => {
    if (readiness?.state !== 'ready' || autoStarted.current) return;
    const timer = setTimeout(() => {
      autoStarted.current = true;
      void verifyRef.current();
    }, 0);
    return () => clearTimeout(timer);
  }, [readiness]);

  const used = Math.min(failures, MAX_ATTEMPTS);
  const exhausted = failures >= MAX_ATTEMPTS || readiness?.state === 'locked';

  return (
    <View className="rounded-3xl bg-white p-5" style={cardShadow}>
      <View className="items-center">
        <View className="h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: '#E8F1FE' }}>
          <Icon name="shield" size={34} color={colors.primary} />
        </View>
        <Text className="mt-3 text-base font-bold text-ink">Fingerprint attendance</Text>
      </View>

      {notice ? (
        <View className="mt-3 rounded-xl px-3 py-2" style={{ backgroundColor: '#FEF5E7' }}>
          <Text className="text-xs font-medium text-ink">{notice}</Text>
        </View>
      ) : null}

      {loadError ? (
        <Text className="mt-4 text-center text-xs text-danger">{loadError}</Text>
      ) : !readiness ? (
        <View className="mt-5 items-center">
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : readiness.state === 'unsupported' ? (
        <Info text={readiness.reason} tone="warn" />
      ) : readiness.state === 'not-registered' ? (
        <View>
          <Info
            text={`Fingerprint Not Registered. Your fingerprint is not registered. Please contact ${approver} for assistance (you will need an enrollment code to register this device).`}
            tone="warn"
          />
          <View className="mt-4">
            <AppButton label="Register this device" onPress={() => router.push(routes.registerDevice as never)} />
          </View>
        </View>
      ) : exhausted ? (
        <Info
          text={`Fingerprint attempts used up. Please contact ${approver} to mark your attendance.`}
          tone="error"
        />
      ) : (
        <View>
          <Text className="mt-4 text-center text-xs leading-5 text-muted">
            Place your finger on the sensor when your phone asks. Your fingerprint never leaves this device.
          </Text>
          {used > 0 ? (
            <Text className="mt-2 text-center text-xs font-semibold" style={{ color: colors.warning }}>
              Attempt {Math.min(used + 1, MAX_ATTEMPTS)} of {MAX_ATTEMPTS}
            </Text>
          ) : null}
          {message ? <Text className="mt-2 text-center text-xs font-medium text-danger">{message}</Text> : null}
          <View className="mt-4">
            <AppButton
              label={purpose === 'CHECK_OUT' ? 'Verify fingerprint & mark Out Time' : 'Verify fingerprint & mark In Time'}
              loading={busy}
              onPress={() => void verify()}
            />
          </View>
        </View>
      )}
    </View>
  );
}

function Info({ text, tone }: { text: string; tone: 'warn' | 'error' }) {
  return (
    <View className="mt-4 rounded-xl px-3 py-2" style={{ backgroundColor: tone === 'error' ? '#FDECEA' : '#FEF5E7' }}>
      <Text className="text-xs leading-5 text-ink">{text}</Text>
    </View>
  );
}
