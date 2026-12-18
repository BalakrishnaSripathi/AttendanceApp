/**
 * "My own attendance" works the same for students and staff: same screens, same response shapes, different
 * endpoints and routes. This is the only place that differs between the two.
 */
export type SelfKind = 'student' | 'staff';

const student = '/api/face-attendance/student';
const staff = '/api/face-attendance/staff/me';

export const selfConfig = {
  student: {
    /** Leaves, location check and fingerprint device. */
    api: student,
    /** Today, In / Out Time, history and summary. */
    daily: `${student}/daily`,
    /** Who the user turns to for registration problems. */
    approver: 'your staff',
    routes: {
      home: '/(student)/(tabs)/home',
      checkIn: '/(student)/check-in',
      history: '/(student)/(tabs)/history',
      leaves: '/(student)/(tabs)/leaves',
      registerDevice: '/(student)/register-device',
    },
  },
  staff: {
    api: staff,
    daily: staff,
    approver: 'your administrator',
    routes: {
      home: '/(staff)/(tabs)/my-attendance',
      checkIn: '/(staff)/my-check-in',
      history: '/(staff)/my-history',
      leaves: '/(staff)/my-leaves',
      registerDevice: '/(staff)/my-register-device',
    },
  },
} as const;

/**
 * The id a fingerprint key is stored under on this device. Staff ids are prefixed so they can never collide
 * with a student's.
 */
export function biometricOwner(
  kind: SelfKind,
  session: { studentId?: string; staffId?: string } | null,
): string | null {
  if (kind === 'student') return session?.studentId ?? null;
  return session?.staffId ? `staff-${session.staffId}` : null;
}
