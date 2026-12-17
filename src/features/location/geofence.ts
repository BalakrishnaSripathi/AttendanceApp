/**
 * Pure mapping from "what happened while verifying the location" to what the student sees.
 * No React / network imports, so every state is easy to test. The server is the only judge of whether a
 * location is inside an approved area; nothing here decides that.
 */
import { LOCATION_ERROR_MESSAGES, type LocationErrorKind } from '../../shared/utils/locationError';

export type LocationFailureKind =
  | LocationErrorKind
  | 'outside'
  | 'accuracy'
  | 'no-locations'
  | 'invalid'
  | 'mock'
  | 'network'
  | 'error';

export type LocationFailure = {
  kind: LocationFailureKind;
  title: string;
  message: string;
  /** True when the OS settings screen is the only way forward. */
  needsSettings: boolean;
};

export type ValidationResponse = {
  success: boolean;
  locationVerified: boolean;
  matchedLocationId: number | null;
  matchedLocationName: string | null;
  distanceMeters: number | null;
  message: string;
  errorCode?: string | null;
};

const OUTSIDE_TITLE = 'Location Not Permitted';
const OUTSIDE_MESSAGE =
  'You are not within an approved attendance location. Please move to an authorized location and try again.';

const MESSAGES: Record<LocationFailureKind, { title: string; message: string }> = {
  'services-disabled': { title: 'Location is off', message: LOCATION_ERROR_MESSAGES['services-disabled'] },
  'permission-denied': { title: 'Location permission needed', message: LOCATION_ERROR_MESSAGES['permission-denied'] },
  'permission-blocked': { title: 'Location permission needed', message: LOCATION_ERROR_MESSAGES['permission-blocked'] },
  'precise-required': { title: 'Precise location needed', message: LOCATION_ERROR_MESSAGES['precise-required'] },
  timeout: { title: 'Location unavailable', message: LOCATION_ERROR_MESSAGES.timeout },
  unavailable: { title: 'Location unavailable', message: LOCATION_ERROR_MESSAGES.unavailable },
  outside: { title: OUTSIDE_TITLE, message: OUTSIDE_MESSAGE },
  accuracy: {
    title: 'Location not accurate enough',
    message: 'Unable to verify your location accurately. Please try again.',
  },
  'no-locations': {
    title: 'No attendance locations',
    message: 'No active attendance locations are currently available.',
  },
  invalid: { title: 'Location unavailable', message: 'Unable to retrieve your current location. Please try again.' },
  mock: {
    title: 'Location not trusted',
    message: 'A mock or simulated location was detected. Please turn it off and use your real location.',
  },
  network: {
    title: 'No connection',
    message: 'Unable to verify your location. Please check your internet connection.',
  },
  error: { title: 'Location check failed', message: 'Unable to verify your location. Please try again.' },
};

export function failure(kind: LocationFailureKind): LocationFailure {
  return { kind, ...MESSAGES[kind], needsSettings: kind === 'permission-blocked' || kind === 'precise-required' };
}

const CODE_TO_KIND: Record<string, LocationFailureKind> = {
  LOCATION_OUTSIDE_GEOFENCE: 'outside',
  LOCATION_NOT_AVAILABLE: 'invalid',
  LOCATION_ACCURACY_INSUFFICIENT: 'accuracy',
  NO_ACTIVE_LOCATIONS: 'no-locations',
  INVALID_COORDINATES: 'invalid',
  MOCK_LOCATION_DETECTED: 'mock',
};

/** The server's validation answer → a failure (null when the location is verified). */
export function failureFromResponse(response: ValidationResponse): LocationFailure | null {
  if (response.locationVerified) return null;
  return withServerDetail(CODE_TO_KIND[response.errorCode ?? ''] ?? 'error', response.message);
}

/** Only the server knows the reported accuracy and the required one, so its wording is shown for that case. */
function withServerDetail(kind: LocationFailureKind, detail: string): LocationFailure {
  return kind === 'accuracy' && detail ? { ...failure(kind), message: detail } : failure(kind);
}

type ErrorLike = { kind?: string; message?: string; status?: number };

/** A thrown error (GPS read or the validation request) → a failure. */
export function failureFromError(error: unknown): LocationFailure {
  const { kind, status } = (error ?? {}) as ErrorLike;
  if (kind && kind in LOCATION_ERROR_MESSAGES) return failure(kind as LocationErrorKind);
  if (status === 0) return failure('network');
  return failure('error');
}

const REJECTION = /^(LOCATION_OUTSIDE_GEOFENCE|LOCATION_NOT_AVAILABLE|LOCATION_ACCURACY_INSUFFICIENT|NO_ACTIVE_LOCATIONS|INVALID_COORDINATES|MOCK_LOCATION_DETECTED):\s*/;

/**
 * Attendance endpoints re-check the location on the server and reject with "CODE: message". This is how the app
 * tells that rejection apart from a face / fingerprint failure (a location problem must never use up an attempt).
 */
export function locationRejection(message: string | undefined): LocationFailure | null {
  const match = REJECTION.exec(message ?? '');
  return match ? withServerDetail(CODE_TO_KIND[match[1]], (message ?? '').slice(match[0].length)) : null;
}
