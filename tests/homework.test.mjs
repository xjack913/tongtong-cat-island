import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import {
  BATCH_MAX, HOMEWORK_MAX, MATH_UNITS, SHEET_MS, homeworkBatch, nextSheetIn,
  pendingHomework, sanitizeHomework, takeBatch, writeHomework,
} from '../math.js';

const cats = [3, 4, 8];
const minute = 60_000;
const day = 1440 * minute;
const problems = (b) => homeworkBatch(b.start, b.results.length, b.units);

test('背景分頁即使持續觸發計時器也不寫作業，回前景才接著寫', async () => {
  const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  const start = app.indexOf('let present = !document.hidden;');
  const end = app.indexOf('function loadBatch()', start);
  assert.ok(start >= 0 && end > start);
  let now = 0;
  const document = new EventTarget();
  const window = new EventTarget();
  const scene = {
    setClass(indices) { this.writers = indices.length; },
    setPile(count) { this.pile = count; },
  };
  const tick = runInNewContext(app.slice(start, end) + '\nwriteSheets', {
    document, window, scene, performance: { now: () => now }, learnOpen: false,
    homework: sanitizeHomework(null, now), owned: () => cats, save() {},
    writeHomework, pendingHomework, HOMEWORK_MAX,
  });
  now = minute / 2;
  document.hidden = true;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(scene.writers, 0);
  now += day;
  tick();
  document.hidden = false;
  document.dispatchEvent(new Event('visibilitychange'));
  assert.equal(scene.writers, cats.length);
  assert.equal(scene.pile, 0);
  now += minute / 2;
  tick();
  assert.equal(scene.pile, 1);
  window.dispatchEvent(new Event('pagehide'));
  now += day;
  window.dispatchEvent(new Event('pageshow'));
  tick();
  assert.equal(scene.pile, 1);
});

test('離開遊戲一天不補作業，只保留前景已經寫好的半張', () => {
  const initial = sanitizeHomework({ at: 0, pile: 3 }, day);
  const half = writeHomework(initial, 3, day + minute / 2);
  assert.equal(half.pile, 3);
  const restored = sanitizeHomework(half, 2 * day);
  assert.equal(nextSheetIn(restored, 3, 2 * day), minute / 2);
  const back = writeHomework(restored, 3, 2 * day + minute / 2);
  assert.equal(back.written, 1);
  assert.equal(back.pile, 4);
  assert.equal(writeHomework(back, 0, 3 * day).written, 0);
});

test('舊存檔優先保留改到一半的題目和作者，講桌加上手中最多 1000 張', () => {
  const batch = { start: 4, cats, results: ['good', null, null] };
  const hw = sanitizeHomework({ pile: 1e6, seq: 7, batch, progress: SHEET_MS - 1 }, 0);
  assert.deepEqual(hw.batch, batch);
  assert.deepEqual(problems(hw.batch), homeworkBatch(4, 3));
  assert.equal(hw.pile, 998);
  assert.equal(hw.queue.length, 998);
  assert.equal(pendingHomework(hw), 1000);
  assert.equal(hw.progress, 0);
  assert.equal(writeHomework(hw, 100, day).written, 0);
  assert.equal(takeBatch(hw, cats, 2), hw);
});

test('到上限就停，取走一疊仍算待改，改完一張才有空位，不補寫滿額期間的作業', () => {
  const full = writeHomework(sanitizeHomework({ pile: 998 }, 0), 3, day);
  assert.equal(full.written, 2);
  assert.equal(full.pile, HOMEWORK_MAX);
  assert.equal(full.progress, 0);
  const picked = takeBatch(full, cats, 8);
  assert.equal(picked.pile, 990);
  assert.equal(pendingHomework(picked), 1000);
  const later = writeHomework(picked, 3, 2 * day);
  assert.equal(later.written, 0);
  later.batch.results[0] = 'help';
  assert.equal(nextSheetIn(later, 3, 2 * day), minute);
  const toppedUp = writeHomework(later, 3, 3 * day);
  assert.equal(toppedUp.written, 1);
  assert.equal(pendingHomework(toppedUp), 1000);
});

test('九個單元都能先選，每疊只出指定單元，重開保留題目、答案、作者和結果', () => {
  const hw = writeHomework(sanitizeHomework(null, 0), 3, 99 * minute);
  for (const { n } of MATH_UNITS) {
    const picked = takeBatch(hw, cats, n);
    assert.equal(picked.batch.units.length, BATCH_MAX);
    assert.equal(picked.queue.filter((u) => u === n).length, 1);
    assert.deepEqual(picked.queue.filter((u) => u !== n), hw.queue.filter((u) => u !== n));
    const sheets = problems(picked.batch);
    assert.ok(sheets.every((p) => p.unit === n));
    picked.batch.results[0] = 'good';
    const restored = sanitizeHomework(JSON.parse(JSON.stringify(picked)), day);
    assert.deepEqual(restored.batch, picked.batch);
    assert.deepEqual(problems(restored.batch), sheets);
    assert.deepEqual(restored.queue, picked.queue);
  }
});

test('不足十張不混入別的單元，改完可換單元或依交卷順序混合改', () => {
  const hw = sanitizeHomework({ pile: 9, seq: 18 }, 0);
  assert.deepEqual(hw.queue, homeworkBatch(18, 9).map((p) => p.unit));
  const first = takeBatch(hw, cats, 6);
  assert.deepEqual(first.batch.units, [6]);
  first.batch.results[0] = 'help';
  assert.equal(takeBatch(first, cats, 6), first);
  const second = takeBatch(first, cats, 9);
  assert.deepEqual(second.batch.units, [9]);
  second.batch.results[0] = 'good';
  const rest = takeBatch(second, cats);
  assert.deepEqual(rest.batch.units, hw.queue.filter((u) => u !== 6 && u !== 9));
  assert.equal(rest.pile, 0);
  assert.equal(rest.seq, 27);
  assert.deepEqual(writeHomework(rest, 3, minute).queue, [homeworkBatch(27, 1)[0].unit]);
});
