import type { SelfKind } from '@/features/self/selfKind';
import type { DailyAction } from '@/shared/types';

import {
  getMyDevices,
  registerFinish,
  registerStart,
  requestAttendanceChallenge,
  verifyAttendance,
  type DeviceView,
  type GpsFix,
} from './api';
import { checkDeviceSupport, createDeviceCredential, signWithDevice } from './deviceKey';
import { BiometricError } from './deviceKey.types';
import { clearDeviceRef, readDeviceRef, saveDeviceRef } from './localRef';

export class NotRegisteredError extends Error {
  constructor(message = 'This device is not registered for fingerprint attendance.') {
    super(message);
  }
}

/**
 * Binds THIS device to the signed-in student. The student enters the one-time code staff generated; the
 * server then issues a challenge that the new biometric-protected key must sign, proving possession.
 */
export async function registerThisDevice(
  studentId: string,
  code: string,
  kind: SelfKind = 'student',
): Promise<DeviceView> {
  const support = await checkDeviceSupport();
  if (!support.supported) {
    throw new BiometricError('unsupported', support.reason ?? 'This device does not support fingerprint attendance.');
  }
  const challenge = await registerStart(code.trim(), kind);
  const credential = await createDeviceCredential(challenge.payload, { studentId, rpId: challenge.rpId });
  const result = await registerFinish(
    {
      challengeId: challenge.challengeId,
      label: credential.label,
      platform: credential.platform,
      algorithm: credential.algorithm,
      publicKey: credential.publicKey,
      webauthnCredentialId: credential.webauthnCredentialId,
      proof: credential.proof,
    },
    kind,
  );
  await saveDeviceRef(studentId, {
    credentialId: result.device.id,
    webauthnCredentialId: credential.webauthnCredentialId,
  });
  return result.device;
}

export type FingerprintReadiness =
  | { state: 'unsupported'; reason: string }
  | { state: 'not-registered' }
  | { state: 'locked'; maxAttempts: number }
  | { state: 'ready'; maxAttempts: number };

/** Combines local hardware support, this installation's pointer, and the server's view of the device. */
export async function fingerprintReadiness(
  studentId: string,
  kind: SelfKind = 'student',
): Promise<FingerprintReadiness> {
  const support = await checkDeviceSupport();
  if (!support.supported) {
    return { state: 'unsupported', reason: support.reason ?? 'Fingerprint is not available on this device.' };
  }
  const ref = await readDeviceRef(studentId);
  if (!ref) return { state: 'not-registered' };
  const mine = await getMyDevices(kind);
  if (!mine.devices.some((device) => device.id === ref.credentialId)) {
    // Staff removed (or replaced) this device on the server: the local pointer is stale.
    await clearDeviceRef(studentId);
    return { state: 'not-registered' };
  }
  return mine.attemptsLocked
    ? { state: 'locked', maxAttempts: mine.maxAttempts }
    : { state: 'ready', maxAttempts: mine.maxAttempts };
}

/**
 * One fingerprint attempt: server challenge → local biometric prompt signs it → server verifies the
 * signature and (only then) records attendance. The result is whatever the server returns.
 */
export async function fingerprintAttendance(
  studentId: string,
  purpose: 'CHECK_IN' | 'CHECK_OUT',
  fix: GpsFix,
  kind: SelfKind = 'student',
): Promise<DailyAction> {
  const ref = await readDeviceRef(studentId);
  if (!ref) throw new NotRegisteredError();
  const challenge = await requestAttendanceChallenge(purpose, ref.credentialId, fix, kind);
  const proof = await signWithDevice(challenge.payload, {
    studentId,
    rpId: challenge.rpId,
    webauthnCredentialId: ref.webauthnCredentialId,
  });
  return verifyAttendance(challenge.challengeId, proof, fix, kind);
}
