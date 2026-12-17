import { Platform } from 'react-native';

import {
  BiometricError,
  type DeviceKeyApi,
  type DeviceSupport,
  type KeyContext,
  type NewCredential,
  type SignedProof,
} from './deviceKey.types';

/**
 * Android (BiometricPrompt + Android Keystore) and iOS (LocalAuthentication + Keychain) implementation.
 * `react-native-biometrics` generates an RSA key that lives in the OS keystore and is protected by the
 * biometric prompt; signing releases the key only after a successful fingerprint / face check.
 * It is a native module, so it needs a development build (it is not available in Expo Go).
 */
type Biometrics = {
  isSensorAvailable(): Promise<{ available: boolean; biometryType?: string; error?: string }>;
  createKeys(): Promise<{ publicKey: string }>;
  createSignature(options: {
    promptMessage: string;
    payload: string;
    cancelButtonText?: string;
  }): Promise<{ success: boolean; signature?: string; error?: string }>;
};

let instance: Biometrics | null | undefined;

function biometrics(): Biometrics | null {
  if (instance !== undefined) return instance;
  try {
    // Loaded lazily so a build without the native module degrades to "unsupported" instead of crashing.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const module = require('react-native-biometrics');
    const Ctor = module.default ?? module.ReactNativeBiometrics;
    instance = new Ctor({ allowDeviceCredentials: false }) as Biometrics;
  } catch {
    instance = null;
  }
  return instance;
}

const platform = Platform.OS === 'ios' ? 'IOS' : 'ANDROID';

function failure(error: string | undefined): BiometricError {
  const text = (error ?? '').toLowerCase();
  if (text.includes('cancel')) return new BiometricError('cancelled', 'Fingerprint check was cancelled.');
  if (text.includes('lockout') || text.includes('too many')) {
    return new BiometricError('lockout', 'Biometrics are temporarily locked. Unlock your phone and try again.');
  }
  if (text.includes('key') && (text.includes('invalid') || text.includes('not found') || text.includes('permanently'))) {
    return new BiometricError('key-invalid', 'This device’s fingerprint key is no longer valid. Ask your staff to register it again.');
  }
  return new BiometricError('failed', 'Fingerprint was not recognised. Please try again.');
}

async function checkSupport(): Promise<DeviceSupport> {
  const lib = biometrics();
  if (!lib) {
    return { supported: false, reason: 'Fingerprint attendance needs the installed MCP Attendance app (not Expo Go).' };
  }
  try {
    const result = await lib.isSensorAvailable();
    if (result.available) return { supported: true };
    return {
      supported: false,
      reason: result.error?.trim()
        ? `Biometrics are not available on this device (${result.error}). Set up a fingerprint or face unlock in your phone settings.`
        : 'This device has no usable fingerprint or face unlock. Set one up in your phone settings.',
    };
  } catch {
    return { supported: false, reason: 'Unable to check this device’s biometric hardware.' };
  }
}

async function sign(payload: string, _context: KeyContext): Promise<SignedProof> {
  const lib = biometrics();
  if (!lib) throw new BiometricError('unsupported', 'Fingerprint attendance is not available in this build.');
  let result;
  try {
    result = await lib.createSignature({
      promptMessage: 'Confirm your fingerprint to mark attendance',
      payload,
      cancelButtonText: 'Cancel',
    });
  } catch (error) {
    throw failure(error instanceof Error ? error.message : undefined);
  }
  if (!result.success || !result.signature) throw failure(result.error);
  return { signature: result.signature };
}

async function createCredential(registrationPayload: string, context: KeyContext): Promise<NewCredential> {
  const lib = biometrics();
  if (!lib) throw new BiometricError('unsupported', 'Fingerprint attendance is not available in this build.');
  // Creates a fresh keystore key (replacing this app's previous one) protected by the biometric prompt.
  const keys = await lib.createKeys();
  const proof = await sign(registrationPayload, context);
  return {
    algorithm: 'RSA_PKCS1_SHA256',
    platform,
    publicKey: keys.publicKey,
    label: `${platform === 'IOS' ? 'iPhone / iPad' : 'Android device'} · ${Platform.Version}`,
    proof,
  };
}

const api: DeviceKeyApi = { checkSupport, createCredential, sign };
export const { checkSupport: checkDeviceSupport, createCredential: createDeviceCredential, sign: signWithDevice } = api;
