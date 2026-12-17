import { request } from '@/shared/services/api';

/** Existing LMS endpoint: POST /api/student/change-password (requires the current password). */
export async function changeStudentPassword(input: {
  studentId: string;
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<string> {
  return request<string>('/api/student/change-password', { body: input });
}

/** Existing LMS endpoint: POST /api/staff/forgot-password — emails/SMSes a reset link. */
export async function requestStaffPasswordReset(emailIdOrMobileNo: string): Promise<string> {
  return request<string>('/api/staff/forgot-password', { body: { emailIdOrMobileNo } });
}
