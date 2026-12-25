/**
 * Account deletion, on the phone: every recording the player made lives only
 * here (reading library, Show Time takes, the diary, the first reading take),
 * so deleting the account must erase the audio files themselves, not just the
 * lists that point at them. Best-effort: a file that won't go is skipped.
 */
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DIARY_KEY } from "@/lib/diaryStorage";

const AUDIO_EXT = /\.(m4a|aac|caf|wav|mp4|webm|3gp|ogg)$/i;
/** Folders in Documents that hold only the player's takes. */
const TAKE_DIRS = ["showtime", "reading", "diary", "recordings"];
const KEYS = [DIARY_KEY, "@kingspeech_first_reading_take_v1"];

async function wipeAudioIn(FileSystem: any, dir: string, depth: number): Promise<void> {
  let names: string[] = [];
  try {
    names = await FileSystem.readDirectoryAsync(dir);
  } catch {
    return;
  }
  for (const name of names) {
    // app files, not takes: downloaded/OTA assets (bundled sounds live there)
    if (name.startsWith(".") || name.startsWith("ExponentAsset")) continue;
    const path = `${dir}${name}`;
    try {
      const info = await FileSystem.getInfoAsync(path);
      if (info.isDirectory) {
        if (depth > 0) await wipeAudioIn(FileSystem, `${path}/`, depth - 1);
      } else if (AUDIO_EXT.test(name)) {
        await FileSystem.deleteAsync(path, { idempotent: true });
      }
    } catch {}
  }
}

export async function wipeLocalRecordings(): Promise<void> {
  await AsyncStorage.multiRemove(KEYS).catch(() => {});
  if (Platform.OS === "web") return;
  try {
    const FileSystem = require("expo-file-system/legacy");
    const docs: string | null = FileSystem.documentDirectory;
    const cache: string | null = FileSystem.cacheDirectory;
    if (docs) {
      for (const d of TAKE_DIRS) await FileSystem.deleteAsync(`${docs}${d}/`, { idempotent: true }).catch(() => {});
      await wipeAudioIn(FileSystem, docs, 0);
    }
    // fresh takes the recorder left in the cache
    if (cache) await wipeAudioIn(FileSystem, cache, 2);
  } catch (e) {
    console.warn("[wipe] local recordings:", e);
  }
}
