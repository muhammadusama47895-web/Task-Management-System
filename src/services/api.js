/**
 * HTTP client for the TaskFlow REST API.
 *
 * - Base URL comes from VITE_API_URL (e.g. https://taskflow-api.example.com). When it is empty the
 *   app calls relative "/api/…" URLs, which the Vite dev server / NGINX container proxy to the backend.
 * - The JWT is kept in localStorage ("Remember me") or sessionStorage (this tab only). It is the only
 *   application data stored in the browser — all workspace data lives in MongoDB.
 * - Every response uses the envelope { success, data, message } / { success:false, error:{ message } }.
 */
import { readJSON, removeKey, writeJSON } from './storage.js';
import { STORAGE_KEYS } from '../utils/constants.js';

export const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

/** Error thrown for any non-2xx response; `status` lets callers react (e.g. 401 → sign out). */
export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

// ---------- token storage ----------
export function getToken() {
  return readJSON(STORAGE_KEYS.token, null) || readJSON(STORAGE_KEYS.token, null, window.sessionStorage);
}

export function setToken(token, remember = true) {
  clearToken();
  writeJSON(STORAGE_KEYS.token, token, remember ? window.localStorage : window.sessionStorage);
}

export function clearToken() {
  removeKey(STORAGE_KEYS.token);
  removeKey(STORAGE_KEYS.token, window.sessionStorage);
}

/** Called when the server rejects our token, so the AuthContext can sign the user out. */
let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// ---------- request ----------
export async function request(method, path, body) {
  const headers = { Accept: 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError('Cannot reach the TaskFlow server. Check your connection and try again.', 0);
  }

  const json = await res.json().catch(() => null);
  if (!res.ok || json?.success === false) {
    const message = json?.error?.message || `Request failed (${res.status})`;
    if (res.status === 401 && token && !path.startsWith('/auth/login')) onUnauthorized(message);
    throw new ApiError(message, res.status, json?.error?.details);
  }
  return json?.data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body = {}) => request('POST', path, body),
  put: (path, body = {}) => request('PUT', path, body),
  patch: (path, body = {}) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};
