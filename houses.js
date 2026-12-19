// The dimensions and origins are in island units. Front faces toward local +Z.
import * as T from 'three';
import { Parts, pi, tau, clay, timber, contact, put, bloom } from './art-mesh.js';
const L = [-1, 1],
  sideways = [0, 0, pi / 2],
  face = [pi / 2, 0, 0];
const bark = 0x734028,
  walnut = 0x542c20,
  honey = 0xbb713e,
  cream = 0xffeac0,
  ivory = 0xfff9e5,
  brass = 0xfdb83d,
  mint = 0x4ca698,
  darkMint = 0x246a62;
const glazed = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 });
const warm = new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xff8122, emissiveIntensity: 0.67, roughness: 0.47 });
const brassware = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.28 });
const { sin, cos } = Math;
function cut(b, colour, shape, x, y, z, depth, rounding = 0.007, angles = null) {
  const g = new T.ExtrudeGeometry(shape, {
    depth,
    curveSegments: 9,
    bevelEnabled: rounding > 0,
    bevelSize: rounding,
    bevelThickness: rounding,
    bevelSegments: 2,
  });
  b.add(g, colour, x, y, z, angles);
}
function arch(b, colour, x, y, z, r, length, depth) {
  const s = new T.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, length);
  s.absarc(0, length, r, pi, 0, true);
  s.lineTo(r, 0);
  s.closePath();
  cut(b, colour, s, x, y, z, depth);
}
function ear(b, c, s, x, y, z, h, depth) {
  const a = new T.Shape();
  a.moveTo(-0.57 * h, 0);
  a.quadraticCurveTo(-0.62 * h, 0.09 * h, s * 0.21 * h - 0.13 * h, 0.92 * h);
  a.quadraticCurveTo(0.21 * s * h, 1.08 * h, s * 0.21 * h + 0.13 * h, 0.92 * h);
  a.quadraticCurveTo(0.64 * h, 0.1 * h, 0.57 * h, 0);
  a.closePath();
  cut(b, c, a, x, y, z, depth, 0.046 * h);
}
function paw(b, x, y, z, scale, c) {
  b.ball(c, x, y, z, 0.58 * scale, 0.405 * scale, 0.127 * scale, 10);
  for (let i = -1; i <= 1; i++)
    b.ball(c, x + scale * i * 0.53, y + (i ? 0.5 : 0.682) * scale, z, scale * 0.184, scale * 0.24, scale * 0.134, 7, [
      0,
      0,
      -i * 0.32,
    ]);
}
function flowerBox(b, x, y, z, w, colour, petal) {
  b.box(colour, x, y, z, w, 0.117, 0.152, 0.022);
  b.box(cream, x, y + 0.055, z, w + 0.034, 0.031, 0.17, 0.011);
  b.box(bark, x, y + 0.067, z, w - 0.022, 0.017, 0.133);
  for (let i = -3; i <= 3; i++) {
    const u = x + w * 0.134 * i,
      h = y + 0.106 + (i % 2 === 0 ? 0.017 : 0);
    b.ball(i % 2 ? 0x559344 : 0x8bae41, u, h, z, 0.039, 0.08, 0.034, 6, [-0.39, 0, cos(i * 4) * 0.79]);
    if (i % 2 === 0) bloom(b, u, h + 0.022, z + 0.056, 0.055, -0.55, i ? ivory : petal);
  }
}
function windows(b, g, x, y, z, r, adopt) {
  b.hoop(walnut, x, y, z + 0.016, r + 0.009, 0.045, null, 32);
  b.hoop(cream, x, y, z + 0.061, r, 0.038, null, 32);
  g.cyl(0xffb252, x, y, z + 0.038, r, r, 0.022, 36, face);
  g.ball(0xffefaf, x - 0.087, y + 0.082, z + 0.055, 0.035, 0.049, 0.009, 10, [0, 0, -0.35]);
  g.ball(0xffde86, x + 0.074, y - 0.084, z + 0.056, 0.047, 0.019, 0.005, 8);
  b.box(cream, x, y, z + 0.069, 0.02, 0.407, 0.029, 0.008);
  b.box(cream, x, y, z + 0.068, 0.402, 0.02, 0.029, 0.008);
  if (adopt) for (let s of L) ear(b, cream, s, x + s * r * 0.69, y + r * 0.59, z + 0.024, 0.127, 0.051);
}
// Raised semicylindrical tile runs have individually rolled lips and floral end caps.
function roof(b, t, metal, w, h, lip, rise, adopt) {
  const rw = w + 0.334,
    n = adopt ? 11 : 12,
    pitch = Math.atan2(rise, lip),
    deep = Math.hypot(lip, rise);
  const tiles = adopt ? [0xef9634, 0xfba337, 0xe4812c, 0xf7ac4b] : [0xd75049, 0xc64241, 0xe8604a, 0xdb5746];
  const edge = adopt ? 0xc66a29 : 0x9a3432;
  const gable = new T.Shape();
  gable.moveTo(-lip, 0);
  gable.lineTo(0, rise);
  gable.lineTo(lip, 0);
  gable.closePath();
  cut(b, cream, gable, -w / 2, h, 0, w, 0, [0, pi / 2, 0]);
  for (const s of L) {
    const a = s * pitch;
    b.box(walnut, 0, h + rise / 2, (s * lip) / 2, rw, 0.084, deep + 0.08, 0.018, [a, 0, 0]);
    t.box(edge, 0, h + rise / 2 + 0.045, s * (lip / 2 + 0.038), rw, 0.042, deep + 0.051, 0.011, [a, 0, 0]);
    b.box(honey, s * (rw / 2 - 0.014), h + rise / 2, lip / 2, 0.056, 0.085, deep + 0.058, 0.019, [pitch, 0, 0]);
    b.box(honey, s * (rw / 2 - 0.014), h + rise / 2, -lip / 2, 0.056, 0.085, deep + 0.058, 0.019, [-pitch, 0, 0]);
    const roll = [pi / 2 + a, 0, 0];
    for (let j = 0; j < n; j++) {
      const u = rw * ((j + 0.5) / n - 0.5);
      for (let k = 0; k < 4; k++) {
        const f = (k + 0.5) / 4,
          c = tiles[(j * 3 + k + ((k * j) % 3)) % 4],
          radius = 0.081;
        const cy = h + (1 - f) * rise + 0.078,
          cz = s * (f * lip + 0.075);
        t.cyl(
          c,
          u,
          cy,
          cz,
          s === 1 ? radius - 0.012 : radius,
          s === 1 ? radius : radius - 0.012,
          deep * 0.25 + 0.052,
          11,
          roll,
        );
      }
      b.box(bark, u, h - 0.068, s * (lip - 0.035), 0.105, 0.094, 0.142, 0.014, [a, 0, 0]);
      if (s === 1) {
        const y = h + 0.049,
          z = lip + 0.106;
        t.cyl(edge, u, y, z, 0.078, 0.078, 0.034, 14, roll);
        t.hoop(tiles[3], u, y - 0.014, z + 0.015, 0.063, 0.009, [a, 0, 0], 12);
        for (let k = 0; k < 5; k++) {
          const theta = (tau * k) / 5,
            c = cos(theta) * 0.027;
          t.ball(
            adopt ? 0xffd69b : 0xffb09a,
            u + sin(theta) * 0.027,
            y - 0.019 + c * cos(a),
            z + 0.021 + c * sin(a),
            0.011,
            0.02,
            0.008,
            5,
            [a, 0, -theta],
          );
        }
        metal.ball(brass, u, y - 0.02, z + 0.024, 0.011, 0.011, 0.008, 6);
      }
    }
  }
  t.cyl(edge, 0, h + rise + 0.074, 0, 0.108, 0.108, rw + 0.09, 18, sideways);
  for (let k = 0; k <= n; k++)
    t.hoop(tiles[k % 4], -0.5 * rw + (rw * k) / n, h + rise + 0.074, 0, 0.108, 0.009, [0, pi / 2, 0], 12);
  for (const s of L) {
    t.ball(tiles[1], s * (rw / 2 + 0.035), h + rise + 0.074, 0, 0.069, 0.11, 0.11, 10);
    b.box(bark, s * (w / 2 + 0.011), h + 0.28, 0, 0.063, 0.62, 0.096, 0.013);
    b.hoop(honey, s * (w / 2 + 0.042), h + 0.248, 0, 0.116, 0.031, [0, pi / 2, 0], 18);
    b.cyl(walnut, s * (w / 2 + 0.052), h + 0.248, 0, 0.101, 0.101, 0.023, 20, sideways);
    for (let j = -1; j <= 1; j++) b.box(cream, s * (w / 2 + 0.069), h + 0.248 + j * 0.05, 0, 0.022, 0.017, 0.167);
  }
}
export function cottage(p, kind) {
  const adopt = kind === 'adopt',
    w = adopt ? 2.3 : 2.5,
    front = 0.575,
    h = adopt ? 1.086 : 1.119;
  const b = new Parts(),
    t = new Parts(),
    metal = new Parts(),
    g = new Parts();
  const colours = adopt ? [0x4ca997, 0x58bba4, 0x48a391] : [0xad5f36, 0xba6a3d, 0xc27b45];
  const wall = adopt ? 0xffedca : 0xffdfb6;
  b.box(wall, 0, h / 2, 0, w, h, 2 * front, 0.052);
  for (const s of L) {
    const x = s * (w / 2 - 0.029);
    b.box(walnut, 0, h - 0.061, s * front, w + 0.215, 0.122, 0.124, 0.019);
    b.box(honey, 0, h - 0.121, s * front, w + 0.127, 0.034, 0.123, 0.012);
    b.box(bark, (s * w) / 2, h - 0.061, 0, 0.121, 0.127, 1.406, 0.017);
    for (const j of L) {
      b.box(bark, x, h / 2, j * (front - 0.027), 0.125, h, 0.14, 0.018);
      b.box(honey, x - 0.011 * s, h / 2, j * (front + 0.031), 0.056, h - 0.1, 0.031, 0.008);
      b.box(walnut, x, h - 0.088, j * front, 0.157, 0.17, 0.206, 0.026);
      b.branch(bark, [x + s * 0.057, 0.72, j * 0.515], [x + s * 0.097, 1.027, j * 0.233], 0.036, 0.032);
    }
    for (let i = 0; i < 9; i++)
      b.box(
        [0xc3946f, 0xe3c092, 0xd7ae81][(i * 2 + 1) % 3],
        w * ((i + 0.5) / 9 - 0.5),
        0.076,
        s * front,
        w / 9 - 0.005,
        0.147,
        0.133,
        0.02,
      );
    for (let i = 0; i < 5; i++)
      b.box(i % 2 ? 0xd5a879 : 0xe7c9a1, x + s * 0.04, 0.076, front * 2 * ((i + 0.5) / 5 - 0.5), 0.133, 0.147, 0.222, 0.017);
    const sx = s * (w / 2 + 0.029);
    b.hoop(bark, sx, 0.538, 0, 0.192, 0.035, [0, pi / 2, 0]);
    g.cyl(0xffa941, sx, 0.538, 0, 0.18, 0.18, 0.03, 28, sideways);
    for (let k of [-1, 0, 1]) b.box(cream, sx + s * 0.026, 0.538, k * 0.089, 0.031, k ? 0.315 : 0.37, 0.021);
    b.box(cream, sx + s * 0.026, 0.538, 0, 0.031, 0.023, 0.373);
    const wx = s * w * 0.316;
    windows(b, g, wx, 0.614, front, 0.195, adopt);
    flowerBox(b, wx, 0.244, front + 0.095, 0.536, adopt ? 0xca7139 : darkMint, adopt ? 0xffb045 : 0xfc8992);
    for (let k = 0; k < 8; k++) {
      const xx = x + 0.026 * sin(k * 1.58),
        y = 0.203 + k * 0.103;
      b.ball(k % 2 ? 0x679738 : 0x89ab3b, xx, y, 0.658, 0.049, 0.085, 0.034, 7, [0, 0, k % 2 ? -0.63 : 0.72]);
      if (k % 3 === 1) bloom(b, xx, y, 0.698, 0.069, -0.15);
    }
    // Wrap the back around a wood-panelled sash.
    b.box(bark, s * w * 0.225, 0.553, -0.581, 0.611, 0.523, 0.048, 0.018);
    g.box(0xffbe60, s * w * 0.225, 0.553, -0.607, 0.532, 0.448, 0.021, 0.008);
    for (let j = -1; j <= 1; j++) b.box(cream, s * w * 0.225 + j * 0.136, 0.553, -0.621, 0.019, 0.461, 0.025);
    b.box(cream, s * w * 0.225, 0.551, -0.623, 0.552, 0.026, 0.023);
  }
  roof(b, t, metal, w, h, 0.744, 0.699, adopt);
  arch(b, walnut, 0, 0.046, 0.581, 0.344, 0.535, 0.083);
  arch(b, adopt ? darkMint : bark, 0, 0.081, 0.656, 0.282, 0.494, 0.026);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.077,
      top = 0.565 + Math.sqrt(0.272 ** 2 - x * x);
    b.box(colours[(i + 3) % 3], x, (top + 0.074) * 0.5, 0.688, 0.075, top - 0.074, 0.02, 0.005);
  }
  b.hoop(cream, 0, 0.65, 0.709, 0.101, 0.018, null, 22);
  g.cyl(0xffbf54, 0, 0.65, 0.706, 0.086, 0.086, 0.018, 24, face);
  paw(b, 0, 0.642, 0.72, 0.064, ivory);
  for (const y of [0.193, 0.463]) {
    b.box(walnut, -0.228, y, 0.704, 0.166, 0.043, 0.022, 0.009);
    for (const u of [-0.285, -0.172]) metal.ball(brass, u, y, 0.72, 0.012, 0.012, 0.009, 8);
  }
  b.cyl(walnut, 0.176, 0.383, 0.707, 0.056, 0.056, 0.027, 16, face);
  metal.ball(brass, 0.176, 0.383, 0.742, 0.043, 0.043, 0.041, 13);
  for (let k = -1; k <= 1; k++) {
    b.box(0xd1a880, k * 0.265, 0.061, 0.736, 0.257, 0.12, 0.194, 0.013);
    b.box(0xe4c79d, k * 0.292, 0.029, 0.898, 0.285, 0.061, 0.142, 0.012);
  }
  if (adopt) {
    for (const s of L) {
      ear(t, 0xe3903f, s, s * 0.93, 1.825, -0.089, 0.49, 0.208);
      ear(t, 0xffafa0, s, s * 0.937, 1.89, 0.125, 0.306, 0.021);
      b.box(walnut, s * 0.638, 1.709, 0.432, 0.051, 0.663, 0.054, 0.012, [0.94, 0, 0]);
      b.branch(bark, [s * 0.635, 1.444, 0.457], [s * 0.635, 1.877, 0.833], 0.034);
      metal.ball(brass, s * 0.861, 1.915, 0.311, 0.061, 0.061, 0.058, 11);
      b.branch(bark, [s * 0.861, 1.827, 0.184], [s * 0.861, 1.91, 0.311], 0.027);
    }
  } else {
    const chimney = [0.83, 1.766, -0.126];
    b.box(0x9b4f3e, ...chimney, 0.278, 0.673, 0.278, 0.029);
    for (let j = 0; j < 4; j++) b.box(0xd8956c, 0.83, 1.79 + 0.092 * j, -0.126, 0.284, 0.014, 0.284, 0.004);
    b.box(0xedb98e, 0.83, 2.102, -0.126, 0.365, 0.092, 0.352, 0.024);
    b.box(0x673937, 0.83, 2.151, -0.126, 0.227, 0.016, 0.198, 0.007);
    for (const s of L) {
      b.branch(walnut, [s * 0.424, 1.255, 0.683], [s * 0.424, 1.233, 0.843], 0.032);
      metal.ball(brass, s * 0.566, 1.231, 0.932, 0.021, 0.021, 0.018, 8);
    }
  }
  b.finish(p, timber);
  t.finish(p, glazed);
  metal.finish(p, brassware);
  g.finish(p, warm, false, false);
  contact(p, 0, 0.012, 0, w * 1.36, 1.774);
}

