import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { setHapticsEnabled } from "@/lib/haptics";
import { setSfxMuted } from "@/lib/sfx";
import type { NotifyTime } from "@/lib/notifications";

/**
 * Player preferences from the Settings tab, persisted in AsyncStorage.
 * Side effects are applied globally: vibration gates lib/haptics, sound
 * effects gate lib/sfx. Reminders are scheduled by components/ReminderScheduler.
 */
export interface AppSettings {
  soundEffects: boolean;
  vibration: boolean;
  /** Local reminders to practise / take the daily reward. */
  notifications: boolean;
  notifyTime: NotifyTime;
  /** "HH:MM" used when notifyTime is «custom» */
  notifyCustom: string;
  /** Royal / Emperor only: skip the quote corridors before levels. */
  hideCorridors: boolean;
}

const STORAGE_KEY = "@kingspeech_settings_v1";
const DEFAULTS: AppSettings = {
  soundEffects: true,
  vibration: true,
  notifications: true,
  notifyTime: "evening",
  notifyCustom: "20:00",
  hideCorridors: false,
};

function apply(s: AppSettings) {
  setHapticsEnabled(s.vibration);
  setSfxMuted(!s.soundEffects);
}

interface SettingsContextValue {
  settings: AppSettings;
  setSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  isLoaded: boolean;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULTS);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const stored = JSON.parse(raw) as Partial<AppSettings> & { pushNotifications?: boolean };
        const parsed: AppSettings = { ...DEFAULTS, ...stored };
        // Older builds had a «Push-уведомления» switch: keep the player's choice.
        if (stored.notifications === undefined && stored.pushNotifications === false) parsed.notifications = false;
        delete (parsed as { pushNotifications?: boolean }).pushNotifications;
        delete (parsed as { dailyReminder?: boolean }).dailyReminder;
        apply(parsed);
        setSettings(parsed);
      })
      .catch(() => {})
      .finally(() => setIsLoaded(true));
  }, []);

  const setSetting = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: value };
      apply(next);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, setSetting, isLoaded }), [settings, setSetting, isLoaded]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
