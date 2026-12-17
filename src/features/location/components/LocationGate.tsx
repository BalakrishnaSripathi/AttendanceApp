import { ActivityIndicator, Linking, Platform, Text, View } from 'react-native';

import { AppButton } from '@/shared/components/AppButton';
import { Icon } from '@/shared/components/Icon';
import { cardShadow, colors } from '@/shared/theme';

import type { LocationState } from '../useVerifiedLocation';

type Props = {
  state: LocationState;
  onRetry: () => void;
};

/** The "Attendance Location" card. Face / fingerprint options are rendered by the caller only once verified. */
export function LocationGate({ state, onRetry }: Props) {
  if (state.status === 'checking') {
    return (
      <View className="items-center rounded-3xl bg-white p-6" style={cardShadow}>
        <ActivityIndicator color={colors.primary} />
        <Text className="mt-3 text-sm font-semibold text-ink">Verifying your location…</Text>
        <Text className="mt-1 text-center text-xs text-muted">Checking that you are at an approved attendance location.</Text>
      </View>
    );
  }

  if (state.status === 'failed') {
    const { failure } = state;
    const outside = failure.kind === 'outside';
    return (
      <View className="rounded-3xl bg-white p-5" style={cardShadow}>
        <View className="flex-row items-center">
          <Icon name={outside ? 'location' : 'error'} size={22} color={outside ? colors.warning : colors.error} />
          <Text className="ml-2 flex-1 text-sm font-semibold text-ink">{failure.title}</Text>
        </View>
        <Text className="mt-2 text-xs leading-5 text-muted">{failure.message}</Text>
        {Platform.OS === 'web' && failure.kind === 'accuracy' ? (
          <Text className="mt-2 text-xs leading-5 text-muted">
            Computers often cannot find their position precisely enough, and retrying may not help. Use the MCP
            Attendance app on a phone with GPS.
          </Text>
        ) : null}
        {Platform.OS === 'web' && failure.kind === 'permission-denied' ? (
          <Text className="mt-2 text-xs leading-5 text-muted">
            In your browser, allow location for this site from the address bar. The page must be opened over HTTPS or
            localhost.
          </Text>
        ) : null}
        <View className="mt-4 gap-3">
          <AppButton label="Retry Location" onPress={onRetry} />
          {failure.needsSettings ? (
            <AppButton label="Open Settings" variant="outline" onPress={() => void Linking.openSettings()} />
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View className="flex-row items-center rounded-2xl bg-white px-4 py-3" style={cardShadow}>
      <Icon name="check" size={22} color={colors.success} />
      <View className="ml-3 min-w-0 flex-1">
        <Text className="text-sm font-semibold text-ink">Attendance Location · Verified</Text>
        <Text className="text-xs text-muted">
          {state.unrestricted
            ? 'No attendance location is configured, so you can mark attendance from anywhere.'
            : `Your location has been verified successfully.${state.locationName ? ` (${state.locationName})` : ''}`}
        </Text>
      </View>
    </View>
  );
}
