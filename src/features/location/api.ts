import { selfConfig, type SelfKind } from '@/features/self/selfKind';
import { request } from '@/shared/services/api';

import type { ValidationResponse } from './geofence';

export const validateLocation = (
  latitude?: number,
  longitude?: number,
  accuracy?: number,
  mockLocation?: boolean,
  kind: SelfKind = 'student',
) => {
  const body = { latitude, longitude, accuracy, mockLocation };
 if (__DEV__) console.log('[location] API payload', JSON.stringify(body));
  return request<ValidationResponse>(`${selfConfig[kind].api}/location/validate`, { method: 'POST', body });
};
