import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';

import { detectFace, detectionProblem } from '@/features/face/detection/api';
import { FaceCameraView } from '@/features/face/components/FaceCameraView';
import type { GuideTone } from '@/features/face/components/FaceGuideOverlay';
import { getStaffStudentFaceStatus, registerStudentFace, removeStudentFace } from '@/features/staff/api';
import {
  getStaffMemberFaceStatus,
  registerStaffMemberFace,
  removeStaffMemberFace,
} from '@/features/staffAdmin/api';
import { RequirePermission } from '@/shared/auth/AuthGate';
import { AppButton } from '@/shared/components/AppButton';
import { AsyncState } from '@/shared/components/AsyncState';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon, type IconName } from '@/shared/components/Icon';
import { useAsync } from '@/shared/hooks/useAsync';
import { useGoBack } from '@/shared/navigation/useGoBack';
import type { CapturedImage } from '@/shared/services/api';
import { cardShadow, colors } from '@/shared/theme';
import type { EnrollmentStatus } from '@/shared/types';
import { prettyDate } from '@/shared/utils/dates';

const REQUIRED_PHOTOS = 3;

const instructions: { icon: IconName; text: string }[] = [
  { icon: 'face', text: 'Keep only one face, the person being registered, inside the circle' },
  { icon: 'holiday', text: 'Use good, even lighting — avoid a bright window behind them' },
  { icon: 'profile', text: 'Ask them to remove mask or sunglasses and look at the camera' },
  { icon: 'camera', text: `Capture ${REQUIRED_PHOTOS} photos, with the head turned slightly each time` },
];

/** Registers a student's face, or (type=staff, administrators only) a staff member's. */
export default function Route() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  return (
    <RequirePermission permission={type === 'staff' ? 'manageStaff' : 'manageStudents'}>
      <RegisterFace />
    </RequirePermission>
  );
}

