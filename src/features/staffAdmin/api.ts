/** Administrator-only endpoints for staff attendance, leave and biometric registration. */
import type { DeviceView, EnrollmentCode } from '@/features/biometric/api';
import { appendImage, request, type CapturedImage } from '@/shared/services/api';
import type { AttendanceTiming, DailyRecord, DailySummary, EnrollmentStatus, LeaveView } from '@/shared/types';

const base = '/api/face-attendance/staff/admin';
const member = (staffId: string) => `${base}/members/${encodeURIComponent(staffId)}`;

export type StaffMemberRow = {
  staffId: string;
  name: string;
  profileImage: string | null;
  roles: string[];
  faceRegistered: boolean;
  fingerprintDevices: number;
  status: string;
  inTime: string | null;
  outTime: string | null;
  timing?: AttendanceTiming | null;
};

export type StaffMemberDay = {
  date: string;
  totalStaff: number;
  present: number;
  checkedOut: number;
  absent: number;
  staff: StaffMemberRow[];
};

export const getStaffMemberDay = (date: string) => request<StaffMemberDay>(`${base}/attendance?date=${date}`);

export const getStaffMemberHistory = (staffId: string, from: string, to: string) =>
  request<{ staffId: string; name: string; summary: DailySummary; records: DailyRecord[] }>(
    `${member(staffId)}/history?from=${from}&to=${to}`,
  );

// ---- leave (a staff member's id is in `studentId`, so both kinds of leave share one card)

export const getStaffMemberLeaves = (status?: string) =>
  request<LeaveView[]>(`${base}/leaves${status ? `?status=${status}` : ''}`);

export const decideStaffMemberLeave = (id: number, decision: 'approve' | 'reject') =>
  request<LeaveView>(`${base}/leaves/${id}/${decision}`, { method: 'PUT', body: {} });

// ---- face

export const getStaffMemberFaceStatus = (staffId: string) =>
  request<EnrollmentStatus>(`${member(staffId)}/enrollment`);

export async function registerStaffMemberFace(staffId: string, images: CapturedImage[]) {
  const form = new FormData();
  for (const image of images) await appendImage(form, 'images', image);
  form.append('consentConfirmed', 'true');
  return request<{ message: string }>(`${member(staffId)}/enrollment`, { method: 'POST', form });
}

export const removeStaffMemberFace = (staffId: string) =>
  request<{ message: string }>(`${member(staffId)}/enrollment`, { method: 'DELETE' });

// ---- fingerprint devices

export const getStaffMemberDevices = (staffId: string) => request<DeviceView[]>(`${member(staffId)}/devices`);

export const issueStaffMemberCode = (staffId: string, replaceExisting: boolean) =>
  request<EnrollmentCode>(`${member(staffId)}/enrollment-code`, { method: 'POST', body: { replaceExisting } });

export const removeStaffMemberDevice = (staffId: string, deviceId: number) =>
  request<{ message: string }>(`${member(staffId)}/devices/${deviceId}`, { method: 'DELETE' });

export const removeStaffMemberFingerprint = (staffId: string) =>
  request<{ message: string }>(`${member(staffId)}/devices`, { method: 'DELETE' });
