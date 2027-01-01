import {sanitizeRecords} from './logic.js';
import {ownedCats, sanitizeProfile} from './profile.js';
import {sanitizeHomework} from './math.js?v=shared1';
import {sanitizeNews} from './talk.js';

// Keep the original raw save separate from the normalized view used for gameplay.
// The mini-games never own identity, cloud state, other devices or the 3D world.
export function gameSession(source, count, now) {
  if (!source) return null;
  if (Object.keys(source).length && source.adoptV !== 1) return null;
  const profile = sanitizeProfile(source.profile, count);
  const owned = ownedCats(profile);
  if (owned.length && owned.length < 3) return null;
  const records = sanitizeRecords(source.records, count);
  const priorScores = records.length;
  const progress = {
    profile, records, starter: source.starter, sound: source.sound,
    sleepAt: Number.isFinite(source.sleepAt) && source.sleepAt > 0 ? source.sleepAt : 0,
    news: sanitizeNews(source.news),
    hw: sanitizeHomework(source.hw, now, count),
  };
  if (source.hw?.batch && !progress.hw.batch) return null;
  const initial = JSON.parse(JSON.stringify(progress));
  const different = (a,b) => JSON.stringify(a) !== JSON.stringify(b);

  function snapshot() {
    const data = {...source};
    // A new save with an unconfirmed starter can also be resumed in 3D.
    if (!Object.keys(source).length) data.adoptV = 1;
    for (const key of ['sleepAt','news','starter','storySeen','bridgeSeen','introduced']) {
      if (different(initial[key], progress[key])) data[key] = progress[key];
    }
    if (different(initial.hw,progress.hw)) {
      const {at, ...hw} = progress.hw;
      data.hw = {...source.hw, ...hw};
    }
    // A past record can belong to a different card. Only append new ranked jumps.
    if (records.length > priorScores) {
      data.records = [...(Array.isArray(source.records) ? source.records : []), ...records.slice(priorScores)];
    }
    const next = {...(source.profile ?? initial.profile)};
    for (const key of ['asked','firstDay','lastDay','adopted','bestCm','counts','tops','earned']) {
      if (!different(initial.profile[key],profile[key])) continue;
      if (key === 'counts' || key === 'earned') {
        next[key] = {...next[key]};
        for (const [k,v] of Object.entries(profile[key])) {
          if (initial.profile[key][k] !== v) next[key][k] = v;
        }
      } else if (key === 'tops') {
        next.tops = {...next.tops, cat:{...next.tops?.cat, low:profile.tops.cat.low}};
      } else next[key] = profile[key];
    }
    if (Object.keys(next).length) data.profile = next;
    return data;
  }
  return {progress, snapshot};
}
