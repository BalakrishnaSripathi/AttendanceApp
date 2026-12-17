import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { LocationError } from './locationError';

export type Coords = {
  latitude: number;
  longitude: number;
  /** Horizontal accuracy in metres as reported by the OS (0 when unknown). */
  accuracy: number;
  /** Android only: the OS says the fix came from a mock provider. A risk signal, never proof either way. */
  mocked?: boolean;
};

/** How long to wait for the fix to sharpen. GPS often starts with a rough network estimate. */
const FIX_WINDOW_MS = 15000;
/** Stop waiting early at this accuracy. It does not accept or reject anything: the server does that. */
const GOOD_ENOUGH_M = 30;
/** Stop waiting when no more accurate fix has arrived for this long: the reading has settled. */
const SETTLE_MS = 5000;
const MAX_FIX_AGE_MS = 60000;

type Fix = Location.LocationObject;

/**
 * Development builds only: every reading exactly as received, before any filtering. Neither expo-location nor the
 * browser says which provider (GPS / network) produced a fix, so that cannot be logged here.
 */
function logRawFix(fix: Fix) {
  if (!__DEV__) return;
  // Fields are listed one by one because a browser position object does not serialise to JSON.
  const { latitude, longitude, accuracy, altitude, speed, heading } = fix.coords;
  console.log(
    '[location] raw fix',
    JSON.stringify({
      platform: Platform.OS,
      latitude,
      longitude,
      accuracy,
      altitude,
      speed,
      heading,
      mocked: fix.mocked,
      timestamp: fix.timestamp,
      ageMs: Date.now() - fix.timestamp,
    }),
  );
}

/** Starts high-accuracy updates and returns how to stop them. */
async function watchFixes(
  onFix: (fix: Fix) => void,
  onError: (error: unknown) => void,
  /** A problem the provider may still recover from; reported only if no fix arrives at all. */
  onUnavailable: () => void,
): Promise<() => void> {
  if (Platform.OS === 'web') {
    // The browser API is used directly: expo-location's web watch cannot be stopped reliably and, by default,
    // neither asks for high accuracy nor refuses cached positions.
    const id = navigator.geolocation.watchPosition(
      (position) => onFix(position as unknown as Fix),
      (error) => {
        if (error.code === error.PERMISSION_DENIED) onError(new LocationError('permission-denied'));
        else if (error.code === error.POSITION_UNAVAILABLE) onUnavailable();
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: FIX_WINDOW_MS },
    );
    return () => navigator.geolocation.clearWatch(id);
  }
  if (Platform.OS === 'android') {
    // Offers to switch on "Location Accuracy" (Wi-Fi / mobile assisted). Declining still leaves GPS.
    await Location.enableNetworkProviderAsync().catch(() => undefined);
  }
  const subscription = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.Highest, timeInterval: 1000, distanceInterval: 0 },
    onFix,
    (reason) => onError(new Error(reason)),
  );
  return () => subscription.remove();
}

/** The most accurate recent fix seen within the window, exactly as the device reported it. */
function bestFix(): Promise<Fix> {
  return new Promise<Fix>((resolve, reject) => {
    let best: Fix | null = null;
    let stop: (() => void) | null = null;
    let done = false;
    let unavailable = false;
    let settle: ReturnType<typeof setTimeout> | undefined;

    const finish = (error?: unknown) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(settle);
      stop?.();
      if (best) resolve(best);
      else reject(error ?? new LocationError(unavailable ? 'unavailable' : 'timeout'));
    };
    const timer = setTimeout(() => finish(), FIX_WINDOW_MS);
    const metres = (fix: Fix) => fix.coords.accuracy ?? Number.POSITIVE_INFINITY;

    watchFixes((fix) => {
      // logRawFix(fix);
      if (done || Date.now() - fix.timestamp > MAX_FIX_AGE_MS) return;
      if (!best || metres(fix) < metres(best)) {
        best = fix;
        clearTimeout(settle);
        settle = setTimeout(() => finish(), SETTLE_MS);
      }
      if (metres(best) <= GOOD_ENOUGH_M) finish();
    }, finish, () => {
      unavailable = true;
    }).then((remove) => {
      if (done) remove();
      else stop = remove;
    }, finish);
  });
}

/**
 * One foreground GPS reading (the best of a short window). No background or continuous tracking. Throws {@link LocationError} (its message is
 * already user-facing) for: services off, permission denied / blocked, timeout, or no fix.
 */
export async function requestCoords(): Promise<Coords> {
  let servicesOn = true;
  try {
    servicesOn = await Location.hasServicesEnabledAsync();
  } catch {
    servicesOn = true; // let the position request report the real problem
  }
  if (!servicesOn) throw new LocationError('services-disabled');

  let permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted) permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    throw new LocationError(permission.canAskAgain === false ? 'permission-blocked' : 'permission-denied');
  }

  // "Approximate" permission gives fixes that are kilometres wide. Asking again offers the precise upgrade.
  const approximate = (p: Location.LocationPermissionResponse) =>
    p.android?.accuracy === 'coarse' || p.ios?.accuracy === 'reduced';
  if (approximate(permission)) permission = await Location.requestForegroundPermissionsAsync();
  if (approximate(permission)) throw new LocationError('precise-required');

  try {
    const position = await bestFix();
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy ?? 0,
      mocked: position.mocked === true ? true : undefined,
    };
  } catch (error) {
    if (error instanceof LocationError) throw error;
    // expo-location rejects with ERR_LOCATION_SETTINGS_UNSATISFIED / UNAVAILABLE when services were switched off
    // between the check above and the request.
    const code = (error as { code?: string } | null)?.code ?? '';
    throw new LocationError(code.includes('SETTINGS') ? 'services-disabled' : 'unavailable');
  }
}
