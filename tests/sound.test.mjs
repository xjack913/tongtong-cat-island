import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { makeCats } from '../logic.js';
import { createSound, voiceKey, soundscape } from '../island-sound.js';

test('每隻島民有對應編號且不重複的 MP3，領養順序不改變聲音', async () => {
  const cats = makeCats();
  assert.equal(cats.length, 100);
  assert.equal(cats[0].name, '小橘');
  const folder = new URL('../audio/cats/', import.meta.url);
  const clips = (await readdir(folder)).filter(f => f.endsWith('.mp3'));
  assert.equal(clips.length, cats.length);
  const unique = new Set();
  let total = 0;
  for (const c of cats.reverse()) {
    const key = voiceKey(c.index);
    assert.equal(key, 'cats/' + c.index);
    const file = await readFile(new URL('../audio/' + key + '.mp3', import.meta.url));
    assert.ok(file.length > 1000 && file.length < 22000);
    total += file.length;
    unique.add(file.toString('base64'));
  }
  assert.equal(unique.size, 100);
  assert.ok(total < 820000);
  for (const id of [null, undefined, -1, 3.1, '0', 100]) assert.equal(voiceKey(id), null);
});

test('全島、回家、操場共用三段配樂與兩個自然音場', () => {
  assert.deepEqual(soundscape('overview'), { nature:'coast', music:'wander' });
  assert.deepEqual(soundscape('park1'), { nature:'grove', music:'nap' });
  assert.deepEqual(soundscape('track'), { nature:'grove', music:'play' });
});

function harness(t, onCarols) {
  const records = [], files = [], waiting = new Map();
  const doc = new EventTarget();
  doc.hidden = false;
  class Context {
    currentTime = 0;
    state = 'running';
    createGain() {
      return { gain: { value: 1, cancelScheduledValues() {}, setTargetAtTime(v) { this.value = v; } },
        connect() {}, disconnect() {} };
    }
    createBufferSource() {
      return { connect(target) { return target; }, disconnect() {}, start() { records.push(this); },
        stop() { this.off = true; this.onended(); } };
    }
    async decodeAudioData(key) { return { key, numberOfChannels: 1, length: 48000 }; }
  }
  const win = new EventTarget();
  win.AudioContext = Context;
  const orig = globalThis.fetch;
  Object.assign(globalThis, { document: doc, window: win, fetch: async url => {
    const key = url.pathname.split('/audio/').pop().split('.')[0];
    files.push(key);
    if (waiting.has(key)) await waiting.get(key).promise;
    return { ok: true, async arrayBuffer() { return key; } };
  } });
  t.after(() => { delete globalThis.document; delete globalThis.window; globalThis.fetch = orig; });
  return {
    sound: createSound(true, onCarols), files, doc, waiting,
    active: () => records.filter(r => !r.off).map(r => r.buffer.key).sort(),
  };
}
const settle = () => new Promise(resolve => setImmediate(resolve));

function choir(t) {
  const tracks = [], events = [];
  globalThis.Audio = class {
    constructor() { tracks.push(this); }
    readyState = 4;
    play() { this.paused = false; return this.wait?.promise ?? Promise.resolve(); }
    pause() { this.paused = true; }
    removeAttribute() { this.src = ''; }
    load() {}
  };
  t.after(() => { delete globalThis.Audio; });
  const result = harness(t, state => events.push(state));
  result.sound.scene('stage');
  result.sound.unlock();
  return { ...result, tracks, events };
}

test('進耶誕舞臺只留合唱，靜音保留嘴型時鐘，縮小後接回原本音量及自然聲', async t => {
  const { sound, tracks, active, doc } = choir(t);
  sound.set(false);
  sound.carolStage(true);
  await settle();
  const [song] = tracks;
  song.currentTime = 120;
  assert.equal(sound.carolTitle, '裝飾大廳');
  assert.ok(song.muted && !song.paused);
  sound.set(true);
  assert.ok(!song.muted);
  assert.equal(await sound.play('spin'), false);
  assert.deepEqual(active(), []);
  sound.level('music', 0);
  assert.ok(song.muted && !song.paused);
  sound.level('music', .3);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.ok(song.paused);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.ok(!song.paused);
  sound.carolStage(false);
  await settle();
  assert.deepEqual(active(), ['coast']);
  assert.equal(song.volume, .3);
  assert.equal(tracks.length, 1);
  assert.equal(sound.carolTime, 120);
  sound.carolStage(true);
  sound.stopCarols();
  sound.carolStage(false);
  await settle();
  assert.deepEqual(active(), ['coast', 'play']);
});

