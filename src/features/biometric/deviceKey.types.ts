/**
 * Device-bound biometric key contract. Each platform implements it:
 *   - Android / iOS (`deviceKey.ts`): a keystore / keychain RSA key that the OS only releases after the
 *     biometric prompt (Android BiometricPrompt + Keystore, iOS LocalAuthentication + Keychain).
 *   - Web / Windows (`deviceKey.web.ts`): a WebAuthn platform credential (Windows Hello).
 * The private key never leaves the device and no fingerprint data is ever read by the app.
 */
export type KeyAlgorithm = 'RSA_PKCS1_SHA256' | 'WEBAUTHN_ES256';
export type DevicePlatform = 'ANDROID' | 'IOS' | 'WINDOWS' | 'WEB';

export type DeviceSupport = {
  supported: boolean;
  /** Human readable reason when unsupported. */
  reason?: string;
};

export type SignedProof = {
  signature: string;
  authenticatorData?: string;
  clientDataJson?: string;
};

export type NewCredential = {
  algorithm: KeyAlgorithm;
  platform: DevicePlatform;
  publicKey: string;
  webauthnCredentialId?: string;
  label: string;
  /** Signature over the registration challenge, proving the device holds the private key. */
  proof: SignedProof;
};

export type KeyContext = {
  studentId: string;
  /** Relying-party id supplied by the backend; only used by WebAuthn. */
  rpId?: string;
  webauthnCredentialId?: string;
};

export type BiometricFailureKind =
  | 'cancelled' // user dismissed the prompt: not a failed verification
  | 'unsupported' // no usable biometric hardware / not enrolled / insecure context
  | 'lockout' // OS temporarily locked biometrics
  | 'key-invalid' // the key was lost or invalidated (e.g. biometrics re-enrolled)
  | 'failed'; // prompt failed

export class BiometricError extends Error {
  kind: BiometricFailureKind;

  constructor(kind: BiometricFailureKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

export type DeviceKeyApi = {
  checkSupport(): Promise<DeviceSupport>;
  createCredential(registrationPayload: string, context: KeyContext): Promise<NewCredential>;
  sign(payload: string, context: KeyContext): Promise<SignedProof>;
};
