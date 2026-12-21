import { request } from '@/shared/services/api';

const base = '/api/face-attendance/staff/admin/attendance-settings';

export type UserType = 'STUDENT' | 'STAFF';

export type TimingSettings = {
  userType: UserType;
  /** 24-hour "HH:mm". */
  expectedInTime: string;
  expectedOutTime: string;
  graceMinutes: number;
  lateCalculationEnabled: boolean;
  timingRestrictionsEnabled: boolean;
};

export type TimingSettingsInput = Omit<TimingSettings, 'userType'>;

export const getTimingSettings = () => request<TimingSettings[]>(base);

export const saveTimingSettings = (userType: UserType, input: TimingSettingsInput) =>
  request<TimingSettings>(`${base}/${userType}`, { method: 'PUT', body: input });

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Returns an error message, or null when the form is valid. */
export function validateTiming(input: { expectedInTime: string; expectedOutTime: string; grace: string }): string | null {
  if (!HHMM.test(input.expectedInTime.trim())) return 'Expected In Time must be 24-hour HH:mm, e.g. 09:00';
  if (!HHMM.test(input.expectedOutTime.trim())) return 'Expected Out Time must be 24-hour HH:mm, e.g. 16:00';
  if (input.expectedOutTime.trim() <= input.expectedInTime.trim()) return 'Out Time must be after In Time';
  const grace = Number(input.grace);
  if (!Number.isInteger(grace) || grace < 0 || grace > 240) return 'Grace period must be 0 to 240 minutes';
  return null;
}
