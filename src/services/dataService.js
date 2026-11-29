import { buildDemoData } from '../data/demoData.js';
import { STORAGE_KEYS } from '../utils/constants.js';
import { readJSON, writeJSON } from './storage.js';

const COLLECTIONS = ['users', 'employees', 'projects', 'tasks', 'activities', 'notifications'];

/**
 * Central data initialisation.
 * Seeds LocalStorage only when it has never been initialised, so user changes
 * survive refreshes. Missing collections (e.g. cleared manually) are re-seeded
 * individually without duplicating existing records.
 */
export function initializeData() {
  const alreadyInitialised = readJSON(STORAGE_KEYS.initialized, false);
  const demo = buildDemoData();

  COLLECTIONS.forEach((name) => {
    const existing = readJSON(STORAGE_KEYS[name], null);
    if (!alreadyInitialised || !Array.isArray(existing)) {
      writeJSON(STORAGE_KEYS[name], demo[name]);
    }
  });

  if (!readJSON(STORAGE_KEYS.settings, null)) writeJSON(STORAGE_KEYS.settings, {});
  writeJSON(STORAGE_KEYS.initialized, true);
}

/** Load every collection from storage. */
export function loadAll() {
  return COLLECTIONS.reduce((acc, name) => {
    acc[name] = readJSON(STORAGE_KEYS[name], []);
    return acc;
  }, {});
}

export function saveCollection(name, value) {
  writeJSON(STORAGE_KEYS[name], value);
}

/**
 * Restore the original demo data. Keeps users who registered themselves
 * so they can still log in, but resets all workspace content.
 */
export function resetDemoData() {
  const demo = buildDemoData();
  const currentUsers = readJSON(STORAGE_KEYS.users, []);
  const demoEmails = new Set(demo.users.map((u) => u.email));
  const registered = currentUsers.filter((u) => !demoEmails.has(u.email));

  // Re-create employee records for registered users so their accounts stay linked.
  const extraEmployees = registered
    .filter((u) => u.role === 'employee' && u.employeeId)
    .map((u) => ({
      id: u.employeeId,
      name: u.name,
      email: u.email,
      department: u.department || 'Engineering',
      jobTitle: u.jobTitle || 'Team Member',
      status: 'Active',
      avatarColor: u.avatarColor,
      phone: '',
      joinedAt: (u.createdAt || new Date().toISOString()).slice(0, 10),
    }));

  const data = {
    ...demo,
    users: [...demo.users, ...registered],
    employees: [...demo.employees, ...extraEmployees],
  };
  COLLECTIONS.forEach((name) => writeJSON(STORAGE_KEYS[name], data[name]));
  writeJSON(STORAGE_KEYS.initialized, true);
  return data;
}
