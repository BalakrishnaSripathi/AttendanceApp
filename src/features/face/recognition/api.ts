import { appendImage, request, type CapturedImage } from '@/shared/services/api';
import type { EnrollmentStatus, ScanResponse } from '@/shared/types';

export type EnrollmentResult = {
  message: string;
  status: string;
  quality: number | null;
};

export async function getEnrollmentStatus(): Promise<EnrollmentStatus> {
  return request<EnrollmentStatus>('/api/face-attendance/student/enrollment');
}

export async function giveConsent(deviceId: string): Promise<EnrollmentStatus> {
  return request<EnrollmentStatus>('/api/face-attendance/student/enrollment/consent', {
    body: { consentVersion: 'v1', deviceId },
  });
}

export async function enrollFace(images: CapturedImage[]): Promise<EnrollmentResult> {
  const form = new FormData();
  for (const image of images) {
    await appendImage(form, 'images', image);
  }
  form.append('deviceId', 'mcp-mobile');
  return request<EnrollmentResult>('/api/face-attendance/student/enrollment', {
    method: 'POST',
    form,
  });
}

export async function revokeEnrollment(): Promise<EnrollmentResult> {
  return request<EnrollmentResult>('/api/face-attendance/student/enrollment', {
    method: 'DELETE',
  });
}

export async function staffScan(
  scheduleId: number,
  image: CapturedImage,
): Promise<ScanResponse> {
  const form = new FormData();
  await appendImage(form, 'image', image);
  form.append('deviceId', 'mcp-mobile');
  return request<ScanResponse>(`/api/face-attendance/staff/schedules/${scheduleId}/scan`, {
    method: 'POST',
    form,
  });
}