test('耶誕連播只在點選後啟動，跨島沿用同一首，生日、靜音與切背景暫停並原位接回', async t => {
  const { sound, events, tracks, doc, active } = choir(t);
  await settle();
  assert.equal(tracks.length, 0);
  assert.deepEqual(active(), ['coast', 'play']);
  sound.toggleCarols();
  await settle();
  const [song] = tracks;
  assert.match(song.src, /audio\/carols\.mp3$/);
  assert.equal(song.loop, true);
  assert.equal(events.at(-1), 'playing');
  song.currentTime = 0;
  song.pause();
  song.onseeked();
  assert.ok(!song.paused);
  sound.solo(true);
  song.onseeked();
  assert.ok(song.paused);
  sound.solo(false);
  await settle();
  assert.deepEqual(active(), ['coast']);
  song.currentTime = 35;
  sound.scene('home');
  sound.level('music', .3);
  sound.listening(true);
  assert.equal(song.volume, .3 * .32);
  sound.listening(false);
  sound.reading(true);
  assert.equal(song.volume, .3 * .18);
  sound.reading(false);
  assert.equal(song.volume, .3);
  sound.solo(true);
  assert.ok(song.paused);
  sound.set(false);
  sound.solo(false);
  assert.ok(song.paused);
  sound.set(true);
  assert.ok(sound.caroling);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.ok(song.paused);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.ok(sound.caroling);
  sound.level('music', 0);
  assert.ok(song.paused);
  sound.level('music', .1);
  await settle();
  assert.equal(song.currentTime, 35);
  assert.equal(tracks.length, 1);
  assert.deepEqual(active(), ['grove']);
  sound.toggleCarols();
  await settle();
  assert.ok(song.paused);
  assert.equal(events.at(-1), 'off');
  assert.deepEqual(active(), ['grove', 'nap']);
});

test('耶誕靜音不偷開，舊播放失敗不打斷新歌，載入錯誤還原島上音樂', async t => {
  const { sound, events, tracks, active } = choir(t);
  sound.set(false);
  sound.toggleCarols();
  assert.equal(events.at(-1), 'muted');
  assert.equal(tracks.length, 0);
  sound.set(true);
  sound.toggleCarols();
  sound.solo(true);
  const late = tracks[0].wait = Promise.withResolvers();
  sound.solo(false);
  sound.toggleCarols();
  sound.toggleCarols();
  late.reject(Error('cancelled'));
  await settle();
  assert.equal(events.at(-1), 'playing');
  assert.ok(tracks[0].paused);
  tracks[1].onerror();
  await settle();
  assert.equal(events.at(-1), 'error');
  assert.deepEqual(active(), ['coast', 'play']);
});

test('未知音效和無效的貓咪編號不下載音檔', async t => {
  const { sound, files } = harness(t);
  sound.unlock();
  await settle();
  const before = files.slice();
  for (const [name, index] of [['toString'], ['unknown'], ['meow', -1], ['meow', '1'], ['sing', 100]]) {
    assert.equal(await sound.play(name, index), false);
  }
  assert.deepEqual(files, before);
});

test('先觸碰才載入，連點保留最後一聲，背景靜音，返回不重複，合唱時阻擋遊戲音效', async t => {
  const { sound, doc, files, waiting, active } = harness(t);
  sound.scene('park1');
  await sound.play('meow', 0);
  assert.equal(files.length, 0);
  sound.unlock();
  sound.unlock();
  await settle();
  assert.deepEqual(active(), ['grove', 'nap']);
  assert.equal(files.length, 2);
  const old = Promise.withResolvers();
  waiting.set('cats/2', old);
  const stale = sound.play('meow', 2);
  await sound.play('meow', 7);
  old.resolve();
  assert.equal(await stale, false);
  assert.deepEqual(active(), ['cats/7', 'grove', 'nap']);
  sound.solo(true);
  assert.equal(await sound.play('record'), false);
  assert.equal(await sound.play('blow', null, true), true);
  assert.deepEqual(active(), ['blow']);
  sound.solo(false);
  sound.scene('track');
  await settle();
  assert.deepEqual(active(), ['grove','play']);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.deepEqual(active(), []);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  await settle();
  assert.deepEqual(active(), ['grove','play']);
  sound.level('nature', 0);
  assert.deepEqual(active(), ['play']);
  sound.set(false);
  assert.deepEqual(active(), []);
  sound.set(true);
  await settle();
  assert.deepEqual(active(), ['play']);
});

test('慢網路切島或關閉聲音，已過期的音樂、叫聲不能突然播放', async t => {
  const { sound, waiting, active } = harness(t);
  const old = Promise.withResolvers();
  for (const key of ['coast', 'wander', 'cats/3']) waiting.set(key, old);
  sound.unlock();
  const pending = sound.play('meow', 3);
  sound.scene('park1');
  await settle();
  assert.deepEqual(active(), ['grove', 'nap']);
  sound.set(false);
  old.resolve();
  assert.equal(await pending, false);
  await settle();
  assert.deepEqual(active(), []);
});
