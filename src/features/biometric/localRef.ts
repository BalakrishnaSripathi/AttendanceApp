import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Remembers which server-side credential this installation registered. It is only a pointer (ids), never a
 * key, signature, fingerprint or template, and the backend re-validates it on every request.
 */
export type LocalDeviceRef = {
  credentialId: number;
  webauthnCredentialId?: string;
};

const key = (studentId: string) => `mcp_device_ref_${studentId.replace(/[^A-Za-z0-9]/g, '')}`;

export async function readDeviceRef(studentId: string): Promise<LocalDeviceRef | null> {
  try {
    const value =
      Platform.OS === 'web'
        ? globalThis.localStorage?.getItem(key(studentId))
        : await SecureStore.getItemAsync(key(studentId));
    return value ? (JSON.parse(value) as LocalDeviceRef) : null;
  } catch {
    return null;
  }
}

export async function saveDeviceRef(studentId: string, ref: LocalDeviceRef): Promise<void> {
  const value = JSON.stringify(ref);
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(key(studentId), value);
    return;
  }
  await SecureStore.setItemAsync(key(studentId), value);
}

export async function clearDeviceRef(studentId: string): Promise<void> {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.removeItem(key(studentId));
    return;
  }
  await SecureStore.deleteItemAsync(key(studentId));
}
