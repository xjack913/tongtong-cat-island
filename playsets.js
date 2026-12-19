// Hand-built playsets. Keep a single mesh per rigid assembly, independent of pick and motion code.
import * as T from 'three';
import { Parts, pi, tau, clay, timber, enamel, put, bloom } from './art-mesh.js';
const { sin, cos } = Math;
const ivory = 0xfff4d8,
  honey = 0xf2ad61,
  cherry = 0xdb4758,
  tea = 0x317e78,
  cedar = 0x914a2b,
  oak = 0xc67039,
  ink = 0x462c32,
  gold = 0xffc445,
  brass = 0xce7f26,
  navy = 0x474275,
  pink = 0xffa89e,
  leaf = 0x659945;
const sides = [-1, 1],
  flat = [pi / 2, 0, 0],
  across = [0, 0, pi / 2];
const clayLamp = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.44,
  emissive: 0xffab38,
  emissiveIntensity: 0.47,
});
const cache = new Map();
function toy(key, make) {
  if (!cache.has(key)) {
    const p = new Parts();
    make(p);
    cache.set(key, p.geo());
  }
  const m = new T.Mesh(cache.get(key), timber);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function gradient(lo, hi, mid, h) {
  const a = new T.Color(lo),
    b = new T.Color(hi),
    o = new T.Color();
  return (x, y, z) => o.copy(a).lerp(b, Math.max(0, Math.min(1, 0.52 + (y - mid) / h)));
}
function stamp(b, x, y, z, r, c) {
  b.ball(c, x, y - 0.17 * r, z, 0.62 * r, 0.48 * r, 0.115 * r, 10);
  for (let i = -1; i <= 1; i++)
    b.ball(c, x + i * 0.55 * r, y + (0.53 - 0.19 * Math.abs(i)) * r, z, 0.223 * r, 0.287 * r, 0.119 * r, 8, [0, 0, -i * 0.46]);
}
function star(b, x, y, z, r, c = gold) {
  const outline = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (2 * pi * i) / 10,
      s = r * (i % 2 ? 0.54 : 1);
    if (!i) outline.moveTo(0, r);
    else outline.lineTo(s * sin(a), s * cos(a));
  }
  outline.closePath();
  b.add(
    new T.ExtrudeGeometry(outline, { depth: r * 0.18, bevelSegments: 2, bevelSize: r * 0.085, bevelThickness: r * 0.09 }),
    c,
    x,
    y,
    z,
  );
}
function badge(b, x, y, z, r, c) {
  b.cyl(brass, x, y, z, r, r, r * 0.23, 16, flat);
  b.cyl(c, x, y, z + r * 0.143, r * 0.86, r * 0.87, r * 0.11, 16, flat);
  stamp(b, x, y, z + r * 0.21, r * 0.81, ivory);
}
function finial(b, x, h, z, w, c) {
  b.cyl(cedar, x, h / 2, z, w * 0.78, w, h, 10);
  b.cyl(c, x, 0.09, z, w * 1.23, w * 1.4, 0.18, 10);
  for (const y of [0.18, h - 0.06]) b.cyl(honey, x, y, z, w * 1.22, w * 1.22, 0.039, 10);
  b.ball(gold, x, h, z, w * 1.17, w * 1.26, w * 1.17, 10);
}
function kitty(b, x, y, z, r, fur = 0xffac50) {
  for (const s of sides) {
    b.cyl(fur, x + s * r * 0.66, y + r * 0.64, z, 0.1 * r, 0.44 * r, r * 0.93, 10, [0, 0, -s * 0.22]);
    b.cyl(pink, x + s * r * 0.695, y + r * 0.698, z + r * 0.165, 0.01 * r, 0.255 * r, r * 0.556, 8, [0, 0, -s * 0.22]);
  }
  b.ball(fur, x, y, z, r, r * 0.822, r * 0.53, 18);
  for (const s of sides) {
    b.ball(ink, x + s * r * 0.391, y + 0.032 * r, z + 0.49 * r, 0.1 * r, 0.122 * r, 0.056 * r, 10);
    b.ball(0xffffff, x + s * r * 0.391 - 0.026 * r, y + 0.081 * r, z + 0.536 * r, 0.032 * r, 0.032 * r, 0.02 * r, 6);
    b.ball(0xff8171, x + s * r * 0.616, y - 0.165 * r, z + 0.42 * r, 0.142 * r, 0.075 * r, 0.047 * r, 8, [0, 0.32 * s, 0]);
    b.ball(ivory, x + s * r * 0.145, y - 0.209 * r, z + 0.504 * r, 0.22 * r, 0.164 * r, 0.09 * r, 10);
  }
  b.ball(ink, x, y - 0.12 * r, z + 0.593 * r, 0.087 * r, 0.062 * r, 0.036 * r, 8);
  if (fur !== ivory)
    for (let k = -1; k <= 1; k++)
      b.ball(0xc87037, x + 0.201 * k * r, y + 0.576 * r, z + 0.36 * r, 0.055 * r, 0.188 * r, 0.034 * r, 7, [
        -0.51,
        0,
        -0.22 * k,
      ]);
}
export function goban(table, lines, stars) {
  const b = new Parts();
  for (const x of [-0.61, 0.61])
    for (const z of [-0.61, 0.61]) {
      b.ball(cedar, x, 0.117, z, 0.127, 0.108, 0.127, 10);
      b.cyl(oak, x, 0.327, z, 0.12, 0.073, 0.417, 12);
      b.cyl(brass, x, 0.21, z, 0.086, 0.095, 0.045, 10);
      b.cyl(cedar, x, 0.509, z, 0.151, 0.141, 0.064, 12);
    }
  b.box(cedar, 0, 0.557, 0, 1.61, 0.116, 1.61, 0.038);
  b.box(tea, 0, 0.606, 0, 1.654, 0.062, 1.654, 0.028);
  b.box(0xeaa661, 0, 0.695, 0, 1.7, 0.15, 1.7, 0.035);
  for (const s of sides) {
    b.box(0xffd485, 0, 0.69, s * 0.849, 1.55, 0.025, 0.009);
    for (let j = 0; j < 3; j++) b.box(0xc7874d, s * (0.565 + j * 0.048), 0.696, 0.851, 0.018, 0.108, 0.014);
  }
  badge(b, 0, 0.62, 0.851, 0.109, tea);
  const step = 1.48 / (lines - 1);
  for (let k = 0; k < lines; k++) {
    const a = k * step - 0.74;
    b.box(ink, 0, 0.773, a, 1.485, 0.005, 0.012);
    b.box(ink, a, 0.773, 0, 0.012, 0.005, 1.485);
  }
  for (const at of stars)
    b.cyl(ink, (at % lines) * step - 0.74, 0.777, Math.floor(at / lines) * step - 0.74, 0.025, 0.025, 0.006, 10);
  // A tiny corner joseki, positioned on exact line intersections.
  for (const [u, v, white] of [
    [2, 2, 0],
    [1, 2, 1],
    [2, 3, 1],
    [3, 2, 0],
    [3, 3, 0],
    [4, 3, 1],
    [6, 6, 1],
    [5, 6, 0],
  ]) {
    if (u >= lines || v >= lines) continue;
    b.ball(white ? 0xfffbeb : 0x353146, u * step - 0.74, 0.8, v * step - 0.74, 0.071, 0.029, 0.071, 12);
  }
  b.finish(table, enamel);
}
export function pennant(c, h = 1) {
  return toy('koi' + c + '-' + h, (b) => {
    b.cyl(cedar, 0, h / 2, 0, 0.022, 0.031, h, 9);
    b.cyl(tea, 0, 0.062, 0, 0.051, 0.087, 0.124, 10);
    b.ball(gold, 0, h, 0, 0.05, 0.051, 0.05, 9);
    b.line(
      honey,
      0.009,
      [
        [0.018, h - 0.03, 0],
        [0.058, h - 0.129, 0],
        [0.018, h - 0.211, 0],
      ],
      5,
    );
    b.ball(c, 0.232, h - 0.121, 0, 0.189, 0.087, 0.055, 13);
    for (const s of sides) {
      b.ball(c, 0.424, h - 0.119 + s * 0.047, 0, 0.093, 0.036, 0.024, 8, [0, 0, s * 0.54]);
      b.ball(ivory, 0.127, h - 0.107, 0.047 * s, 0.033, 0.033, 0.012, 8);
      b.ball(ink, 0.121, h - 0.104, 0.057 * s, 0.017, 0.017, 0.008, 7);
      for (let k = 0; k < 3; k++)
        b.line(
          ivory,
          0.006,
          [
            [0.192 + k * 0.049, h - 0.174, 0.04 * s],
            [0.214 + k * 0.049, h - 0.121, 0.054 * s],
            [0.192 + k * 0.049, h - 0.068, 0.04 * s],
          ],
          6,
        );
    }
  });
}
export function springboard(group, pivot, cushion, x, z, h, lane, c, top) {
  const b = new Parts(),
    D = x + lane.run,
    W = lane.deck,
    R = lane.R,
    L = lane.board;
  const grade = h < 0.8 ? 1 : h < 1.3 ? 2 : 3,
    wood = [0, 0x448868, 0xad5425, 0xa43747][grade];
  b.box(cedar, D + W / 2, top + h - 0.108, z, W + 0.05, 0.082, 0.91, 0.026);
  b.box(0xffdf99, D + W / 2, top + h - 0.039, z, W + 0.06, 0.075, 0.94, 0.026);
  for (const s of sides) {
    for (const px of [D + 0.068, D + W - 0.068]) {
      b.cyl(wood, px, top + (h - 0.09) / 2, z + s * 0.352, 0.055, 0.074, h - 0.09, 10);
      b.cyl(brass, px, top + 0.066, z + s * 0.352, 0.091, 0.106, 0.132, 10);
      if (h > 0.8) {
        b.cyl(wood, px, top + h + 0.105, z + s * 0.42, 0.027, 0.037, 0.212, 8);
        b.ball(gold, px, top + h + 0.225, z + s * 0.42, 0.043, 0.043, 0.043, 8);
      }
    }
    if (h > 0.8) {
      b.branch(c, [D + 0.067, top + h + 0.212, z + s * 0.42], [D + W - 0.067, top + h + 0.212, z + s * 0.42], 0.027);
      for (const q of sides)
        b.branch(
          oak,
          [D + W * 0.5 - q * (W * 0.5 - 0.067), top + 0.15, z + s * 0.352],
          [D + W * 0.5 + q * (W * 0.5 - 0.067), top + h - 0.141, z + s * 0.352],
          0.027,
        );
      badge(b, D + W / 2, top + h * 0.51, z + s * 0.38, 0.129, c);
    }
    b.box(c, D + W * 0.5, top + h - 0.104, z + s * 0.461, W + 0.053, 0.101, 0.035, 0.009);
    b.branch(wood, [x, top, z + s * 0.249], [D, top + h, z + s * 0.249], 0.035);
  }
  for (let j = 0; j < grade; j++) star(b, D + W * 0.5 + (j - (grade - 1) * 0.5) * 0.163, top + h - 0.101, z + 0.478, 0.055);
  const len = Math.hypot(lane.run, h),
    ang = Math.atan2(h, lane.run),
    n = Math.max(5, Math.round(len / 0.15));
  b.box(cedar, x + lane.run / 2, top + h / 2 - 0.063, z, len, 0.08, 0.498, 0.014, [0, 0, ang]);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n;
    b.box(k % 2 ? 0xe8a962 : 0xf3c07d, x + lane.run * t, top + h * t - 0.014, z, len / n - 0.006, 0.039, 0.46, 0.009, [
      0,
      0,
      ang,
    ]);
    if (k % 2 === 0) b.box(wood, x + lane.run * t, top + h * t + 0.01, z, 0.018, 0.021, 0.418, 0.005, [0, 0, ang]);
  }
  b.finish(group);
  const board = new Parts();
  board.box(c, (L - 0.12) / 2, 0, 0, L + 0.12, 0.054, 0.442, 0.021);
  for (const s of sides) board.box(ivory, L - 0.067, 0.028, s * 0.087, 0.091, 0.006, 0.032, 0, [0, -s * 0.4, 0]);
  board.cyl(brass, -0.048, -0.034, 0, 0.042, 0.042, 0.498, 10, flat);
  board.finish(pivot);
  const pad = new Parts();
  for (let k = 0; k < 12; k++) {
    const a = (tau * k) / 12;
    pad.ball(k % 2 ? ivory : c, R * 0.704 * cos(a), R * 0.699, R * 0.704 * sin(a), 0.045, 0.045, 0.045, 6);
  }
  pad.hoop(ivory, 0, R * 0.483, 0, 0.877 * R, 0.015, flat, 30);
  pad.ball(c, 0, R, 0.035, 0.096, 0.009, 0.064, 11);
  for (let i = -1; i <= 1; i++) pad.ball(c, 0.08 * i, R - 0.006, -0.079 + 0.035 * Math.abs(i), 0.035, 0.012, 0.034, 8);
  pad.finish(cushion, clay, false);
}
export function measure(ruler, h, c) {
  const b = new Parts();
  b.box(navy, 0, h / 2, 0, 0.515, h, 0.06, 0.027);
  for (const s of sides) b.box(c, s * 0.239, h / 2, 0.02, 0.036, h, 0.032, 0.011);
  b.box(cedar, 0, 0.036, 0, 0.72, 0.072, 0.36, 0.022);
  b.box(honey, 0, 0.083, 0, 0.655, 0.039, 0.25, 0.018);
  b.box(c, 0, h + 0.032, 0, 0.566, 0.098, 0.167, 0.034);
  kitty(b, 0, h + 0.216, 0, 0.238);
  for (const s of sides) b.ball(ivory, s * 0.134, h + 0.082, 0.1, 0.062, 0.047, 0.049, 8);
  b.finish(ruler);
}

