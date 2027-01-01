import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { readMatch } from '../go-match.js';
import { LEVEL_KEYS, topRecord } from '../logic.js';
import { jumpGrade, jumpReward, jumpTop, noteJumpTop } from '../profile.js';
import { applyRemote, award, ownedCats, mergeOwn, normalizeCode, ownData, sanitizeDeviceData, sanitizeProfile } from '../profile.js';

import {ISLAND_KEY, islandStore} from '../island-store.js';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const oldKey = 'tong-cat-island-v1';
const newKey = 'tong-cat-island-v2';
const oldCode = 'K7MP3XQ2';
const nextCode = 'H8TR6NZ5';
const round = { id: 'save-test-round', cat: 0, moves: [0, 2] };
const today = '2026-12-01';
const cloudOK = { status: 200, body: { others: sanitizeDeviceData({ adopted: [0] }, 8) } };
const targetOK = { status: 200, body: { ...cloudOK.body, mine: sanitizeDeviceData(null, 8) } };

function section(first, next) {
  const start = app.indexOf(first);
  const end = app.indexOf(next, start);
  assert.ok(start >= 0 && end > start);
  return app.slice(start, end);
}

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

function harness({ preview = false, code = oldCode, replies = [] } = {}) {
  const legacy = {
    profile: { adopted: [0], counts: { coinsIn: 15, powerOut: 5 }, cloud: { code, deviceId: webcrypto.randomUUID() } },
    goMatch: round,
  };
  const data = new Map([[oldKey, JSON.stringify(legacy)]]);
  const profile = sanitizeProfile(legacy.profile, 8);
  award(profile, today);
  const calls = [];
  const reloads = [];
  const elements = new Map();
  const panel = (id) => {
    if (!elements.has(id)) elements.set(id, { hidden: true });
    return elements.get(id);
  };
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  const go = runInNewContext([
    section('const LOCAL_HOST', 'const RING'),
    section('function readStore()', '// 音效全部'),
    section('  function save(chess', '  save();'),
    section('  let cloudState', "  $('cloud-get').addEventListener"),
    '({ readStore, writeStore, save, syncNow, linkCloud, restoreCard, closeRestore, getMatch: () => match })',
  ].join('\n'), {
    location: { reload: () => reloads.push(JSON.parse(data.get(newKey))), hostname: preview ? 'localhost' : 'tong.xjack.tw', search: preview ? '?go-preview=8' : '', pathname: '/index.html' },
    URLSearchParams, UNLOCK: {}, ISLAND_KEY,
    islandStore: () => islandStore(() => storage),
    localStorage: storage,
    profile,
    match: readMatch(round, 8), parkedMatches: {},
    records: [], raceBoard: null, sound: { on: false, play() {} }, diaries: [], storySeen: true,
    homework: { at: 1200, progress: 3400, pile: 2, queue: [2, 4] }, newsLog: [], atHome: false, sleepAt: 0, bridgeSeen: true,
    stored: {}, starter: null, pending: null, offer: null, introduced: [],
    profileEditing: false, cardAction: null, cats: Array(8),
    crypto: webcrypto, TextEncoder, readMatch, applyRemote, award, mergeOwn, normalizeCode, ownData, sanitizeDeviceData, sanitizeProfile,
    CLOUD_API: 'https://mock.invalid', SYNC_DELAY: 20000,
    $: panel, zhuyin: (value) => value, dayKey: () => today, owned: () => ownedCats(profile),
    setTimeout() {}, clearTimeout() {}, applyName() {}, renderWallet() {}, announceBadges() {},
    renderProfile() {}, renderLearn() {}, closeCards() {}, needMap() {}, updateNav() {},
    syncOwnerButtons() {}, showToast() {}, who() {}, scene: { setOpen() {} },
    fetch: async (url, { body }) => {
      const reply = replies[calls.length];
      calls.push({ path: new URL(url).pathname, ...JSON.parse(body) });
      assert.ok(reply, 'unexpected cloud request');
      const { status, body: response } = await (typeof reply === 'function' ? reply() : reply);
      return { status, json: async () => response };
    },
  });
  go.readStore();
  return { go, data, calls, panel, profile, reloads, local: () => JSON.parse(data.get(newKey)), legacy };
}

test('the new save migrates the original card and match, then ignores old tabs writing the legacy key', () => {
  const { go, data, legacy } = harness();
  assert.equal(JSON.stringify(go.readStore()), JSON.stringify(legacy));
  assert.equal(go.save(), true);
  const migrated = go.readStore();
  assert.equal(migrated.profile.cloud.deviceId, legacy.profile.cloud.deviceId);
  assert.equal(JSON.stringify(migrated.goMatch), JSON.stringify(round));
  data.set(oldKey, JSON.stringify({ profile: { counts: {} } }));
  assert.deepEqual(go.readStore(), migrated);
  assert.equal(go.readStore().profile.counts.coinsIn, 15);
});

