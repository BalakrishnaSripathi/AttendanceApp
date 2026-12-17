/**
 * Sequential two-step registration filter for the staff list. Pure (no React) so every combination is testable.
 * Step 1 picks a biometric type; only then is step 2 (status) offered. Until both are chosen nothing is filtered.
 */
export type BiometricFilter = 'ALL' | 'FACE' | 'FINGERPRINT';
export type StatusFilter = 'REGISTERED' | 'NOT_REGISTERED';

type Registration = {
  faceRegistered: boolean;
  fingerprintStatus: 'REGISTERED' | 'PENDING' | 'ERROR';
};

export const biometricOptions: { key: BiometricFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'FACE', label: 'Face' },
  { key: 'FINGERPRINT', label: 'Fingerprint' },
];

export const statusOptions: { key: StatusFilter; label: string }[] = [
  { key: 'REGISTERED', label: 'Registered' },
  { key: 'NOT_REGISTERED', label: 'Not Registered' },
];

/**
 * - No type or no status chosen yet: everyone.
 * - Face / Fingerprint + status: that biometric only.
 * - All + Registered: at least one biometric.   - All + Not Registered: neither.
 * A fingerprint status that failed to load (ERROR) is unknown, so such students never match a
 * fingerprint filter, nor "All + Not Registered".
 */
export function matchesRegistrationFilter(
  student: Registration,
  type: BiometricFilter | null,
  status: StatusFilter | null,
): boolean {
  if (type === null || status === null) return true;
  const faceRegistered = student.faceRegistered;
  const fingerprintRegistered = student.fingerprintStatus === 'REGISTERED';
  const fingerprintNotRegistered = student.fingerprintStatus === 'PENDING';
  const wantRegistered = status === 'REGISTERED';

  if (type === 'FACE') return faceRegistered === wantRegistered;
  if (type === 'FINGERPRINT') return wantRegistered ? fingerprintRegistered : fingerprintNotRegistered;
  return wantRegistered
    ? faceRegistered || fingerprintRegistered
    : !faceRegistered && fingerprintNotRegistered;
}

export function filterSummary(type: BiometricFilter, status: StatusFilter): string {
  const t = biometricOptions.find((o) => o.key === type)?.label ?? 'All';
  const s = statusOptions.find((o) => o.key === status)?.label ?? '';
  return `${t} · ${s}`;
}
