import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { readJSON, writeJSON } from '../services/storage.js';
import { STORAGE_KEYS } from '../utils/constants.js';

export const DEFAULT_SETTINGS = {
  notifications: {
    taskAssigned: true,
    taskCompleted: true,
    deadlineReminders: true,
    projectUpdates: true,
  },
  appearance: {
    compactMode: false,
    reduceMotion: false,
    sidebarCollapsed: false,
  },
  preferences: {
    defaultTaskView: 'table', // table | cards
    defaultProjectView: 'grid', // grid | table
    itemsPerPage: 8,
  },
};

const SettingsContext = createContext(null);

function merge(saved) {
  return {
    notifications: { ...DEFAULT_SETTINGS.notifications, ...saved?.notifications },
    appearance: { ...DEFAULT_SETTINGS.appearance, ...saved?.appearance },
    preferences: { ...DEFAULT_SETTINGS.preferences, ...saved?.preferences },
  };
}

/** Per-user preferences, persisted in LocalStorage under the user id. */
export function SettingsProvider({ children }) {
  const { user } = useAuth();
  const [all, setAll] = useState(() => readJSON(STORAGE_KEYS.settings, {}));

  const settings = useMemo(() => merge(user ? all[user.id] : null), [all, user]);

  const updateSettings = useCallback(
    (section, values) => {
      if (!user) return;
      setAll((prev) => {
        const current = merge(prev[user.id]);
        const next = { ...prev, [user.id]: { ...current, [section]: { ...current[section], ...values } } };
        writeJSON(STORAGE_KEYS.settings, next);
        return next;
      });
    },
    [user],
  );

  const resetSettings = useCallback(() => {
    if (!user) return;
    setAll((prev) => {
      const next = { ...prev };
      delete next[user.id];
      writeJSON(STORAGE_KEYS.settings, next);
      return next;
    });
  }, [user]);

  // Apply appearance settings globally.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('compact', settings.appearance.compactMode);
    root.classList.toggle('reduce-motion', settings.appearance.reduceMotion);
  }, [settings.appearance.compactMode, settings.appearance.reduceMotion]);

  const value = useMemo(() => ({ settings, updateSettings, resetSettings }), [settings, updateSettings, resetSettings]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>');
  return ctx;
}