function molding(b, w, y, z, h, c) {
  b.box(cedar, 0, y, z, w, h, 0.108, 0.045);
  b.box(c, 0, y + h * 0.5, z, w + 0.1, 0.072, 0.169, 0.022);
  b.box(honey, 0, y - h * 0.5, z, w + 0.05, 0.073, 0.16, 0.022);
  for (const s of sides) b.box(c, s * (w * 0.5 - 0.03), y, z + 0.039, 0.077, h, 0.099, 0.029);
}
// Backdrop stays behind the two landing surfaces. Pleats are sewn together at the waist.
export function theatre(stage, back) {
  const s = new Parts(),
    b = new Parts(),
    light = new Parts();
  for (const [w, d, y, z] of [
    [3.22, 1.1, 0, 0],
    [1.6, 0.8, 0.27, -0.1],
  ]) {
    s.box(cedar, 0, y + 0.116, z, w, 0.232, d, 0.038);
    const n = Math.round(w / 0.198);
    for (let k = 0; k < n; k++)
      s.box(
        k % 2 ? 0xae5c38 : 0xc97948,
        -w * 0.5 + ((k + 0.5) * w) / n,
        y + 0.119,
        z + d / 2,
        w / n - 0.003,
        0.186,
        0.024,
        0.01,
      );
    s.box(gold, 0, y + 0.222, z, w + 0.045, 0.033, d + 0.04, 0.015);
    s.box(0xf1b878, 0, y + 0.249, z, w + 0.057, 0.042, d + 0.056, 0.017);
    s.box(cherry, 0, y + 0.034, z + d / 2, 0.998 * w, 0.04, 0.045, 0.011);
    const nBulbs = w > 2 ? 10 : 5;
    for (let k = -nBulbs; k <= nBulbs; k++) {
      if (k === 0 || Math.abs(k) === 7) star(s, k * 0.153, y + 0.128, z + d / 2 + 0.019, 0.075);
      else light.ball(ivory, k * 0.153, y + 0.126, z + d / 2 + 0.015, 0.025, 0.025, 0.018, 6);
    }
  }
  const curtain = new Parts();
  curtain.box(gradient(0x383579, 0x78558e, 0, 1.87), 0, 0.906, -0.102, 3.19, 1.72, 0.092, 0.035);
  for (let k = 0; k < 18; k++) {
    const x = 0.93 * sin(k * 2.39),
      y = 0.48 + 1.11 * ((k * 0.57) % 1);
    if (k % 3 === 0) star(curtain, x, y, -0.041, 0.048);
    else curtain.ball(ivory, x, y, -0.039, 0.017, 0.017, 0.012, 6);
  }
  for (const q of sides) {
    finial(curtain, 1.634 * q, 1.84, -0.043, 0.087, navy);
    for (let j = 0; j < 6; j++) {
      const fold = new T.SphereGeometry(1, 10, 14),
        a = fold.attributes.position;
      for (let k = 0; k < a.count; k++) {
        const t = 0.5 + a.getY(k) * 0.5;
        const u = Math.abs(2 * t - 1),
          width = 0.44 + 0.56 * u;
        a.setXYZ(
          k,
          (1.29 + width * (0.29 - j * 0.141)) * q + a.getX(k) * 0.116 * width,
          1.63 * t + 0.113,
          0.029 + a.getZ(k) * 0.084,
        );
      }
      fold.computeVertexNormals();
      curtain.add(fold, gradient(j % 2 ? 0x91203f : 0xb52d52, j % 2 ? 0xe5576f : 0xf28880, 0.924, 1.63));
    }
    curtain.box(gold, q * 1.262, 0.925, 0.079, 0.456, 0.058, 0.109, 0.025);
    bloom(curtain, q * 1.196, 0.925, 0.143, 0.099, -0.08);
    curtain.line(honey, 0.015, [
      [1.195 * q, 0.923, 0.154],
      [1.1 * q, 0.831, 0.15],
      [1.08 * q, 0.655, 0.143],
    ]);
    curtain.ball(gold, 1.08 * q, 0.655, 0.146, 0.044, 0.09, 0.042, 8);
    curtain.ball(0xd93b58, q * 0.802, 1.668, 0.061, 0.855, 0.18, 0.108, 16);
    curtain.line(
      gold,
      0.017,
      [
        [0, 1.694, 0.158],
        [q * 0.8, 1.485, 0.139],
        [q * 1.61, 1.672, 0.133],
      ],
      20,
    );
    for (let i = 1; i <= 7; i++) {
      const x = i * 0.2 * q;
      b.ball(0xffe09a, x, 1.45 + 0.185 * ((Math.abs(x) - 0.8) / 0.8) ** 2, 0.137, 0.026, 0.026, 0.026, 7);
    }
    star(curtain, q * 1.319, 2.008, 0.029, 0.124);
  }
  curtain.box(cedar, 0, 1.773, -0.06, 3.54, 0.124, 0.26, 0.049);
  curtain.box(0xffbf47, 0, 1.865, -0.04, 3.56, 0.073, 0.159, 0.026);
  for (let j = -11; j <= 11; j++) if (Math.abs(j) > 6) b.ball(ivory, j * 0.149, 1.852, 0.061, 0.033, 0.033, 0.032, 7);
  curtain.box(0xb42b53, 0, 1.981, -0.034, 1.86, 0.498, 0.148, 0.064);
  bloom(curtain, 0, 2.227, 0.045, 0.091, -0.23);
  s.finish(stage);
  light.finish(stage, clayLamp, false);
  curtain.finish(back);
  b.finish(back, clayLamp, false);
}
export function seat(c) {
  return toy('dahlia' + c, (b) => {
    b.cyl(c, 0, 0.043, 0, 0.204, 0.191, 0.075, 22);
    b.ball(c, 0, 0.065, 0, 0.213, 0.044, 0.213, 14);
    b.hoop(ivory, 0, 0.046, 0, 0.207, 0.008, flat, 18);
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8;
      b.ball(ivory, 0.169 * sin(a), 0.091, 0.169 * cos(a), 0.011, 0.008, 0.023, 6, [0, a, 0]);
    }
    b.ball(honey, 0, 0.108, 0, 0.018, 0.009, 0.018, 7);
  });
}
export function writingDesk(isDiary) {
  return toy(isDiary ? 'diary' : 'school', (b) => {
    const accent = isDiary ? 0x9e5383 : 0x317c79;
    for (const s of sides) {
      b.box(cedar, s * 0.208, 0.033, 0, 0.063, 0.06, 0.346, 0.016);
      for (const t of sides) b.cyl(oak, 0.208 * s, 0.136, 0.124 * t, 0.028, 0.032, 0.196, 9);
      b.box(honey, 0.208 * s, 0.206, 0, 0.069, 0.05, 0.306, 0.013);
    }
    b.box(accent, 0, 0.201, 0, 0.457, 0.073, 0.301, 0.011);
    b.ball(brass, 0, 0.204, -0.153, 0.035, 0.017, 0.016, 8);
    b.box(oak, 0, 0.25, 0, 0.562, 0.048, 0.369, 0.021);
    b.box(0xf9c381, 0, 0.273, 0, 0.549, 0.029, 0.356, 0.014);
    b.box(isDiary ? cherry : navy, 0, 0.291, -0.016, 0.359, 0.011, 0.247, 0.004);
    for (const s of sides) {
      b.box(ivory, 0.085 * s, 0.301, -0.016, 0.167, 0.013, 0.228, 0.006, [0, 0, 0.04 * s]);
      for (let i = 0; i < 4; i++) b.box(i === 0 ? cherry : 0x8999ab, 0.081 * s, 0.312, 0.047 - 0.039 * i, 0.117, 0.002, 0.005);
    }
    b.branch(gold, [0.192, 0.299, -0.118], [0.232, 0.299, 0.054], 0.011);
    b.branch(ink, [0.232, 0.299, 0.054], [0.238, 0.299, 0.081], 0.011, 0.001);
    b.ball(cherry, 0.192, 0.299, -0.118, 0.011, 0.011, 0.012, 7);
    b.cyl(accent, -0.222, 0.329, 0.088, 0.039, 0.032, 0.082, 10);
    b.cyl(ivory, -0.222, 0.37, 0.088, 0.04, 0.042, 0.012, 10);
    for (let j = -1; j <= 1; j++)
      b.branch(
        [cherry, navy, honey][j + 1],
        [-0.222 + 0.013 * j, 0.354, 0.088],
        [-0.222 + 0.037 * j, 0.43 - 0.017 * j, 0.088],
        0.007,
      );
  });
}
export function classroom(board, desk, random) {
  const b = new Parts(),
    d = new Parts();
  for (const s of sides) {
    finial(b, 1.56 * s, 1.947, -0.055, 0.073, tea);
    b.box(0xda8850, s * 1.531, 1.147, -0.021, 0.107, 1.394, 0.143, 0.029);
    b.box(honey, 1.526 * s, 0.89, 0.055, 0.047, 0.382, 0.021, 0.008);
    bloom(b, 1.538 * s, 1.739, 0.067, 0.103, -0.171);
  }
  b.box(cedar, 0, 1.15, -0.019, 3.225, 1.349, 0.109, 0.034);
  b.box(0xeda95f, 0, 0.465, 0.021, 3.251, 0.078, 0.269, 0.027);
  b.box(0xfcce84, 0, 1.82, -0.011, 3.283, 0.105, 0.229, 0.024);
  for (let i = 0; i < 21; i++) {
    const x = (i - 10) * 0.159;
    b.cyl(i % 2 ? 0x377b73 : 0x439a8d, x, 1.935, -0.024, 0.081, 0.081, 0.531, 10, [pi / 2 + 0.13, 0, 0]);
    b.cyl(tea, x, 1.9, 0.241, 0.081, 0.081, 0.029, 12, flat);
    b.ball(0x95d3ac, x, 1.904, 0.258, 0.041, 0.04, 0.016, 7);
  }
  b.box(0x286859, 0, 2.017, -0.171, 3.41, 0.089, 0.101, 0.031);
  b.box(cedar, 0, 2.041, 0.27, 1.53, 0.433, 0.119, 0.05);
  for (let i = 0; i < 3; i++) b.cyl([ivory, pink, gold][i], -0.515 + 0.212 * i, 0.522, 0.11, 0.016, 0.016, 0.165, 8, across);
  b.box(tea, 0.72, 0.554, 0.091, 0.245, 0.072, 0.115, 0.02);
  b.box(ivory, 0.72, 0.516, 0.091, 0.25, 0.024, 0.119, 0.007);
  d.box(cedar, 0, 0.058, 0, 1.01, 0.116, 0.533, 0.026);
  d.box(oak, 0, 0.299, 0, 0.932, 0.411, 0.465, 0.032);
  d.box(tea, 0, 0.3, 0.234, 0.817, 0.296, 0.03, 0.014);
  d.box(0xf9cd8d, 0, 0.503, 0, 1.067, 0.077, 0.564, 0.029);
  badge(d, 0, 0.305, 0.247, 0.121, cherry);
  for (const s of sides) bloom(d, s * 0.319, 0.31, 0.262, 0.071, -0.13);
  for (let i = 0; i < 8; i++)
    d.box(
      i % 2 ? 0xfff4dd : 0xf2dcbb,
      -0.178 + (random() - 0.5) * 0.04,
      0.552 + i * 0.023,
      (random() - 0.5) * 0.04,
      0.34,
      0.022,
      0.26,
      0.004,
      [0, (random() - 0.5) * 0.3, 0],
    );
  d.branch(cherry, [0.03, 0.559, 0.159], [0.189, 0.559, 0.087], 0.014);
  d.ball(0xe44b45, 0.332, 0.625, -0.061, 0.084, 0.09, 0.084, 12);
  d.branch(cedar, [0.332, 0.699, -0.061], [0.347, 0.76, -0.061], 0.01);
  d.ball(leaf, 0.379, 0.73, -0.059, 0.052, 0.018, 0.031, 9, [0, 0, 0.48]);
  b.finish(board);
  d.finish(desk);
}
export function bookcase(g) {
  const b = new Parts();
  b.box(cedar, 0, 0.616, -0.161, 0.916, 1.19, 0.059, 0.019);
  for (const s of sides) b.box(oak, s * 0.432, 0.6, 0, 0.062, 1.184, 0.342, 0.013);
  for (let i = 0; i < 4; i++) b.box(i === 3 ? tea : honey, 0, 0.08 + 0.371 * i, 0, 0.94, 0.073, 0.385, 0.02);
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 7; k++) {
      const h = 0.197 + 0.027 * ((k + row * 2) % 4),
        x = 0.108 * (k - 3),
        base = 0.115 + 0.371 * row;
      b.box([cherry, honey, tea, navy, 0x8a80bd, leaf][(row * 3 + k) % 6], x, base + h * 0.5, 0.04, 0.098, h, 0.236, 0.009);
      b.box(ivory, x, base + h - 0.056, 0.158, 0.065, 0.039, 0.006);
      b.box(brass, x, base + 0.043, 0.158, 0.095, 0.016, 0.005);
    }
  b.finish(g);
}
export function journal(book) {
  const b = new Parts();
  // Stack of cloth-bound volumes, gilt page edges and a little folding music stand.
  for (let i = 0; i < 3; i++) {
    const rot = [0, [0.06, -0.135, 0.066][i], 0];
    b.box([tea, cherry, navy][i], 0, 0.074 + i * 0.136, 0, 0.738, 0.142, 0.394, 0.026, rot);
    b.box(ivory, 0.023, 0.074 + i * 0.136, 0.012, 0.666, 0.083, 0.411, 0.012, rot);
  }
  b.box(cedar, 0, 0.471, 0, 0.789, 0.137, 0.303, 0.023);
  const a = -0.32;
  b.box(0x9f4c73, 0, 0.979, -0.058, 1.581, 1.094, 0.099, 0.047, [a, 0, 0]);
  for (const s of sides) {
    b.box(0xffd893, s * 0.359, 0.98, -0.008, 0.716, 1, 0.051, 0.022, [a, 0, 0]);
    b.box(ivory, s * 0.352, 0.986, 0.001, 0.696, 0.966, 0.028, 0.012, [a, 0, 0]);
  }
  b.box(honey, 0, 0.984, 0.027, 0.022, 0.964, 0.015, 0.004, [a, 0, 0]);
  for (let j = -2; j <= 2; j++) b.hoop(brass, 0, 0.916 + j * 0.127, 0.036 - j * 0.042, 0.051, 0.008, flat, 12);
  b.box(cherry, 0.477, 0.463, 0.204, 0.093, 0.203, 0.019, 0.008, [a, 0, 0]);
  for (let j = 0; j < 3; j++)
    b.box([tea, pink, honey][j], 0.761, 1.224 - j * 0.17, -0.105 + j * 0.057, 0.106, 0.111, 0.016, 0.006, [a, 0, 0]);
  bloom(b, -0.678, 1.433, -0.116, 0.093, -0.25);
  b.finish(book);
}
export function readingLight() {
  const g = new T.Group(),
    b = new Parts(),
    lit = new Parts();
  b.cyl(tea, 0, 0.079, 0, 0.13, 0.192, 0.158, 14);
  b.cyl(cedar, 0, 0.661, 0, 0.033, 0.051, 1.12, 10);
  b.cyl(honey, 0, 1.131, 0, 0.148, 0.072, 0.089, 14);
  lit.ball(0xffe6ab, 0, 1.34, 0, 0.167, 0.22, 0.167, 18);
  for (let k = -2; k <= 2; k++) {
    const h = k * 0.066;
    b.hoop(0xda7541, 0, 1.34 + h, 0, 0.167 * Math.sqrt(1 - (h / 0.22) ** 2), 0.007, flat, 18);
  }
  b.cyl(navy, 0, 1.548, 0, 0.068, 0.228, 0.147, 18);
  b.hoop(gold, 0, 1.479, 0, 0.222, 0.011, flat, 20);
  b.ball(gold, 0, 1.65, 0, 0.047, 0.056, 0.047, 8);
  b.finish(g);
  lit.finish(g, clayLamp, false);
  return g;
}

