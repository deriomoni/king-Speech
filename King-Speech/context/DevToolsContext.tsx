import React, { createContext, useContext, useEffect, useMemo, useState, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "@kingspeech_dev_open_testing_v1";
// Dev-only "skip level" mode. Separate key so it persists independently.
const DEV_SKIP_KEY = "@kingspeech_dev_skip_v1";

interface DevToolsContextValue {
  isOpenTestingEnabled: boolean;
  setOpenTestingEnabled: (v: boolean) => void;
  /** Dev-only: when on, level screens show a Skip button (max score + next). */
  isDevSkipEnabled: boolean;
  setDevSkipEnabled: (v: boolean) => void;
  isLoaded: boolean;
}

const DevToolsContext = createContext<DevToolsContextValue | null>(null);

export function DevToolsProvider({ children }: { children: ReactNode }) {
  const [isOpenTestingEnabled, setEnabled] = useState(false);
  const [isDevSkipEnabled, setSkip] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // The developer section is gone from Settings (Dec 2026, release prep), so
  // these switches can't be turned off any more: always start with both off
  // and clear any value saved by an older build (Open Testing would otherwise
  // silently stop progress from being saved).
  useEffect(() => {
    Promise.all([
      AsyncStorage.setItem(STORAGE_KEY, "0"),
      AsyncStorage.setItem(DEV_SKIP_KEY, "0"),
    ])
      .catch(() => {})
      .finally(() => setIsLoaded(true));
  }, []);

  const setOpenTestingEnabled = (v: boolean) => {
    setEnabled(v);
    AsyncStorage.setItem(STORAGE_KEY, v ? "1" : "0");
  };

  const setDevSkipEnabled = (v: boolean) => {
    setSkip(v);
    AsyncStorage.setItem(DEV_SKIP_KEY, v ? "1" : "0");
  };

  const value = useMemo(
    () => ({
      isOpenTestingEnabled,
      setOpenTestingEnabled,
      isDevSkipEnabled,
      setDevSkipEnabled,
      isLoaded,
    }),
    [isOpenTestingEnabled, isDevSkipEnabled, isLoaded]
  );

  return <DevToolsContext.Provider value={value}>{children}</DevToolsContext.Provider>;
}

export function useDevTools() {
  const ctx = useContext(DevToolsContext);
  if (!ctx) throw new Error("useDevTools must be used within DevToolsProvider");
  return ctx;
}
