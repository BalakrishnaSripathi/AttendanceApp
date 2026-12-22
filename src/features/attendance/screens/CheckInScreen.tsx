import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { dailyCheckIn, dailyCheckOut, getDailyToday } from '@/features/attendance/api';
import { FingerprintAttendancePanel } from '@/features/biometric/components/FingerprintAttendancePanel';
import { biometricOwner, type SelfKind } from '@/features/self/selfKind';
import { detectFace, detectionProblem } from '@/features/face/detection/api';
import {
  ATTEMPTS_EXHAUSTED_TEXT,
  ATTEMPTS_EXHAUSTED_TITLE,
  FACE_ENGINE_UNAVAILABLE_TEXT,
  FACE_ENGINE_UNAVAILABLE_TITLE,
  ATTEMPT_SECONDS,
  MAX_FACE_ATTEMPTS,
  RETRY_DELAY_SECONDS,
  attemptMessage,
  classifyFailure,
  shouldOfferFingerprint,
  type Failure,
} from '@/features/face/attempts';
import { FaceCameraView } from '@/features/face/components/FaceCameraView';
import type { GuideTone } from '@/features/face/components/FaceGuideOverlay';
import {
  FaceVerificationStatus,
  initialSteps,
  stepsForFailure,
  type VerificationSteps,
} from '@/features/face/components/FaceVerificationStatus';
import { useAuth } from '@/shared/auth/AuthProvider';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon } from '@/shared/components/Icon';
import { useAsync } from '@/shared/hooks/useAsync';
import type { CapturedImage } from '@/shared/services/api';
import { cardShadow, colors } from '@/shared/theme';
import type { DailyAction, DailyToday } from '@/shared/types';
import { longToday, prettyTime } from '@/shared/utils/dates';
import { failureFromError } from '@/features/location/geofence';
import { LocationGate } from '@/features/location/components/LocationGate';
import { useVerifiedLocation } from '@/features/location/useVerifiedLocation';
import { useGoBack } from '@/shared/navigation/useGoBack';

type Phase = 'face' | 'cooldown' | 'problem' | 'fingerprint';

/**
 * Daily attendance: one In Time and one Out Time per day.
 * Face opens as soon as the location is verified (max 3 attempts, 7 s each, 3 s apart). After the third failed
 * attempt fingerprint attendance opens by itself. Camera, network, service and GPS problems use up no attempt.
 * Someone with no registered face goes straight to fingerprint. Used by students and by staff.
 */
