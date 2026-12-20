// 舊 iPad 分頁仍會從 adopt.js 讀固定 50 枚的規則。新版只共用抽貓和存檔格式。
import { STARTER_COUNT, ISLAND_MAX } from './adopt.js';
export { STARTER_COUNT, ISLAND_MAX, OFFER_COUNT, newStarter, rerollStarter, sanitizeStarter, dailyOffer, sanitizePending } from './adopt.js';

// 以島上已領養的總數計價。第一批免費，已經在路上的貓不重新收費。
export function adoptionPrice(ownedCount) {
  if (ownedCount < STARTER_COUNT) return 0;
  if (ownedCount < 5) return 10;
  return ownedCount < 10 ? 25 : 50;
}
export const ADOPT_HOURS = 20;
export const ADOPT_MS = ADOPT_HOURS * 60 * 60 * 1000;

export function arriveAt(pending) {
  return pending.at + ADOPT_MS;
}

export function arrived(pending, now) {
  return !!pending && now >= arriveAt(pending);
}

// 還要多久：「19 小時 5 分」「12 分」「1 分」
export function waitText(pending, now) {
  const left = Math.max(0, arriveAt(pending) - now);
  const minutes = Math.max(1, Math.ceil(left / 60000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m} 分`;
  return m ? `${h} 小時 ${m} 分` : `${h} 小時`;
}

// 現在能不能領養：reason 是 'pending'（還在帶貓）、'full'（滿 100 隻了）、'coins'（金幣不夠）
export function canAdopt({ owned, pending, coins }) {
  if (pending) return { ok: false, reason: 'pending' };
  if (owned.length >= ISLAND_MAX) return { ok: false, reason: 'full' };
  const price = adoptionPrice(owned.length);
  if (coins < price) return { ok: false, reason: 'coins', price };
  return { ok: true, price };
}