// A padded pennant and the cat-eared lacquer mailbox share the owner's gold emblem.
export function houseFlag() {
  const p = new T.Group(),
    b = new Parts();
  b.cyl(bark, 0, 0.278, 0, 0.017, 0.023, 0.598);
  b.ball(brass, 0, 0.592, 0, 0.046, 0.046, 0.046);
  const s = new T.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(0.19, 0.049, 0.37, -0.006);
  s.lineTo(0.327, -0.122);
  s.lineTo(0.372, -0.219);
  s.quadraticCurveTo(0.163, -0.188, 0, -0.227);
  s.closePath();
  cut(b, 0xffc039, s, 0, 0.536, -0.012, 0.023, 0.005);
  paw(b, 0.153, 0.41, 0.018, 0.097, 0xbf5b2b);
  b.finish(p, glazed);
  return p;
}
export function makeMailbox(p) {
  const b = new Parts(),
    m = new Parts();
  b.cyl(bark, 0, 0.26, 0, 0.038, 0.051, 0.514);
  b.cyl(walnut, 0, 0.054, 0, 0.092, 0.108, 0.098);
  b.hoop(brass, 0, 0.102, 0, 0.06, 0.012, face);
  b.box(bark, 0, 0.492, 0, 0.35, 0.054, 0.258, 0.014);
  arch(m, 0xc63449, 0, 0.514, -0.137, 0.166, 0.115, 0.273);
  arch(m, 0xf15759, 0, 0.527, 0.136, 0.147, 0.096, 0.011);
  b.box(0x782833, 0, 0.656, 0.153, 0.214, 0.03, 0.012, 0.005);
  b.box(ivory, 0, 0.6, 0.158, 0.125, 0.075, 0.012, 0.005);
  b.line(
    0xa25934,
    0.003,
    [
      [-0.058, 0.632, 0.168],
      [0, 0.591, 0.169],
      [0.058, 0.632, 0.168],
    ],
    6,
  );
  b.ball(0xea5238, 0, 0.596, 0.168, 0.014, 0.014, 0.007);
  for (const s of L) {
    ear(m, 0xc63449, s, 0.108 * s, 0.743, 0.055, 0.118, 0.064);
    ear(m, 0xffb29d, s, 0.108 * s, 0.758, 0.119, 0.065, 0.008);
    m.ball(brass, 0.125 * s, 0.558, 0.155, 0.009);
  }
  m.cyl(brass, 0.18, 0.649, 0.006, 0.027, 0.027, 0.028, 12, sideways);
  m.box(brass, 0.184, 0.724, 0.006, 0.02, 0.172, 0.018, 0.005);
  m.box(brass, 0.184, 0.78, -0.035, 0.028, 0.071, 0.096, 0.007);
  b.finish(p, timber);
  m.finish(p, glazed);
  contact(p, 0, 0.015, 0, 0.38, 0.38);
}
export function signPost(p, texture, ridge) {
  const b = new Parts(),
    y = ridge + 0.71;
  b.cyl(bark, 0, ridge + 0.275, 0, 0.047, 0.05, 0.47);
  b.box(0x514390, 0, y - 0.13, 0, 0.968, 0.574, 0.117, 0.051);
  b.cyl(0x514390, 0, y + 0.076, 0, 0.341, 0.336, 0.106, 32, face);
  for (const s of L) b.cyl(0x514390, s * 0.233, y + 0.293, 0, 0.142, 0.142, 0.098, 20, face);
  b.finish(p, glazed);
  put(
    p,
    new T.Mesh(
      new T.PlaneGeometry(1.27, 1.27),
      new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
    ),
    0,
    y,
    0.063,
  );
}
// Low quilted cat beds retain a clear centre at y=.06 for the sleeping rig.
export function petBed(col) {
  const p = new T.Group(),
    b = new Parts(),
    cloth = new T.Color(col);
  const edge = cloth.clone().multiplyScalar(0.74),
    pillow = cloth.clone().lerp(new T.Color(ivory), 0.53);
  b.cyl(edge, 0, 0.032, 0, 0.346, 0.322, 0.06, 36);
  b.ball(pillow, 0, 0.049, 0, 0.271, 0.035, 0.27, 20);
  b.hoop(col, 0, 0.103, 0, 0.294, 0.082, face, 40);
  b.hoop(ivory, 0, 0.126, 0, 0.369, 0.007, face, 40);
  for (let j = 0; j < 18; j++) {
    const a = (j * tau) / 18;
    b.ball(pillow, 0.293 * sin(a), 0.151, 0.293 * cos(a), 0.042, 0.036, 0.071, 6, [0, a, 0]);
  }
  for (let s of L) {
    ear(b, col, s, s * 0.137, 0.141, -0.292, 0.136, 0.052);
    ear(b, pillow, s, s * 0.137, 0.155, -0.234, 0.081, 0.012);
  }
  b.box(ivory, 0, 0.102, 0.373, 0.151, 0.091, 0.018, 0.007);
  paw(b, 0, 0.096, 0.39, 0.059, 0xbc6848);
  b.finish(p, clay);
  contact(p, 0, 0.014, 0, 0.96, 0.96);
  return p;
}
export function scratch(p) {
  const b = new Parts(),
    cord = [],
    m = new Parts();
  b.cyl(bark, 0, 0.032, 0, 0.316, 0.321, 0.057, 36);
  b.cyl(0xd88743, 0, 0.069, 0, 0.298, 0.318, 0.052, 36);
  b.hoop(cream, 0, 0.093, 0, 0.246, 0.009, face, 30);
  b.cyl(0xcf9856, 0, 0.497, 0, 0.103, 0.1, 0.83, 22);
  for (let i = 0; i <= 196; i++) {
    const a = (i * tau) / 10;
    cord.push(new T.Vector3(0.098 * cos(a), 0.13 + (0.0383 * i) / 10, 0.098 * sin(a)));
  }
  b.add(new T.TubeGeometry(new T.CatmullRomCurve3(cord), 230, 0.019, 5, false), 0xffda9b);
  for (const h of [0.125, 0.885]) b.cyl(honey, 0, h, 0, 0.132, 0.132, 0.058, 24);
  b.cyl(0xd74f64, 0, 0.925, 0, 0.263, 0.232, 0.062, 28);
  for (let j = 0; j < 6; j++) {
    const a = (tau * j) / 6;
    b.ball(0xff9ca4, 0.146 * sin(a), 0.967, 0.146 * cos(a), 0.105, 0.048, 0.132, 10, [0, a, 0]);
  }
  b.ball(0xffd75e, 0, 0.974, 0, 0.128, 0.055, 0.128, 14);
  b.line(
    bark,
    0.008,
    [
      [0.165, 0.935, 0.12],
      [0.17, 0.72, 0.128],
      [0.184, 0.589, 0.135],
    ],
    8,
  );
  m.ball(0xffbb2d, 0.184, 0.565, 0.135, 0.079, 0.077, 0.077, 14);
  m.hoop(0xc56720, 0.184, 0.563, 0.135, 0.079, 0.007, face, 16);
  m.cyl(0x7c3c21, 0.184, 0.536, 0.204, 0.014, 0.014, 0.009, 10, face);
  b.finish(p, clay);
  m.finish(p, brassware);
  contact(p, 0, 0.015, 0, 0.91, 0.91);
}
function bottled(b, m, x, y, z, flavour, cover) {
  const bottle = [
    [0, 0.008],
    [0.043, 0.008],
    [0.054, 0.02],
    [0.054, 0.134],
    [0.053, 0.143],
    [0.045, 0.154],
    [0.028, 0.168],
    [0.028, 0.198],
    [0, 0.198],
  ];
  m.add(
    new T.LatheGeometry(
      bottle.map(([a, d]) => new T.Vector2(a, d)),
      12,
    ),
    flavour,
    x,
    y,
    z,
  );
  b.cyl(cover, x, y + 0.202, z, 0.034, 0.034, 0.033, 12);
  b.cyl(ivory, x, y + 0.079, z, 0.055, 0.055, 0.065, 12);
  b.ball(cover, x, y + 0.079, z + 0.055, 0.02, 0.02, 0.006, 7);
}
function juiceBox(b, x, y, z, col) {
  b.box(col, x, y + 0.089, z, 0.133, 0.179, 0.111, 0.008);
  b.box(cream, x, y + 0.19, z, 0.118, 0.029, 0.076, 0.005);
  b.box(cream, x, y + 0.214, z, 0.118, 0.018, 0.012);
  b.box(ivory, x, y + 0.091, z + 0.057, 0.098, 0.102, 0.009);
  b.ball(col, x, y + 0.088, z + 0.067, 0.034, 0.035, 0.008, 10);
  b.ball(0x4d9548, x + 0.013, y + 0.125, z + 0.068, 0.02, 0.008, 0.006, 6, [0, 0, 0.31]);
}
function fruitBasket(b, m, x, y, z) {
  b.box(honey, x, y + 0.037, z, 0.554, 0.083, 0.259, 0.013);
  b.box(cream, x, y + 0.067, z, 0.567, 0.029, 0.268, 0.008);
  for (let i = -1; i < 2; i++) {
    const u = x + i * 0.163,
      h = y + 0.143;
    m.ball(i === 1 ? 0xf8792e : 0xe13f36, u, h, z, 0.086, 0.086, 0.091, 11);
    b.branch(bark, [u, h + 0.072, z], [u + 0.012, h + 0.116, z], 0.008);
    b.ball(0x629329, u - 0.031, h + 0.097, z, 0.042, 0.014, 0.026, 8, [0, 0, -0.37]);
    m.ball(0xffd495, u - 0.032, h + 0.042, z + 0.074, 0.012, 0.014, 0.008, 6);
  }
  for (let j = 0; j < 2; j++) {
    const u = x + 0.218 + j * 0.042;
    b.line(
      0xffd842,
      0.029,
      [
        [u - 0.145, y + 0.153, z + 0.072],
        [u - 0.062, y + 0.124, z + 0.085],
        [u + 0.055, y + 0.161, z + 0.075],
        [u + 0.092, y + 0.226, z + 0.061],
      ],
      9,
    );
  }
}

