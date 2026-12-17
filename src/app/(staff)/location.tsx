import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { getLocation, saveLocation } from '@/features/staff/api';
import { AppButton } from '@/shared/components/AppButton';
import { AppInput } from '@/shared/components/AppInput';
import { Card } from '@/shared/components/Card';
import { Screen } from '@/shared/components/Screen';
import { requestCoords, type Coords } from '@/shared/utils/location';
import { useGoBack } from '@/shared/navigation/useGoBack';

export default function ClassLocationScreen() {
  const goBack = useGoBack();
  const params = useLocalSearchParams<{ scheduleId?: string }>();
  const scheduleId = Number(params.scheduleId);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [radius, setRadius] = useState('75');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [locating, setLocating] = useState(true);

  const locate = async () => {
    setLocating(true);
    setError(null);
    try {
      setCoords(await requestCoords());
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to read location');
    } finally {
      setLocating(false);
    }
  };

  useEffect(() => {
    let active = true;
    requestCoords()
      .then((position) => {
        if (active) setCoords(position);
      })
      .catch((failure: unknown) => {
        if (active) {
          setError(failure instanceof Error ? failure.message : 'Unable to read location');
        }
      })
      .finally(() => {
        if (active) setLocating(false);
      });
    getLocation(scheduleId)
      .then((location) => {
        if (active) {
          setRadius(String(Math.round(location.radiusM)));
          setAddress(location.address ?? '');
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [scheduleId]);

  const save = async () => {
    if (!coords) {
      setError('Capture the current class location first.');
      return;
    }
    const radiusValue = Number(radius);
    if (!Number.isFinite(radiusValue) || radiusValue < 10 || radiusValue > 2000) {
      setError('Radius must be between 10 and 2000 metres.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await saveLocation(scheduleId, coords.latitude, coords.longitude, radiusValue, address.trim());
      setSaved(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Unable to save location');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <View className="mt-4 flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-wide text-brand">
            Class location
          </Text>
          <Text className="mt-1 text-2xl font-bold text-slate-900">Set geofence</Text>
        </View>
        <AppButton label="Back" variant="ghost" size="sm" fullWidth={false} onPress={goBack} />
      </View>

      <Text className="mt-2 text-xs leading-5 text-slate-500">
        Students can mark attendance only within this radius of the class location. Stand at the
        class and capture your current GPS position.
      </Text>

      <Card className="mt-4">
        <Text className="text-sm font-semibold text-slate-900">Current position</Text>
        {coords ? (
          <View className="mt-2 gap-1">
            <Text className="text-xs text-slate-600">
              Latitude: <Text className="font-semibold">{coords.latitude.toFixed(6)}</Text>
            </Text>
            <Text className="text-xs text-slate-600">
              Longitude: <Text className="font-semibold">{coords.longitude.toFixed(6)}</Text>
            </Text>
            <Text className="text-xs text-slate-600">
              Accuracy: <Text className="font-semibold">{Math.round(coords.accuracy)} m</Text>
            </Text>
          </View>
        ) : (
          <Text className="mt-1 text-xs text-slate-500">
            {locating ? 'Reading GPS…' : 'No position captured yet.'}
          </Text>
        )}
        <View className="mt-3">
          <AppButton
            label="Use my current location"
            size="sm"
            variant="secondary"
            loading={locating}
            onPress={locate}
          />
        </View>
      </Card>

      <Card className="mt-4">
        <AppInput
          label="Allowed radius (metres)"
          value={radius}
          onChangeText={setRadius}
          keyboardType="number-pad"
          placeholder="75"
        />
        <AppInput
          label="Location note (optional)"
          value={address}
          onChangeText={setAddress}
          placeholder="Room 204, second floor"
        />
        {error ? (
          <View className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
            <Text className="text-xs text-rose-700">{error}</Text>
          </View>
        ) : null}
        {saved ? (
          <View className="mb-3 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2">
            <Text className="text-xs text-brand">
              Class location saved. Students can now check in within {radius} m.
            </Text>
          </View>
        ) : null}
        <AppButton label="Save class location" onPress={save} loading={busy} />
      </Card>
    </Screen>
  );
}
