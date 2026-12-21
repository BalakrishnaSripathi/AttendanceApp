import { getFingerprintStatuses, type FingerprintStatus } from '@/features/biometric/api';
import { appendImage, request, type CapturedImage } from '@/shared/services/api';
import type {
  DailyRecord,
  DailySummary,
  AttendanceAction,
  EnrollmentStatus,
  LeaveView,
  LocationView,
  StaffProfile,
  StaffSchedule,
  StaffDailyAttendance,
  StaffScheduleAttendance,
  StaffStudent,
  StudentReportRow,
} from '@/shared/types';

export async function getStaffProfile(): Promise<StaffProfile> {
  return request<StaffProfile>('/api/face-attendance/staff/profile');
}

export async function getStaffSchedules(date: string): Promise<StaffSchedule[]> {
  return request<StaffSchedule[]>(`/api/face-attendance/staff/schedules?date=${date}`);
}

export async function getScheduleAttendance(
  scheduleId: number,
  date: string,
): Promise<StaffScheduleAttendance> {
  return request<StaffScheduleAttendance>(
    `/api/face-attendance/staff/schedules/${scheduleId}/attendance?date=${date}`,
  );
}

export async function markManual(
  scheduleId: number,
  studentId: string,
  status: 'PRESENT' | 'LATE',
): Promise<AttendanceAction> {
  return request<AttendanceAction>(
    `/api/face-attendance/staff/schedules/${scheduleId}/manual`,
    { body: { studentId, status } },
  );
}

export async function getLocation(scheduleId: number): Promise<LocationView> {
  return request<LocationView>(`/api/face-attendance/staff/schedules/${scheduleId}/location`);
}

export async function saveLocation(
  scheduleId: number,
  latitude: number,
  longitude: number,
  radiusM: number,
  address?: string,
): Promise<LocationView> {
  return request<LocationView>(
    `/api/face-attendance/staff/schedules/${scheduleId}/location`,
    { method: 'PUT', body: { latitude, longitude, radiusM, address } },
  );
}

export async function getStaffLeaves(status?: string): Promise<LeaveView[]> {
  const query = status ? `?status=${status}` : '';
  return request<LeaveView[]>(`/api/face-attendance/staff/leaves${query}`);
}

export async function decideLeave(
  id: number,
  decision: 'approve' | 'reject',
  remarks?: string,
): Promise<LeaveView> {
  return request<LeaveView>(`/api/face-attendance/staff/leaves/${id}/${decision}`, {
    method: 'PUT',
    body: { remarks },
  });
}

export async function getReports(
  batchId: number,
  from: string,
  to: string,
): Promise<StudentReportRow[]> {
  return request<StudentReportRow[]>(
    `/api/face-attendance/staff/reports?batchId=${batchId}&from=${from}&to=${to}`,
  );
}

export async function getStudentEnrollment(studentId: string): Promise<EnrollmentStatus> {
  return request<EnrollmentStatus>(
    `/api/face-attendance/staff/students/${studentId}/enrollment`,
  );
}

// ---- Daily attendance & staff-side face registration (no course / batch)

export async function getDailyAttendance(date: string, search?: string): Promise<StaffDailyAttendance> {
  const query = search?.trim() ? `&search=${encodeURIComponent(search.trim())}` : '';
  return request<StaffDailyAttendance>(`/api/face-attendance/staff/daily/attendance?date=${date}${query}`);
}

export const getStudentAttendanceHistory = (studentId: string, from: string, to: string) =>
  request<{ studentId: string; name: string; summary: DailySummary; records: DailyRecord[] }>(
    `/api/face-attendance/staff/daily/students/${encodeURIComponent(studentId)}/history?from=${from}&to=${to}`,
  );

type FaceRow = Omit<StaffStudent, 'fingerprintStatus' | 'fingerprintDevices' | 'fingerprintRegisteredAt'>;

type StudentDirectoryEntry = {
  studentId: string;
  firstNm?: string | null;
  lastNm?: string | null;
  emailId?: string | null;
  mobileNum?: string | null;
  profileImg?: string | null;
  status?: string | null;
  enabled?: string | null;
};

/**
 * Full student list comes from /api/student/view-students; face-registration
 * status is overlaid from /api/face-attendance/staff/daily/students.
 */
export async function getStaffStudents(): Promise<StaffStudent[]> {
  const [directory, faceRows, fingerprintRows] = await Promise.all([
    request<StudentDirectoryEntry[]>('/api/student/view-students'),
    request<FaceRow[]>('/api/face-attendance/staff/daily/students'),
    // Independent of face: if this fails the face list still works and fingerprint shows as an error.
    getFingerprintStatuses().catch(() => null),
  ]);
  const fingerprintById = new Map<string, FingerprintStatus>((fingerprintRows ?? []).map((row) => [row.studentId, row]));
  const fingerprintFor = (studentId: string) => {
    const row = fingerprintById.get(studentId);
    return {
      fingerprintStatus: fingerprintRows === null ? ('ERROR' as const) : row ? ('REGISTERED' as const) : ('PENDING' as const),
      fingerprintDevices: row?.activeDevices ?? 0,
      fingerprintRegisteredAt: row?.registeredAt ?? null,
    };
  };

  const faceById = new Map(faceRows.map((row) => [row.studentId, row]));
  const seen = new Set<string>();

  const merged: StaffStudent[] = directory
    .filter((entry) => entry.studentId)
    .map((entry) => {
      seen.add(entry.studentId);
      const face = faceById.get(entry.studentId);
      const name = [entry.firstNm, entry.lastNm].filter(Boolean).join(' ').trim();
      return {
        studentId: entry.studentId,
        name: name || face?.name || entry.studentId,
        email: entry.emailId ?? face?.email ?? null,
        mobile: entry.mobileNum ?? face?.mobile ?? null,
        profileImage: face?.profileImage ?? entry.profileImg ?? null,
        faceRegistered: face?.faceRegistered ?? false,
        registeredAt: face?.registeredAt ?? null,
        ...fingerprintFor(entry.studentId),
      };
    });

  // Keep any student the face service knows about that the directory omitted.
  for (const row of faceRows) {
    if (!seen.has(row.studentId)) merged.push({ ...row, ...fingerprintFor(row.studentId) });
  }

  return merged.sort((a, b) => a.name.localeCompare(b.name));
}

export async function getStaffStudentFaceStatus(studentId: string): Promise<EnrollmentStatus> {
  return request<EnrollmentStatus>(
    `/api/face-attendance/staff/daily/students/${encodeURIComponent(studentId)}/enrollment`,
  );
}

export async function registerStudentFace(
  studentId: string,
  images: CapturedImage[],
): Promise<{ message: string; status: string; quality: number | null }> {
  const form = new FormData();
  for (const image of images) {
    await appendImage(form, 'images', image);
  }
  form.append('consentConfirmed', 'true');
  form.append('deviceId', 'mcp-mobile');
  return request(`/api/face-attendance/staff/daily/students/${encodeURIComponent(studentId)}/enrollment`, {
    method: 'POST',
    form,
  });
}

export async function removeStudentFace(studentId: string): Promise<{ message: string }> {
  return request(`/api/face-attendance/staff/students/${encodeURIComponent(studentId)}/enrollment`, {
    method: 'DELETE',
  });
}
