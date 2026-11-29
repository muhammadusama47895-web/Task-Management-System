/**
 * Simulated, frontend-only authentication.
 * NOTE: Passwords are stored in LocalStorage in plain text purely for the demo.
 * This is NOT production security – a real backend must hash passwords and
 * issue server-validated sessions/tokens.
 */
import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useData } from './DataContext.jsx';
import { readJSON, removeKey, writeJSON } from '../services/storage.js';
import { STORAGE_KEYS } from '../utils/constants.js';
import { pickAvatarColor, uid } from '../utils/helpers.js';

const AuthContext = createContext(null);

function readSession() {
  return readJSON(STORAGE_KEYS.session, null) || readJSON(STORAGE_KEYS.session, null, window.sessionStorage);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function AuthProvider({ children }) {
  const { users, employees, addUser, updateUser, updateEmployee, commit, logActivity, notify } = useData();
  const [session, setSession] = useState(readSession);

  const user = useMemo(() => {
    if (!session) return null;
    const account = users.find((u) => u.id === session.userId);
    if (!account) return null;
    // A deactivated employee is signed out immediately.
    if (account.employeeId && employees.find((e) => e.id === account.employeeId)?.status === 'Inactive') return null;
    return account;
  }, [session, users, employees]);

  const startSession = (userId, remember) => {
    const value = { userId, startedAt: new Date().toISOString() };
    removeKey(STORAGE_KEYS.session);
    removeKey(STORAGE_KEYS.session, window.sessionStorage);
    writeJSON(STORAGE_KEYS.session, value, remember ? window.localStorage : window.sessionStorage);
    setSession(value);
  };

  const findByEmail = (email) => users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());

  const login = useCallback(
    async (email, password, remember = true) => {
      await wait(500); // simulate network latency for a realistic loading state
      const account = findByEmail(email);
      if (!account || account.password !== password) {
        return { ok: false, error: 'Invalid email or password.' };
      }
      if (account.employeeId) {
        const emp = employees.find((e) => e.id === account.employeeId);
        if (emp?.status === 'Inactive') {
          return { ok: false, error: 'This account has been deactivated. Please contact your administrator.' };
        }
      }
      startSession(account.id, remember);
      return { ok: true, user: account };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [users, employees],
  );

  const register = useCallback(
    async ({ name, email, password }) => {
      await wait(500);
      if (findByEmail(email)) return { ok: false, error: 'An account with this email already exists.' };

      const cleanEmail = email.trim().toLowerCase();
      let employee = employees.find((e) => e.email.toLowerCase() === cleanEmail);
      if (employee?.status === 'Inactive') {
        return { ok: false, error: 'This employee record is deactivated. Please contact your administrator.' };
      }
      if (!employee) {
        employee = {
          id: uid('emp'),
          name: name.trim(),
          email: cleanEmail,
          department: 'Engineering',
          jobTitle: 'Team Member',
          status: 'Active',
          avatarColor: pickAvatarColor(cleanEmail),
          phone: '',
          joinedAt: new Date().toISOString().slice(0, 10),
        };
        commit('employees', (list) => [...list, employee]);
      }

      const account = {
        id: uid('usr'),
        name: name.trim(),
        email: cleanEmail,
        password,
        role: 'employee',
        jobTitle: employee.jobTitle,
        department: employee.department,
        avatarColor: employee.avatarColor,
        employeeId: employee.id,
        createdAt: new Date().toISOString(),
      };
      addUser(account);
      logActivity('employee_added', `${account.name} registered a new account`, account);
      notify('admin', 'system', 'New registration', `${account.name} (${account.email}) joined the workspace.`, '/employees');
      startSession(account.id, true);
      return { ok: true, user: account };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [users, employees],
  );

  const logout = useCallback(() => {
    removeKey(STORAGE_KEYS.session);
    removeKey(STORAGE_KEYS.session, window.sessionStorage);
    setSession(null);
  }, []);

  /** Simulated password reset (no email is actually sent). */
  const resetPassword = useCallback(
    async (email, newPassword) => {
      await wait(500);
      const account = findByEmail(email);
      if (!account) return { ok: false, error: 'No account found with that email address.' };
      updateUser(account.id, { password: newPassword });
      return { ok: true };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [users],
  );

  const changePassword = useCallback(
    (currentPassword, newPassword) => {
      if (!user) return { ok: false, error: 'Not signed in.' };
      if (user.password !== currentPassword) return { ok: false, error: 'Current password is incorrect.' };
      updateUser(user.id, { password: newPassword });
      return { ok: true };
    },
    [user, updateUser],
  );

  const updateProfile = useCallback(
    (values) => {
      if (!user) return { ok: false, error: 'Not signed in.' };
      const email = values.email.trim().toLowerCase();
      const clash = users.find((u) => u.id !== user.id && u.email.toLowerCase() === email);
      const empClash = employees.find((e) => e.id !== user.employeeId && e.email.toLowerCase() === email);
      if (clash || empClash) return { ok: false, error: 'That email is already used by another account.' };
      const next = { ...values, email };
      updateUser(user.id, next);
      if (user.employeeId) {
        updateEmployee(user.employeeId, {
          name: next.name,
          email: next.email,
          jobTitle: next.jobTitle,
          department: next.department,
        });
      }
      return { ok: true };
    },
    [user, users, employees, updateUser, updateEmployee],
  );

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      resetPassword,
      changePassword,
      updateProfile,
    }),
    [user, login, register, logout, resetPassword, changePassword, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
