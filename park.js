import * as T from 'three';
import { Parts, pi, tau, clay, timber, enamel, canvasMap, put } from './art-mesh.js';
const biscuit = 0xffca83,
  oak = 0xae5832,
  bean = 0x633a3a,
  cream = 0xfff0cf,
  teal = 0x367b78,
  rose = 0xeb7478;
const cache = new Map(),
  hands = [-1, 1];
function toy(id, material, make) {
  if (!cache.has(id)) {
    const b = new Parts();
    make(b);
    cache.set(id, b.geo());
  }
  const o = new T.Mesh(cache.get(id), material);
  o.castShadow = o.receiveShadow = true;
  return o;
}
function flower(b, x, y, z, r, petals) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    b.ball(petals, x + r * 0.55 * Math.sin(a), y + r * 0.55 * Math.cos(a), z, r * 0.33, r * 0.48, r * 0.192, 8, [0, 0, -a]);
  }
  b.ball(0xffb444, x, y, z + r * 0.09, r * 0.32, r * 0.32, r * 0.19, 8);
}
export const bench = (w = 0.9) =>
  toy('pine' + w, timber, (b) => {
    for (const i of [-1, 0, 1]) b.box(i === 0 ? 0xe69857 : 0xffb873, 0, 0.242, 0.103 * i, w, 0.069, 0.104, 0.018);
    b.box(oak, 0, 0.19, 0, w - 0.05, 0.058, 0.246, 0.017);
    b.box(teal, 0, 0.382, -0.146, w, 0.155, 0.054, 0.024, [-0.087, 0, 0]);
    b.box(0x68bbb0, 0, 0.463, -0.153, w + 0.012, 0.048, 0.069, 0.021);
    for (const s of hands) {
      const x = s * (w * 0.5 - 0.096);
      for (const t of hands) {
        b.box(0x864634, x, 0.117, t * 0.104, 0.068, 0.247, 0.067, 0.017, [-0.061 * t, 0, 0.059 * s]);
        b.cyl(0xf3b773, x + 0.006 * s, 0.037, t * 0.11, 0.049, 0.042, 0.028, 10);
        b.ball(0x9b5639, x, 0.276, t * 0.103, 0.012, 0.004, 0.012, 6);
      }
      b.box(0x775043, x, 0.314, -0.17, 0.062, 0.31, 0.052, 0.014);
      b.ball(biscuit, x, 0.379, -0.118, 0.016, 0.016, 0.008, 8);
      b.ball(0x90c966, s * 0.091, 0.37, -0.116, 0.043, 0.016, 0.01, 9, [0, 0, s * 0.45]);
      b.ball(0xc9e481, s * 0.132, 0.388, -0.116, 0.031, 0.012, 0.008, 8, [0, 0, -s * 0.58]);
    }
    flower(b, 0, 0.377, -0.108, 0.062, cream);
  });
export const bowl = (fill) =>
  toy('pudding' + fill, enamel, (b) => {
    const food = fill === 0xb7834b,
      paint = food ? rose : 0x62afc5;
    b.cyl(paint, 0, 0.046, 0, 0.115, 0.139, 0.081, 26);
    b.hoop(cream, 0, 0.013, 0, 0.129, 0.01, [pi / 2, 0, 0], 26);
    b.hoop(cream, 0, 0.084, 0, 0.115, 0.014, [pi / 2, 0, 0], 26);
    b.cyl(food ? 0x875031 : 0x75d5e4, 0, 0.082, 0, 0.106, 0.106, 0.008, 26);
    for (const s of hands) b.ball(paint, s * 0.104, 0.091, -0.052, 0.028, 0.034, 0.022, 9, [0, 0, -0.56 * s]);
    flower(b, 0, 0.048, 0.127, 0.03, cream);
    if (food)
      for (let i = 0; i < 20; i++) {
        const a = i * 2.4,
          d = Math.sqrt(i) * 0.021;
        b.ball(
          [0xc66c32, 0xffb76a, 0x984722][i % 3],
          Math.sin(a) * d,
          0.109 - 0.0011 * i,
          Math.cos(a) * d,
          0.021,
          0.017,
          0.021,
          7,
        );
      }
    else {
      b.ball(0xffffff, 0.039, 0.087, 0.033, 0.038, 0.004, 0.009, 9, [0, 0.7, 0]);
      b.ball(0xedffff, -0.052, 0.087, -0.033, 0.013, 0.004, 0.008, 8);
    }
  });
export const cushion = (c) =>
  toy('pillow' + c, clay, (b) => {
    const above = new T.Color(c).lerp(new T.Color(cream), 0.27);
    b.ball(c, 0, 0.043, 0, 0.22, 0.062, 0.22, 16);
    b.hoop(cream, 0, 0.052, 0, 0.211, 0.008, [pi / 2, 0, 0], 28);
    for (let k = 0; k < 9; k++) {
      const a = (k * tau) / 9,
        si = Math.sin(a),
        co = Math.cos(a);
      b.ball(above, 0.133 * si, 0.072, 0.133 * co, 0.06, 0.031, 0.08, 9, [0, a, 0]);
      b.ball(cream, 0.166 * si, 0.096, 0.166 * co, 0.012, 0.004, 0.006, 6, [0, a, 0]);
    }
    b.ball(0xffaf40, 0, 0.109, 0, 0.032, 0.009, 0.032, 12);
  });
