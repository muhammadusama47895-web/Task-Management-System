import { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useAuth } from './AuthContext.jsx';
import { useToast } from './ToastContext.jsx';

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

/**
 * Per-user preferences, stored on the user's account in MongoDB (PATCH /api/auth/me),
 * so they follow the user across browsers. Notification toggles are also enforced by the server.
 */
export function SettingsProvider({ children }) {
  const { user, saveSettings } = useAuth();
  const toast = useToast();
  const onError = useCallback((err) => toast.error('Could not save preferences', err.message), [toast]);

  const settings = useMemo(() => merge(user?.settings), [user?.settings]);

  const updateSettings = useCallback(
    (section, values) => {
      if (!user) return;
      saveSettings({ [section]: values }).catch(onError);
    },
    [user, saveSettings, onError],
  );

  const resetSettings = useCallback(() => {
    if (!user) return;
    saveSettings({ reset: true }).catch(onError);
  }, [user, saveSettings, onError]);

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
