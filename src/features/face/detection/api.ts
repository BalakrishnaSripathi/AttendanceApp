import { appendImage, request, type CapturedImage } from '@/shared/services/api';
import type { FaceDetection } from '@/shared/types';

export async function detectFace(
  image: CapturedImage,
  role: 'student' | 'staff' = 'student',
): Promise<FaceDetection> {
  const form = new FormData();
  await appendImage(form, 'image', image);
  return request<FaceDetection>(`/api/face-attendance/${role}/face/detect`, {
    method: 'POST',
    form,
  });
}

export function detectionProblem(result: FaceDetection): string | null {
  if (!result.detected) {
    return result.message ?? 'No face detected. Look straight at the camera.';
  }
  if (result.message) {
    return result.message;
  }
  if (result.quality < 0.5) {
    return 'Image is not clear. Improve lighting and hold steady.';
  }
  return null;
}