test('作業存檔保留單元和寫到一半的進度，不把分頁計時寫成舊版的日期', () => {
  const { go, local } = harness();
  assert.equal(go.save(), true);
  assert.deepEqual(local().hw, { progress: 3400, pile: 2, queue: [2, 4] });
});

test('the public preview does not read or write the real save', () => {
  const { go, data, legacy } = harness({ preview: true });
  assert.equal(go.readStore().profile.adopted.length, 8);
  assert.equal(go.readStore().profile.cloud, undefined);
  go.writeStore({ preview: 'saved' });
  assert.equal(go.readStore().preview, 'saved');
  assert.deepEqual(JSON.parse(data.get(oldKey)), legacy);
  assert.equal(data.has(newKey), false);
});

for (const reply of [{ status: 503, body: {} }, { status: 404, body: {} }, { status: 200, body: {} }]) {
  test(`an unconfirmed original-card sync keeps local progress (HTTP ${reply.status})`, async () => {
    const { go, local, calls, panel } = harness({ replies: [cloudOK, reply] });
    go.save();
    await go.restoreCard(nextCode);
    assert.equal(local().profile.cloud.code, oldCode);
    assert.deepEqual(local().goMatch, round);
    assert.equal(local().profile.counts.coinsIn, 15);
    assert.equal(local().profile.counts.powerOut, 5);
    assert.equal(calls.length, 2);
    assert.match(panel('cloud-error').textContent, /還沒存好/);
  });
}

test('switching waits for the in-flight sync and sends the latest original-card progress before changing cards', async () => {
  const first = deferred();
  const flush = deferred();
  const flushing = deferred();
  const { go, local, calls } = harness({ replies: [
    first.promise,
    cloudOK,
    () => { flushing.resolve(); return flush.promise; },
    targetOK,
    cloudOK,
  ] });
  go.save();
  const background = go.syncNow();
  const switching = go.restoreCard(nextCode);
  assert.equal(calls.length, 2);
  first.resolve(cloudOK);
  await background;
  await flushing.promise;
  assert.equal(local().profile.cloud.code, oldCode);
  assert.equal(calls[2].code, oldCode);
  assert.equal(calls[2].data.counts.coinsIn, 15);
  assert.equal(calls[2].data.counts.powerOut, 5);
  flush.resolve(cloudOK);
  await switching;
  assert.equal(local().profile.cloud.code, nextCode);
  assert.equal(local().profile.counts.coinsIn, 0);
  assert.equal(local().goMatch, null);
  assert.equal(Object.keys(local().goParked).length, 1);
  assert.equal(JSON.stringify(local().goParked).includes(oldCode), false);
  assert.equal(calls[3].code, nextCode);
  assert.deepEqual(calls[3].data, {});
});

test('switching back resumes the original game without carrying the other wallet across', async () => {
  const oldCard = { status: 200, body: { ...cloudOK.body, mine: sanitizeDeviceData({
    adopted: [0], counts: { coinsIn: 15, powerOut: 5 },
  }, 8) } };
  const { go, local, calls, legacy } = harness({ replies: [
    cloudOK, cloudOK, targetOK, cloudOK,
    cloudOK, cloudOK, oldCard, cloudOK,
  ] });
  await go.restoreCard(nextCode);
  // The normal post-switch write can still be completing when a second switch starts.
  await go.restoreCard(oldCode);
  assert.equal(local().profile.cloud.code, oldCode);
  assert.equal(local().profile.counts.coinsIn, 15);
  assert.equal(local().profile.remote.counts.coinsIn, 0);
  assert.equal(calls[5].data.counts.coinsIn, 0);
  assert.deepEqual(new Set(calls.map((call) => call.deviceId)), new Set([legacy.profile.cloud.deviceId]));
  assert.deepEqual(local().goMatch, round);
  assert.deepEqual(local().goParked, {});
});

test('a successful but stale cloud write is followed by a write with the changed balance', async () => {
  const { go, local, profile, calls } = harness({ replies: [
    cloudOK,
    () => {
      profile.counts.coinsIn += 15;
      go.save();
      return cloudOK;
    },
    cloudOK,
    targetOK,
    cloudOK,
  ] });
  await go.restoreCard(nextCode);
  assert.equal(calls[1].data.counts.coinsIn, 15);
  assert.equal(calls[2].code, oldCode);
  assert.equal(calls[2].data.counts.coinsIn, 30);
  assert.equal(local().profile.cloud.code, nextCode);
});

test('a late lookup after cancellation cannot switch the card', async () => {
  const lookup = deferred();
  const { go, local, calls, panel } = harness({ replies: [lookup.promise] });
  go.save();
  const switching = go.restoreCard(nextCode);
  go.closeRestore();
  lookup.resolve(cloudOK);
  await switching;
  assert.equal(local().profile.cloud.code, oldCode);
  assert.deepEqual(local().goMatch, round);
  assert.equal(panel('cloud-find').disabled, false);
  assert.equal(calls.length, 1);
});

