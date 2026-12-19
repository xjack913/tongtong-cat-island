// Hand-sized residents. Keep all attachments on the original animation pivots.
import * as T from 'three';
import { Parts, put, contact, clay, enamel, vec, pi, tau } from './art-mesh.js';
const { sin, cos } = Math,
  sides = [-1, 1];
const cream = 0xfff2d8,
  white = 0xfffbee,
  gold = 0xf3ac35,
  ink = 0x3d2530,
  rose = 0xf06371,
  petal = 0xffabad,
  sea = 0x339797;
const outfits = {
  man: [1, 0xffc295, 0x412934, 0x425aab, 0x344067, 0xc2524d],
  woman: [0.97, 0xffc8ab, 0x67332c, 0xee6273, 0xffb198, 0x4a978d],
  boy: [0.78, 0xffc193, 0x472b26, 0xffb230, 0x3e6db7, 0x41ac9e],
  girl: [0.78, 0xffcfa9, 0x482733, 0x9786e1, 0xfc8aa7, 0xffb4ac],
  clerk: [0.8, 0xffc79c, 0x904029, 0x419b79, 0xffd992, 0xdd5f53],
  catsuit: [0.96, 0xffc7a5, 0x693428, 0xfb9b37, 0xf78c2d, 0xcb5b30],
};
const blend = (lo, hi) => {
  const a = new T.Color(lo),
    b = new T.Color(hi),
    out = a.clone();
  return (x, y, z) => out.copy(a).lerp(b, Math.min(1, Math.max(0, 0.53 + 0.46 * y - 0.09 * x + 0.06 * z)));
};
// Egg, teardrop, bead and petal profiles. Colour is baked in unscaled object space.
function egg(p, c, x, y, z, w, h, d, n = 12, r = null, taper = 0) {
  const g = new T.SphereGeometry(1, n, Math.max(5, Math.ceil(n * 0.63)));
  if (taper) {
    const v = g.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const shrink = 1 - taper * v.getY(i);
      v.setXYZ(i, v.getX(i) * shrink, v.getY(i), v.getZ(i) * shrink);
    }
    g.computeVertexNormals();
  }
  p.add(g, c);
  g.scale(w, h, d);
  if (r) g.applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(...r)));
  g.translate(x, y, z);
  return g;
}
// Closed rounded rings with varying radius, colour and optional pleating.
function lathe(p, rings, n = 30, flute = 0) {
  const pos = [],
    col = [],
    uv = [],
    faces = [];
  rings.forEach(([height, radius, depth, hue], row) => {
    const color = new T.Color(hue);
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n,
        wave = flute * cos(a * 10);
      pos.push(radius * (1 + wave) * sin(a), height, depth * (1 + wave) * cos(a));
      col.push(...color.toArray());
      uv.push(j / n, row / (rings.length - 1));
      const v = row * n + j,
        b = row * n + ((j + 1) % n);
      if (row) faces.push(v - n, b - n, v, v, b - n, b);
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(faces);
  g.computeVertexNormals();
  p.list.push(g);
}
function bow(p, x, y, z, r, color, tilt = 0) {
  for (const s of sides) {
    const a = tilt - s * 0.93;
    egg(p, color, x - r * 0.53 * sin(a), y + r * 0.53 * cos(a), z, r * 0.33, r * 0.62, r * 0.23, 10, [0, 0, a], -0.21);
    egg(p, color, x + s * r * 0.39, y - r * 0.35, z - 0.004, r * 0.17, r * 0.5, r * 0.13, 8, [0.11, 0, s * 0.54]);
  }
  egg(p, gold, x, y, z + 0.19 * r, r * 0.266, r * 0.259, r * 0.183, 10);
  egg(p, 0xffeabc, x - r * 0.062, y + r * 0.083, z + 0.325 * r, r * 0.077, r * 0.09, r * 0.06, 7);
}
function flower(p, x, y, z, r, color = white) {
  for (let j = 0; j < 5; j++) {
    const a = (tau * j) / 5;
    egg(p, color, x + r * 0.5 * sin(a), y + r * 0.5 * cos(a), z, r * 0.305, r * 0.535, r * 0.185, 9, [0.24, 0, -a], -0.28);
  }
  p.ball(gold, x, y, z + r * 0.166, 0.252 * r, 0.252 * r, 0.16 * r, 9);
}
function eye(p, s, x, y, z, r, tilt, iris, lashes = false) {
  const rot = [0, s * tilt, 0];
  egg(p, ink, s * x, y, z, r, r * 1.145, r * 0.52, 16, rot);
  egg(p, blend(iris, ink), s * (x + r * 0.032), y - 0.02 * r, z + r * 0.14, 0.873 * r, 0.96 * r, 0.51 * r, 15, rot);
  egg(p, 0x281821, s * (x + r * 0.056), y + 0.153 * r, z + r * 0.29, 0.7 * r, 0.804 * r, 0.452 * r, 14, rot);
  p.ball(0xfffcdf, s * x - 0.22 * r, y + 0.4 * r, z + r * (0.686 + 0.12 * s), r * 0.235, r * 0.235, r * 0.106, 9, rot);
  p.ball(0xffd992, s * x + 0.36 * r, y - 0.44 * r, z + r * (0.577 - 0.126 * s), r * 0.106, r * 0.11, r * 0.081, 7, rot);
  if (lashes)
    p.branch(
      ink,
      [s * (x + 0.56 * r), y + 0.53 * r, z + 0.14 * r],
      [s * (x + 1.22 * r), y + 0.88 * r, z - r * 0.16],
      r * 0.147,
      r * 0.041,
    );
}
function specs(p, x, y, z, r, color) {
  for (const s of sides) {
    p.hoop(color, x * s, y, z, r, 0.112 * r, [0, 0.072 * s, 0], 26);
    p.ball(gold, (x + r) * s, y + 0.024 * r, z - 0.065 * r, r * 0.17, r * 0.17, r * 0.145, 8);
    p.line(
      color,
      r * 0.088,
      [
        [s * (x + r), y, z - 0.072 * r],
        [s * (x + r * 1.39), y + 0.04 * r, z - 0.792 * r],
        [s * (x + r * 1.51), y + 0.18 * r, z - 3.08 * r],
      ],
      7,
    );
  }
  const gap = x - r;
  p.line(gold, 0.09 * r, [
    [-gap, y, z],
    [0, y + r * 0.114, z + 0.069 * r],
    [gap, y, z],
  ]);
}
function tinyPaw(p, x, y, z, r, c) {
  p.ball(c, x, y, z, 0.43 * r, 0.315 * r, 0.15 * r, 9);
  for (let j = -1; j < 2; j++)
    p.ball(c, x + j * 0.39 * r, y + (0.51 - 0.125 * Math.abs(j)) * r, z, 0.154 * r, 0.192 * r, 0.144 * r, 7, [0, 0, -j * 0.33]);
}
function silhouette(kind, coat, top, bottom, accent, hair) {
  const suit = kind === 'catsuit',
    girl = kind === 'girl',
    clerk = kind === 'clerk',
    woman = kind === 'woman';
  if (girl || clerk || woman) {
    lathe(
      coat,
      [
        [0.265, 0.001, 0.001, bottom],
        [0.273, 0.195, 0.173, bottom],
        [0.28, 0.21, 0.183, bottom],
        [0.297, 0.214, 0.185, bottom],
        [0.304, 0.211, 0.184, cream],
        [0.315, 0.207, 0.182, cream],
        [0.319, 0.205, 0.18, top],
        [0.335, 0.203, 0.176, top],
        [0.39, 0.176, 0.155, top],
        [0.466, 0.139, 0.133, top],
        [0.523, 0.122, 0.116, top],
      ],
      40,
      0.03,
    );
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12;
      coat.ball(cream, 0.19 * sin(a), 0.35, 0.17 * cos(a), 0.008, 0.008, 0.008, 7);
    }
    if (clerk) {
      egg(coat, cream, 0, 0.418, 0.141, 0.128, 0.132, 0.046, 18, [-0.23, 0, 0], 0.18);
      for (let s of sides) coat.branch(cream, [0.074 * s, 0.61, 0.078], [0.058 * s, 0.475, 0.155], 0.016, 0.018);
      coat.box(bottom, 0, 0.402, 0.19, 0.13, 0.069, 0.01, 0.004);
      tinyPaw(coat, 0, 0.393, 0.2, 0.045, accent);
      bow(coat, 0, 0.524, 0.149, 0.044, accent);
    } else if (girl) {
      coat.line(
        0xbc6543,
        0.008,
        [
          [-0.118, 0.618, 0.039],
          [-0.08, 0.578, 0.107],
          [0, 0.492, 0.148],
          [0.108, 0.412, 0.131],
          [0.145, 0.391, 0.079],
        ],
        12,
      );
      egg(coat, 0xffc659, 0.111, 0.398, 0.148, 0.072, 0.061, 0.039, 12, [0, 0.35, 0]);
      for (const s of sides)
        egg(coat, 0xffc659, 0.111 + s * 0.045, 0.445, 0.143 - s * 0.011, 0.022, 0.029, 0.02, 10, [0, 0.13, -s * 0.39], 0.39);
      for (const s of sides) coat.ball(ink, 0.121 + s * 0.026, 0.403, 0.184 - s * 0.009, 0.006, 0.008, 0.005, 8);
      coat.ball(0xc86448, 0.121, 0.39, 0.187, 0.006, 0.004, 0.004, 7);
      bow(coat, -0.009, 0.563, 0.119, 0.053, bottom, -0.07);
    } else {
      lathe(coat, [
        [0.454, 0.147, 0.14, accent],
        [0.477, 0.14, 0.138, accent],
        [0.496, 0.137, 0.131, accent],
      ]);
      bow(coat, 0.043, 0.479, 0.134, 0.047, accent);
      flower(coat, -0.085, 0.55, 0.099, 0.033);
      for (let j = 0; j < 3; j++) coat.ball(gold, 0, 0.581 - 0.033 * j, 0.118, 0.009, 0.009, 0.011, 8);
    }
  } else if (suit) {
    egg(coat, blend(bottom, top), 0, 0.467, 0, 0.16, 0.192, 0.139, 20, null, 0.14);
    egg(coat, cream, 0, 0.454, 0.104, 0.127, 0.15, 0.055, 18);
    coat.line(
      bottom,
      0.037,
      [
        [0, 0.371, -0.082],
        [0.091, 0.361, -0.202],
        [0.175, 0.408, -0.257],
        [0.203, 0.554, -0.244],
        [0.16, 0.603, -0.235],
      ],
      16,
    );
    const nodes = [
      [0.123, 0.371, -0.235],
      [0.198, 0.478, -0.259],
      [0.196, 0.56, -0.244],
    ];
    for (const [x, y, z] of nodes) coat.ball(accent, x, y, z, 0.039, 0.034, 0.04, 10);
    coat.ball(cream, 0.157, 0.603, -0.236, 0.046, 0.044, 0.045, 12);
    lathe(coat, [
      [0.55, 0.14, 0.115, rose],
      [0.6, 0.128, 0.11, rose],
    ]);
    coat.ball(gold, 0, 0.552, 0.145, 0.035, 0.035, 0.031, 12);
    coat.line(0x914528, 0.003, [
      [-0.027, 0.549, 0.165],
      [0, 0.549, 0.176],
      [0.027, 0.549, 0.165],
    ]);
  } else {
    lathe(coat, [
      [0.314, 0.096, 0.085, bottom],
      [0.323, 0.137, 0.112, bottom],
      [0.341, 0.148, 0.121, bottom],
      [0.43, 0.146, 0.122, bottom],
      [0.45, 0.14, 0.12, top],
      [0.5, 0.135, 0.12, top],
    ]);
    if (kind === 'boy') {
      for (const s of sides) {
        coat.line(
          bottom,
          0.021,
          [
            [0.092 * s, 0.616, 0.06],
            [0.079 * s, 0.56, 0.099],
            [0.072 * s, 0.495, 0.132],
          ],
          10,
        );
        coat.ball(gold, 0.072 * s, 0.516, 0.143, 0.013, 0.013, 0.009, 9);
      }
      coat.box(bottom, 0, 0.468, 0.117, 0.186, 0.128, 0.04, 0.014);
      coat.box(0x6997da, 0, 0.456, 0.141, 0.116, 0.069, 0.015, 0.006);
      tinyPaw(coat, 0, 0.453, 0.151, 0.042, cream);
    } else {
      lathe(coat, [
        [0.353, 0.154, 0.129, top],
        [0.374, 0.158, 0.13, top],
        [0.379, 0.158, 0.13, cream],
        [0.39, 0.155, 0.128, cream],
        [0.395, 0.155, 0.128, top],
        [0.468, 0.141, 0.128, top],
        [0.532, 0.134, 0.117, top],
      ]);
      for (const s of sides)
        coat.line(cream, 0.012, [
          [0.099 * s, 0.619, 0.06],
          [0.079 * s, 0.572, 0.094],
          [0, 0.491, 0.132],
        ]);
      for (let j = 0; j < 3; j++) coat.ball(gold, 0, 0.48 - 0.036 * j, 0.128, 0.009, 0.009, 0.009, 8);
      bow(coat, 0, 0.569, 0.118, 0.051, accent);
      coat.box(cream, -0.085, 0.466, 0.103, 0.049, 0.049, 0.016, 0.006, [0, -0.51, 0]);
    }
  }
}
function style(model, head, p, kind, hair, top, bottom, accent, merge) {
  const girl = kind === 'girl',
    clerk = kind === 'clerk',
    woman = kind === 'woman',
    boy = kind === 'boy';
  const tint = blend(hair, new T.Color(hair).multiplyScalar(1.68));
  if (kind === 'catsuit') {
    egg(p, blend(bottom, top), 0, 0.018, -0.075, 0.258, 0.249, 0.217, 26);
    p.hoop(top, 0, -0.004, 0.08, 0.204, 0.04, null, 40);
    p.hoop(cream, 0, -0.004, 0.105, 0.192, 0.019, null, 40);
    for (const s of sides) {
      const rot = [0.045, 0, -s * 0.41];
      egg(p, top, s * 0.161, 0.213, -0.059, 0.074, 0.116, 0.065, 16, rot, 0.48);
      egg(p, petal, s * 0.165, 0.232, -0.009, 0.042, 0.064, 0.028, 12, rot, 0.37);
      for (let i = -1; i <= 1; i++) {
        const y = -0.063 + i * 0.023;
        p.line(
          0x753c32,
          0.0035,
          [
            [s * 0.14, y, 0.158],
            [s * 0.19, y, 0.137],
            [s * 0.24, y + i * 0.022, 0.117],
          ],
          6,
        );
      }
    }
    for (let j = -1; j <= 1; j++) egg(p, accent, j * 0.049, 0.225, 0.045, 0.011, 0.05, 0.017, 12, [-0.67, 0, -j * 0.13]);
    return;
  }
  egg(p, tint, 0, 0.046, -0.057, 0.233, 0.209, 0.212, 24);
  // Rounded fringe, with parted locks and a pressed groove along the parting.
  for (const s of sides) {
    egg(p, tint, 0.194 * s, 0.055, 0.063, 0.042, 0.112, 0.052, 14, [0.096, 0, 0.31 * s], -0.18);
    egg(p, tint, 0.107 * s, 0.144, 0.089, 0.106, 0.088, 0.093, 16, [0, 0.25 * s, -s * 0.28]);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.062,
      z = 0.168 - x * x * 2.28 - (boy ? 0.015 : 0),
      y = 0.126 + (i % 2 ? 0.012 : 0) - (boy ? 0.008 : 0);
    const a = girl || clerk ? -0.16 + 0.13 * (i - 2) : -0.68;
    egg(p, tint, x, y, z, 0.051 + (girl ? 0 : 0.015), 0.081, 0.053, 14, [0.12, 0.14 * (i - 2), a], -0.18);
  }
  if (girl || clerk)
    for (const s of sides) {
      const joint = put(head, new T.Group(), 0.197 * s, girl ? 0.054 : 0.012, -0.056),
        pigtail = new Parts();
      if (girl) {
        egg(pigtail, tint, 0.071 * s, -0.012, -0.019, 0.09, 0.117, 0.085, 16, [-0.18, 0, 0.31 * s], 0.21);
        egg(pigtail, tint, 0.094 * s, -0.096, -0.029, 0.054, 0.073, 0.059, 12, [-0.1, 0, 0.43 * s]);
        bow(pigtail, 0.048 * s, 0.04, 0.047, 0.059, bottom, s * 0.25);
      } else {
        for (let i = 0; i < 5; i++)
          egg(
            pigtail,
            tint,
            s * (0.029 + 0.007 * i),
            -0.041 - i * 0.037,
            -0.004,
            0.053 - 0.004 * i,
            0.055 - 0.004 * i,
            0.05,
            12,
            [0, 0, s * (i % 2 ? 0.57 : -0.57)],
          );
        bow(pigtail, s * 0.062, -0.163, 0.033, 0.038, accent, s * 0.25);
        egg(pigtail, hair, 0.071 * s, -0.211, 0, 0.025, 0.039, 0.035, 10);
      }
      merge(joint, pigtail);
      model.bows.push(joint);
    }
  if (woman) {
    egg(p, tint, 0, -0.047, -0.119, 0.225, 0.195, 0.133, 22);
    egg(p, tint, 0.023, 0.221, -0.108, 0.127, 0.103, 0.123, 18, [0.1, 0, 0.11]);
    p.hoop(accent, 0.019, 0.194, -0.108, 0.112, 0.016, [pi * 0.5, 0, 0]);
    for (const s of sides) {
      p.hoop(gold, 0.213 * s, -0.092, 0.016, 0.019, 0.005, null, 14);
      p.ball(cream, 0.213 * s, -0.113, 0.017, 0.011);
    }
    for (let j = 0; j < 2; j++)
      egg(p, accent, -0.154 + j * 0.057, 0.163 + 0.035 * j, 0.14, 0.024, 0.059, 0.021, 10, [0, 0, j ? -0.37 : 0.67]);
    flower(p, -0.149, 0.126, 0.17, 0.046);
  } else if (clerk) {
    egg(p, blend(0x338667, 0x65b68a), 0.016, 0.202, -0.024, 0.238, 0.095, 0.211, 24, [0.09, 0, -0.11]);
    egg(p, top, 0.058, 0.296, -0.038, 0.027, 0.027, 0.025, 9);
    p.hoop(cream, 0, 0.174, -0.019, 0.191, 0.012, [pi * 0.5, 0, 0], 30);
    flower(p, -0.144, 0.161, 0.155, 0.051, cream);
  } else if (boy) {
    egg(p, blend(bottom, 0x7395db), 0, 0.192, -0.036, 0.233, 0.119, 0.225, 22);
    egg(p, bottom, 0, 0.178, 0.159, 0.221, 0.027, 0.132, 22, [0.127, 0, 0]);
    egg(p, top, 0, 0.307, -0.039, 0.029, 0.018, 0.03);
    for (let i = -1; i < 2; i++)
      p.line(0x7ea4ed, 0.003, [
        [0, 0.307, -0.036],
        [0.099 * i, 0.274, 0.109],
        [0.16 * i, 0.192, 0.147 - 0.062 * i * i],
      ]);
    p.ball(cream, 0, 0.233, 0.18, 0.037, 0.036, 0.011);
    tinyPaw(p, 0, 0.23, 0.191, 0.034, accent);
  } else if (girl) flower(p, -0.147, 0.124, 0.167, 0.04);
  else {
    specs(p, 0.08, -0.011, 0.218, 0.053, 0x3f3640);
    egg(p, tint, -0.06, 0.207, 0.089, 0.14, 0.058, 0.089, 16, [0.26, -0.06, -0.24], -0.17);
  }
}
export function buildHuman(kind) {
  const [scale, skin, hair, top, bottom, accent] = outfits[kind] || outfits.girl;
  const child = scale <= 0.8,
    dress = ['woman', 'girl', 'clerk'].includes(kind),
    suit = kind === 'catsuit';
  const root = new T.Group(),
    spin = put(root, new T.Group(), 0, 0.55),
    body = put(spin, new T.Group(), 0, -0.55),
    head = put(body, new T.Group(), 0, 0.85),
    mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.71 });
  root.name = 'Clay resident · ' + kind;
  root.scale.setScalar(scale);
  head.scale.setScalar(child ? 1.113 : 1);
  const model = {
    kind,
    root,
    spin,
    body,
    head,
    arms: [],
    legs: [],
    bows: [],
    meshes: [],
    shadow: contact(root, 0, 0.013, 0, 0.68, 0.47),
    height: (child ? 1.3 : 1.25) * scale,
    gait: 0,
    angles: { arm: [0, 0], leg: [0, 0], lean: 0, lift: 0 },
  };
  function merge(group, b) {
    const m = b.finish(group, mat, true, false);
    model.meshes.push(m);
    return m;
  }
  const coat = new Parts(),
    face = new Parts(),
    eyes = new Parts();
  const skinTint = blend(new T.Color(skin).multiplyScalar(0.86), skin);
  for (const s of sides) {
    const leg = put(body, new T.Group(), s * 0.081, 0.34, 0),
      boot = new Parts(),
      arm = put(body, new T.Group(), s * 0.146, 0.623, 0),
      sleeve = new Parts();
    model.legs.push(leg);
    model.arms.push(arm);
    const shoe = kind === 'man' ? 0x683d30 : suit ? cream : kind === 'boy' ? accent : top;
    boot.cyl(dress ? skin : bottom, 0, -0.115, 0, 0.063, 0.05, 0.235, 14);
    boot.cyl(suit ? bottom : cream, 0, -0.214, 0, 0.053, 0.054, 0.105, 14);
    boot.hoop(suit ? accent : top, 0, -0.168, 0, 0.053, 0.006, [pi * 0.5, 0, 0], 14);
    egg(boot, shoe, 0, -0.283, 0.026, 0.067, 0.054, 0.098, 12);
    boot.box(suit ? cream : kind === 'man' ? ink : cream, 0, -0.323, 0.026, 0.132, 0.033, 0.191, 0.015);
    if (suit) for (let j = -1; j < 2; j++) boot.ball(cream, j * 0.034, -0.287, 0.093, 0.026, 0.033, 0.034, 8);
    else for (let j = 0; j < 2; j++) boot.box(cream, 0, -0.239 - 0.007 * j, 0.043 + 0.026 * j, 0.086, 0.012, 0.013, 0.004);
    merge(leg, boot);
    egg(sleeve, top, 0.013 * s, -0.056, 0, 0.066, 0.092, 0.068, 14);
    sleeve.cyl(suit || kind === 'man' ? top : skin, 0.017 * s, -0.155, 0, 0.044, 0.04, 0.15, 12);
    sleeve.cyl(suit ? accent : cream, 0.017 * s, -0.121, 0, 0.055, 0.054, 0.028, 14);
    if (kind === 'man' || suit) sleeve.cyl(cream, 0.017 * s, -0.213, 0, 0.045, 0.045, 0.027, 12);
    egg(sleeve, suit ? cream : skinTint, 0.018 * s, -0.252, 0.004, 0.052, 0.058, 0.049, 12);
    sleeve.ball(suit ? cream : skin, 0.001 * s, -0.24, 0.043, 0.02, 0.027, 0.019, 8);
    merge(arm, sleeve);
    arm.rotation.z = s * 0.133;
  }
  egg(coat, top, 0, 0.506, 0, 0.149, 0.189, 0.121, 18, null, 0.084);
  coat.cyl(skin, 0, 0.676, 0, 0.064, 0.07, 0.134, 14);
  for (const s of sides) egg(coat, cream, 0.045 * s, 0.599, 0.092, 0.064, 0.047, 0.026, 12, [0.13, 0, s * 0.29]);
  silhouette(kind, coat, top, bottom, accent, hair);
  merge(body, coat);
  // Continuous peach cheeks. Set all accents into the curved surface.
  egg(face, skinTint, 0, -0.008, 0.014, 0.216, 0.198, 0.197, 34, null, 0.103);
  for (const s of sides) {
    if (!suit) face.ball(skin, 0.209 * s, -0.044, 0.012, 0.037, 0.043, 0.031, 10);
    if (!suit) face.ball(0xf49b85, 0.218 * s, -0.042, 0.032, 0.017, 0.025, 0.014, 8);
    eye(eyes, s, 0.08, 0, 0.194, child ? 0.033 : 0.03, 0.31, 0x9a4423, dress);
    face.line(
      hair,
      0.005,
      [
        [s * 0.057, 0.038, 0.199],
        [s * 0.078, 0.045, 0.192],
        [s * 0.103, 0.038, 0.184],
      ],
      7,
    );
    egg(face, 0xff8b7e, 0.132 * s, -0.063, 0.162, 0.034, 0.017, 0.011, 12, [0, s * 0.62, 0]);
    if (kind === 'boy' || kind === 'clerk')
      for (let j = 0; j < 3; j++)
        face.ball(0xb76442, s * (0.112 + 0.014 * j), -0.05 + (j % 2) * 0.006, 0.182 - j * 0.009, 0.0038, 0.0038, 0.0038, 6);
  }
  egg(face, suit ? 0xd66951 : 0xf5a481, 0, -0.041, 0.209, 0.013, 0.01, 0.009);
  if (child || suit) {
    egg(face, 0x8a3a37, 0, -0.081, 0.197, 0.026, 0.019, 0.008, 12, [0.3, 0, 0], -0.31);
    egg(face, 0xff8b8a, 0, -0.09, 0.2, 0.015, 0.008, 0.005, 10, [0.31, 0, 0]);
  } else
    face.line(0x8a3a37, 0.005, [
      [-0.031, -0.067, 0.198],
      [0, -0.082, 0.2],
      [0.031, -0.067, 0.198],
    ]);
  style(model, head, face, kind, hair, top, bottom, accent, merge);
  merge(head, face);
  model.eyeMesh = merge(head, eyes);
  model.eyeMesh.position.y = -0.012;
  return model;
}
// Little Go tutor. The two paws present opposite colours, so the role reads even with labels hidden.
export function buildBear(root) {
  root.name = 'Kuma · Go tutor';
  const body = new Parts(),
    head = put(root, new T.Group(), 0, 1.148, 0),
    face = new Parts(),
    eyes = new Parts(),
    arms = [];
  const honey = blend(0xa05232, 0xda8950),
    sable = 0x693930,
    jade = 0x2b8a85;
  egg(body, honey, 0, 0.477, -0.01, 0.322, 0.382, 0.254, 24, null, 0.17);
  lathe(
    body,
    [
      [0.307, 0.21, 0.17, jade],
      [0.32, 0.328, 0.261, jade],
      [0.337, 0.34, 0.269, 0x236b68],
      [0.361, 0.341, 0.274, cream],
      [0.377, 0.34, 0.27, jade],
      [0.47, 0.333, 0.267, jade],
      [0.625, 0.32, 0.256, jade],
      [0.763, 0.294, 0.215, jade],
      [0.835, 0.259, 0.179, jade],
      [0.847, 0.152, 0.138, cream],
    ],
    32,
  );
  egg(body, cream, 0, 0.587, 0.226, 0.167, 0.211, 0.058, 16);
  for (const s of sides) {
    body.line(
      0x185e5c,
      0.016,
      [
        [s * 0.2, 0.753, 0.14],
        [s * 0.128, 0.633, 0.268],
        [0, 0.467, 0.284],
      ],
      12,
    );
    egg(body, honey, s * 0.164, 0.197, 0.026, 0.133, 0.191, 0.135, 16);
    egg(body, honey, s * 0.164, 0.113, 0.101, 0.154, 0.115, 0.176, 16);
    for (let j = -1; j <= 1; j++) body.ball(0xeaa767, s * 0.164 + 0.063 * j, 0.123, 0.239, 0.04, 0.048, 0.039, 9);
    const arm = put(root, new T.Group(), s * 0.294, 0.714, 0),
      hand = new Parts();
    egg(hand, jade, 0, -0.066, 0, 0.138, 0.166, 0.139, 16);
    hand.cyl(cream, 0, -0.147, 0, 0.124, 0.116, 0.045, 14);
    egg(hand, honey, 0, -0.253, 0, 0.119, 0.166, 0.113, 14);
    egg(hand, 0xffc47e, 0, -0.292, -0.074, 0.076, 0.099, 0.041, 11);
    hand.ball(s > 0 ? cream : ink, 0, -0.39, -0.065, 0.087, 0.082, 0.051, 15);
    hand.ball(s > 0 ? white : 0x8e87a3, -0.027, -0.421, -0.109, 0.017, 0.013, 0.008, 8);
    for (let j = -1; j <= 1; j++) hand.ball(0xe7a467, j * 0.044, -0.342, -0.103, 0.024, 0.029, 0.023, 8);
    hand.finish(arm, clay, true);
    arms.push(arm);
    egg(face, honey, s * 0.318, 0.239, -0.035, 0.142, 0.15, 0.103, 20, [0, s * 0.21, -0.24 * s]);
    egg(face, 0x994c33, s * 0.33, 0.244, 0.037, 0.097, 0.103, 0.042, 16, [0, s * 0.21, -0.24 * s]);
    egg(face, 0xf5ad83, s * 0.33, 0.244, 0.052, 0.082, 0.089, 0.04, 16, [0, s * 0.21, -0.24 * s]);
  }
  tinyPaw(body, 0, 0.61, 0.288, 0.081, 0xe89738);
  for (let i = 0; i < 2; i++) body.ball(gold, 0, 0.45 - 0.045 * i, 0.269, 0.017, 0.017, 0.015, 9);
  body.hoop(0xe85942, 0, 0.833, 0, 0.254, 0.052, [pi * 0.5, 0, 0], 32);
  bow(body, 0, 0.744, 0.266, 0.105, 0xf9724c);
  body.ball(0xb5663d, 0, 0.393, -0.265, 0.084);
  body.finish(root, clay, true);
  egg(face, honey, 0, 0, 0, 0.428, 0.356, 0.34, 32, null, 0.083);
  egg(face, cream, 0, -0.104, 0.289, 0.208, 0.136, 0.105, 22);
  egg(face, sable, 0, -0.049, 0.385, 0.064, 0.044, 0.027, 16, null, -0.21);
  face.ball(0xe09565, -0.014, -0.034, 0.409, 0.014, 0.008, 0.004, 8);
  for (const s of sides) {
    eye(eyes, s, 0.158, 0, 0.318, 0.043, 0.284, 0x9a4423);
    egg(face, 0xf5866e, 0.255 * s, -0.063, 0.277, 0.056, 0.029, 0.018, 13, [0, s * 0.57, 0]);
    face.line(
      sable,
      0.007,
      [
        [0, -0.072, 0.395],
        [0, -0.116, 0.395],
        [s * 0.04, -0.143, 0.388],
        [s * 0.084, -0.119, 0.381],
      ],
      11,
    );
    face.line(
      sable,
      0.009,
      [
        [s * 0.115, 0.119, 0.311],
        [s * 0.147, 0.136, 0.293],
        [s * 0.184, 0.12, 0.289],
      ],
      7,
    );
  }
  specs(face, 0.158, 0.025, 0.366, 0.112, 0x52312d);
  // Mint beret with an ivory Go stone on top.
  egg(face, blend(0x207372, 0x4ba79e), -0.047, 0.321, -0.052, 0.255, 0.092, 0.232, 22, [0.056, 0, 0.18]);
  egg(face, cream, -0.067, 0.411, -0.043, 0.043, 0.021, 0.044, 11);
  flower(face, -0.189, 0.3, 0.136, 0.054, cream);
  face.finish(head, clay, true);
  const blink = eyes.finish(head, enamel, false, false);
  blink.position.y = 0.022;
  root.userData.tutor = { head, blink, arms };
  return root;
}
export function animateBear(root, t, reducedMotion) {
  const { arms, head, blink } = root.userData.tutor;
  const u = reducedMotion ? 0 : t;
  head.rotation.set(-0.055 + 0.031 * sin(u * 2.32), -0.152 + 0.182 * sin(u * 0.87), 0.043 * cos(u * 1.533));
  blink.scale.y = Math.max(0.09, Math.min(1, Math.abs((u % 4.15) - 3.26) * 10));
  arms[0].rotation.set(-1.83 + 0.091 * cos(u * 2), -0.16, -0.27);
  arms[1].rotation.set(-1.19 + 0.137 * sin(u * 1.42), 0.11, 0.335);
}
// Apricot's head centre sits 0.082 above and 0.057 behind the head hinge.
// Cache costume parts across owner changes. Pick geometry stays on the underlying rig.
const costume = new Map();
function attach(model, parent, builder, key, material = clay) {
  if (!costume.has(key)) {
    const p = new Parts();
    builder(p);
    costume.set(key, p.geo());
  }
  const mesh = new T.Mesh(costume.get(key), material);
  mesh.userData.roleProp = true;
  mesh.name = 'Wardrobe · ' + key;
  parent.add(mesh);
  return mesh;
}
export function decorateRole(model, kind) {
  if (model.clayRole === kind) return;
  model.clayRole = kind;
  if (kind === 'coach') {
    attach(
      model,
      model.head,
      (p) => {
        const red = 0xe14258;
        // Slight taper follows the forehead. The emblem sits on the front, with the knot behind the ear.
        lathe(
          p,
          [
            [0.135, 0.194, 0.163, red],
            [0.14, 0.193, 0.16, red],
            [0.146, 0.19, 0.157, cream],
            [0.151, 0.188, 0.155, red],
            [0.174, 0.178, 0.146, red],
            [0.18, 0.176, 0.143, cream],
            [0.185, 0.17, 0.142, red],
          ],
          36,
        );
        p.ball(cream, 0, 0.16, 0.154, 0.03, 0.029, 0.012, 14);
        tinyPaw(p, 0, 0.154, 0.168, 0.026, red);
        for (const s of sides)
          egg(p, red, -0.104 + s * 0.031, 0.101, -0.131, 0.026, 0.083, 0.013, 11, [0.27, 0, s * 0.4], 0.27);
        p.ball(red, -0.104, 0.16, -0.127, 0.04, 0.032, 0.033, 12);
      },
      'relay',
    ).position.z = -0.057;
  } else if (kind === 'teacher') {
    attach(model, model.head, (p) => specs(p, 0.0716, 0.089, 0.125, 0.052, ink), 'reader', enamel);
    attach(
      model,
      model.legs[1],
      (p) => {
        p.branch(0x563a27, [0, -0.141, 0.043], [0, -0.457, 0.043], 0.011, 0.006);
        p.ball(gold, 0, -0.456, 0.043, 0.019, 0.02, 0.019, 10);
        p.ball(cream, 0, -0.471, 0.043, 0.013, 0.012, 0.012, 9);
      },
      'pointer',
    );
  } else if (kind === 'owner') {
    // The original crown is a child of this joint. Replace it without modifying its shared geometry.
    if (model.crown) model.crown.visible = false;
    attach(
      model,
      model.head,
      (p) => {
        lathe(
          p,
          [
            [0.213, 0.07, 0.065, 0xa76420],
            [0.223, 0.076, 0.072, gold],
            [0.23, 0.075, 0.072, cream],
            [0.236, 0.077, 0.073, gold],
            [0.248, 0.078, 0.073, 0xffc64e],
          ],
          26,
        );
        for (let i = 0; i < 6; i++) {
          const a = (tau * i) / 6,
            x = 0.064 * sin(a),
            z = 0.064 * cos(a);
          egg(p, 0xffbe3d, x, 0.252, z, 0.03, 0.034, 0.028, 10, null, 0.42);
          p.ball(cream, x, 0.282, z, 0.011, 0.011, 0.011, 9);
        }
        egg(p, 0xff5576, 0, 0.249, 0.082, 0.014, 0.017, 0.01, 10);
      },
      'queen',
      enamel,
    ).position.z = -0.057;
  }
}