function RegisterFace() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ studentId?: string; staffId?: string; type?: string; name?: string; mode?: string }>();
  const isStaff = params.type === 'staff';
  const who = isStaff ? 'staff member' : 'student';
  const personId = (isStaff ? params.staffId : params.studentId) ?? '';
  const personName = params.name || personId;

  const state = useAsync<EnrollmentStatus>(() =>
    isStaff ? getStaffMemberFaceStatus(personId) : getStaffStudentFaceStatus(personId),
  );
  const [consent, setConsent] = useState(false);
  // The list's "Update" button opens this screen straight into the capture step.
  const [updating, setUpdating] = useState(params.mode === 'update');
  const [images, setImages] = useState<CapturedImage[]>([]);
  const [hint, setHint] = useState<string | null>(null);
  const [tone, setTone] = useState<GuideTone>('neutral');
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [removed, setRemoved] = useState(false);

  const enrollment = state.data;
  const needsCapture = !enrollment?.enrolled || updating;

  const capture = async (image: CapturedImage) => {
    setError(null);
    setChecking(true);
    setTone('neutral');
    setHint('Checking photo quality…');
    try {
      const detection = await detectFace(image, 'staff');
      const problem = detectionProblem(detection);
      if (problem) {
        setHint(problem);
        setTone('error');
        return;
      }
      const next = [...images, image];
      setImages(next);
      setTone('success');
      setHint(
        next.length < REQUIRED_PHOTOS
          ? `Face detected · quality ${Math.round(detection.quality * 100)}%. Turn slightly and capture again.`
          : 'All photos captured',
      );
    } catch (failure) {
      setHint(failure instanceof Error ? failure.message : 'Detection failed');
      setTone('error');
    } finally {
      setChecking(false);
    }
  };

  const save = async () => {
    setBusy(true);
    setError(null);
    try {
      await (isStaff ? registerStaffMemberFace(personId, images) : registerStudentFace(personId, images));
      setSuccess(true);
      setImages([]);
      setUpdating(false);
      state.reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  };

  const removeRegistration = async () => {
    setBusy(true);
    setError(null);
    setRemoved(false);
    try {
      await (isStaff ? removeStaffMemberFace(personId) : removeStudentFace(personId));
      setRemoved(true);
      setUpdating(false);
      setConsent(false);
      setImages([]);
      setHint(null);
      setTone('neutral');
      state.reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to remove registration');
    } finally {
      setBusy(false);
    }
  };

  const remove = () => {
    const title = 'Remove face registration';
    const message = `${personName} will not be able to mark attendance until registered again.`;
    // react-native-web's Alert.alert ignores buttons, so the confirm callback would never run on web.
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`${title}\n\n${message}`) ?? true) {
        void removeRegistration();
      }
      return;
    }
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => void removeRegistration() },
    ]);
  };

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Face Registration" subtitle={`${personName} · ${personId}`} onBack={goBack} />

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <AsyncState loading={state.loading} error={state.error} onRetry={state.reload}>
          {enrollment ? (
            <View className="gap-4">
              {success ? (
                <View className="items-center rounded-3xl bg-white p-6" style={cardShadow}>
                  <View className="h-16 w-16 items-center justify-center rounded-full" style={{ backgroundColor: '#E7F6EA' }}>
                    <Icon name="check" size={36} color={colors.success} />
                  </View>
                  <Text className="mt-4 text-lg font-bold text-ink">Face registered</Text>
                  <Text className="mt-1 text-center text-xs leading-5 text-muted">
                    {personName} can now mark In Time and Out Time from their own app.
                  </Text>
                  <View className="mt-5 w-full">
                    <AppButton label="Back to list" onPress={goBack} />
                  </View>
                </View>
              ) : null}

              {!success && removed && !enrollment.enrolled ? (
                <View className="flex-row items-center rounded-2xl bg-white p-4" style={cardShadow}>
                  <Icon name="check" size={24} color={colors.success} />
                  <Text className="ml-3 flex-1 text-sm font-semibold text-ink">
                    Face registration removed for {personName}.
                  </Text>
                </View>
              ) : null}

              {!success && enrollment.enrolled && !updating ? (
                <View className="rounded-2xl bg-white p-4" style={cardShadow}>
                  <View className="flex-row items-center">
                    <Icon name="shield" size={24} color={colors.success} />
                    <View className="ml-3 flex-1">
                      <Text className="text-sm font-semibold text-ink">Face is registered</Text>
                      <Text className="mt-0.5 text-xs text-muted">
                        {enrollment.registeredAt
                          ? `Registered on ${prettyDate(enrollment.registeredAt.slice(0, 10))}`
                          : 'Active'}
                      </Text>
                    </View>
                  </View>
                  <Text className="mt-3 text-xs leading-5 text-muted">
                    Updating replaces the {who}’s current face template.
                  </Text>
                  <View className="mt-3 flex-row gap-3">
                    <View className="flex-1">
                      <AppButton label="Update face" size="sm" onPress={() => setUpdating(true)} />
                    </View>
                    <View className="flex-1">
                      <AppButton label="Remove" size="sm" variant="outline" loading={busy} onPress={remove} />
                    </View>
                  </View>
                  {error ? <Text className="mt-2 text-xs text-danger">{error}</Text> : null}
                </View>
              ) : null}

              {!success && needsCapture ? (
                <View className="gap-4">
                  <View className="rounded-2xl bg-white p-4" style={cardShadow}>
                    <View className="flex-row items-center">
                      <Icon name="privacy" size={22} color={colors.primary} />
                      <Text className="ml-2 text-base font-semibold text-ink">{isStaff ? 'Staff consent' : 'Student consent'}</Text>
                    </View>
                    <Text className="mt-2 text-xs leading-5 text-muted">
                      An encrypted face template is created from these photos and used only to verify the {who}’s
                      attendance. Photos are not stored.
                    </Text>
                    <Pressable onPress={() => setConsent((value) => !value)} className="mt-3 flex-row items-start">
                      <View
                        className="mt-0.5 h-5 w-5 items-center justify-center rounded-md border"
                        style={{
                          borderColor: consent ? colors.primary : colors.border,
                          backgroundColor: consent ? colors.primary : colors.white,
                        }}>
                        <Text className="text-[11px] font-bold text-white">{consent ? '✓' : ''}</Text>
                      </View>
                      <Text className="ml-3 flex-1 text-xs leading-5 text-ink">
                        The {who} is present and agrees to use their face for attendance.
                      </Text>
                    </Pressable>
                  </View>

                  {consent ? (
                    <>
                      <View className="rounded-2xl bg-white p-4" style={cardShadow}>
                        <Text className="mb-2 text-sm font-semibold text-ink">How to capture</Text>
                        {instructions.map((item) => (
                          <View key={item.text} className="flex-row items-center py-1">
                            <Icon name={item.icon} size={16} color={colors.teal} />
                            <Text className="ml-2 flex-1 text-xs text-muted">{item.text}</Text>
                          </View>
                        ))}
                      </View>

                      <View className="flex-row items-center justify-center gap-2">
                        {Array.from({ length: REQUIRED_PHOTOS }).map((_, index) => (
                          <View
                            key={index}
                            className="h-2.5 w-10 rounded-full"
                            style={{ backgroundColor: index < images.length ? colors.success : colors.border }}
                          />
                        ))}
                        <Text className="ml-2 text-xs font-semibold text-muted">
                          {images.length}/{REQUIRED_PHOTOS}
                        </Text>
                      </View>

                      {images.length < REQUIRED_PHOTOS ? (
                        <FaceCameraView
                          onCapture={(image) => void capture(image)}
                          busy={checking}
                          busyLabel="Checking photo quality…"
                          hint={hint}
                          tone={tone}
                          actionLabel={images.length === 0 ? 'Capture first photo' : 'Capture another angle'}
                        />
                      ) : (
                        <View className="rounded-2xl bg-white p-4" style={cardShadow}>
                          <Text className="text-sm font-semibold text-ink">All {REQUIRED_PHOTOS} photos captured</Text>
                          <Text className="mt-1 text-xs leading-5 text-muted">
                            An encrypted face template will be created for {personName}.
                          </Text>
                          <View className="mt-3 flex-row gap-3">
                            <View className="flex-1">
                              <AppButton label="Register face" size="sm" loading={busy} onPress={() => void save()} />
                            </View>
                            <View className="flex-1">
                              <AppButton
                                label="Retake"
                                size="sm"
                                variant="outline"
                                onPress={() => {
                                  setImages([]);
                                  setHint(null);
                                  setTone('neutral');
                                }}
                              />
                            </View>
                          </View>
                        </View>
                      )}
                    </>
                  ) : null}

                  {updating ? (
                    <AppButton label="Cancel update" variant="ghost" onPress={() => setUpdating(false)} />
                  ) : null}
                  {error ? <Text className="text-xs text-danger">{error}</Text> : null}
                </View>
              ) : null}
            </View>
          ) : null}
        </AsyncState>
      </ScrollView>
    </View>
  );
}
