import { request } from '@/shared/services/api';

import type { ValidationResponse } from './geofence';

export const validateLocation = (latitude?: number, longitude?: number, accuracy?: number, mockLocation?: boolean) => {
  const body = { latitude, longitude, accuracy, mockLocation };
 if (__DEV__) console.log('[location] API payload', JSON.stringify(body));
  return request<ValidationResponse>('/api/face-attendance/student/location/validate', { method: 'POST', body });
};