export function laurels(podium, cup, blocks, medals, board) {
  const p = new Parts(),
    c = new Parts(),
    b = new Parts();
  for (const { rank, x, h } of blocks) {
    const jewel = medals[rank - 1];
    p.box(cedar, x, 0.041, 0, 0.836, 0.08, 0.724, 0.025);
    p.box(ivory, x, h * 0.5, 0, 0.812, h, 0.707, 0.056);
    p.box(jewel, x, h - 0.015, 0, 0.836, 0.091, 0.737, 0.032);
    p.box(rank === 1 ? 0xffdb87 : 0xfff1d3, x, h + 0.021, 0, 0.811, 0.027, 0.694, 0.01);
    for (const s of sides) {
      p.box(jewel, x + s * 0.368, h * 0.485, 0.316, 0.045, h * 0.71, 0.065, 0.014);
      for (let j = 0; j < 3; j++)
        p.ball(jewel, x + s * (0.162 + j * 0.034), h * 0.48 + (j - 1) * 0.036, 0.359, 0.037, 0.018, 0.012, 8, [
          0,
          0,
          s * (0.48 + j * 0.36),
        ]);
    }
    p.hoop(brass, x, Math.max(0.17, h / 2), 0.354, 0.141, 0.014, null, 24);
  }
  // Handle, ribbon and pedestal are all part of one polished ceramic trophy.
  c.box(navy, 0, 0.071, 0, 0.51, 0.142, 0.483, 0.042);
  c.box(0xffdba1, 0, 0.312, 0, 0.416, 0.439, 0.4, 0.042);
  c.box(cedar, 0, 0.549, 0, 0.504, 0.102, 0.468, 0.028);
  c.cyl(brass, 0, 0.629, 0, 0.113, 0.196, 0.089, 20);
  c.cyl(gold, 0, 0.737, 0, 0.064, 0.071, 0.189, 14);
  c.ball(gold, 0, 0.827, 0, 0.123, 0.066, 0.123, 15);
  c.add(
    new T.LatheGeometry(
      [
        [0.023, 0.801],
        [0.139, 0.852],
        [0.217, 0.934],
        [0.256, 1.079],
        [0.266, 1.19],
        [0.238, 1.19],
        [0.17, 0.97],
        [0.08, 0.922],
        [0, 0.916],
      ].map(([r, h]) => new T.Vector2(r, h)),
      28,
    ),
    gradient(0xbe611f, 0xffdf71, 1.03, 0.39),
  );
  c.hoop(gold, 0, 1.189, 0, 0.253, 0.023, flat, 26);
  star(c, 0, 1.064, 0.252, 0.096, ivory);
  for (const s of sides) {
    c.line(
      gold,
      0.027,
      [
        [s * 0.222, 1.114, 0],
        [s * 0.381, 1.15, 0],
        [s * 0.399, 1.037, 0],
        [s * 0.301, 0.921, 0],
        [s * 0.172, 0.9, 0],
      ],
      15,
    );
    c.box(s === 1 ? tea : cherry, s * 0.158, 0.744, 0.13, 0.075, 0.282, 0.017, 0.006, [0.1, 0, s * 0.25]);
  }
  badge(c, 0, 0.328, 0.202, 0.135, cherry);
  molding(b, 2.576, 2.15, -0.077, 1.507, navy);
  for (const s of sides) {
    finial(b, s * 1.143, 1.411, -0.056, 0.073, navy);
    b.branch(cedar, [s * 1.14, 1, -0.061], [s * 0.71, 1.398, -0.067], 0.046);
    bloom(b, s * 1.23, 2.877, 0.017, 0.101, -0.07);
  }
  for (let k = -6; k <= 6; k++)
    b.box(k % 2 ? 0x6661a3 : navy, k * 0.202, 2.984, -0.078, 0.195, 0.095, 0.387, 0.029, [0.126, 0, 0]);
  b.box(0x332f61, 0, 3.046, -0.139, 2.683, 0.071, 0.1, 0.03);
  p.finish(podium);
  c.finish(cup, enamel);
  b.finish(board);
}
export function stadium(sign) {
  const b = new Parts(),
    lights = new Parts();
  for (const s of sides) {
    finial(b, s * 2.1, 2.15, -0.035, 0.112, cherry);
    b.branch(cedar, [s * 2.09, 0.575, 0], [s * 1.71, 0.982, 0], 0.055);
    b.box(0xb46738, s * 2.102, 0.239, -0.035, 0.341, 0.114, 0.335, 0.028);
  }
  b.box(0xa25130, 0, 1.497, -0.044, 4.857, 1.077, 0.193, 0.076);
  b.box(0xffd695, 0, 1.497, 0.023, 4.71, 1.021, 0.119, 0.051);
  b.box(cherry, 0, 0.98, -0.04, 4.93, 0.121, 0.247, 0.036);
  b.box(0x923b29, 0, 2.018, -0.036, 5.048, 0.166, 0.464, 0.043);
  // Rounded festival awning above the still-live sign.
  for (let j = -9; j <= 9; j++) {
    const x = j * 0.262,
      col = j % 2 ? 0xff695b : ivory;
    b.box(col, x, 2.123, -0.036, 0.258, 0.112, 0.641, 0.049, [0.239, 0, 0]);
    b.ball(col, x, 2.016, 0.251, 0.132, 0.112, 0.06, 9);
    if (j % 2 === 0) lights.ball(0xffdf83, x, 0.981, 0.084, 0.039, 0.039, 0.03, 8);
  }
  for (const s of sides) {
    bloom(b, s * 2.323, 1.508, 0.126, 0.159, -0.136);
    b.cyl(0xd56a43, s * 2.08, 0.193, 0.102, 0.195, 0.141, 0.373, 14);
    b.hoop(ivory, s * 2.08, 0.33, 0.102, 0.19, 0.015, flat, 16);
    for (let j = -2; j <= 2; j++) {
      const h = 0.481 + 0.109 * Math.cos(j * 1.96);
      b.ball(leaf, s * 2.08 + j * 0.056, h - 0.038, 0.089, 0.084, 0.19, 0.072, 7, [0, 0, -j * 0.33]);
      bloom(b, s * 2.08 + j * 0.083, h + 0.074, 0.157, 0.079, -0.47, j % 2 ? 0xfff9da : 0xff91a1);
    }
  }
  b.finish(sign);
  lights.finish(sign, clayLamp, false);
}
// Silk cord at the inner edge, outside the seven running lines.
export function raceTrim(group, track, top) {
  const b = new Parts();
  const { center, inner, straight } = track;
  for (const s of sides) {
    b.branch(
      0xffdb88,
      [center.x - straight, top + 0.016, center.z + s * (inner - 0.063)],
      [center.x + straight, top + 0.016, center.z + s * (inner - 0.063)],
      0.025,
      0.025,
      8,
    );
    b.add(new T.TorusGeometry(inner - 0.063, 0.026, 7, 44, pi), 0xffdb88, center.x + straight * s, top + 0.016, center.z, [
      pi / 2,
      0,
      (-s * pi) / 2,
    ]);
    for (let i = 0; i < 24; i++) {
      const x = center.x - straight + (i + 0.5) * ((2 * straight) / 24);
      b.box(ivory, x, top + 0.017, center.z + s * (inner - 0.213), 0.146, 0.014, 0.04, 0);
    }
    for (let i = 0; i < 17; i++) {
      const a = ((i + 0.5) / 17) * pi,
        dx = (inner - 0.213) * s * sin(a),
        dz = (inner - 0.213) * cos(a);
      b.box(ivory, center.x + straight * s + dx, top + 0.017, center.z + dz, 0.143, 0.014, 0.04, 0, [0, a * s, 0]);
    }
  }
  b.finish(group, clay, false);
}
export function cone() {
  return toy('surveyCone', (b) => {
    b.box(ink, 0, 0.029, 0, 0.309, 0.058, 0.309, 0.019);
    b.cyl(cherry, 0, 0.199, 0, 0.032, 0.122, 0.312, 12);
    b.cyl(ivory, 0, 0.215, 0, 0.063, 0.084, 0.066, 12);
    b.cyl(gold, 0, 0.361, 0, 0.039, 0.044, 0.031, 10);
    b.ball(gold, 0, 0.4, 0, 0.054, 0.062, 0.054, 9);
  });
}
export function blockade() {
  return toy('workBarrier', (b) => {
    for (const s of sides) {
      b.box(cedar, s * 0.351, 0.25, 0, 0.069, 0.463, 0.069, 0.014);
      b.box(tea, s * 0.351, 0.033, 0, 0.15, 0.065, 0.233, 0.012);
      b.ball(gold, s * 0.351, 0.538, 0, 0.057, 0.066, 0.056, 9);
    }
    b.box(ink, 0, 0.369, 0, 0.898, 0.223, 0.069, 0.014);
    for (let i = -2; i <= 2; i++) b.box(gold, 0.152 * i, 0.369, 0.035, 0.078, 0.21, 0.017, 0.005, [0, 0, -0.43]);
    badge(b, 0, 0.369, 0.065, 0.131, cherry);
  });
}
