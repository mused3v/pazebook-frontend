import { PLATFORM_PROXY } from "./endpoint";

/** Session user only — the JWT lives in an httpOnly cookie (F-001). */
const TOKEN_KEY = "pz_token";
const USER_KEY = "pz_user";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "owner";
}

export function getToken(): string | null { return getSessionUser() ? 'cookie-session' : null; }

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function setSession(_token: string, user: SessionUser) {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* storage unavailable — session simply won't persist */
  }
}

export function clearSession() {
  try { void fetch(`${PLATFORM_PROXY}/auth/logout`, { method: 'POST' }); } catch { /* ignore */ }
  try {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  status: number;
  /** Per-field messages from the server, keyed by field name, when it sends them. */
  fieldErrors?: Record<string, string>;
  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

/**
 * The one fetch wrapper every service call goes through.
 * Attaches the JWT, speaks JSON, and turns any non-2xx into an ApiError
 * carrying the server's own message. A 401 clears the dead session.
 */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  let res: Response;
  try {
    res = await fetch(`${PLATFORM_PROXY}${path}`, { ...init, headers: { ...headers, ...(init?.headers || {}) } });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  }
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    if (res.status === 401) clearSession();
    const body = data as { error?: string; message?: string; fieldErrors?: Record<string, string> } | null;
    const msg = body?.error || body?.message || `Request failed (${res.status})`;
    throw new ApiError(res.status, msg, body?.fieldErrors);
  }
  return data as T;
}
