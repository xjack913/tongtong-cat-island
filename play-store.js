// Both pages share this one local slot. Never migrate or fall back to another island.
export const PLAY_KEY = 'tong-mini-island-v1';
let previous;
export function readPlay() {
  previous = undefined;
  try {
    const raw = localStorage.getItem(PLAY_KEY);
    const data = raw === null ? {} : JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    previous = raw;
    return data;
  } catch { return null; }
}

export function writePlay(data) {
  try {
    // Also protect against stale tabs on browsers without Web Locks.
    if (previous === undefined || localStorage.getItem(PLAY_KEY) !== previous) return false;
    const raw = JSON.stringify(data);
    localStorage.setItem(PLAY_KEY, raw);
    previous = raw;
    return true;
  } catch { return false; }
}
