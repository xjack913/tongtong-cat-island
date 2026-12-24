import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { makeCats, UNLOCK } from '../logic.js';
import { ownedCats, sanitizeProfile } from '../profile.js';
import { arrange, tilt } from '../choir/seats.js';
import { end, intro, response, score, soundtrack } from '../choir/score.js';
import { Finale } from '../choir/finale.js';
import { carolPose } from '../choir/carol-pose.js';
import { savePhoto } from '../choir/photo.js';

const ids = (n) => Array.from({ length: n }, (_, i) => (37 * i + 7) % 100);
test('三首耶誕曲跟著媒體時間對嘴，段落會再唱，曲間和尾奏閉嘴', () => {
  for (const [start, verse] of [[0, 41.344], [84.268, 37.696], [198.936, 49.248]]) {
    assert.equal(carolPose(start).mouth, 0);
    assert.ok(carolPose(start + .23).mouth > .4);
    assert.ok(carolPose(start + verse + .23).mouth > .4);
  }
  for (const end of [84, 198.5, 298.5]) assert.equal(carolPose(end).singing, false);
});
test('門檻依本機及其他裝置領養聯集，不計重複與無效編號', () => {
  for (const n of [0, 7, 8, 14, 34, 35, 50, 100]) {
    const list = ids(n);
    const profile = sanitizeProfile({ adopted: [...list.slice(0, 20), -1, '7', 100, null] }, makeCats().length);
    profile.remote.adopted = list.slice(18);
    const before = JSON.stringify(profile);
    assert.deepEqual(ownedCats(profile), list);
    assert.equal(ownedCats(profile).length >= UNLOCK.stage, n >= 8);
    if (n >= 8)
      assert.deepEqual(
        arrange(ownedCats(profile)).seats.map((s) => s.id),
        list,
      );
    assert.equal(JSON.stringify(profile), before);
  }
  assert.throws(() => arrange([2, 2]));
  assert.throws(() => arrange(ids(101)));
});

test('8 至 100 的所有隊形，保留走道、左右分批入場、無重疊臉部中心', () => {
  for (let n = 8; n <= 100; n++) {
    const { seats } = arrange(ids(n));
    assert.equal(new Set(seats.map((s) => s.id)).size, n);
    const projected = (s) => s.y * Math.cos(tilt) - s.z * Math.sin(tilt);
    for (const [i, s] of seats.entries()) {
      if (s.row < 2) assert.ok(Math.abs(s.x) >= 1);
      assert.ok(s.duration > 0 && s.delay + s.duration < intro);
      for (const prev of seats.slice(0, i))
        assert.ok(Math.abs(s.x - prev.x) > 0.59 || Math.abs(projected(s) - projected(prev)) > 0.58);
    }
    assert.deepEqual(new Set(seats.map((s) => s.side)), new Set([-1, 1]));
    assert.ok(new Set(seats.map((s) => s.delay)).size >= Math.min(n / 2, 10));
  }
});

test('兩首歌都在第 6 拍起唱，四句歌詞、嘴型、結尾一致', () => {
  assert.equal(score(0, 'en').lyric, '');
  for (let line = 0; line < 4; line++) {
    const t = intro * (line + 1);
    for (const lang of ['zh', 'en']) {
      assert.equal(score(t, lang).line, line);
      assert.ok(score(t + 0.15, lang).mouth > 0.75);
      assert.match(score(t, lang).lyric, lang === 'zh' ? /祝你生日快樂/ : /Happy birthday/);
      assert.equal(score(end, lang).lyric, '');
    }
  }
});

test('兩首歌曲與試聽室選定的 C 版一致，每首不超過 400 kB', async () => {
  const tracks = await Promise.all(
    ['zh', 'en'].map((l) => readFile(new URL('../choir/' + l + '.mp3', import.meta.url))),
  );
  assert.ok(tracks.every((a) => a.length <= 400000));
  assert.deepEqual(tracks.map((a) => createHash('sha256').update(a).digest('hex')), [
    '37e7217838824e807f460d10eb18d931f5ead23a453480316718cb2fc0f63c39',
    '04c5a6f1d1bb3e7c20ce078638fdfbd9a04094f613b3c7bed14358aadc1089a7',
  ]);
});

test('靜音不改時間，暫停移除音源，重複繼續只開一條', () => {
  const events = [],
    gain = { value: 1 };
  const ctx = {
    currentTime: 1,
    createGain: () => ({ gain, connect() {}, disconnect() {} }),
    createBufferSource: () => ({
      connect() {},
      disconnect() {},
      start(_, offset) {
        events.push(offset);
      },
      stop() {
        events.push('off');
      },
    }),
  };
  const music = soundtrack(ctx, {}, false);
  music.resume();
  music.resume();
  assert.equal(gain.value, 0);
  ctx.currentTime += 6;
  music.mute(false);
  assert.equal(gain.value, 1);
  music.pause();
  music.pause();
  ctx.currentTime += 99;
  assert.equal(music.read(), 6);
  music.resume();
  ctx.currentTime += 3;
  assert.equal(music.read(), 9);
  music.close();
  assert.deepEqual(events, [0, 'off', 6, 'off']);
});

test('許願不限時，重複吹蠟燭或切背景不重置進場或倒數', () => {
  const f = new Finale(1);
  assert.equal(f.frame(17).wish, true);
  f.pause(17);
  f.resume(99);
  f.blow(100);
  f.blow(100.1);
  f.pause(100.25);
  f.resume(130.25);
  assert.ok(Math.abs(f.frame(130.25).time - end - 17.25) < 1e-6);
  for (const [s, caption] of [
    [1.5, '3'],
    [2.5, '2'],
    [3.5, '1'],
    [4.5, ''],
  ]) {
    const frame = f.frame(130 + s);
    assert.equal(frame.caption, caption);
    assert.equal(frame.photo, s >= 4.5);
  }
});

test('本機檔案只在按鈕觸發後分享，取消不下載，無分享能力改下載', async () => {
  const file = { name: 'choir.png' },
    calls = [];
  const doc = {
    body: { append() {} },
    createElement: () => ({
      click() {
        calls.push(this.href);
      },
      remove() {},
    }),
  };
  await savePhoto(
    file,
    'blob:demo',
    { platform: 'MacIntel', maxTouchPoints: 5, canShare: () => true, share: ({ files }) => calls.push(...files) },
    doc,
  );
  await savePhoto(
    file,
    'blob:demo',
    {
      userAgent: 'iPad',
      canShare: () => true,
      share: () => {
        throw new DOMException('', 'AbortError');
      },
    },
    doc,
  );
  await savePhoto(
    file,
    'blob:demo',
    {
      userAgent: 'Windows',
      share() {
        assert.fail();
      },
      canShare: () => true,
    },
    doc,
  );
  assert.deepEqual(calls, [file, 'blob:demo']);
});

test('左右貓咪輪流接喵，主唱句尾換氣，許願前收聲', () => {
  assert.ok(response(0.81, -1) > 0.95);
  assert.equal(response(0.81, 1), 0);
  assert.ok(response(1.38, 1) > 0.95);
  for (const lang of ['zh', 'en']) {
    assert.equal(score(intro + 0.344, lang).mouth < 0.0001, true);
    assert.equal(score(6.99, lang).mouth, 0);
    assert.ok(response(6.99, 1) > 0.95);
    assert.ok(score(13.99, lang).mouth > 0.75);
    assert.equal(response(end, -1) + response(end, 1), 0);
  }
});
