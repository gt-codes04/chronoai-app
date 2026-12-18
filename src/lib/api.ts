import { supabase } from './supabase';

// The backend's address, from the app's .env file, e.g. http://192.168.1.23:4000/api/v1
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
export const apiConfigured = /^https?:\/\//.test(API_URL);
/** True when the backend is online (Render), which may need ~1 minute to wake up after being idle. */
export const apiIsHosted = /^https:\/\//.test(API_URL);
// A sleeping Render server takes about a minute to wake, so wait longer for it than for a local one.
const TIMEOUT_MS = apiIsHosted ? 75000 : 15000;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
  /** True when the server couldn't be reached at all. */
  get offline() {
    return this.status === 0;
  }
}

/** Calls the ChronoAI backend as the logged-in user. */
export async function api<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: unknown): Promise<T> {
  if (!apiConfigured) throw new ApiError(0, 'NO_API_URL', 'The app has no server address yet (EXPO_PUBLIC_API_URL in .env).');

  // getSession() refreshes the login token when it's about to expire.
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ApiError(401, 'UNAUTHORIZED', 'Please log in again.');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(
      0,
      'OFFLINE',
      apiIsHosted
        ? "Can't reach the ChronoAI server. Check your internet connection. If the server was idle it can take a minute to wake up."
        : "Can't reach the ChronoAI server. Check that it's running and your phone is on the same Wi-Fi.",
    );
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 204) return undefined as T;
  let json: any = null;
  try {
    json = await res.json();
  } catch {
    /* empty body */
  }
  if (!res.ok) {
    const err = json?.error;
    const detail = Array.isArray(err?.details) && err.details[0]?.message ? `: ${err.details[0].message}` : '';
    throw new ApiError(res.status, err?.code ?? 'HTTP_' + res.status, (err?.message ?? `Request failed (${res.status})`) + detail);
  }
  return json as T;
}
