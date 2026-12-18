/**
 * The one place that knows which staff-side role may do what. Roles come from the login response; nothing here
 * grants a role the user did not receive. The backend enforces the same rules on every request.
 */
import type { Session } from '@/shared/services/storage';

export type AppRole = 'ADMIN' | 'STAFF' | 'INSTRUCTOR';

export type Permission =
  | 'manageStudents' // student face / fingerprint registration, attendance and leave approvals
  | 'manageLocations'
  | 'selfAttendance' // own In / Out Time and leave
  | 'manageStaff'; // staff registration, attendance monitoring and leave approvals

const PERMISSIONS: Record<AppRole, readonly Permission[]> = {
  ADMIN: ['manageStudents', 'manageLocations', 'manageStaff'],
  STAFF: ['manageStudents', 'manageLocations', 'selfAttendance'],
  INSTRUCTOR: ['manageStudents', 'manageLocations', 'selfAttendance'],
};

const ORDER: AppRole[] = ['ADMIN', 'STAFF', 'INSTRUCTOR'];

export const roleLabel: Record<AppRole, string> = { ADMIN: 'Admin', STAFF: 'Staff', INSTRUCTOR: 'Instructor' };

/**
 * The held roles, normalised ("role_admin" → ADMIN). Any other role name (FACULTY, or none at all) keeps the
 * ordinary staff experience those accounts already had.
 */
export function rolesOf(session: Pick<Session, 'roles'> | null): AppRole[] {
  const names = (session?.roles ?? []).map((role) => String(role).trim().toUpperCase().replace(/^ROLE_/, ''));
  const known = ORDER.filter((role) => names.includes(role));
  return known.length > 0 ? known : ['STAFF'];
}

/** The role the user is currently working in: their choice if they still hold it, else Admin first. */
export function activeRoleOf(session: Pick<Session, 'roles' | 'activeRole'> | null): AppRole {
  const held = rolesOf(session);
  return held.find((role) => role === session?.activeRole) ?? held[0];
}

export function can(session: Session | null, permission: Permission): boolean {
  return session?.role === 'STAFF' && PERMISSIONS[activeRoleOf(session)].includes(permission);
}
