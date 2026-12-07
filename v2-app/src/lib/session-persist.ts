/**
 * session-persist.ts — localStorage codec for the running WORKOUT SESSION
 * (start time + pinned day + active exercise), so it survives a tab-kill /
 * OS-discarded background tab the same way lib/rest-persist.ts already does
 * for the rest countdown.
 *
 * Before this: uiState.workoutStartTime/workoutWeek/workoutDay/activeExerciseIndex
 * lived ONLY in the in-memory Svelte store. Leaving the Chrome tab (or the
 * installed app) and coming back after the browser silently reloaded the page
 * — common under memory pressure, or after a while backgrounded on mobile —
 * reset all of it. Re-opening Workout Mode then started a BRAND NEW session
 * clock at 0, even though the rest timer (lib/rest-persist.ts) and the
 * completed sets (cloud-synced appState) were still correct. The elapsed
 * "how long I've been training" time was the only thing silently lost.
 *
 * Blob shape: { s: workoutStartTime(ms), w: week, d: day, i: activeExerciseIndex }
 */
import type { DayOfWeek } from '../types/workout';
import { MAX_SESSION_MS } from './workout-day';

/** localStorage key of the persisted workout session. */
export const SESSION_PERSIST_KEY = 'timo_training_v4_workout_session';

const VALID_DAYS: ReadonlySet<string> = new Set([
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
]);

export interface SessionBlob {
  s: number;
  w: number;
  d: DayOfWeek;
  i: number;
}

/** Parse a raw localStorage value. Returns null for missing/corrupt blobs. */
export function decodeSessionBlob(raw: string | null): SessionBlob | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as { s?: unknown; w?: unknown; d?: unknown; i?: unknown };
    if (typeof o?.s !== 'number' || !Number.isFinite(o.s)) return null;
    if (typeof o?.w !== 'number' || !Number.isFinite(o.w)) return null;
    if (typeof o?.d !== 'string' || !VALID_DAYS.has(o.d)) return null;
    const i = typeof o?.i === 'number' && Number.isFinite(o.i) && o.i >= 0 ? Math.floor(o.i) : 0;
    return { s: o.s, w: o.w, d: o.d as DayOfWeek, i };
  } catch {
    return null;
  }
}

/**
 * A restored blob is usable only while the session isn't "forgotten" — same
 * MAX_SESSION_MS rule the live session uses (lib/workout-day.ts isSessionStale).
 */
export function sessionBlobUsable(blob: SessionBlob, now: number): boolean {
  return now - blob.s < MAX_SESSION_MS;
}

/** Serialize for localStorage. */
export function encodeSessionBlob(s: number, w: number, d: DayOfWeek, i: number): string {
  return JSON.stringify({ s, w, d, i });
}

/** Drop the persisted session (ended / stale) so it can't be restored again. */
export function clearPersistedSession(): void {
  try { localStorage.removeItem(SESSION_PERSIST_KEY); } catch { /* ignore */ }
}