export function CheckInScreen({ kind }: { kind: SelfKind }) {
  const goBack = useGoBack();
  const { session } = useAuth();
  const ownerId = biometricOwner(kind, session);
  const params = useLocalSearchParams<{ mode?: string }>();
  const mode = params.mode === 'out' ? 'out' : 'in';

  const state = useAsync<DailyToday>(() => getDailyToday(kind));
  // GPS: one reading + server validation when the screen opens. Attendance options appear only once the backend
  // has confirmed the user is inside an approved location; each submission is re-checked on the server.
  const geo = useVerifiedLocation(kind);
  const [steps, setSteps] = useState<VerificationSteps>(initialSteps);
  const [hint, setHint] = useState<string | null>(null);
  const [tone, setTone] = useState<GuideTone>('neutral');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DailyAction | null>(null);

  const [phase, setPhase] = useState<Phase>('face');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [attemptKey, setAttemptKey] = useState(0); // remounts the camera so each attempt gets a fresh timer
  const [countdown, setCountdown] = useState(RETRY_DELAY_SECONDS);
  const attempts = useRef(0);
  const [engineDown, setEngineDown] = useState(false);

  // Pause between attempts, then start the next one automatically.
  useEffect(() => {
    if (phase !== 'cooldown') return;
    const timer = setInterval(() => {
      setCountdown((value) => {
        if (value <= 1) {
          clearInterval(timer);
          setPhase('face');
          setAttemptKey((key) => key + 1);
          setSteps(initialSteps);
          setHint(null);
          setTone('neutral');
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  const today = state.data;
  const blocked = !today
    ? null
    : mode === 'in' && today.checkedIn
      ? `In Time already marked at ${prettyTime(today.inTime)}.`
      : mode === 'out' && !today.checkedIn
        ? 'Mark your In Time first.'
        : mode === 'out' && today.checkedOut
          ? `Out Time already marked at ${prettyTime(today.outTime)}.`
          : null;

  const faceRegistered = today?.faceRegistered ?? true;
  const activePhase: Phase = !faceRegistered ? 'fingerprint' : phase;

  const handleFailure = useCallback((next: Failure, message: string) => {
    setFailure(next);
    setSteps(stepsForFailure(message));
    setTone('error');

    if (next.kind === 'face-engine') {
      // Engine down: go straight to fingerprint. Not counted, and the attempts already used stay as they are.
      setPhase('fingerprint');
      setEngineDown(true);
      setHint(null);
      return;
    }
    if (next.kind === 'blocked') {
      setPhase('problem');
      setHint(null);
      return;
    }
    if (next.counts) {
      attempts.current += 1;
      setFailedAttempts(attempts.current);
      if (shouldOfferFingerprint(attempts.current)) {
        setPhase('fingerprint');
        setHint(null);
        return;
      }
      setHint(attemptMessage(attempts.current));
      setCountdown(RETRY_DELAY_SECONDS);
      setPhase('cooldown');
      return;
    }
    // Camera / service / network trouble is not a biometric mismatch, so no attempt is used up.
    setPhase('problem');
    setHint(null);
  }, []);

  const submit = async (image: CapturedImage) => {
    setBusy(true);
    setTone('neutral');
    setFailure(null);
    setSteps({ ...initialSteps, detect: 'active' });
    setHint('Detecting face…');
    try {
      let detection;
      try {
        detection = await detectFace(image, kind);
      } catch (error) {
        handleFailure(classifyFailure(error, 'detect'), error instanceof Error ? error.message : '');
        return;
      }
      const problem = detectionProblem(detection);
      if (problem) {
        setSteps({ ...initialSteps, detect: 'failed' });
        handleFailure({ kind: 'not-detected', counts: true, detail: problem }, 'face not detected');
        return;
      }
      setSteps({ detect: 'done', liveness: 'active', identity: 'active', marked: 'idle' });
      setHint('Face detected · verifying…');

      let position;
      try {
        position = await geo.freshCoords(); // new reading for this submission; the server validates it again
      } catch (error) {
        handleFailure({ kind: 'location', counts: false, detail: failureFromError(error).message }, '');
        return;
      }
      try {
        const action =
          mode === 'out' ? await dailyCheckOut(image, position, kind) : await dailyCheckIn(image, position, kind);
        // Only now — after the backend confirmed — do we show success.
        setSteps({ detect: 'done', liveness: 'done', identity: 'done', marked: 'done' });
        setTone('success');
        setHint(null);
        setResult(action);
      } catch (error) {
        handleFailure(classifyFailure(error, 'verify'), error instanceof Error ? error.message : '');
      }
    } finally {
      setBusy(false);
    }
  };

  const retryAfterProblem = () => {
    setFailure(null);
    setSteps(initialSteps);
    setHint(null);
    setTone('neutral');
    setPhase('face');
    setAttemptKey((key) => key + 1);
  };

  const title = mode === 'out' ? 'Out Time · Check-out' : 'In Time · Check-in';
  const purpose = mode === 'out' ? 'CHECK_OUT' : 'CHECK_IN';
  const attemptNumber = Math.min(failedAttempts + 1, MAX_FACE_ATTEMPTS);

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title={title} subtitle={longToday()} onBack={goBack} />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <AsyncState loading={state.loading} error={state.error} onRetry={state.reload}>
          {result ? (
            <View className="items-center rounded-3xl bg-white p-6" style={cardShadow}>
              <View className="h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: '#E7F6EA' }}>
                <Icon name="check" size={36} color={colors.success} />
              </View>
              <Text className="mt-4 text-center text-lg font-bold text-ink">Attendance marked successfully</Text>
              <Text className="mt-1 text-center text-xs text-muted">{result.message}</Text>
              <View className="mt-4 w-full flex-row gap-3">
                <TimeBox label="In Time" value={prettyTime(result.record.inTime)} color={colors.success} />
                <TimeBox label="Out Time" value={prettyTime(result.record.outTime)} color={colors.error} />
              </View>
              <View className="mt-5 w-full">
                <AppButton label="Done" onPress={goBack} />
              </View>
            </View>
          ) : blocked ? (
            <View className="items-center rounded-3xl bg-white p-6" style={cardShadow}>
              <Icon name="info" size={32} color={colors.warning} />
              <Text className="mt-3 text-center text-sm leading-5 text-ink">{blocked}</Text>
              <View className="mt-5 w-full">
                <AppButton label="Back" variant="outline" onPress={goBack} />
              </View>
            </View>
          ) : (
            <View className="gap-4">
              <View className="flex-row gap-3">
                <TimeBox label="In Time" value={prettyTime(today?.inTime)} color={colors.success} />
                <TimeBox label="Out Time" value={prettyTime(today?.outTime)} color={colors.error} />
              </View>

              <LocationGate state={geo.state} onRetry={geo.retry} />

              {geo.state.status !== 'verified' ? null : activePhase === 'fingerprint' ? (
                <>
                  {faceRegistered && (engineDown || failedAttempts >= MAX_FACE_ATTEMPTS) ? (
                    <View className="rounded-2xl bg-white p-4" style={cardShadow}>
                      <Text className="text-sm font-bold text-ink">
                        {engineDown ? FACE_ENGINE_UNAVAILABLE_TITLE : ATTEMPTS_EXHAUSTED_TITLE}
                      </Text>
                      <Text className="mt-1 text-xs leading-5 text-muted">
                        {engineDown ? FACE_ENGINE_UNAVAILABLE_TEXT : ATTEMPTS_EXHAUSTED_TEXT}
                      </Text>
                      <Text className="mt-2 text-[11px] font-semibold text-muted">
                        {engineDown
                          ? `Switching to fingerprint did not use any face attempts. Your face attempts remaining: ${MAX_FACE_ATTEMPTS - failedAttempts}`
                          : 'No more face attempts are available for this attendance.'}
                      </Text>
                    </View>
                  ) : null}
                  {ownerId ? (
                    <FingerprintAttendancePanel
                      studentId={ownerId}
                      kind={kind}
                      purpose={purpose}
                      notice={
                        !faceRegistered
                          ? 'Your face is not registered, so you can mark attendance with your registered fingerprint.'
                          : null
                      }
                      onSuccess={setResult}
                      getCoords={geo.freshCoords}
                    />
                  ) : (
                    <Text className="text-center text-xs text-danger">Your session was not found. Please sign in again.</Text>
                  )}
                </>
              ) : activePhase === 'problem' ? (
                <View className="rounded-3xl bg-white p-5" style={cardShadow}>
                  <View className="flex-row items-center">
                    <Icon name="error" size={22} color={colors.error} />
                    <Text className="ml-2 flex-1 text-sm font-semibold text-ink">
                      {failure?.kind === 'location'
                        ? 'Location not verified'
                        : failure?.kind === 'camera'
                        ? 'Camera unavailable'
                        : failure?.kind === 'service'
                          ? 'Face verification unavailable'
                          : failure?.kind === 'network'
                            ? 'No connection'
                            : 'Attendance not marked'}
                    </Text>
                  </View>
                  <Text className="mt-2 text-xs leading-5 text-muted">{failure?.detail}</Text>
                  {failure?.kind !== 'blocked' ? (
                    <Text className="mt-2 text-[11px] text-muted">This did not use up one of your {MAX_FACE_ATTEMPTS} face attempts.</Text>
                  ) : null}
                  <View className="mt-4 gap-3">
                    {failure?.kind === 'blocked' ? (
                      <AppButton label="Back" variant="outline" onPress={goBack} />
                    ) : (
                      <AppButton
                        label={failure?.kind === 'location' ? 'Retry Location' : 'Try again'}
                        onPress={() => {
                          if (failure?.kind === 'location') geo.retry();
                          retryAfterProblem();
                        }}
                      />
                    )}
                  </View>
                </View>
              ) : (
                <>
                  <View className="flex-row items-center justify-between rounded-2xl bg-white px-4 py-2" style={cardShadow}>
                    <Text className="text-xs font-semibold text-ink">
                      Face attempt {attemptNumber} of {MAX_FACE_ATTEMPTS}
                    </Text>
                    <View className="flex-row gap-1.5">
                      {Array.from({ length: MAX_FACE_ATTEMPTS }).map((_, index) => (
                        <View
                          key={index}
                          className="h-2 w-6 rounded-full"
                          style={{ backgroundColor: index < failedAttempts ? colors.error : colors.border }}
                        />
                      ))}
                    </View>
                  </View>

                  {activePhase === 'cooldown' ? (
                    <View className="items-center rounded-3xl bg-white p-6" style={cardShadow}>
                      <Icon name="error" size={30} color={colors.error} />
                      <Text className="mt-3 text-center text-sm font-semibold text-ink">{hint}</Text>
                      {failure?.detail ? (
                        <Text className="mt-1 text-center text-xs leading-5 text-muted">{failure.detail}</Text>
                      ) : null}
                      <Text className="mt-4 text-xs font-semibold" style={{ color: colors.primary }}>
                        Next attempt in {countdown}s…
                      </Text>
                    </View>
                  ) : (
                    <FaceCameraView
                      key={attemptKey}
                      onCapture={(image) => void submit(image)}
                      onCameraError={(message) => handleFailure(classifyFailure(new Error(message), 'camera'), message)}
                      autoCaptureAfterMs={ATTEMPT_SECONDS * 1000}
                      busy={busy}
                      busyLabel={steps.detect === 'active' ? 'Detecting face…' : 'Checking liveness & identity…'}
                      hint={hint ?? 'Look directly at the camera'}
                      tone={tone}
                      actionLabel={mode === 'out' ? 'Scan face now & mark Out Time' : 'Scan face now & mark In Time'}
                    />
                  )}

                  <FaceVerificationStatus steps={steps} />

                  <Text className="text-center text-[11px] leading-5 text-muted">
                    Look straight at the camera in good light. The photo is taken automatically in {ATTEMPT_SECONDS}{' '}
                    seconds. Photos are used only for this verification and are not stored.
                  </Text>
                </>
              )}
            </View>
          )}
        </AsyncState>
      </ScrollView>
    </View>
  );
}

function TimeBox({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View className="flex-1 items-center rounded-2xl bg-white py-3" style={cardShadow}>
      <Text className="text-[10px] uppercase tracking-wide text-muted">{label}</Text>
      <Text className="mt-1 text-base font-bold" style={{ color }}>
        {value}
      </Text>
    </View>
  );
}
