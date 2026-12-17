import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DEFAULT_RADIUS_M, validateLocationForm } from '@/features/location/form';
import {
  createAttendanceLocation,
  deleteAttendanceLocation,
  listAttendanceLocations,
  setAttendanceLocationActive,
  updateAttendanceLocation,
  type AttendanceLocation,
} from '@/features/location/staffApi';
import { AppButton } from '@/shared/components/AppButton';
import { AppInput } from '@/shared/components/AppInput';
import { AsyncState } from '@/shared/components/AsyncState';
import { GradientHeader } from '@/shared/components/GradientHeader';
import { Icon } from '@/shared/components/Icon';
import { useAsync } from '@/shared/hooks/useAsync';
import { useGoBack } from '@/shared/navigation/useGoBack';
import { cardShadow, colors } from '@/shared/theme';
import { requestCoords } from '@/shared/utils/location';

type Form = { id: number | null; name: string; latitude: string; longitude: string; radius: string };
const emptyForm: Form = { id: null, name: '', latitude: '', longitude: '', radius: String(DEFAULT_RADIUS_M) };

/** Staff → Attendance Location Management. Students may mark attendance inside ANY active location. */
export default function AttendanceLocationsScreen() {
  const goBack = useGoBack();
  const insets = useSafeAreaInsets();
  const state = useAsync(listAttendanceLocations);
  const [form, setForm] = useState<Form | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(false);
  const [fixAccuracy, setFixAccuracy] = useState<number | null>(null);

  const set = (patch: Partial<Form>) => setForm((current) => (current ? { ...current, ...patch } : current));

  const fillCurrentLocation = async () => {
    setLocating(true);
    setError(null);
    setFixAccuracy(null);
    try {
      const fix = await requestCoords();
      setFixAccuracy(fix.accuracy);
      set({ latitude: fix.latitude.toFixed(6), longitude: fix.longitude.toFixed(6) });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to read location');
    } finally {
      setLocating(false);
    }
  };

  const save = async () => {
    if (!form) return;
    const checked = validateLocationForm(form.name, form.latitude, form.longitude, form.radius);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (form.id === null) await createAttendanceLocation(checked.value);
      else await updateAttendanceLocation(form.id, checked.value);
      setForm(null);
      state.reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to save location');
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (location: AttendanceLocation, value: boolean) => {
    try {
      await setAttendanceLocationActive(location.id, value);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to update location');
    }
    state.reload();
  };

  const confirmDelete = (location: AttendanceLocation) => {
    const run = async () => {
      try {
        await deleteAttendanceLocation(location.id);
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : 'Unable to delete location');
      }
      state.reload();
    };
    const message = `Students will no longer be able to mark attendance at "${location.locationName}". Past attendance is not affected.`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(`Delete location?\n\n${message}`) ?? true) void run();
      return;
    }
    Alert.alert('Delete location?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void run() },
    ]);
  };

  const locations = state.data ?? [];
  const activeCount = locations.filter((l) => l.active).length;

  return (
    <View className="flex-1 bg-canvas">
      <GradientHeader title="Attendance Locations" subtitle="Where students may mark attendance" onBack={goBack} />
      <ScrollView
        contentContainerStyle={{ padding: 12, paddingBottom: 24 + insets.bottom }}
        keyboardShouldPersistTaps="handled">
        <Text className="mb-3 text-xs leading-5 text-muted">
          A student can mark Face or Fingerprint attendance when their phone is inside ANY one active location
          below. The distance is checked on the server.
        </Text>

        {error && !form ? <Text className="mb-3 text-xs font-medium text-danger">{error}</Text> : null}

        {form ? (
          <View className="mb-3 rounded-2xl bg-white p-4" style={cardShadow}>
            <Text className="mb-3 text-sm font-bold text-ink">{form.id === null ? 'Add location' : 'Edit location'}</Text>
            <AppInput label="Location name" value={form.name} onChangeText={(name) => set({ name })} placeholder="Main campus" />
            <View className="flex-row" style={{ gap: 10 }}>
              <View className="flex-1">
                <AppInput
                  label="Latitude"
                  value={form.latitude}
                  onChangeText={(latitude) => set({ latitude })}
                  keyboardType="numbers-and-punctuation"
                  placeholder="12.971600"
                />
              </View>
              <View className="flex-1">
                <AppInput
                  label="Longitude"
                  value={form.longitude}
                  onChangeText={(longitude) => set({ longitude })}
                  keyboardType="numbers-and-punctuation"
                  placeholder="77.594600"
                />
              </View>
            </View>
            <AppInput
              label="Radius (metres)"
              value={form.radius}
              onChangeText={(radius) => set({ radius })}
              keyboardType="number-pad"
              placeholder={String(DEFAULT_RADIUS_M)}
            />
            <AppButton label="Use my current location" variant="secondary" size="sm" loading={locating} onPress={() => void fillCurrentLocation()} />
            {fixAccuracy ? (
              <Text className="mt-2 text-xs text-muted">
                Captured position is accurate to about {Math.round(fixAccuracy)} m. If that is large compared with the
                radius, capture again with a phone near the spot, or type the coordinates from a map.
              </Text>
            ) : null}
            {error ? <Text className="mt-3 text-xs font-medium text-danger">{error}</Text> : null}
            <View className="mt-4 flex-row" style={{ gap: 10 }}>
              <View className="flex-1">
                <AppButton label="Cancel" variant="outline" onPress={() => { setForm(null); setError(null); setFixAccuracy(null); }} />
              </View>
              <View className="flex-1">
                <AppButton label="Save" loading={busy} onPress={() => void save()} />
              </View>
            </View>
          </View>
        ) : (
          <View className="mb-3">
            <AppButton label="Add location" onPress={() => { setError(null); setFixAccuracy(null); setForm({ ...emptyForm }); }} />
          </View>
        )}

        <AsyncState loading={state.loading} error={state.error} onRetry={state.reload}>
          <Text className="mb-2 text-xs font-semibold text-muted">
            {locations.length} location{locations.length === 1 ? '' : 's'} · {activeCount} active
          </Text>
          {locations.length === 0 ? (
            <View className="items-center rounded-2xl bg-white p-6" style={cardShadow}>
              <Icon name="location" size={28} color={colors.warning} />
              <Text className="mt-2 text-center text-sm text-ink">
                No active attendance locations. Until you add and enable one, students can mark attendance from anywhere.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {locations.map((location) => (
                <View key={location.id} className="rounded-2xl bg-white p-3" style={cardShadow}>
                  <View className="flex-row items-start">
                    <Icon name="location" size={22} color={location.active ? colors.success : colors.textMuted} />
                    <View className="ml-3 min-w-0 flex-1">
                      <Text className="text-sm font-bold text-ink">{location.locationName}</Text>
                      <Text className="text-xs text-muted">
                        {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)} · {Math.round(location.radiusMeters)} m
                      </Text>
                    </View>
                    <Switch
                      value={location.active}
                      onValueChange={(value) => void toggle(location, value)}
                      accessibilityLabel={location.active ? 'Disable location' : 'Enable location'}
                    />
                  </View>
                  <View className="mt-2 flex-row" style={{ gap: 8 }}>
                    <ActionLink
                      label="Edit"
                      onPress={() => {
                        setError(null);
                        setFixAccuracy(null);
                        setForm({
                          id: location.id,
                          name: location.locationName,
                          latitude: String(location.latitude),
                          longitude: String(location.longitude),
                          radius: String(Math.round(location.radiusMeters)),
                        });
                      }}
                    />
                    <ActionLink
                      label="View on map"
                      onPress={() => void Linking.openURL(`https://www.google.com/maps?q=${location.latitude},${location.longitude}`)}
                    />
                    <ActionLink label="Delete" danger onPress={() => confirmDelete(location)} />
                  </View>
                </View>
              ))}
            </View>
          )}
        </AsyncState>
      </ScrollView>
    </View>
  );
}

function ActionLink({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  const color = danger ? colors.error : colors.primary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="min-w-0 flex-1 items-center justify-center rounded-xl"
      style={{ minHeight: 38, backgroundColor: `${color}1A` }}>
      <Text className="text-xs font-bold" style={{ color }} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
