import { Text, View } from 'react-native';

import { colors } from '@/shared/theme';

export type GuideTone = 'neutral' | 'success' | 'error';

const ringColor: Record<GuideTone, string> = {
  neutral: 'rgba(255,255,255,0.9)',
  success: colors.success,
  error: colors.error,
};

/** Circular face-positioning guide drawn over the camera preview. */
export function FaceGuideOverlay({ hint, tone = 'neutral' }: { hint?: string | null; tone?: GuideTone }) {
  return (
    <View pointerEvents="none" className="absolute inset-0 items-center justify-center">
      <View
        style={{ width: 230, height: 230, borderRadius: 115, borderWidth: 4, borderColor: ringColor[tone] }}
      />
      <View className="absolute bottom-4 rounded-full bg-black/60 px-4 py-2">
        <Text className="text-center text-xs font-medium text-white">
          {hint ?? 'Position your face inside the frame'}
        </Text>
      </View>
    </View>
  );
}
