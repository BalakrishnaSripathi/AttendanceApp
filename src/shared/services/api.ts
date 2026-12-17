import { Platform } from 'react-native';

import { appLog } from '@/shared/services/appLog';

const fallback =
  Platform.OS === 'android' ? 'http://10.0.2.2:9090/lms' : 'http://localhost:9090/lms';

export const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? fallback).replace(/\/$/, '');

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function onUnauthorized(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function extractMessage(response: Response): Promise<string> {
  const text = await response.text();
  if (!text) return `Request failed (${response.status})`;
  try {
    const parsed = JSON.parse(text);
    return parsed.message ?? parsed.error ?? text;
  } catch {
    return text;
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  form?: FormData;
};

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  let body: BodyInit | undefined;
  if (options.form) {
    body = options.form;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? (body ? 'POST' : 'GET'),
      headers,
      body,
    });
  } catch {
    appLog('error', `Network failure: ${options.method ?? 'GET'} ${path}`);
    throw new ApiError('Cannot reach the server. Check your connection and try again.', 0);
  }

  if (response.status === 401) {
    appLog('warn', `401 Unauthorized: ${path}`);
    unauthorizedHandler?.();
    throw new ApiError('Your session has expired. Please sign in again.', 401);
  }
  if (!response.ok) {
    const message = await extractMessage(response);
    appLog('error', `${response.status} ${path}: ${message}`);
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return (await response.text()) as T;
}

export type CapturedImage = {
  uri: string;
  base64: string;
};

export async function appendImage(
  form: FormData,
  field: string,
  image: CapturedImage,
): Promise<void> {
  if (Platform.OS === 'web') {
    const blob = await fetch(image.uri).then((response) => response.blob());
    form.append(field, blob, `face-${Date.now()}.jpg`);
    return;
  }
  form.append(field, {
    uri: image.uri,
    name: `face-${Date.now()}.jpg`,
    type: 'image/jpeg',
  } as unknown as Blob);
}
