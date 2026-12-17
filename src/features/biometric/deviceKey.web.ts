import {
  BiometricError,
  type DeviceKeyApi,
  type DeviceSupport,
  type KeyContext,
  type NewCredential,
  type SignedProof,
} from './deviceKey.types';

/**
 * Web / Windows implementation using WebAuthn platform authenticators (Windows Hello, Touch ID on web,
 * Android browser unlock). The private key stays in the authenticator; user verification is required, so
 * the fingerprint / face / PIN check happens in the OS and only a signature reaches the backend.
 * Requires HTTPS (or localhost) and a backend `devicebiometric.webauthn` config matching the site origin.
 */
const encoder = new TextEncoder();

function toBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(value: string): ArrayBuffer {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(value.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function toBase64(buffer: ArrayBuffer): string {
  return toBase64Url(buffer).replace(/-/g, '+').replace(/_/g, '/');
}

function failure(error: unknown): BiometricError {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'AbortError') {
    return new BiometricError('cancelled', 'Windows Hello check was cancelled or timed out.');
  }
  if (name === 'InvalidStateError') {
    return new BiometricError('key-invalid', 'This device credential is no longer valid. Ask your staff to register it again.');
  }
  if (name === 'NotSupportedError' || name === 'SecurityError') {
    return new BiometricError('unsupported', 'This browser or site address does not support fingerprint sign-in.');
  }
  return new BiometricError('failed', 'Fingerprint was not recognised. Please try again.');
}

async function checkSupport(): Promise<DeviceSupport> {
  const scope = globalThis as unknown as {
    isSecureContext?: boolean;
    PublicKeyCredential?: {
      isUserVerifyingPlatformAuthenticatorAvailable?: () => Promise<boolean>;
    };
  };
  if (!scope.isSecureContext) {
    return { supported: false, reason: 'Fingerprint sign-in needs a secure (HTTPS) connection.' };
  }
  if (!scope.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable) {
    return { supported: false, reason: 'This browser does not support Windows Hello / device biometrics.' };
  }
  try {
    const available = await scope.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    return available
      ? { supported: true }
      : { supported: false, reason: 'Windows Hello (fingerprint / face / PIN) is not set up on this device.' };
  } catch {
    return { supported: false, reason: 'Unable to check Windows Hello on this device.' };
  }
}

async function assertionFor(payload: string, context: KeyContext): Promise<SignedProof> {
  if (!context.webauthnCredentialId) {
    throw new BiometricError('unsupported', 'This device has no registered credential.');
  }
  try {
    const credential = (await navigator.credentials.get({
      publicKey: {
        challenge: encoder.encode(payload),
        rpId: context.rpId,
        allowCredentials: [{ type: 'public-key', id: fromBase64Url(context.webauthnCredentialId) }],
        userVerification: 'required',
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;
    if (!credential) throw new BiometricError('failed', 'No fingerprint response received.');
    const response = credential.response as AuthenticatorAssertionResponse;
    return {
      signature: toBase64Url(response.signature),
      authenticatorData: toBase64Url(response.authenticatorData),
      clientDataJson: toBase64Url(response.clientDataJSON),
    };
  } catch (error) {
    if (error instanceof BiometricError) throw error;
    throw failure(error);
  }
}

async function createCredential(registrationPayload: string, context: KeyContext): Promise<NewCredential> {
  let created: PublicKeyCredential | null;
  try {
    created = (await navigator.credentials.create({
      publicKey: {
        challenge: encoder.encode(registrationPayload),
        rp: { id: context.rpId, name: 'MCP Attendance' },
        user: {
          id: encoder.encode(context.studentId),
          name: context.studentId,
          displayName: context.studentId,
        },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }], // ES256
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'discouraged',
        },
        attestation: 'none',
        timeout: 60000,
      },
    })) as PublicKeyCredential | null;
  } catch (error) {
    throw failure(error);
  }
  if (!created) throw new BiometricError('failed', 'The device did not create a credential.');

  const response = created.response as AuthenticatorAttestationResponse;
  const publicKey = response.getPublicKey?.();
  if (!publicKey) {
    throw new BiometricError('unsupported', 'This browser cannot export the credential public key.');
  }
  const webauthnCredentialId = toBase64Url(created.rawId);
  // Prove possession of the new key with a user-verified assertion over the same server challenge.
  const proof = await assertionFor(registrationPayload, { ...context, webauthnCredentialId });
  const isWindows = /Windows/i.test(globalThis.navigator?.userAgent ?? '');
  return {
    algorithm: 'WEBAUTHN_ES256',
    platform: isWindows ? 'WINDOWS' : 'WEB',
    publicKey: toBase64(publicKey),
    webauthnCredentialId,
    label: isWindows ? 'Windows Hello' : 'Browser passkey',
    proof,
  };
}

const api: DeviceKeyApi = { checkSupport, createCredential, sign: assertionFor };
export const { checkSupport: checkDeviceSupport, createCredential: createDeviceCredential, sign: signWithDevice } = api;