test('a storage failure while committing a switch leaves the original card and active game intact', async () => {
  const { go, data, local, calls, panel } = harness({ replies: [cloudOK, cloudOK, targetOK] });
  go.save();
  const persist = data.set.bind(data);
  data.set = (key, value) => {
    if (JSON.parse(value).profile.cloud.code === nextCode) throw new Error('QuotaExceededError');
    return persist(key, value);
  };
  await go.restoreCard(nextCode);
  assert.equal(local().profile.cloud.code, oldCode);
  assert.deepEqual(local().goMatch, round);
  assert.equal(go.getMatch().id, round.id);
  assert.match(panel('cloud-error').textContent, /存不下/);
  assert.equal(calls.length, 3);
});

test('a full target card leaves the original identity, game and wallet on this device', async () => {
  const full = { status: 409, body: { error: 'too many devices' } };
  const { go, local, calls, panel } = harness({ replies: [cloudOK, cloudOK, full] });
  go.save();
  await go.restoreCard(nextCode);
  assert.equal(local().profile.cloud.code, oldCode);
  assert.equal(local().profile.counts.coinsIn, 15);
  assert.deepEqual(local().goMatch, round);
  assert.match(panel('cloud-error').textContent, /裝置名額已滿/);
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[2].data, {});
});

test('a legacy cloud response cannot confirm a destination card', async () => {
  const { go, local, calls, panel } = harness({ replies: [cloudOK, cloudOK, cloudOK] });
  go.save();
  await go.restoreCard(nextCode);
  assert.equal(local().profile.cloud.code, oldCode);
  assert.deepEqual(local().goMatch, round);
  assert.match(panel('cloud-error').textContent, /新卡還沒存好/);
  assert.equal(calls.length, 3);
});

test('creating a card and restoring another cannot change identity at the same time', async () => {
  const creating = deferred();
  const { go, local, calls, panel } = harness({ code: '', replies: [creating.promise] });
  go.save();
  const link = go.linkCloud();
  await go.restoreCard(nextCode);
  assert.equal(calls.length, 1);
  assert.equal(local().profile.cloud.code, '');
  assert.match(panel('cloud-error').textContent, /正在存新的島主卡/);
  creating.resolve({ status: 200, body: { code: oldCode } });
  await link;
  assert.equal(local().profile.cloud.code, oldCode);
  assert.deepEqual(local().goMatch, round);
});

for (const adopted of [[], [2], [0, 2]]) {
  test(`換卡後只在舊貓需要退場時重建島嶼，先保留棋局與新卡名單 [${adopted}]`, async () => {
    const next = { status: 200, body: {
      mine: sanitizeDeviceData(null, 8),
      others: sanitizeDeviceData({ adopted }, 8),
    } };
    const { go, local, reloads } = harness({ replies: [next, cloudOK, next, next] });
    go.save();
    await go.restoreCard(nextCode);
    assert.equal(reloads.length, adopted.includes(0) ? 0 : 1);
    const snapshot = reloads[0] ?? local();
    assert.equal(snapshot.profile.cloud.code, nextCode);
    assert.deepEqual(ownedCats(snapshot.profile), adopted);
    assert.deepEqual(Object.values(snapshot.goParked), [round]);
  });
}

test('換卡重開後，裝置排行榜不會變成另一張卡的破紀錄門檻', async () => {
  const records = [{ cat: 0, cm: 520, level: 'high', at: 1 }];
  function reopen(raw) {
    const profile = sanitizeProfile(raw, 8);
    runInNewContext(section('  const savedProfile =', '  // 第一次來的人先看島的故事'), {
      profile, stored: { profile: raw }, hotData: {}, records, LEVEL_KEYS, topRecord, noteJumpTop,
    });
    return profile;
  }
  const legacy = reopen({ adopted: [0] });
  assert.equal(ownData(legacy).tops.cat.high, 520);
  assert.equal(jumpReward('high', jumpGrade(jumpTop(legacy, 'cat', 'high'), 480, false)), 3);

  const target = { status: 200, body: {
    mine: sanitizeDeviceData({ adopted: [2] }, 8),
    others: sanitizeDeviceData(null, 8),
  } };
  const { go, reloads } = harness({ replies: [target, cloudOK, target] });
  go.save();
  await go.restoreCard(nextCode);
  const next = reopen(reloads[0].profile);
  assert.equal(ownData(next).tops.cat.high, 0);
  assert.equal(jumpReward('high', jumpGrade(jumpTop(next, 'cat', 'high'), 480, false)), 20);
  assert.equal(topRecord(records, 'high').cm, 520);
});
