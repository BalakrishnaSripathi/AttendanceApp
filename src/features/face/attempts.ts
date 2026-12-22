/**
 * Face attempt policy for daily attendance: at most 3 face verification attempts, then fingerprint takes over.
 * Pure functions only (no React / network) so the rules are easy to test.
 */
export const MAX_FACE_ATTEMPTS = 3;
export const ATTEMPT_SECONDS = 7; // time allowed per attempt (spec: 5–8 s)
export const RETRY_DELAY_SECONDS = 3; // pause between attempts

export const ATTEMPT_MESSAGES = [
  'Face not detected. Please look directly at the camera.',
  'Face verification unsuccessful. Please adjust your position and try again.',
  'Face recognition failed after 3 attempts. Please use Fingerprint Attendance.',
] as const;

export type FailureKind =
  | 'not-detected' // no usable face in the frame
  | 'not-matched' // face found, but not the registered student
  | 'liveness' // live-person check failed
  | 'camera' // camera denied / unavailable
  | 'face-engine' // face engine down (backend answers HTTP 503 FaceServiceUnavailableException): fingerprint fallback
  | 'service' // any other server error (5xx)
  | 'network' // cannot reach the server
  | 'location' // GPS / geofence problem: not a biometric result, never counts
  | 'blocked'; // terminal, not a biometric result (already marked, not registered, rate limit …)

export type Failure = {
  kind: FailureKind;
  /** True when this counts as one of the 3 biometric attempts. */
  counts: boolean;
  /** Specific reason shown under the attempt message. */
  detail: string;
};

const LOCATION_REJECTION =
  /^(LOCATION_OUTSIDE_GEOFENCE|LOCATION_NOT_AVAILABLE|LOCATION_ACCURACY_INSUFFICIENT|NO_ACTIVE_LOCATIONS|INVALID_COORDINATES|MOCK_LOCATION_DETECTED):\s*/;

export const FACE_ENGINE_UNAVAILABLE_STATUS = 503;
export const FACE_ENGINE_UNAVAILABLE_TITLE = 'Face Verification Temporarily Unavailable';
export const FACE_ENGINE_UNAVAILABLE_TEXT =
  'Face verification is currently unavailable. Please use fingerprint verification to mark your attendance.';
export const ATTEMPTS_EXHAUSTED_TITLE = 'Face Verification Attempts Exhausted';
export const ATTEMPTS_EXHAUSTED_TEXT = `You have used all ${MAX_FACE_ATTEMPTS} face verification attempts. Please use fingerprint verification to mark your attendance.`;

type ErrorLike = { message?: string; status?: number };

/** Classify a thrown error (ApiError / Error) coming from detection or the check-in request. */
export function classifyFailure(error: unknown, stage: 'detect' | 'verify' | 'camera'): Failure {
  if (stage === 'camera') {
    return { kind: 'camera', counts: false, detail: 'The camera is unavailable. Check camera permission and try again.' };
  }
  const { message = 'Attendance failed', status } = (error ?? {}) as ErrorLike;
  const text = message.toLowerCase();

  if (LOCATION_REJECTION.test(message)) {
    return { kind: 'location', counts: false, detail: message.replace(LOCATION_REJECTION, '') };
  }

  if (status === 0) {
    return { kind: 'network', counts: false, detail: 'Cannot reach the server. Check your connection and try again.' };
  }
  // 503 is raised only for FaceServiceUnavailableException; it never uses up an attempt and switches to fingerprint.
  if (status === FACE_ENGINE_UNAVAILABLE_STATUS) {
    return { kind: 'face-engine', counts: false, detail: FACE_ENGINE_UNAVAILABLE_TEXT };
  }
  if (status !== undefined && status >= 500) {
    return {
      kind: 'service',
      counts: false,
      detail: 'Face verification is temporarily unavailable. Please try again.',
    };
  }
  if (
    text.includes('already marked') ||
    text.includes('mark in time before') ||
    text.includes('not registered') ||
    text.includes('not active') ||
    text.includes('too many attempts') ||
    text.includes('session has expired')
  ) {
    return { kind: 'blocked', counts: false, detail: message };
  }
  if (text.includes('liveness') || text.includes('live face')) {
    return { kind: 'liveness', counts: true, detail: message };
  }
  if (text.includes('does not match') || text.includes('no match')) {
    return { kind: 'not-matched', counts: true, detail: message };
  }
  // Anything else the detector / verifier rejects (no face, blurry, off-centre, multiple faces …).
  return { kind: 'not-detected', counts: true, detail: message };
}

/** Message for the attempt that has just failed (1-based). */
export function attemptMessage(failedAttempts: number): string {
  const index = Math.min(Math.max(failedAttempts, 1), MAX_FACE_ATTEMPTS) - 1;
  return ATTEMPT_MESSAGES[index];
}

/** Only failed recognition attempts lead to fingerprint; camera, network, service and GPS problems never do. */
export function shouldOfferFingerprint(failedAttempts: number): boolean {
  return failedAttempts >= MAX_FACE_ATTEMPTS;
}
