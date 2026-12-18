import { selfConfig, type SelfKind } from '@/features/self/selfKind';
import { appendImage, request, type CapturedImage } from '@/shared/services/api';
import type {
  AttendanceAction,
  PageResponse,
  AttendanceRecord,
  DailyAction,
  DailyRecord,
  DailySummary,
  DailyToday,
  StudentProfile,
  Summary,
  TodayResponse,
} from '@/shared/types';

export type Coords = {
  latitude?: number;
  longitude?: number;
  accuracy?: number;
};

function coordinateForm(scheduleId: number, image: CapturedImage, coords: Coords): FormData {
  const form = new FormData();
  form.append('scheduleId', String(scheduleId));
  if (coords.latitude !== undefined) form.append('latitude', String(coords.latitude));
  if (coords.longitude !== undefined) form.append('longitude', String(coords.longitude));
  if (coords.accuracy !== undefined) form.append('accuracy', String(coords.accuracy));
  form.append('deviceId', 'mcp-mobile');
  return form;
}

export async function getToday(): Promise<TodayResponse> {
  return request<TodayResponse>('/api/face-attendance/student/today');
}

export async function getStudentProfile(): Promise<StudentProfile> {
  return request<StudentProfile>('/api/face-attendance/student/profile');
}

export async function checkIn(
  scheduleId: number,
  image: CapturedImage,
  coords: Coords,
): Promise<AttendanceAction> {
  const form = coordinateForm(scheduleId, image, coords);
  await appendImage(form, 'image', image);
  return request<AttendanceAction>('/api/face-attendance/student/check-in', {
    method: 'POST',
    form,
  });
}

export async function checkOut(
  scheduleId: number,
  image: CapturedImage,
  coords: Coords,
): Promise<AttendanceAction> {
  const form = coordinateForm(scheduleId, image, coords);
  await appendImage(form, 'image', image);
  return request<AttendanceAction>('/api/face-attendance/student/check-out', {
    method: 'POST',
    form,
  });
}

export async function getHistory(
  from: string,
  to: string,
  page = 0,
  size = 20,
): Promise<PageResponse<AttendanceRecord>> {
  return request<PageResponse<AttendanceRecord>>(
    `/api/face-attendance/student/history?from=${from}&to=${to}&page=${page}&size=${size}`,
  );
}

export async function getSummary(from: string, to: string): Promise<Summary> {
  return request<Summary>(`/api/face-attendance/student/summary?from=${from}&to=${to}`);
}

// ---- Daily attendance (no course / batch / class schedule)

function dailyForm(coords: Coords & { mocked?: boolean }): FormData {
  const form = new FormData();
  if (coords.latitude !== undefined) form.append('latitude', String(coords.latitude));
  if (coords.longitude !== undefined) form.append('longitude', String(coords.longitude));
  // The server re-validates all of these against the approved locations; none of it is trusted.
  if (coords.accuracy !== undefined) form.append('accuracy', String(coords.accuracy));
  if (coords.mocked) form.append('mockLocation', 'true');
  form.append('deviceId', 'mcp-mobile');
  return form;
}

export async function getDailyToday(kind: SelfKind = 'student'): Promise<DailyToday> {
  return request<DailyToday>(`${selfConfig[kind].daily}/today`);
}

export async function dailyCheckIn(
  image: CapturedImage,
  coords: Coords & { mocked?: boolean },
  kind: SelfKind = 'student',
): Promise<DailyAction> {
  const form = dailyForm(coords);
  await appendImage(form, 'image', image);
  return request<DailyAction>(`${selfConfig[kind].daily}/check-in`, { method: 'POST', form });
}

export async function dailyCheckOut(
  image: CapturedImage,
  coords: Coords & { mocked?: boolean },
  kind: SelfKind = 'student',
): Promise<DailyAction> {
  const form = dailyForm(coords);
  await appendImage(form, 'image', image);
  return request<DailyAction>(`${selfConfig[kind].daily}/check-out`, { method: 'POST', form });
}

export async function getDailyHistory(from: string, to: string, kind: SelfKind = 'student'): Promise<DailyRecord[]> {
  return request<DailyRecord[]>(`${selfConfig[kind].daily}/history?from=${from}&to=${to}`);
}

export async function getDailySummary(from: string, to: string, kind: SelfKind = 'student'): Promise<DailySummary> {
  return request<DailySummary>(`${selfConfig[kind].daily}/summary?from=${from}&to=${to}`);
}