export const yarn = (c) =>
  toy('knit' + c, clay, (b) => {
    const pale = new T.Color(c).lerp(new T.Color(cream), 0.34),
      strong = new T.Color(c).multiplyScalar(0.71);
    b.ball(strong, 0, 0.136, 0, 0.129, 0.129, 0.129, 16);
    for (let i = 0; i < 15; i++) {
      const j = (i % 5) - 2,
        angle = Math.floor(i / 5) * 1.07;
      b.hoop(
        i % 5 === 3 ? pale : c,
        0,
        0.136,
        0,
        0.124 + 0.0035 * (i % 3),
        0.0093,
        [angle + 0.127 * j, 0.8 + angle * 0.67, i * 0.11],
        25,
      );
    }
    b.line(
      c,
      0.011,
      [
        [0, 0.125, 0.127],
        [0, 0.025, 0.143],
        [0.077, 0.012, 0.167],
        [0.182, 0.013, 0.133],
        [0.263, 0.014, 0.201],
        [0.308, 0.013, 0.169],
      ],
      16,
    );
    b.ball(pale, 0.308, 0.014, 0.17, 0.018, 0.016, 0.018, 8);
  });
export const koi = (c) =>
  toy('carp' + c, enamel, (b) => {
    const spot = c === 0xff8a3d ? cream : 0xee5436;
    b.ball(c, 0, 0.016, 0.006, 0.065, 0.061, 0.132, 15);
    b.ball(spot, 0.007, 0.057, 0.051, 0.044, 0.021, 0.049, 13);
    b.ball(spot, -0.017, 0.053, -0.046, 0.034, 0.018, 0.036, 10);
    b.ball(cream, 0, 0.022, 0.128, 0.022, 0.011, 0.013, 10);
    for (const s of hands) {
      b.ball(c, s * 0.034, 0.023, -0.151, 0.032, 0.013, 0.068, 10, [0, -s * 0.64, 0]);
      b.ball(spot, s * 0.051, 0.029, -0.178, 0.023, 0.009, 0.032, 9, [0, -s * 0.65, 0]);
      b.ball(cream, s * 0.065, 0.023, -0.011, 0.026, 0.011, 0.047, 9, [0, -s * 0.84, 0.19 * s]);
      b.ball(bean, s * 0.044, 0.048, 0.072, 0.012, 0.012, 0.012, 10);
      b.ball(0xffffff, s * 0.046, 0.055, 0.078, 0.005, 0.005, 0.005, 7);
    }
  });
export function lagoon(group, pond, x, z, r, y) {
  const map = canvasMap(256, (ctx, n) => {
    const grad = ctx.createRadialGradient(136, 130, 4, 128, 128, 128);
    for (const [offset, c] of [
      [0, '#34989f'],
      [0.56, '#56c4be'],
      [0.84, '#81e6ce'],
      [0.97, '#9bddbe'],
      [1, '#438e8b'],
    ])
      grad.addColorStop(offset, c);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, n, n);
    for (let j = 0; j < 48; j++) {
      const a = j * 2.38,
        q = 12 + Math.sqrt(j) * 15,
        k = 128 + q * Math.sin(a),
        v = 128 + q * Math.cos(a);
      ctx.strokeStyle = j % 2 ? '#f4ffed83' : '#dbfff679';
      ctx.lineWidth = j % 2 ? 1.2 : 2;
      ctx.beginPath();
      ctx.ellipse(k, v, 3 + (j % 8), 1.5 + (j % 4), 0.21, a, a + 1.8);
      ctx.stroke();
    }
  });
  const uv = pond.geometry.attributes.uv;
  for (let j = 0; j < uv.count; j++) uv.setXY(j, 0.5 + (uv.getX(j) * 0.5) / r, 0.5 + (uv.getY(j) * 0.5) / r);
  pond.material = new T.MeshStandardMaterial({ map, roughness: 0.42 });
  const b = new Parts(),
    count = Math.round((tau * (r + 0.047)) / 0.243);
  b.hoop(0x855347, 0, -0.036, 0, r + 0.045, 0.095, [pi / 2, 0, 0], 64);
  b.hoop(0xffcf9d, 0, 0.009, 0, r + 0.017, 0.055, [pi / 2, 0, 0], 64);
  for (let i = 0; i < count; i++) {
    const t = ((i + 0.2) * tau) / count,
      a = Math.sin(t),
      d = Math.cos(t);
    const stones = [0xffd296, 0xe59169, 0xffebbe, 0xf4ae7e, 0xf8c390];
    b.ball(stones[i % 5], a * (r + 0.051), 0.055, d * (r + 0.051), 0.132, 0.062 + 0.008 * (i % 3), 0.094, 11, [0, t, 0]);
    if (i % 4 === 2) b.ball(cream, a * (r + 0.047), 0.126, d * (r + 0.047), 0.048, 0.009, 0.019, 8, [0, t, 0]);
    if (i % 6 === 2) {
      const px = a * (r + 0.105),
        pz = d * (r + 0.105);
      for (const k of [-1, 0, 1]) {
        b.ball(k === 0 ? 0x61a753 : 0xa0c55a, px + 0.06 * k, 0.116, pz, 0.031, 0.124, 0.032, 9, [0.2 * k, 0, -k * 0.53]);
      }
      b.cyl(0x738940, px, 0.171, pz, 0.009, 0.01, 0.291, 7);
      b.ball(0xbb6738, px, 0.32, pz, 0.033, 0.084, 0.036, 9);
    }
  }
  put(group, new T.Mesh(b.geo(), clay), x, y, z);
}
export function studs(scene, planks) {
  // Paired brass pins in every board share the deck's transforms.
  const b = new Parts();
  for (const s of hands) {
    b.cyl(0x8f513b, s * 0.346, 0.029, 0, 0.022, 0.024, 0.004, 7);
    b.cyl(0xf9c37c, s * 0.346, 0.032, 0, 0.015, 0.016, 0.005, 7);
  }
  const m = new T.InstancedMesh(b.geo(), timber, planks.count);
  m.instanceMatrix = planks.instanceMatrix;
  scene.add(m);
}
