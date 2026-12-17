import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { detectFace, detectionProblem } from '@/features/face/detection/api';
import { staffScan } from '@/features/face/recognition/api';
import { CameraCapture } from '@/features/face/components/CameraCapture';
import { QualityHint } from '@/features/face/components/QualityHint';
import { AppButton } from '@/shared/components/AppButton';
import { Card } from '@/shared/components/Card';
import { Screen } from '@/shared/components/Screen';
import type { CapturedImage } from '@/shared/services/api';
import type { ScanResponse } from '@/shared/types';
import { useGoBack } from '@/shared/navigation/useGoBack';

export default function StaffScanScreen() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ scheduleId?: string }>();
  const scheduleId = Number(params.scheduleId);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [hintTone, setHintTone] = useState<'neutral' | 'error' | 'success'>('neutral');
  const [result, setResult] = useState<ScanResponse | null>(null);

  const scan = async (image: CapturedImage) => {
    setBusy(true);
    setHint('Checking face quality…');
    setHintTone('neutral');
    try {
      const detection = await detectFace(image, 'staff');
      const problem = detectionProblem(detection);
      if (problem) {
        setHint(problem);
        setHintTone('error');
        return;
      }
      setHint('Matching student…');
      const response = await staffScan(scheduleId, image);
      setResult(response);
      setHint(null);
      setHintTone(response.result === 'MATCH' ? 'success' : 'error');
    } catch (failure) {
      setResult(null);
      setHint(failure instanceof Error ? failure.message : 'Scan failed');
      setHintTone('error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View className="mt-4 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wide text-brand">
            Face scan
          </Text>
          <Text className="mt-1 text-2xl font-bold text-slate-900">Scan a student</Text>
        </View>
        <AppButton label="Back" variant="ghost" size="sm" fullWidth={false} onPress={goBack} />
      </View>

      {result ? (
        <Card
          className={`mt-4 ${
            result.result === 'MATCH'
              ? 'border-teal-200 bg-teal-50'
              : 'border-amber-200 bg-amber-50'
          }`}>
          <Text
            className={`text-base font-bold ${
              result.result === 'MATCH' ? 'text-teal-900' : 'text-amber-900'
            }`}>
            {result.result === 'MATCH' ? result.name : 'Not marked'}
          </Text>
          <Text
            className={`mt-1 text-xs ${
              result.result === 'MATCH' ? 'text-teal-800' : 'text-amber-800'
            }`}>
            {result.message}
          </Text>
          {result.record ? (
            <Text className="mt-2 text-xs font-medium text-teal-900">
              {result.record.status} · {result.record.checkInTime}
            </Text>
          ) : null}
          <View className="mt-3">
            <AppButton label="Scan next student" size="sm" onPress={() => setResult(null)} />
          </View>
        </Card>
      ) : (
        <View className="mt-4">
          {hint ? <QualityHint message={hint} tone={hintTone} /> : null}
          <CameraCapture
            onCapture={(image) => {
              void scan(image);
            }}
            busy={busy}
            actionLabel="Capture and match"
            hint="Ask the student to look straight at the camera"
          />
          <Text className="mt-3 text-center text-[11px] leading-5 text-slate-400">
            The scan checks liveness and matches against enrolled students in this class only.
          </Text>
        </View>
      )}
    </Screen>
  );
}
