import { Platform } from "react-native";

/** Best-effort removal of a saved take's audio file (native file:// only). */
export async function deleteRecordingFile(uri: string): Promise<void> {
  if (Platform.OS === "web") {
    if (uri?.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(uri);
      } catch {}
    }
    return;
  }
  if (!uri || !uri.startsWith("file:")) return;
  try {
    const FileSystem = require("expo-file-system/legacy");
    await FileSystem.deleteAsync(uri, { idempotent: true });
  } catch (e) {
    console.warn("[recordings] could not delete file", e);
  }
}

/**
 * iOS moves the app's data container (new UUID in the path) on every app
 * update / TestFlight build, so an absolute `file://…/Documents/…` saved last
 * week points nowhere today. Re-anchor saved paths onto the current
 * document / cache directory before playing them.
 */
export function resolveRecordingUri(uri: string): string {
  if (Platform.OS === "web" || !uri || !uri.startsWith("file:")) return uri;
  try {
    const FileSystem = require("expo-file-system/legacy");
    const anchors: [string, string | null][] = [
      ["/Documents/", FileSystem.documentDirectory],
      ["/Library/Caches/", FileSystem.cacheDirectory],
      ["/cache/", FileSystem.cacheDirectory],
      ["/files/", FileSystem.documentDirectory],
    ];
    for (const [marker, base] of anchors) {
      const i = uri.indexOf(marker);
      if (i >= 0 && base) return `${base}${uri.slice(i + marker.length)}`;
    }
  } catch {}
  return uri;
}

/**
 * Copy a fresh take out of the OS cache (which iOS may purge) into the app's
 * documents, `<documents>/<folder>/`. Returns the durable uri (or the original
 * one on web / on failure).
 */
export async function persistRecording(uri: string, folder: string): Promise<string> {
  if (Platform.OS === "web" || !uri || !uri.startsWith("file:")) return uri;
  try {
    const FileSystem = require("expo-file-system/legacy");
    const dir = `${FileSystem.documentDirectory}${folder}/`;
    if (uri.startsWith(dir)) return uri;
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true }).catch(() => {});
    const ext = (uri.split("?")[0].split(".").pop() || "m4a").slice(0, 5);
    const dest = `${dir}take_${Date.now()}.${ext}`;
    await FileSystem.copyAsync({ from: uri, to: dest });
    return dest;
  } catch (e) {
    console.warn("[recordings] persist failed", e);
    return uri;
  }
}
