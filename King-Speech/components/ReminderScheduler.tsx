// Keeps the local reminders (lib/notifications) in step with the player:
// re-plans them when the setting changes, when practice is logged and every
// time the app goes to the background. Renders nothing.
//
// Permission is asked once, after the player has finished sign-up — not on the
// very first screen.
import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSettings } from "@/context/SettingsContext";
import { useLang } from "@/context/LangContext";
import { useAuth } from "@/context/AuthContext";
import { useGame } from "@/context/GameContext";
import { isDailyClaimedToday } from "@/components/DailyRewards";
import { isKid } from "@/lib/audience";
import { notificationPermission, requestNotificationPermission, scheduleReminders } from "@/lib/notifications";

const ASKED_KEY = "@kingspeech_notif_asked_v1";

function isToday(t: number) {
  const a = new Date(t);
  const b = new Date();
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export default function ReminderScheduler() {
  const { settings, isLoaded } = useSettings();
  const { lang } = useLang();
  const { user } = useAuth();
  const { activityLog } = useGame();
  const ready = isLoaded && !!user?.profileCompleted;

  const latest = useRef({ settings, lang, activityLog, user });
  latest.current = { settings, lang, activityLog, user };

  const plan = useRef(async () => {
    const { settings: s, lang: l, activityLog: log, user: u } = latest.current;
    await scheduleReminders({
      enabled: s.notifications,
      time: s.notifyTime,
      customTime: s.notifyCustom,
      lang: l,
      practicedToday: log.some((e) => isToday(e.t)),
      rewardClaimedToday: await isDailyClaimedToday(),
      practiceTimes: log.map((e) => e.t),
      name: u?.name,
      kid: isKid(),
    });
  }).current;

  // First run after sign-up: ask once, then plan.
  useEffect(() => {
    if (!ready || !settings.notifications) return;
    (async () => {
      if ((await notificationPermission()) === "undetermined" && !(await AsyncStorage.getItem(ASKED_KEY))) {
        await AsyncStorage.setItem(ASKED_KEY, "1");
        await requestNotificationPermission();
      }
      await plan();
    })();
  }, [ready, settings.notifications]);

  useEffect(() => {
    if (ready) plan();
  }, [ready, settings.notifyTime, settings.notifyCustom, lang, activityLog.length]);

  useEffect(() => {
    if (!ready) return;
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "background") plan();
    });
    return () => sub.remove();
  }, [ready]);

  return null;
}
