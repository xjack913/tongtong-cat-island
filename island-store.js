// The island and mini-games use the same Web Lock and the same local save.
// Only v2 is writable. Never read a separate game, trial or preview as a fallback.
export const ISLAND_KEY = 'tong-cat-island-v2';
const LEGACY = 'tong-cat-island-v1';

export function islandStore(storage = () => localStorage) {
  let previous, legacy;
  function read() {
    previous = undefined;
    try {
      const db = storage();
      const raw = db.getItem(ISLAND_KEY);
      legacy = raw === null ? db.getItem(LEGACY) : null;
      const source = raw ?? legacy;
      const data = source === null ? {} : JSON.parse(source);
      if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
      previous = raw;
      return data;
    } catch { return null; }
  }

  function current() {
    try {
      return previous !== undefined && storage().getItem(ISLAND_KEY) === previous &&
        (previous !== null || storage().getItem(LEGACY) === legacy);
    } catch { return false; }
  }

  function write(data) {
    try {
      if (!current()) return false;
      const raw = JSON.stringify(data);
      if (raw !== previous) storage().setItem(ISLAND_KEY, raw);
      previous = raw;
      return true;
    } catch { return false; }
  }
  return {read, current, write};
}