// A wheeled fruit and drink cart. Sign lettering, clerk and selectable stall stay in the host.
export function market(stall) {
  const body = new Parts(),
    sweets = new Parts(),
    lights = new Parts(),
    cloth = new Parts();
  body.box(walnut, 0, 0.104, 0.413, 2.286, 0.092, 0.492, 0.017);
  body.box(darkMint, 0, 0.343, 0.411, 2.229, 0.422, 0.48, 0.023);
  body.box(cream, 0, 0.586, 0.42, 2.369, 0.085, 0.618, 0.027);
  body.box(honey, 0, 0.541, 0.42, 2.315, 0.048, 0.574, 0.014);
  body.box(bark, 0, 0.763, -0.629, 2.361, 1.495, 0.079, 0.024);
  body.box(0xffedcb, 0, 1.039, -0.581, 2.221, 0.922, 0.036, 0.009);
  for (let j = -5; j <= 5; j++) body.box(j % 2 ? 0x3f9b8e : 0x4aa694, j * 0.199, 0.334, 0.652, 0.193, 0.372, 0.019, 0.006);
  for (const j of [-1, 1]) {
    const x = j * 1.144;
    for (let k of [-1, 1]) {
      const z = k === 1 ? 0.602 : -0.583;
      body.cyl(bark, x, 0.862, z, 0.044, 0.054, 1.72, 12);
      for (let h of [0.157, 1.472, 1.549]) body.cyl(honey, x, h, z, 0.063, 0.063, 0.045, 12);
      body.cyl(walnut, x, 0.063, z, 0.077, 0.084, 0.126, 12);
    }
    body.box(bark, x, 1.645, 0.014, 0.106, 0.103, 1.39, 0.015);
    body.box(honey, x, 1.016, -0.049, 0.09, 0.052, 1.048, 0.009);
    body.box(cream, x, 0.816, -0.048, 0.052, 0.353, 1.04, 0.012);
    body.box(walnut, x, 0.568, -0.049, 0.104, 0.109, 1.199, 0.017);
    // Two wooden cart wheels, metal hubcaps and a planter mounted to the counter front.
    const cx = j * 0.891;
    body.cyl(bark, cx, 0.178, 0.682, 0.173, 0.173, 0.044, 24, face);
    body.hoop(honey, cx, 0.178, 0.705, 0.144, 0.024, null, 25);
    for (let i = 0; i < 4; i++) body.box(0xd89352, cx, 0.178, 0.711, 0.257, 0.022, 0.015, 0, [0, 0, (i * pi) / 4]);
    sweets.ball(brass, cx, 0.178, 0.732, 0.044, 0.044, 0.031, 10);
    flowerBox(body, j * 0.764, 0.434, 0.704, 0.517, 0xa55535, 0xffa4a9);
    // Paper lanterns, umbrella braces and the shop sign frame.
    body.branch(walnut, [j * 0.556, 1.897, 0.297], [j * 0.553, 2.132, 0.297], 0.033);
    body.branch(bark, [x, 1.296, 0.604], [j * 0.832, 1.62, 0.604], 0.027);
    body.cyl(walnut, j * 0.988, 1.505, 0.694, 0.011, 0.011, 0.291, 7);
    for (let v of [-1, 1]) body.cyl(bark, j * 0.988, 1.315 + v * 0.133, 0.694, 0.069, 0.069, 0.033, 12);
    lights.ball(0xffc66c, j * 0.988, 1.315, 0.694, 0.109, 0.147, 0.109, 15);
    for (let k = -1; k <= 1; k++)
      sweets.hoop(0xd86336, j * 0.988, 1.315 + k * 0.061, 0.694, 0.108 - k * k * 0.01, 0.007, face, 14);
    sweets.ball(brass, j * 0.988, 1.139, 0.694, 0.029, 0.034, 0.029, 8);
  }
  for (const y of [0.792, 1.077]) {
    body.box(honey, 0, y - 0.038, -0.479, 2.157, 0.074, 0.221, 0.011);
    for (const s of L) {
      bottled(body, sweets, s * 0.443, y, -0.463, 0xa9deed, 0x3765a5);
      juiceBox(body, s * 0.605, y, -0.463, y < 1 ? 0xfe9a32 : 0xe97666);
      bottled(body, sweets, s * 0.768, y, -0.463, 0xffdc87, 0xe55e49);
      bottled(body, sweets, s * 0.924, y, -0.463, 0x94dca1, darkMint);
    }
  }
  fruitBasket(body, sweets, -0.711, 0.631, 0.449);
  bottled(body, sweets, 0.483, 0.628, 0.452, 0x9fdbf6, 0x3b65a5);
  juiceBox(body, 0.712, 0.629, 0.42, 0xff9d37);
  juiceBox(body, 0.884, 0.629, 0.42, 0xeb716b);
  body.line(
    ivory,
    0.009,
    [
      [0.73, 0.795, 0.449],
      [0.767, 0.927, 0.456],
      [0.808, 0.938, 0.454],
    ],
    8,
  );
  // Curved two-ply canopy and piped scalloped valance.
  const n = 9,
    panel = 2.66 / n;
  for (let i = 0; i < n; i++) {
    const x = panel * (i - (n - 1) / 2),
      c = i % 2 ? 0xfff4dc : 0xec5470,
      tint = i % 2 ? 0xf7d494 : 0xc73454;
    const profile = new T.Shape();
    profile.moveTo(0.778, 1.938);
    profile.bezierCurveTo(0.2, 2.029, -0.663, 1.894, -0.807, 1.643);
    profile.lineTo(-0.823, 1.523);
    profile.lineTo(-0.767, 1.514);
    profile.bezierCurveTo(-0.71, 1.831, 0.201, 1.979, 0.78, 1.88);
    profile.closePath();
    cut(cloth, c, profile, x - panel * 0.482, 0, 0, panel * 0.96, 0.006, [0, pi / 2, 0]);
    cloth.ball(c, x, 1.514, 0.793, panel * 0.503, 0.109, 0.037, 13);
    cloth.box(c, x, 1.576, 0.793, panel, 0.086, 0.061, 0.011);
    const pts = [];
    for (let k = 0; k < 9; k++) {
      const a = (k * pi) / 8;
      pts.push([x - 0.141 * cos(a), 1.504 - 0.082 * sin(a), 0.818]);
    }
    cloth.line(tint, 0.009, pts, 10);
    if (i % 2 === 0) bloom(cloth, x, 1.536, 0.834, 0.053, 0, cream);
    body.box(walnut, x, 1.826, -0.665, 0.105, 0.239, 0.09, 0.009);
  }
  body.box(cream, 0, 0.329, 0.685, 0.719, 0.335, 0.064, 0.03);
  body.box(0xe97051, 0, 0.332, 0.721, 0.682, 0.295, 0.038, 0.017);
  paw(body, 0, 0.307, 0.757, 0.167, cream);
  body.finish(stall, timber);
  cloth.finish(stall, clay);
  sweets.finish(stall, glazed);
  lights.finish(stall, warm, false, false);
  contact(stall, 0, 0.014, 0, 2.834, 1.91);
}
export function coinDetails(p) {
  const b = new Parts(),
    accent = new Parts();
  b.cyl(bark, 0, 0.494, 0, 0.034, 0.057, 0.974, 10);
  b.cyl(walnut, 0, 0.046, 0, 0.149, 0.166, 0.092, 20);
  b.cyl(honey, 0, 0.118, 0, 0.091, 0.134, 0.072, 18);
  b.cyl(cream, 0, 0.817, 0, 0.078, 0.071, 0.077, 14);
  accent.cyl(0xe79422, 0, 1.15, -0.02, 0.305, 0.305, 0.083, 36, face);
  accent.hoop(0xffcf48, 0, 1.15, 0.021, 0.308, 0.027, null, 36);
  for (let s of L) {
    b.ball(darkMint, s * 0.062, 0.702, 0, 0.065, 0.102, 0.041, 8, [0, 0, -s * 0.61]);
    bloom(b, s * 0.109, 0.752, 0.045, 0.059, -0.18, ivory);
  }
  b.finish(p, timber);
  accent.finish(p, brassware);
}
