import { useCallback, useEffect, useRef, useState } from 'react';

import { requestCoords } from '@/shared/utils/location';
import type { Coords } from '@/shared/utils/location';

import type { SelfKind } from '@/features/self/selfKind';

import { validateLocation } from './api';
import { failureFromError, failureFromResponse, type LocationFailure } from './geofence';

export type LocationState =
  | { status: 'checking' }
  | {
      status: 'verified';
      coords: Coords | null;
      locationName: string | null;
      distanceMeters: number | null;
      /** True when staff have no active location, so no GPS is needed. */
      unrestricted: boolean;
    }
  | { status: 'failed'; failure: LocationFailure };

/** One GPS read + one server validation. Never throws: every outcome is a LocationState. */
async function locate(kind: SelfKind): Promise<LocationState> {
  let coords: Coords;
  try {
    coords = await requestCoords();
  } catch (gpsError) {
    // No GPS fix. That only matters while staff have an active location, so ask the server without coordinates:
    // it answers "verified" only when nothing is configured.
    try {
      const open = await validateLocation(undefined, undefined, undefined, undefined, kind);
      if (open.locationVerified) {
        return { status: 'verified', coords: null, locationName: null, distanceMeters: null, unrestricted: true };
      }
    } catch {
      // fall through to the GPS problem
    }
    return { status: 'failed', failure: failureFromError(gpsError) };
  }
  try {
    const response = await validateLocation(coords.latitude, coords.longitude, coords.accuracy, coords.mocked, kind);
    const problem = failureFromResponse(response);
    return problem
      ? { status: 'failed', failure: problem }
      : { status: 'verified', coords, locationName: response.matchedLocationName, distanceMeters: response.distanceMeters,
          unrestricted: response.matchedLocationId === null,
        };
  } catch (error) {
    return { status: 'failed', failure: failureFromError(error) };
  }
}

/**
 * Verifies the student's location with the backend when the screen opens (and again on retry). No watching and
 * no background tracking. `freshCoords()` takes a new reading right before a submission; the server checks that
 * reading again anyway, so nothing here is trusted.
 */
export function useVerifiedLocation(kind: SelfKind = 'student') {
  const [state, setState] = useState<LocationState>({ status: 'checking' });
  const run = useRef(0);
  const unrestricted = useRef(false);

  useEffect(() => {
    const id = ++run.current;
    void locate(kind).then((result) => {
      if (id !== run.current) return;
      unrestricted.current = result.status === 'verified' && result.unrestricted;
      setState(result);
    });
    return () => {
      run.current += 1;
    };
  }, [kind]);

  const retry = useCallback(() => {
    const id = ++run.current;
    setState({ status: 'checking' });
    void locate(kind).then((result) => {
      if (id !== run.current) return;
      unrestricted.current = result.status === 'verified' && result.unrestricted;
      setState(result);
    });
  }, [kind]);

  /** A new GPS reading for the submission itself. Throws a LocationError when the device cannot supply one. */
  const freshCoords = useCallback(async (): Promise<Partial<Coords>> => {
    try {
      return await requestCoords();
    } catch (error) {
      if (unrestricted.current) return {}; // nothing to be inside of, so a missing fix is fine
      throw error;
    }
  }, []);

  return { state, retry, freshCoords };
}
