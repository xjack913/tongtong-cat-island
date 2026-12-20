import assert from 'node:assert/strict';
import test from 'node:test';
import { ADOPT_MS, waitText, sanitizePending, adoptionPrice, arrived, canAdopt, newStarter } from '../adopt-20h.js';
import * as previous from '../adopt.js';
import { ISLANDS, UNLOCK, islandOpen, newlyOpened } from '../logic.js';
import { ISLAND_IDS, award, ownedCats, sanitizeProfile, seenCount } from '../profile.js';

const ids = (n) => Array.from({ length: n }, (_, i) => i);

test('十六座可玩島嶼依序開放，施工區不要求貓數或發開放通知', () => {
  const steps = {
    0: ['adopt', 'park1'], 3: ['home', 'learn', 'low'], 4: ['shop', 'diary'],
    5: ['combo'], 6: ['go'], 7: ['mid'], 8: ['stage'], 9: ['boxes'], 10: ['park2'],
    11: ['high'], 12: ['rank'], 14: ['track'],
  };
  assert.deepEqual(Object.keys(UNLOCK).sort(), Object.values(steps).flat().sort());
  assert.deepEqual(Object.keys(UNLOCK).sort(), [...ISLAND_IDS].sort());
  assert.deepEqual(ISLANDS.filter((i) => i.construction).map((i) => i.id), ['exam']);
  for (let count = 0; count <= 100; count++) {
    assert.equal(islandOpen('exam', count), false);
    assert.deepEqual(newlyOpened(count - 1, count).sort(), [...(steps[count] ?? [])].sort());
    for (const [need, names] of Object.entries(steps)) {
      for (const name of names) assert.equal(islandOpen(name, count), count >= Number(need));
    }
  }
});

test('保留舊考試島足跡與徽章，考試島不能替代其他島，也不再是必要條件', () => {
  const p = sanitizeProfile({ seen: { islands: ['exam', ...ISLAND_IDS.slice(1)] } }, 100);
  assert.ok(p.seen.islands.includes('exam'));
  assert.equal(seenCount(p, 'islands'), 15);
  award(p, '2026-12-19');
  assert.equal(p.earned.islands, undefined);
  p.remote.seen.islands = ['exam', ISLAND_IDS[0]];
  award(p, '2026-12-19');
  assert.equal(p.earned.islands, '2026-12-19');
  const old = sanitizeProfile({ earned: { islands: '2026-10-31' } }, 100);
  award(old, '2026-12-19');
  assert.equal(old.earned.islands, '2026-10-31');
});

test('首批免費，之後依本機與已同步的不重複貓數報價，餘額恰好可領養', () => {
  assert.equal(newStarter(100).cats.length, 3);
  for (let n = 0; n < 100; n++) {
    const p = sanitizeProfile({ adopted: ids(n).slice(0, 4), remote: { adopted: ids(n).slice(2) } }, 100);
    const owned = ownedCats(p);
    assert.equal(owned.length, n);
    const price = n < 3 ? 0 : n < 5 ? 10 : n < 10 ? 25 : 50;
    assert.equal(adoptionPrice(n), price);
    if (price) assert.equal(canAdopt({ owned, coins: price - 1 }).reason, 'coins');
    assert.deepEqual(canAdopt({ owned, coins: price }), { ok: true, price });
  }
  assert.equal(canAdopt({ owned: ids(100), coins: 999 }).reason, 'full');
});

test('新舊訂單都從付款起算 20 小時，等待時不重複收費', () => {
  const pending = { cat: 42, at: 1700000000000 };
  const before = { ...pending };
  assert.equal(ADOPT_MS, 72000000);
  assert.equal(waitText(pending, pending.at), '20 小時');
  assert.equal(waitText(pending, pending.at + 71999999), '1 分');
  const restored = sanitizePending(JSON.parse(JSON.stringify(pending)), 100);
  assert.deepEqual(restored, before);
  assert.equal(arrived(restored, pending.at + 21 * 3600000), true);
  assert.equal(canAdopt({ owned: ids(4), coins: 100, pending }).reason, 'pending');
  assert.equal(arrived(pending, pending.at + ADOPT_MS - 1), false);
  assert.equal(arrived(pending, pending.at + ADOPT_MS), true);
  assert.deepEqual(pending, before);
});

test('舊首頁仍能讀取舊報價，付款檢查與實際扣款一致', () => {
  assert.equal(previous.ADOPT_PRICE, 50);
  assert.equal(previous.canAdopt({ owned: ids(3), coins: 10 }).ok, false);
  assert.equal(previous.canAdopt({ owned: ids(3), coins: 50 }).ok, true);
  assert.deepEqual(canAdopt({ owned: ids(3), coins: 10 }), { ok: true, price: 10 });
  const pending = previous.sanitizePending({ cat: 6, at: 1000 }, 100);
  assert.equal(arrived(pending, 1000 + 20 * 3600000), true);
});
