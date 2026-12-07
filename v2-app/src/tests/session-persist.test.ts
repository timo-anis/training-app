import { describe, it, expect } from 'vitest';
import { decodeSessionBlob, sessionBlobUsable, encodeSessionBlob } from '../lib/session-persist';
import { MAX_SESSION_MS } from '../lib/workout-day';

describe('decodeSessionBlob — localStorage blob parsing', () => {
  it('round-trips encode -> decode', () => {
    const raw = encodeSessionBlob(1000, 10, 'Friday', 2);
    expect(decodeSessionBlob(raw)).toEqual({ s: 1000, w: 10, d: 'Friday', i: 2 });
  });
  it('defaults a missing/invalid active-exercise index to 0', () => {
    expect(decodeSessionBlob(JSON.stringify({ s: 1, w: 1, d: 'Monday' }))).toEqual({ s: 1, w: 1, d: 'Monday', i: 0 });
    expect(decodeSessionBlob(JSON.stringify({ s: 1, w: 1, d: 'Monday', i: -3 }))).toEqual({ s: 1, w: 1, d: 'Monday', i: 0 });
  });
  it('returns null for null / empty / corrupt raw values', () => {
    expect(decodeSessionBlob(null)).toBeNull();
    expect(decodeSessionBlob('')).toBeNull();
    expect(decodeSessionBlob('not json')).toBeNull();
  });
  it('rejects a non-numeric start time or week', () => {
    expect(decodeSessionBlob(JSON.stringify({ s: 'x', w: 1, d: 'Monday' }))).toBeNull();
    expect(decodeSessionBlob(JSON.stringify({ s: 1, w: 'x', d: 'Monday' }))).toBeNull();
  });
  it('rejects an unrecognized day name', () => {
    expect(decodeSessionBlob(JSON.stringify({ s: 1, w: 1, d: 'Someday' }))).toBeNull();
    expect(decodeSessionBlob(JSON.stringify({ s: 1, w: 1, d: 7 }))).toBeNull();
  });
});

describe('sessionBlobUsable — forgotten-session window', () => {
  const blob = { s: 0, w: 1, d: 'Monday' as const, i: 0 };
  it('usable right after it was saved', () => {
    expect(sessionBlobUsable(blob, 1000)).toBe(true);
  });
  it('usable just under the MAX_SESSION_MS cutoff', () => {
    expect(sessionBlobUsable(blob, MAX_SESSION_MS - 1)).toBe(true);
  });
  it('stale once past the cutoff — e.g. an overnight-forgotten session', () => {
    expect(sessionBlobUsable(blob, MAX_SESSION_MS)).toBe(false);
    expect(sessionBlobUsable(blob, MAX_SESSION_MS + 60_000)).toBe(false);
  });
});
