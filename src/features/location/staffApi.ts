import { request } from '@/shared/services/api';

import type { AttendanceLocationInput } from './form';

const base = '/api/face-attendance/staff/attendance-locations';

export type AttendanceLocation = {
  id: number;
  locationName: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
  active: boolean;
};

export const listAttendanceLocations = () => request<AttendanceLocation[]>(base);

export const createAttendanceLocation = (input: AttendanceLocationInput) =>
  request<AttendanceLocation>(base, { method: 'POST', body: input });

export const updateAttendanceLocation = (id: number, input: AttendanceLocationInput) =>
  request<AttendanceLocation>(`${base}/${id}`, { method: 'PUT', body: input });

export const setAttendanceLocationActive = (id: number, value: boolean) =>
  request<AttendanceLocation>(`${base}/${id}/active?value=${value}`, { method: 'PATCH' });

export const deleteAttendanceLocation = (id: number) => request<void>(`${base}/${id}`, { method: 'DELETE' });
