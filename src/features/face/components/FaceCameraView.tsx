import { CameraView, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Text, View } from 'react-native';

import { FaceGuideOverlay, type GuideTone } from '@/features/face/components/FaceGuideOverlay';
import { AppButton } from '@/shared/components/AppButton';
import { EmptyState } from '@/shared/components/EmptyState';
import type { CapturedImage } from '@/shared/services/api';

export type FaceCameraViewProps = {
  onCapture: (image: CapturedImage) => void;
  busy?: boolean;
  busyLabel?: string;
  hint?: string | null;
  tone?: GuideTone;
  actionLabel?: string;
  facing?: 'front' | 'back';
  /**
   * Optional time-boxed attempt: after this many milliseconds the photo is taken automatically
   * (the button still captures earlier). Remount with a new `key` to start a new attempt.
   */
  autoCaptureAfterMs?: number;
  /** Called when the camera cannot be used (permission denied or capture error). */
  onCameraError?: (message: string) => void;
};

/** Front-camera preview with a circular face guide and a capture button. */
export function FaceCameraView({
  onCapture,
  busy = false,
  busyLabel = 'Verifying…',
  hint,
  tone = 'neutral',
  actionLabel = 'Capture',
  facing = 'front',
  autoCaptureAfterMs,
  onCameraError,
}: FaceCameraViewProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The component is remounted (new key) for every attempt, so the initial value is the full window.
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    autoCaptureAfterMs ? Math.ceil(autoCaptureAfterMs / 1000) : null,
  );
  const autoFired = useRef(false);

  const takePicture = async () => {
    if (capturing || busy || !cameraRef.current) return;
    setCapturing(true);
    setError(null);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.55, base64: true, skipProcessing: true });
      if (!photo?.base64) {
        setError('Could not capture the photo. Please try again.');
        onCameraError?.('Could not capture the photo.');
      } else {
        onCapture({ uri: photo.uri, base64: photo.base64 });
      }
    } catch {
      setError('Camera failed to capture. Please try again.');
      onCameraError?.('Camera failed to capture.');
    } finally {
      setCapturing(false);
    }
  };

  const granted = !!permission?.granted;
  const takePictureRef = useRef(takePicture);
  useEffect(() => {
    takePictureRef.current = takePicture;
  });

  // Time-boxed attempt: count down, then capture once.
  useEffect(() => {
    if (!autoCaptureAfterMs || !granted) return;
    autoFired.current = false;
    let remaining = Math.ceil(autoCaptureAfterMs / 1000);
    const timer = setInterval(() => {
      remaining -= 1;
      setSecondsLeft(Math.max(remaining, 0));
      if (remaining <= 0 && !autoFired.current) {
        autoFired.current = true;
        clearInterval(timer);
        void takePictureRef.current();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [autoCaptureAfterMs, granted]);

  useEffect(() => {
    if (permission && !permission.granted && !permission.canAskAgain) {
      onCameraError?.('Camera access is blocked. Enable it in settings.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permission?.granted, permission?.canAskAgain]);

  if (!permission) {
    return (
      <View className="h-80 items-center justify-center rounded-3xl bg-ink">
        <ActivityIndicator color="#ffffff" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <EmptyState
        icon="camera"
        title="Camera access needed"
        message="The front camera is used only to verify your face for attendance. Photos are sent for verification and are not stored."
        action={
          <AppButton
            label={permission.canAskAgain ? 'Allow camera' : 'Open settings'}
            fullWidth={false}
            onPress={() => {
              if (permission.canAskAgain) void requestPermission();
              else void Linking.openSettings();
            }}
          />
        }
      />
    );
  }

  const disabled = capturing || busy;

  return (
    <View>
      <View className="h-80 overflow-hidden rounded-3xl bg-ink">
        <CameraView ref={cameraRef} facing={facing} style={{ flex: 1 }} />
        <FaceGuideOverlay hint={hint} tone={tone} />
        {autoCaptureAfterMs && secondsLeft !== null && secondsLeft > 0 && !disabled ? (
          <View className="absolute right-3 top-3 h-10 w-10 items-center justify-center rounded-full bg-black/55">
            <Text className="text-base font-bold text-white">{secondsLeft}</Text>
          </View>
        ) : null}
        {disabled ? (
          <View className="absolute inset-0 items-center justify-center bg-black/45">
            <ActivityIndicator color="#ffffff" size="large" />
            <Text className="mt-2 text-xs font-medium text-white">{capturing ? 'Capturing…' : busyLabel}</Text>
          </View>
        ) : null}
      </View>
      {error ? <Text className="mt-2 text-xs text-danger">{error}</Text> : null}
      <View className="mt-4">
        <AppButton label={actionLabel} onPress={() => void takePicture()} loading={disabled} />
      </View>
    </View>
  );
}
