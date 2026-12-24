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

function harness(t) {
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
    sound: createSound(true), files, doc, waiting,
    active: () => records.filter(r => !r.off).map(r => r.buffer.key).sort(),
  };
}
const settle = () => new Promise(resolve => setImmediate(resolve));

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
