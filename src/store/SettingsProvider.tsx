import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export interface Settings {
  /** Phone notifications for event reminders. */
  remindersEnabled: boolean;
  /** Reminder new events start with, in minutes (0 = none). */
  defaultReminder: number;
  /** ChronoAI reads event previews and questions aloud. */
  speakPreviews: boolean;
}

const DEFAULTS: Settings = { remindersEnabled: true, defaultReminder: 30, speakPreviews: true };
const KEY = 'chronoai:settings:v1';

interface SettingsContextValue extends Settings {
  update: (changes: Partial<Settings>) => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

/** Small app preferences, saved on the phone. */
export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setSettings({ ...DEFAULTS, ...JSON.parse(raw) }))
      .catch(() => {});
  }, []);

  const update = useCallback((changes: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...changes };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({ ...settings, update }), [settings, update]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside <SettingsProvider>');
  return ctx;
}

/** "Done" ticks on the Reminders screen, kept per event occurrence. */
const DONE_KEY = 'chronoai:reminders:done:v1';
export async function loadDone(): Promise<Record<string, string>> {
  try {
    return JSON.parse((await AsyncStorage.getItem(DONE_KEY)) ?? '{}');
  } catch {
    return {};
  }
}
export function saveDone(done: Record<string, string>) {
  AsyncStorage.setItem(DONE_KEY, JSON.stringify(done)).catch(() => {});
}
