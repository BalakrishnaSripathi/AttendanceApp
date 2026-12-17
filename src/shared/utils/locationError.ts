/** Why the device could not give us a GPS fix. Dependency-free so it can be tested without React Native. */
export type LocationErrorKind =
  | 'services-disabled'
  | 'permission-denied'
  | 'permission-blocked' // denied and the OS will not ask again: needs Settings
  | 'precise-required' // only approximate location was allowed
  | 'timeout'
  | 'unavailable';

export const LOCATION_ERROR_MESSAGES: Record<LocationErrorKind, string> = {
  'services-disabled': 'Please enable your device location.',
  'permission-denied': 'Please allow location access to continue.',
  'permission-blocked': 'Please allow location access to continue.',
  'precise-required': 'Please turn on precise location: open Settings, then Permissions, then Location, and enable "Use precise location".',
  timeout: 'Finding your location took too long. Move near a window or outdoors and try again.',
  unavailable: 'Unable to retrieve your current location. Please try again.',
};

export class LocationError extends Error {
  kind: LocationErrorKind;

  constructor(kind: LocationErrorKind) {
    super(LOCATION_ERROR_MESSAGES[kind]);
    this.kind = kind;
  }
}
