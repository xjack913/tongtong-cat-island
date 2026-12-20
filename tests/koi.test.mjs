import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { mulberry32 } from '../logic.js';

// 直接跑場景的游動邏輯，只替換需要 WebGL 的魚模型。
const scene = await readFile(new URL('../scene.js', import.meta.url), 'utf8');
const motion = scene.slice(scene.indexOf('  const kois ='), scene.indexOf('  function buildPark2'));
function pond(radius) {
  const { kois, addKoi, stepKoi } = runInNewContext(motion + '\n({ kois, addKoi, stepKoi })', {
    TAU: 2 * Math.PI, TOP: 0, seed: 321, mulberry32,
    PK: { koi: () => ({ position: { set() {} }, rotation: { y: 0 } }) },
  });
  const island = { spots: [], group: { add() {} } };
  for (let i = 0; i < 3; i++) addKoi(island, 0, 0, 0, radius);
  return { kois, stepKoi };
}

test('變速時魚身連續擺動，不受已經玩了多久影響', () => {
  for (const fps of [20, 60, 120]) {
    const fresh = pond(1.1);
    const late = pond(1.1);
    for (let frame = 0; frame < fps * 10; frame++) {
      for (const [i, koi] of fresh.kois.entries()) {
        const other = late.kois[i];
        const sway = koi.fish.rotation.y - koi.heading;
        fresh.stepKoi(koi, 1 / fps, frame / fps);
        late.stepKoi(other, 1 / fps, 3600 + frame / fps);
        assert.equal(koi.fish.rotation.y, other.fish.rotation.y);
        if (frame) assert.ok(Math.abs(koi.fish.rotation.y - koi.heading - sway) < 2.5 / fps);
      }
    }
  }
});

test('合體公園的魚迎面碰岸也會逐步轉回池內', () => {
  const { kois, stepKoi } = pond(0.7);
  const [fish] = kois;
  Object.assign(fish, { x: 0, z: fish.limit, heading: 0, speed: 0.6, timer: 5 });
  for (let i = 0; i < 60; i++) {
    const heading = fish.heading;
    stepKoi(fish, 1 / 60, i / 60);
    assert.ok(Math.abs(fish.heading - heading) <= 6 / 60);
    assert.ok(Math.hypot(fish.x, fish.z) <= fish.limit + 1e-9);
  }
  assert.ok(fish.z < fish.limit - 0.01);
});
