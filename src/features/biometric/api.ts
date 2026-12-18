import { selfConfig, type SelfKind } from '@/features/self/selfKind';
import { request } from '@/shared/services/api';
import type { DailyAction } from '@/shared/types';

import type { SignedProof } from './deviceKey.types';

// ---- shapes returned by the backend (StudentDeviceController / StaffDeviceController)

export type DeviceView = {
  id: number;
  label: string | null;
  platform: string;
  algorithm: string;
  status: string;
  registeredAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
};

export type MyDevices = { devices: DeviceView[]; attemptsLocked: boolean; maxAttempts: number };
export type Challenge = { challengeId: number; payload: string; expiresAt: string; rpId: string };
export type FingerprintStatus = {
  studentId: string;
  activeDevices: number;
  registeredAt: string | null;
  lastUsedAt: string | null;
};
export type EnrollmentCode = { code: string; expiresAt: string; replaceExisting: boolean; message: string };

const student = (kind: SelfKind) => `${selfConfig[kind].api}/device`;
const staff = '/api/face-attendance/staff/device';

// ---- own device (student, or a staff member recording their own attendance)

export const getMyDevices = (kind: SelfKind = 'student') => request<MyDevices>(student(kind));

export const registerStart = (code: string, kind: SelfKind = 'student') =>
  request<Challenge>(`${student(kind)}/register/start`, { method: 'POST', body: { code } });

export const registerFinish = (
  body: {
  challengeId: number;
  label: string;
  platform: string;
  algorithm: string;
  publicKey: string;
  webauthnCredentialId?: string;
  proof: SignedProof;
  },
  kind: SelfKind = 'student',
) =>
  request<{ message: string; device: DeviceView }>(`${student(kind)}/register/finish`, {
    method: 'POST',
    body: {
      challengeId: body.challengeId,
      label: body.label,
      platform: body.platform,
      algorithm: body.algorithm,
      publicKey: body.publicKey,
      webauthnCredentialId: body.webauthnCredentialId,
      signature: body.proof.signature,
      authenticatorData: body.proof.authenticatorData,
      clientDataJson: body.proof.clientDataJson,
    },
  });

/** The device's GPS fix, sent with both attendance steps; the server re-validates it each time. */
export type GpsFix = { latitude?: number; longitude?: number; accuracy?: number; mocked?: boolean };

const gpsBody = (fix: GpsFix) => ({
  latitude: fix.latitude,
  longitude: fix.longitude,
  accuracy: fix.accuracy,
  mockLocation: fix.mocked,
});

export const requestAttendanceChallenge = (
  purpose: 'CHECK_IN' | 'CHECK_OUT',
  credentialId: number,
  fix: GpsFix,
  kind: SelfKind = 'student',
) =>
  request<Challenge>(`${student(kind)}/attendance/challenge`, {
    method: 'POST',
    body: { purpose, credentialId, ...gpsBody(fix) },
  });

export const verifyAttendance = (challengeId: number, proof: SignedProof, fix: GpsFix, kind: SelfKind = 'student') =>
  request<DailyAction>(`${student(kind)}/attendance/verify`, {
    method: 'POST',
    body: {
      challengeId,
      signature: proof.signature,
      authenticatorData: proof.authenticatorData,
      clientDataJson: proof.clientDataJson,
      ...gpsBody(fix),
    },
  });

// ---- staff (independent of face registration)

export const getFingerprintStatuses = () => request<FingerprintStatus[]>(`${staff}/status`);

export const getStudentDevices = (studentId: string) =>
  request<DeviceView[]>(`${staff}/students/${encodeURIComponent(studentId)}/devices`);

export const issueEnrollmentCode = (studentId: string, replaceExisting: boolean) =>
  request<EnrollmentCode>(`${staff}/students/${encodeURIComponent(studentId)}/enrollment-code`, {
    method: 'POST',
    body: { replaceExisting },
  });

export const removeStudentDevice = (studentId: string, deviceId: number) =>
  request<{ message: string }>(`${staff}/students/${encodeURIComponent(studentId)}/devices/${deviceId}`, {
    method: 'DELETE',
  });

export const removeStudentFingerprint = (studentId: string) =>
  request<{ message: string }>(`${staff}/students/${encodeURIComponent(studentId)}/devices`, {
    method: 'DELETE',
  });
