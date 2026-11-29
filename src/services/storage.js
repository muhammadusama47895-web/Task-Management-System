/**
 * Thin, defensive wrapper around Web Storage.
 * All persistence in TaskFlow goes through here so it can later be swapped
 * for real API calls without touching UI components.
 */
export function readJSON(key, fallback = null, store = window.localStorage) {
  try {
    const raw = store.getItem(key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value, store = window.localStorage) {
  try {
    store.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn(`[storage] Could not save "${key}"`, err);
    return false;
  }
}

export function removeKey(key, store = window.localStorage) {
  try {
    store.removeItem(key);
  } catch {
    /* ignore */
  }
}
