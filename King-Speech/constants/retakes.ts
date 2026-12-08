/**
 * Path levels (reading, interview, tongue twisters, Show Time level …): a take
 * can be re-recorded at most twice; after that the button is hidden. The
 * standalone Show Time mode is not limited.
 */
export const MAX_RETAKES = 2;

// Show Time path level: «Ещё раз» goes back to the stage screen, so the count
// lives here (per level, in memory). The stage resets it when the level is
// entered fresh (no `retake` param).
const showtimeRetakes = new Map<string, number>();
export const showtimeRetakesUsed = (levelId: string) => showtimeRetakes.get(levelId) ?? 0;
export const addShowtimeRetake = (levelId: string) => showtimeRetakes.set(levelId, showtimeRetakesUsed(levelId) + 1);
export const resetShowtimeRetakes = (levelId: string) => showtimeRetakes.delete(levelId);
