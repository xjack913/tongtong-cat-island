import * as T from 'three';
import { Parts, vec, pi, tau, clay } from './art-mesh.js';
import designs from './patterns.js';
export const faces = designs;
export const styleOf = (c) => designs[c.index < 0 ? 99 - c.index : c.index];
for (const p of designs) {
  for (const k of ['body', 'stripe', 'legs', 'paws', 'iris', 'irisR', 'tip', 'ribbon', 'earL', 'earR', 'tail', 'muzzle']) {
    p[k] = new T.Color(p[k]);
  }
  p.eyes = p.eyeSize;
  p.width = [1, 1.085, 0.947, 1.095, 1.012, 0.967, 1.055][p.face];
  p.height = [1, 0.967, 1.071, 1.033, 0.918, 0.96, 0.945][p.face];
  p.tailSize = [1, 0.76, 1.05, 0.57, 0.895, 1.11, 0.71][p.length];
  p.earY = [1, 0.75, 1.18, 0.87, 0.93, 0.68, 1.19, 0.89][p.ear];
  p.earX = [1, 1.1, 0.89, 1.08, 0.93, 1.15, 1.04, 0.96][p.ear];
  p.lean = [0, 0.28, -0.17, 0.44, 0.14, 0.05, 0.13, -0.23][p.ear];
}
const sheets = {};
export async function palettes() {
  const loader = new T.TextureLoader();
  await Promise.all(
    ['faces', 'jackets'].map(async (key) => {
      const map = await loader.loadAsync('fur-' + key + '.webp');
      map.flipY = false;
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 2;
      sheets[key] = map;
    }),
  );
}
function attribute(g, key, width, n) {
  const a = new T.InstancedBufferAttribute(new Float32Array(n * width), width);
  a.setUsage(T.DynamicDrawUsage);
  g.setAttribute(key, a);
  return a;
}
const fmt = [0, 1, 2, 3];
export function tailor(o, pivot, base, cap) {
  const g = o.geometry.clone(),
    m = o.material.clone();
  let put = () => {},
    dirty = () => {};
  const isFur = m.name === 'Peach' || m.name === 'Marmalade',
    two = m.name.includes('lights') || o.name.startsWith('04');
  const coords = g.attributes.position;
  const side = pivot === 'Ear_L' ? 'earL' : 'earR';
  if (isFur) {
    const slot = attribute(g, 'tileSlot', 2, cap);
    m.map = sheets[pivot === 'Head' ? 'faces' : 'jackets'];
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        'attribute vec2 tileSlot;\n' +
        s.vertexShader.replace(
          '#include <uv_vertex>',
          [
            '#include <uv_vertex>',
            'vMapUv=(tileSlot+vec2(4./352.,4./176.)+vMapUv*vec2(344./352.,168./176.))/vec2(8.,13.);',
          ].join('\n'),
        );
    };
    m.customProgramCacheKey = () => 'roster.uv';
    dirty = () => {
      slot.needsUpdate = true;
    };
    put = (index, p) => slot.setXY(index, p.id % 8, Math.floor(p.id / 8));
  } else if (!two) {
    const a = attribute(g, 'tintA', 3, cap),
      b = attribute(g, 'tintB', 3, cap),
      d = attribute(g, 'tintC', 3, cap);
    const colors = g.attributes.color;
    const weights = new T.BufferAttribute(new Float32Array(coords.count * 4), 4);
    g.setAttribute('coatPart', weights);
    const origin = new T.Vector3(),
      c = new T.Color();
    let A = 'body',
      B = 'stripe',
      C = 'muzzle';
    for (let j = 0; j < coords.count; j++) {
      origin.fromBufferAttribute(coords, j).applyMatrix4(base);
      c.fromBufferAttribute(colors, j).convertLinearToSRGB();
      let w = 0,
        u = 0,
        v = 0,
        old = 0;
      if (pivot === 'Blink') {
        A = 'iris';
        B = 'irisR';
        const iris = Math.hypot((Math.abs(origin.x) - 0.719) / 0.342, (origin.y - 0.017) / 0.378);
        if (iris < 0.71 || iris > 1.01 || c.r < 0.19) {
          old = 1;
        } else if (origin.x < 0) w = 0.58 + Math.max(-origin.y, 0) * 1.15;
        else u = 0.58 + Math.max(-origin.y, 0) * 1.15;
      } else if (pivot.startsWith('Ear')) {
        A = side;
        if (c.b > 0.337 && c.g / c.b < 1.32) old = 1;
        else w = 0.32 + 0.77 * c.r;
      } else if (pivot === 'Plume') {
        A = 'tail';
        C = 'tip';
        if (c.b > 0.48) v = 1;
        else if (c.g < 0.45) u = 1;
        else w = 1;
      } else if (pivot === 'Head') {
        if (c.b > 0.62) v = 1;
        else if (origin.y > 0.5) u = 0.39;
        else old = 1;
      } else {
        A = 'legs';
        C = 'paws';
        if (c.b > 0.55 && c.g > 0.78) v = 1;
        else if (c.b > 0.34) old = 1;
        else if (c.g < 0.415) u = 1;
        else w = 0.98;
      }
      weights.setXYZW(j, w, u, v, old);
    }
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        'attribute vec4 coatPart; attribute vec3 tintA; attribute vec3 tintB; attribute vec3 tintC;\n' +
        s.vertexShader.replace(
          '#include <color_vertex>',
          [
            '#include <color_vertex>',
            'vColor.rgb=vColor.rgb*coatPart.w+tintA*coatPart.x+tintB*coatPart.y+tintC*coatPart.z;',
          ].join('\n'),
        );
    };
    m.customProgramCacheKey = () => 'roster.tint';
    dirty = () => {
      a.needsUpdate = b.needsUpdate = d.needsUpdate = true;
    };
    put = (j, p) => {
      p[A].toArray(a.array, j * 3);
      p[B].toArray(b.array, j * 3);
      p[C].toArray(d.array, j * 3);
    };
  }
  if (pivot === 'Blink') {
    const id = attribute(g, 'irisSize', 1, cap);
    const left = vec(-0.716, 0, 1.516).applyMatrix4(base.clone().invert());
    const right = vec(0.716, 0, 1.516).applyMatrix4(base.clone().invert());
    const centers = new T.BufferAttribute(new Float32Array(coords.count * 3), 3);
    for (let j = 0; j < coords.count; j++) {
      const v = vec().fromBufferAttribute(coords, j).applyMatrix4(base).x < 0 ? left : right;
      centers.setXYZ(j, v.x, v.y, v.z);
    }
    g.setAttribute('irisCenter', centers);
    const before = m.onBeforeCompile,
      prior = m.customProgramCacheKey();
    m.onBeforeCompile = (s) => {
      before(s);
      s.vertexShader =
        'attribute float irisSize; attribute vec3 irisCenter;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed.xy=irisCenter.xy+(transformed.xy-irisCenter.xy)*irisSize;',
        );
    };
    m.customProgramCacheKey = () => prior + '-eyes';
    const write = put,
      flush = dirty;
    put = (i, p) => {
      write(i, p);
      id.setX(i, p.eyes);
    };
    dirty = () => {
      flush();
      id.needsUpdate = true;
    };
  }
  const mesh = new T.InstancedMesh(g, m, cap);
  return { mesh, put, dirty };
}
// Hand-painted accents. A single mesh per motif keeps the palette independent of the batch count.
const dyes = [
  [],
  [0x80cd57, 0x54a75d],
  [0xfff6d9],
  [0xff6182, 0xd83255],
  [0xff7935, 0xff9e42],
  [0xffcc49],
  [0x2d8296, 0x6ac6bb],
  [0x368fbb, 0x62cfd5],
  [0x982d49, 0xe34b5b],
  [0xe04257],
];
const tones = [
  [0x74ba43, 0x5cb4aa, 0xb1ce51, 0x7eae53],
  [0xfff4d6, 0xffb2bb, 0xe9d1fc, 0xfefbf0],
  [0xe45070, 0x5996ea, 0xf08e59, 0xe26ac5, 0x5bc5ac],
  [0xff9334, 0xf26e4f, 0xffc352, 0xe47398],
  [0xffce5a, 0xff8794, 0x74cdd5, 0xdf9eef],
  [0x489d9b, 0x9774bf, 0xe77d70, 0x4c9ac0, 0xf0a63b],
  [0x4db7c4, 0xeb7460, 0x9086db, 0xe4a24b],
  [0xe54d6e, 0x4f9e89, 0x8058b3, 0xec9f50],
  [0xce3652, 0x713c77, 0xe2624d, 0xbf4077],
];
const chosen = new Map();
for (const p of designs) {
  if (!p.charm) continue;
  const a = tones[p.charm - 1],
    n = chosen.get(p.charm) || 0;
  p.dye = new T.Color(a[n % a.length]);
  chosen.set(p.charm, n + 1);
}
const glaze = clay.clone();
glaze.onBeforeCompile = (s) => {
  s.vertexShader =
    'attribute vec3 chosenDye; attribute float mixWithDye;\n' +
    s.vertexShader.replace(
      '#include <color_vertex>',
      '#include <color_vertex>\nvColor.rgb=mixWithDye>0.0?mixWithDye*chosenDye:vColor.rgb;',
    );
};
glaze.customProgramCacheKey = () => 'clay.keepsake';
function tintGeometry(g, k, cap) {
  const c = g.getAttribute('color'),
    a = new Float32Array(c.count),
    ink = new T.Color();
  for (let i = 0; i < c.count; i++) {
    const index = dyes[k].indexOf(ink.fromBufferAttribute(c, i).getHex());
    if (index !== -1) a[i] = dyes[k].length === 1 ? 1 : index === 0 ? 0.68 : 1.16;
  }
  g.setAttribute('mixWithDye', new T.BufferAttribute(a, 1));
  attribute(g, 'chosenDye', 3, cap);
  return g;
}
// Shared, sculpted keepsakes are attached to the head joint, not to a screen-space label.
function keepsake(kind) {
  const b = new Parts(),
    milk = 0xfff6d9,
    shade = 0x813f31;
  const gold = 0xffcc49,
    pink = 0xff898b,
    leaf = 0x54a75d;
  const oval = (c, x, y, z, w, h, d, ang = 0) => b.ball(c, x, y, z, w, h, d, 11, [0, 0, ang]);
  function petal(cx, cy, cz, s) {
    for (let k = 0; k < 5; k++) {
      const a = (k * tau) / 5;
      oval(milk, cx + s * 0.28 * Math.sin(a), cy + s * 0.28 * Math.cos(a), cz, s * 0.205, s * 0.296, s * 0.12, -a);
    }
    oval(gold, cx, cy, cz + 0.1 * s, 0.211 * s, 0.211 * s, 0.128 * s);
  }
  if (kind === 1) {
    b.line(
      0x389246,
      0.046,
      [
        [0, 1.45, 0],
        [0, 1.76, 0],
        [0.04, 1.994, 0],
      ],
      6,
    );
    oval(0x80cd57, -0.26, 1.98, 0, 0.39, 0.166, 0.166, -0.39);
    oval(leaf, 0.31, 2.04, 0, 0.38, 0.165, 0.166, 0.56);
    b.line(
      0xd9e96f,
      0.02,
      [
        [0, 1.87, 0.11],
        [-0.23, 1.96, 0.162],
        [-0.45, 2.07, 0.123],
      ],
      6,
    );
  } else if (kind === 2) {
    petal(0.97, 1.194, 0.87, 0.933);
    petal(0.43, 1.362, 0.81, 0.452);
    oval(0x61ab6a, 1.4, 1.12, 0.79, 0.24, 0.113, 0.095, 0.73);
  } else if (kind === 3) {
    for (const s of [-1, 1]) {
      oval(0xd83255, s * 0.27 + 0.92, 1.2 + s * 0.11, 0.9, 0.361, 0.271, 0.137, 0.35);
      oval(0xff6182, s * 0.3 + 0.92, 1.24 + s * 0.11, 1, 0.317, 0.222, 0.136, 0.35);
      oval(0xffc5bd, s * 0.37 + 0.92, 1.28 + s * 0.11, 1.128, 0.064, 0.058, 0.027);
    }
    oval(0xffc55c, 0.92, 1.2, 1.109, 0.176, 0.182, 0.153);
  } else if (kind === 4) {
    oval(0xff7935, 0, 1.765, 0.005, 0.53, 0.439, 0.478);
    oval(0xff9e42, -0.027, 1.806, 0.06, 0.48, 0.408, 0.484);
    oval(leaf, 0.213, 2.203, 0.016, 0.29, 0.114, 0.164, -0.26);
    oval(0xfff09c, -0.13, 1.97, 0.511, 0.071, 0.048, 0.034);
  } else if (kind === 5) {
    const shape = new T.Shape();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5,
        r = k % 2 ? 0.27 : 0.446;
      shape[k ? 'lineTo' : 'moveTo'](-r * Math.sin(a), r * Math.cos(a));
    }
    shape.closePath();
    b.add(
      new T.ExtrudeGeometry(shape, { depth: 0.114, bevelSegments: 3, bevelSize: 0.049, bevelThickness: 0.064 }),
      gold,
      -0.96,
      1.13,
      0.86,
      [0, -0.27, 0.25],
    );
    oval(milk, -1.033, 1.2, 1.073, 0.058, 0.058, 0.037);
  } else if (kind === 6) {
    oval(0x2d8296, 0.03, 1.47, 0, 0.91, 0.52, 0.89, -0.058);
    b.hoop(0x6ac6bb, 0.015, 1.445, 0.01, 0.856, 0.123, [pi / 2, 0, 0]);
    oval(milk, 0.074, 2.049, 0.025, 0.242, 0.242, 0.242);
    for (let j = -3; j <= 3; j++) oval(0xf4dea1, j * 0.192, 1.62, 0.82 - j * j * 0.018, 0.035, 0.115, 0.033, 0.19);
  } else if (kind === 7) {
    oval(0x368fbb, -1.03, 1.13, 0.87, 0.41, 0.251, 0.122, -0.31);
    for (let s of [-1, 1]) oval(0x62cfd5, -0.65, 1.03 + s * 0.09, 0.866, 0.201, 0.11, 0.085, s * 0.72);
    oval(milk, -1.2, 1.2, 0.983, 0.056, 0.061, 0.039);
    oval(0x322037, -1.2, 1.2, 1.013, 0.031, 0.035, 0.02);
    for (let j = 0; j < 2; j++) oval(0x8ee9e1, -0.94 + 0.096 * j, 1.12 - j * 0.025, 0.994, 0.024, 0.116, 0.023, -0.38);
  } else if (kind === 8) {
    oval(0x982d49, 0.21, 1.464, 0, 1, 0.24, 0.89, 0.18);
    oval(0xe34b5b, 0.23, 1.659, 0.016, 1.046, 0.326, 0.911, 0.18);
    oval(0xffba65, 0.277, 2, 0.04, 0.087, 0.127, 0.103, 0.17);
    petal(0.71, 1.714, 0.802, 0.385);
  } else if (kind === 9) {
    for (const s of [-1, 1]) {
      b.line(
        leaf,
        0.039,
        [
          [0.89, 1.645, 0.79],
          [0.9 + s * 0.14, 1.47, 0.83],
          [0.92 + s * 0.239, 1.241, 0.94],
        ],
        6,
      );
      oval(0xe04257, 0.92 + s * 0.232, 1.168, 1, 0.238, 0.258, 0.223);
      oval(0xffc1bb, 0.87 + s * 0.232, 1.237, 1.203, 0.047, 0.044, 0.047);
    }
    oval(leaf, 0.74, 1.605, 0.787, 0.284, 0.123, 0.085, 0.096);
  }
  return b.geo();
}
export function makeGifts(world, cap) {
  const groups = Array.from({ length: 9 }, (_, i) => {
    const m = new T.InstancedMesh(tintGeometry(keepsake(i + 1), i + 1, cap), glaze, cap);
    m.count = 0;
    m.frustumCulled = false;
    world.add(m);
    return m;
  });
  return {
    reset() {
      for (const m of groups) m.count = 0;
    },
    add(p, matrix) {
      if (!p.charm) return;
      const m = groups[p.charm - 1];
      m.geometry.attributes.chosenDye.setXYZ(m.count, p.dye.r, p.dye.g, p.dye.b);
      m.setMatrixAt(m.count++, matrix);
    },
    flush() {
      for (const m of groups) {
        m.visible = m.count > 0;
        if (m.visible) {
          m.instanceMatrix.needsUpdate = true;
          m.geometry.attributes.chosenDye.needsUpdate = true;
        }
      }
    },
  };
}
