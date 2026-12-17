import { ActivityIndicator, Text, View } from 'react-native';

import { Icon } from '@/shared/components/Icon';
import { cardShadow, colors } from '@/shared/theme';

export type StepState = 'idle' | 'active' | 'done' | 'failed';

export type VerificationSteps = {
  detect: StepState;
  liveness: StepState;
  identity: StepState;
  marked: StepState;
};

export const initialSteps: VerificationSteps = {
  detect: 'idle',
  liveness: 'idle',
  identity: 'idle',
  marked: 'idle',
};

const labels: Record<keyof VerificationSteps, { idle: string; active: string; done: string; failed: string }> = {
  detect: { idle: 'Face detection', active: 'Detecting face…', done: 'Face detected', failed: 'Face not detected' },
  liveness: { idle: 'Liveness check', active: 'Checking liveness…', done: 'Liveness confirmed', failed: 'Liveness check failed' },
  identity: { idle: 'Identity match', active: 'Verifying identity…', done: 'Identity verified', failed: 'Face not recognized' },
  marked: { idle: 'Attendance', active: 'Saving attendance…', done: 'Attendance marked successfully', failed: 'Attendance not marked' },
};

/**
 * Map a backend failure message to the step that failed. Liveness and identity are both
 * checked server-side in one request, so a step only turns green once the backend confirms.
 */
export function stepsForFailure(message: string): VerificationSteps {
  const text = message.toLowerCase();
  if (text.includes('liveness') || text.includes('live face')) {
    return { detect: 'done', liveness: 'failed', identity: 'idle', marked: 'failed' };
  }
  if (text.includes('does not match') || text.includes('not recognized') || text.includes('no match')) {
    return { detect: 'done', liveness: 'done', identity: 'failed', marked: 'failed' };
  }
  return { detect: 'done', liveness: 'idle', identity: 'idle', marked: 'failed' };
}

export function FaceVerificationStatus({ steps }: { steps: VerificationSteps }) {
  return (
    <View className="rounded-2xl bg-white px-4 py-3" style={cardShadow}>
      {(Object.keys(labels) as (keyof VerificationSteps)[]).map((key) => (
        <StepRow key={key} state={steps[key]} label={labels[key][steps[key]]} />
      ))}
    </View>
  );
}

function StepRow({ state, label }: { state: StepState; label: string }) {
  const color =
    state === 'done' ? colors.success : state === 'failed' ? colors.error : state === 'active' ? colors.primary : colors.textMuted;
  return (
    <View className="flex-row items-center py-1.5">
      <View className="h-6 w-6 items-center justify-center">
        {state === 'active' ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : state === 'done' ? (
          <Icon name="check" size={20} color={colors.success} />
        ) : state === 'failed' ? (
          <Icon name="error" size={20} color={colors.error} />
        ) : (
          <View className="h-2.5 w-2.5 rounded-full bg-line" />
        )}
      </View>
      <Text className="ml-3 text-sm" style={{ color, fontWeight: state === 'idle' ? '400' : '600' }}>
        {label}
      </Text>
    </View>
  );
}
