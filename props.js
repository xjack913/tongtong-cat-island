import * as T from 'three';
import { Parts, bloom, pi, tau, clay, timber, enamel, put } from './art-mesh.js';

const oak = 0xae6b39,
  bark = 0x794327,
  light = 0xf1c481,
  paper = 0xfff1cd,
  rose = 0xed6171;
const sides = [-1, 1];
// 靜態道具只保留一份幾何，會搖晃、升降的部分仍有自己的旋轉點。
const catalog = new Map();
function toy(id, make, material = timber) {
  if (!catalog.has(id)) {
    const parts = new Parts();
    make(parts);
    catalog.set(id, parts.geo());
  }
  const mesh = new T.Mesh(catalog.get(id), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
function paw(p, x, y, z, r, c, a = 0) {
  p.ball(c, x, y, z, r * 0.49, r * 0.39, r * 0.126, 8, [a, 0, 0]);
  for (let k = -1; k <= 1; k++) {
    const d = r * (0.65 - 0.15 * Math.abs(k));
    p.ball(c, x + k * r * 0.47, y + d * Math.cos(a), z + d * Math.sin(a), r * 0.193, r * 0.232, r * 0.098, 7, [a, 0, -k * 0.3]);
  }
}
export function makeBench(w = 0.9) {
  return toy('bench' + w, (b) => {
    for (let j = -1; j <= 1; j++) b.box(j === 0 ? 0xd68945 : 0xdca05e, 0, 0.25, 0.099 * j, w, 0.049, 0.094, 0.009);
    b.box(oak, 0, 0.378, -0.14, w, 0.144, 0.046, 0.019, [-0.08, 0, 0]);
    for (let s of sides) {
      for (let z of [-0.108, 0.108]) b.box(bark, s * (w / 2 - 0.09), 0.115, z, 0.058, 0.23, 0.052, 0.009);
      b.box(bark, s * (w / 2 - 0.09), 0.302, -0.165, 0.054, 0.258, 0.04, 0.006);
      b.ball(light, s * (w / 2 - 0.09), 0.38, -0.113, 0.014);
    }
    paw(b, 0, 0.362, -0.113, 0.054, paper);
  });
}
export function makeBox() {
  return toy('box', (b) => {
    const d = 0.23;
    b.box(0x7d4724, 0, 0.011, 0, 0.46, 0.022, 0.46);
    for (const s of sides) {
      b.box(0xe7ad6d, 0, 0.15, s * d, 0.46, 0.3, 0.026, 0.006);
      b.box(0xc58649, s * d, 0.15, 0, 0.026, 0.3, 0.46, 0.006);
      b.box(0x99552f, 0, 0.291, s * d, 0.452, 0.008, 0.028);
      b.box(0xffdc9f, s * d, 0.164, 0, 0.027, 0.27, 0.057);
    }
    b.box(0xd08f4c, 0, 0.37, -0.3, 0.46, 0.019, 0.2, 0.005, [-0.9, 0, 0]);
    b.box(0xd08f4c, 0.3, 0.37, 0, 0.2, 0.019, 0.46, 0.005, [0, 0, -0.9]);
    b.box(paper, -0.07, 0.16, 0.245, 0.225, 0.141, 0.009, 0.004);
    paw(b, -0.07, 0.14, 0.252, 0.08, oak);
    b.box(0xffce8e, 0.133, 0.15, 0.244, 0.061, 0.3, 0.007);
    for (let i = -4; i <= 4; i++) b.box(0x9f6131, i * 0.047, 0.299, 0.231, 0.012, 0.003, 0.015);
  });
}
export function makeBowl(fill) {
  const food = fill === 0xb7834b;
  return toy(
    'bowl' + fill,
    (b) => {
      b.cyl(food ? 0xffa2a1 : 0x8cb7ed, 0, 0.04, 0, 0.116, 0.142, 0.077, 24);
      b.hoop(paper, 0, 0.077, 0, 0.112, 0.012, [pi / 2, 0, 0]);
      b.cyl(fill, 0, 0.078, 0, 0.106, 0.106, 0.009, 24);
      if (food)
        for (let k = 0; k < 12; k++) {
          const a = k * 2.4,
            d = Math.sqrt(k) * 0.024;
          b.ball(
            k % 2 ? 0x974816 : 0xc97e32,
            d * Math.cos(a),
            0.087 + (0.1 - d) * 0.22,
            d * Math.sin(a),
            0.02,
            0.014,
            0.022,
            6,
          );
        }
      else b.ball(0xebffff, -0.045, 0.085, 0.012, 0.022, 0.003, 0.012, 7);
      paw(b, 0, 0.03, 0.135, 0.037, paper, -0.31);
    },
    enamel,
  );
}
export function makeCushion(c) {
  return toy(
    'pouf' + c,
    (b) => {
      b.ball(c, 0, 0.042, 0, 0.217, 0.06, 0.217, 16);
      b.hoop(new T.Color(c).lerp(new T.Color(paper), 0.4), 0, 0.045, 0, 0.211, 0.009, [pi / 2, 0, 0]);
      b.ball(paper, 0, 0.096, 0, 0.022, 0.009, 0.022);
      for (let k = 0; k < 10; k++)
        b.ball(paper, 0.18 * Math.sin((tau * k) / 10), 0.077, 0.18 * Math.cos((tau * k) / 10), 0.007, 0.006, 0.007, 6);
    },
    clay,
  );
}
export function makeDesk() {
  return toy('writing', (b) => {
    for (let s of sides) for (let k of sides) b.box(bark, s * 0.218, 0.124, k * 0.134, 0.046, 0.249, 0.044, 0.007);
    b.box(oak, 0, 0.224, 0, 0.493, 0.057, 0.283, 0.01);
    b.box(0xe3a365, 0, 0.26, 0, 0.56, 0.044, 0.36, 0.013);
    b.box(0x48599d, 0, 0.284, 0.018, 0.36, 0.011, 0.244, 0.004);
    for (let s of sides) {
      b.box(paper, s * 0.087, 0.297, 0.02, 0.167, 0.016, 0.22, 0.005, [0, 0, s * 0.052]);
      for (let i = 0; i < 4; i++) b.box(0xafa1ac, 0.089 * s, 0.308, i * 0.038 - 0.04, 0.11, 0.002, 0.005, 0, [0, 0, s * 0.052]);
    }
    b.branch(0xffb637, [0.187, 0.298, 0.123], [0.237, 0.298, -0.045], 0.012);
    b.branch(bark, [0.187, 0.298, 0.123], [0.182, 0.298, 0.144], 0.012, 0.001);
    b.ball(rose, 0.237, 0.298, -0.045, 0.013);
  });
}
export function makeFish(c) {
  return toy(
    'koi' + c,
    (b) => {
      const spot = c === 0xff8a3d ? paper : 0xf26132;
      b.ball(c, 0, 0, 0, 0.055, 0.065, 0.126, 12);
      b.ball(spot, 0.011, 0.047, 0.037, 0.037, 0.022, 0.044, 8);
      b.ball(spot, -0.014, 0.041, -0.049, 0.032, 0.022, 0.032, 8);
      for (let s of sides) {
        b.ball(c, s * 0.026, 0, -0.137, 0.024, 0.024, 0.06, 8, [0, -s * 0.55, 0]);
        b.ball(paper, s * 0.053, 0.021, -0.013, 0.026, 0.009, 0.042, 7, [0, -s * 0.68, 0]);
        b.ball(0x36242d, s * 0.033, 0.036, 0.07, 0.009);
      }
    },
    enamel,
  );
}
export function makeYarn(c) {
  return toy(
    'yarn' + c,
    (b) => {
      b.ball(c, 0, 0.13, 0, 0.13, 0.13, 0.13, 14);
      const shade = new T.Color(c).lerp(new T.Color(paper), 0.37);
      for (let i = 0; i < 7; i++) b.hoop(shade, 0, 0.13, 0, 0.13, 0.007, [i * 0.37, i * 0.18, 0], 16);
      b.line(c, 0.008, [
        [0, 0.12, 0.126],
        [0, 0.025, 0.149],
        [0.14, 0.012, 0.165],
        [0.24, 0.012, 0.14],
      ]);
    },
    clay,
  );
}
export function makeFlag(color, height = 1) {
  return toy('flag' + color + '-' + height, (b) => {
    b.cyl(oak, 0, height / 2, 0, 0.019, 0.03, height, 9);
    b.cyl(light, 0, 0.06, 0, 0.05, 0.064, 0.12, 10);
    b.ball(0xffbd2b, 0, height, 0, 0.039);
    const flag = new T.Shape();
    flag.moveTo(0.018, 0);
    flag.quadraticCurveTo(0.16, 0.034, 0.379, -0.1);
    flag.quadraticCurveTo(0.208, -0.087, 0.018, -0.219);
    flag.closePath();
    b.add(
      new T.ExtrudeGeometry(flag, { depth: 0.012, bevelEnabled: false, curveSegments: 6 }),
      color,
      0,
      height - 0.036,
      -0.006,
    );
    paw(b, 0.119, height - 0.132, 0.009, 0.064, paper);
  });
}
export function makeLamp() {
  const group = new T.Group();
  group.add(
    toy('readingLight', (b) => {
      b.cyl(bark, 0, 0.043, 0, 0.143, 0.192, 0.085);
      b.cyl(oak, 0, 0.626, 0, 0.033, 0.048, 1.24);
      b.cyl(0xb47533, 0, 1.176, 0, 0.185, 0.097, 0.099, 16);
      b.cyl(0x45558c, 0, 1.495, 0, 0.064, 0.227, 0.164, 16);
      b.ball(light, 0, 1.594, 0, 0.044);
      for (let i = 0; i < 4; i++)
        b.cyl(bark, 0.146 * Math.sin(i * pi * 0.5), 1.317, 0.146 * Math.cos(i * pi * 0.5), 0.009, 0.009, 0.235, 5);
    }),
  );
  const lamp = new T.Mesh(
    new T.SphereGeometry(0.164, 20, 12),
    new T.MeshStandardMaterial({ color: paper, emissive: 0xffbc52, emissiveIntensity: 0.86 }),
  );
  put(group, lamp, 0, 1.32, 0);
  return group;
}
export function pondFlowers(g, x, y, z, r) {
  const p = new Parts();
  for (let k = 0; k < 4; k++) {
    const a = (0.16 + k * 0.47) * pi,
      u = x + r * 0.78 * Math.cos(a),
      v = z + r * 0.78 * Math.sin(a);
    p.ball(k % 2 ? 0x65a43e : 0x3a984f, u, y, v, 0.124, 0.012, 0.094, 10, [0, a, 0]);
    bloom(p, u, y + 0.034, v, 0.083, -1.25, k % 2 ? 0xffabbe : paper);
  }
  p.finish(g, clay, false);
}
// 讓動作和可點區域沿用場景裡的父物件。
export function shopDetails(stall, awning) {
  const b = new Parts(),
    shade = new Parts();
  for (let i = 0; i < 8; i++) {
    shade.ball(i % 2 ? paper : rose, -1.155 + i * 0.33, -0.178, 0.796, 0.165, 0.104, 0.027, 14);
  }
  shade.finish(awning);
  for (let k = -5; k <= 5; k++) b.box(k % 2 ? 0xb16d33 : 0xcf8648, k * 0.204, 0.274, 0.682, 0.197, 0.527, 0.026, 0.011);
  b.box(0x207b62, 0, 0.298, 0.703, 0.724, 0.37, 0.034, 0.017);
  paw(b, 0, 0.253, 0.731, 0.182, paper);
  for (let k of sides) {
    for (let j = 0; j < 3; j++) bloom(b, k * (0.748 + 0.125 * j), 0.411 - 0.075 * j, 0.72, 0.088, -0.37);
    b.cyl(bark, k * 0.57, 1.923, 0.278, 0.024, 0.024, 0.48);
  }
  b.ball(0x639430, -0.802, 0.852, 0.439, 0.044, 0.015, 0.023, 8, [0, 0, 0.48]);
  b.hoop(paper, 0.461, 0.746, 0.441, 0.06, 0.011, [pi / 2, 0, 0]);
  b.box(paper, 0.822, 0.713, 0.489, 0.082, 0.087, 0.007);
  b.finish(stall);
}
export function goDetails(table, bear) {
  const b = new Parts(),
    f = new Parts();
  b.box(bark, 0, 0.587, 0, 1.58, 0.067, 1.58, 0.022);
  for (let k of sides) {
    b.box(light, 0, 0.693, k * 0.854, 1.53, 0.032, 0.017);
    b.cyl(bark, k * 0.653, 0.095, 0.647, 0.086, 0.11, 0.08);
    f.ball(0xffffff, k * 0.146 - 0.008, 1.202, 0.323, 0.012);
    f.ball(0xf18975, k * 0.233, 1.092, 0.263, 0.049, 0.022, 0.017, 10, [0, k * 0.575, 0]);
    f.line(darkInk, 0.008, [
      [0, 1.088, 0.386],
      [k * 0.041, 1.034, 0.38],
      [k * 0.092, 1.053, 0.367],
    ]);
    f.ball(cream, k * 0.163, 0.135, 0.206, 0.071, 0.067, 0.036, 10);
  }
  f.hoop(0xe66e43, 0, 0.837, 0, 0.246, 0.038, [pi / 2, 0, 0]);
  f.ball(0xffd162, 0, 0.761, 0.235, 0.055);
  paw(f, 0, 0.51, 0.235, 0.102, cream);
  b.finish(table);
  f.finish(bear, clay);
}
const cream = 0xffebbf,
  darkInk = 0x593226;
export function jumpDetails(g, cushion, x, z, h, run, deck, color, r) {
  const b = new Parts(),
    pad = new Parts();
  for (let s of sides) {
    b.branch(oak, [x, 0.8, z + s * 0.266], [x + run, 0.8 + h, z + s * 0.266], 0.028);
    b.cyl(bark, x + run + deck * 0.5, 0.832, z + s * 0.311, 0.066, 0.084, 0.064);
    for (let k = 0; k < 3; k++) b.ball(cream, x + run + deck * (0.25 + k * 0.25), 0.8 + h - 0.1, z + s * 0.454, 0.018);
  }
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12;
    pad.ball(color, Math.cos(a) * r * 0.705, r * 0.71, Math.sin(a) * r * 0.705, 0.019, 0.019, 0.019, 6);
  }
  paw(pad, 0, r, 0.024, r * 0.31, color, -pi / 2);
  pad.finish(cushion, clay, false);
  b.finish(g);
}
export function stageDetails(stage, back) {
  const b = new Parts(),
    s = new Parts();
  for (let k = -8; k <= 8; k++) s.box(k % 2 ? 0xe3a35d : 0xcb823f, k * 0.182, 0.125, 0.551, 0.176, 0.211, 0.024, 0.008);
  for (let k of sides) {
    b.ball(0xbd3150, k * 1.03, 1.69, 0.075, 0.577, 0.17, 0.094, 14);
    b.box(light, k * 1.28, 0.947, 0.104, 0.63, 0.067, 0.033, 0.012);
    b.ball(0xffbc35, k * 1.123, 0.946, 0.144, 0.077);
    b.line(0xffd16c, 0.016, [
      [k * 1.11, 0.93, 0.156],
      [k * 1.002, 0.74, 0.152],
      [k * 0.984, 0.594, 0.158],
    ]);
    b.ball(light, k * 0.984, 0.594, 0.158, 0.036, 0.079, 0.04);
  }
  b.line(cream, 0.009, [
    [-1.55, 1.7, 0.132],
    [0, 1.56, 0.132],
    [1.55, 1.7, 0.132],
  ]);
  for (let j = -6; j <= 6; j++) b.ball(0xffdd94, j * 0.239, 1.568 + 0.123 * (j / 6) ** 2, 0.131, 0.026);
  b.finish(back);
  s.finish(stage);
}
export function diaryDetails(book) {
  const b = new Parts();
  for (let i = -2; i <= 2; i++) b.hoop(light, 0, 0.99 + i * 0.162, 0.061 - i * 0.054, 0.049, 0.009, [pi / 2, 0, 0], 12);
  b.box(rose, 0.524, 0.46, 0.174, 0.096, 0.22, 0.018, 0, [-0.32, 0, 0]);
  b.box(0x457338, 0, 0.085, 0, 0.679, 0.145, 0.442, 0.02);
  b.finish(book);
}
export function classDetails(board, desk) {
  const b = new Parts(),
    d = new Parts();
  b.box(oak, 0, 0.454, 0.079, 3.25, 0.06, 0.158, 0.013);
  b.box(paper, 0.83, 0.515, 0.092, 0.185, 0.028, 0.03, 0.006);
  b.box(rose, 0.535, 0.514, 0.096, 0.164, 0.027, 0.03, 0.006);
  b.box(0x9d6336, -0.907, 0.535, 0.096, 0.248, 0.096, 0.107, 0.017);
  b.box(cream, -0.907, 0.503, 0.096, 0.25, 0.03, 0.109, 0.008);
  for (let k of sides) bloom(b, k * 1.48, 1.74, 0.083, 0.095, -0.22);
  d.box(oak, 0, 0.26, 0.257, 0.87, 0.39, 0.034, 0.017);
  d.box(0xeab77c, 0, 0.26, 0.281, 0.801, 0.321, 0.026, 0.012);
  paw(d, 0, 0.208, 0.302, 0.153, paper);
  d.ball(0x659336, 0.356, 0.714, -0.062, 0.046, 0.015, 0.026, 9, [0, 0, 0.5]);
  d.finish(desk);
  b.finish(board);
}
export function medalDetails(podium, cup, blocks, medal) {
  const p = new Parts(),
    c = new Parts();
  for (const { rank, h, x } of blocks) {
    p.box(0xc17d42, x, 0.038, 0, 0.83, 0.068, 0.74, 0.018);
    for (let s of sides) p.box(medal[rank - 1], x + s * 0.353, h * 0.5, 0.361, 0.048, h * 0.88, 0.014);
  }
  c.hoop(0xffcf49, 0, 1.137, 0, 0.222, 0.017, [pi / 2, 0, 0]);
  paw(c, 0, 0.294, 0.216, 0.142, 0xeb9a24);
  c.finish(cup, enamel);
  p.finish(podium);
}
export function trackDetails(sign) {
  const b = new Parts();
  b.box(bark, 0, 1.52, 0.03, 4.78, 1.094, 0.124, 0.05);
  for (let s of sides) {
    b.cyl(oak, s * 2.254, 0.56, 0, 0.092, 0.128, 1.12);
    b.ball(0xffcf53, s * 2.25, 2.12, 0.031, 0.097);
    bloom(b, s * 2.302, 1.5, 0.14, 0.11, -0.24);
  }
  for (let i = -7; i <= 7; i++) b.box(i % 2 ? 0xdf5851 : paper, i * 0.304, 2.089, 0.043, 0.309, 0.077, 0.26, 0.014);
  b.finish(sign);
}
// Each snack is short lived and disposed by dropFood after the animation.
export function makeFood(kind) {
  const b = new Parts(),
    group = new T.Group();
  if (kind === 'fruit') {
    for (const s of sides) b.ball(0xef4c48, 0.025 * s, -0.003, 0, 0.057, 0.068, 0.067, 10);
    b.branch(bark, [0, 0.044, 0], [0.012, 0.091, 0], 0.009);
    b.ball(0x8bc145, -0.016, 0.082, 0, 0.036, 0.014, 0.018, 8, [0, 0, -0.34]);
    b.ball(paper, -0.039, 0.022, 0.058, 0.008, 0.012, 0.006, 6);
  } else if (kind === 'water') {
    b.cyl(0x87d9e9, 0, 0.011, 0, 0.043, 0.046, 0.152);
    b.ball(0xc3ecf1, 0, 0.086, 0, 0.043, 0.029, 0.043);
    b.cyl(0x286c9b, 0, 0.121, 0, 0.025, 0.025, 0.031);
    b.cyl(paper, 0, 0.016, 0, 0.047, 0.048, 0.057);
    paw(b, 0, 0.014, 0.049, 0.022, 0x49adca);
  } else {
    b.box(0xffad43, 0, 0.02, 0, 0.103, 0.158, 0.076, 0.011);
    b.box(paper, 0, 0.092, 0, 0.104, 0.015, 0.077, 0.004);
    b.line(rose, 0.006, [
      [0.024, 0.087, 0],
      [0.032, 0.145, 0],
      [0.067, 0.165, 0],
    ]);
    b.ball(paper, 0, 0.014, 0.036, 0.035, 0.035, 0.006);
    b.ball(0xe9752f, 0, 0.014, 0.04, 0.022, 0.023, 0.005);
    b.ball(0x6f9c42, 0.013, 0.037, 0.044, 0.013, 0.007, 0.004, 7, [0, 0, 0.5]);
  }
  b.finish(group, clay.clone());
  return group;
}
