import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SESSION_KEY = 'mcp_attendance_session';

export type Session = {
  token: string;
  role: 'STUDENT' | 'STAFF';
  roles: string[];
  /** The role chosen in the role switcher; always one of `roles` (see shared/auth/roles). */
  activeRole?: string;
  studentId?: string;
  staffId?: string;
  email?: string;
};

export async function saveSession(session: Session): Promise<void> {
  const value = JSON.stringify(session);
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(SESSION_KEY, value);
    return;
  }
  await SecureStore.setItemAsync(SESSION_KEY, value);
}

export async function readSession(): Promise<Session | null> {
  try {
    const value =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(SESSION_KEY)
        : await SecureStore.getItemAsync(SESSION_KEY);
    if (!value) return null;
    return JSON.parse(value) as Session;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(SESSION_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
