import assert from 'node:assert/strict';
import test from 'node:test';
import { ISLANDS, catsNeeded, islandOpen, newlyOpened } from '../logic.js';

test('還沒領養也能使用島主之家和領養島，貓貓之家仍須三隻貓', () => {
  assert.equal(catsNeeded('park1'), 0);
  for (const count of [0, 1, 2]) {
    const open = ISLANDS.filter(({ id }) => islandOpen(id, count)).map(({ id }) => id);
    assert.deepEqual(open.sort(), ['adopt', 'park1']);
  }
  assert.equal(islandOpen('home', 3), true);
});

test('第一批貓來時只介紹剛開放的三座島', () => {
  assert.deepEqual(newlyOpened(0, 3).sort(), ['home', 'learn', 'low']);
  assert.equal(newlyOpened(0, 100).includes('park1'), false);
});
