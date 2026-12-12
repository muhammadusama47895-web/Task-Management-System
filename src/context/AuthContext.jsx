/**
 * Authentication state backed by the TaskFlow API.
 * Passwords are verified (and bcrypt-hashed) on the server; the browser only keeps the signed JWT.
 * On page load the stored token is validated with GET /api/auth/me before any page renders.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearToken, getToken, setToken, setUnauthorizedHandler } from '../services/api.js';
import { LEGACY_STORAGE_KEYS } from '../utils/constants.js';
import { removeKey } from '../services/storage.js';

const AuthContext = createContext(null);

// The pre-backend version kept every record (including plain-text passwords) in LocalStorage. Remove it.
LEGACY_STORAGE_KEYS.forEach((k) => {
  removeKey(k);
  removeKey(k, window.sessionStorage);
});

/** Run an API call and convert it to the { ok, error } shape the existing pages expect. */
async function attempt(fn) {
  try {
    return { ok: true, ...(await fn()) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(() => !!getToken());
  const [sessionMessage, setSessionMessage] = useState('');

  const signOutLocally = useCallback((message = '') => {
    clearToken();
    setUser(null);
    setSessionMessage(message);
  }, []);

  // Restore the session from a stored token.
  useEffect(() => {
    setUnauthorizedHandler((msg) => signOutLocally(msg));
    if (!getToken()) return;
    api
      .get('/auth/me')
      .then(setUser)
      .catch((err) => {
        // Only discard the token when the server rejected it, not when it was unreachable.
        if (err.status === 401 || err.status === 403) clearToken();
      })
      .finally(() => setInitializing(false));
  }, [signOutLocally]);

  const login = useCallback(
    (email, password, remember = true) =>
      attempt(async () => {
        const { token, user: profile } = await api.post('/auth/login', { email: email.trim(), password });
        setToken(token, remember);
        setSessionMessage('');
        setUser(profile);
        return { user: profile };
      }),
    [],
  );

  const register = useCallback(
    ({ name, email, password }) =>
      attempt(async () => {
        const { token, user: profile } = await api.post('/auth/register', { name: name.trim(), email: email.trim(), password });
        setToken(token, true);
        setUser(profile);
        return { user: profile };
      }),
    [],
  );

  const logout = useCallback(() => {
    api.post('/auth/logout').catch(() => {}); // stateless JWT: best effort
    signOutLocally();
  }, [signOutLocally]);

  const changePassword = useCallback(
    (currentPassword, newPassword) => attempt(() => api.put('/auth/password', { currentPassword, newPassword })),
    [],
  );

  const updateProfile = useCallback(
    (values) =>
      attempt(async () => {
        setUser(await api.patch('/auth/me', values));
      }),
    [],
  );

  /** Save part of the user's settings on the server (optimistic: the UI updates immediately). */
  const saveSettings = useCallback((settingsPatch) => {
    setUser((u) => (u ? { ...u, settings: mergeSettings(u.settings, settingsPatch) } : u));
    return api.patch('/auth/me', { settings: settingsPatch }).then(setUser);
  }, []);

  /** Apply a profile change pushed over the socket (e.g. an admin edited this user). */
  const applyRemoteUpdate = useCallback((updated) => {
    setUser((u) => (u && u.id === updated.id ? { ...u, ...updated } : u));
  }, []);

  const value = useMemo(
    () => ({
      user,
      initializing,
      sessionMessage,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      signOutLocally,
      changePassword,
      updateProfile,
      saveSettings,
      applyRemoteUpdate,
    }),
    [user, initializing, sessionMessage, login, register, logout, signOutLocally, changePassword, updateProfile, saveSettings, applyRemoteUpdate],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function mergeSettings(current = {}, patch = {}) {
  if (patch.reset) return {};
  const next = { ...current };
  Object.entries(patch).forEach(([section, values]) => {
    next[section] = { ...current[section], ...values };
  });
  return next;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
