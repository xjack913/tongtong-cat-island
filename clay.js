import * as T from 'three';
import { Parts, pi, clay, enamel, contact, paint, put } from './art-mesh.js';
const milk = 0xffebcd,
  pink = 0xff9086,
  cocoa = 0x5a3023,
  gold = 0xf69b44,
  russet = 0xad5225;
const cache = new Map();
// Paint the pattern in sphere UV space so small spots stay smooth at any zoom.
function coatMap(colour) {
  const n = 256,
    pixels = new Uint8Array(n * n * 4);
  for (let i = 0; i < n; i++) {
    const theta = (1 - (i + 0.5) / n) * pi,
      sy = Math.cos(theta),
      rad = Math.sin(theta);
    for (let j = 0; j < n; j++) {
      const phi = ((j + 0.5) * pi * 2) / n,
        sx = -Math.cos(phi) * rad,
        sz = Math.sin(phi) * rad;
      const c = colour(0.179 * sx * (1 - 0.1 * sy), 0.148 * sy, 0.153 * sz),
        k = (i * n + j) * 4;
      pixels[k] = c >> 16;
      pixels[k + 1] = c >> 8;
      pixels[k + 2] = c;
      pixels[k + 3] = 255;
    }
  }
  const map = new T.DataTexture(pixels, n, n);
  map.colorSpace = T.SRGBColorSpace;
  map.generateMipmaps = true;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.needsUpdate = true;
  return new T.MeshStandardMaterial({ map, roughness: 0.88 });
}
function sculpt(key, c) {
  const tab = !!c.stripe,
    tri = !!c.patches,
    dark = !!c.eye && !c.mask && key !== 'oddEyes';
  const hex = (v, fallback) => (v ? parseInt(v.slice(1), 16) : fallback);
  const fur = hex(c.body, gold),
    markings = tri ? hex(c.patches[1]) : hex(c.stripe, russet);
  const spot = hex(c.headPatch, gold),
    chin = hex(c.muzzle, hex(c.chest, fur));
  const cream = hex(c.muzzle, dark ? 0x83605a : milk);
  const paw = hex(c.paws, tab ? milk : hex(c.legs, fur));
  const h = new Parts(),
    b = new Parts(),
    eyes = new Parts(),
    feet = new Parts();
  // A slightly pear-shaped face. Paint coat patterns onto the actual curved surface.
  const face = new T.SphereGeometry(1, 30, 20);
  const pos = face.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    pos.setXYZ(i, 0.179 * x * (1 - 0.1 * y), 0.148 * y, 0.153 * z);
  }
  face.computeVertexNormals();
  const skin = coatMap((x, y, z) => {
    if (c.mask && z > 0.09 && y < 0.048 && Math.abs(x) < 0.103) return hex(c.mask);
    if (c.chest && y < z * 0.45 - 0.94 * Math.abs(x)) return chin;
    if (tab) {
      if (y < -0.045 + z * 0.19 - 0.55 * Math.abs(x)) return milk;
      if (y > 0.068 + Math.abs(x) * 0.34 && Math.abs(x) < 0.076 && Math.cos(x * 117) > 0.11 + (0.13 - y) * 7) return markings;
      if (Math.abs(x) > 0.12 && (Math.abs(y + 0.02 - z * 0.17) < 0.011 || Math.abs(y - 0.019 - z * 0.24) < 0.009) && z < 0.096)
        return markings;
    }
    if (tri) {
      if (x > 0.048 && y > 0.014 - (x - 0.094) * 0.48 && z < 0.124) return markings;
      if (x < 0.035 && y > 0.078 + x * 0.12) return spot;
    }
    if (!tri && c.headPatch && y > 0.065 + x * 0.35) return spot;
    return fur;
  });
  for (const s of [-1, 1]) {
    // Round the edges of the triangular ears and nest the pink inset.
    const ear = new T.Shape();
    ear.moveTo(-0.055, 0);
    ear.quadraticCurveTo(-0.068, 0.035, -0.014, 0.105);
    ear.quadraticCurveTo(0.003, 0.126, 0.018, 0.102);
    ear.quadraticCurveTo(0.062, 0.046, 0.058, 0.003);
    ear.lineTo(-0.055, 0);
    for (const inner of [false, true]) {
      const g = new T.ExtrudeGeometry(ear, {
        depth: inner ? 0.006 : 0.032,
        bevelEnabled: true,
        bevelSize: inner ? 0.005 : 0.011,
        bevelThickness: inner ? 0.004 : 0.014,
        bevelSegments: 2,
        curveSegments: 4,
      });
      if (inner) g.scale(0.68, 0.72, 1);
      h.add(
        g,
        inner ? pink : tri ? (s === 1 ? markings : spot) : hex(c.ear, fur),
        s * (inner ? 0.104 : 0.098),
        inner ? 0.088 : 0.077,
        inner ? 0.026 : -0.02,
        [-0.14, 0.1 * s, -0.31 * s],
      );
    }
    // Blush, smiling mouth, fine whiskers and brow.
    h.ball(cream, s * 0.021, -0.04, 0.143, 0.032, 0.023, 0.016, 12);
    h.ball(dark ? 0xc77272 : 0xff9182, s * 0.104, -0.047, 0.115, 0.027, 0.012, 0.006, 10, [0, s * 0.52, s * 0.1]);
    h.line(dark ? milk : cocoa, 0.003, [
      [0, -0.03, 0.16],
      [s * 0.012, -0.044, 0.161],
      [s * 0.022, -0.044, 0.159],
      [s * 0.032, -0.037, 0.157],
    ]);
    h.line(dark ? 0xae9793 : 0x985635, 0.003, [
      [s * 0.052, 0.055, 0.137],
      [s * 0.068, 0.06, 0.13],
      [s * 0.079, 0.053, 0.128],
    ]);
    for (let k = 0; k < 2; k++)
      h.line(
        0xffebd3,
        0.0011,
        [
          [s * 0.094, -0.038 - k * 0.012, 0.129],
          [s * 0.153, -0.026 - k * 0.021, 0.113],
          [s * 0.207, -0.026 - k * 0.033, 0.089],
        ],
        5,
      );
    // Layered irises and catchlights, animated about the eye centre.
    const x = s * 0.065;
    eyes.ball(0x412118, x, 0, 0, 0.032, 0.035, 0.02, 18);
    eyes.ball(hex(s > 0 ? c.eyeRight || c.eye : c.eye, 0x975024), x, -0.004, 0.007, 0.029, 0.03, 0.018, 16);
    eyes.ball(0x281213, x, 0.004, 0.012, 0.025, 0.026, 0.017, 16);
    eyes.ball(0xfffef3, x - 0.01, 0.015, 0.026, 0.0085, 0.0085, 0.0055, 10);
    eyes.ball(0xfffcd5, x + 0.013, -0.01, 0.026, 0.0038, 0.0038, 0.002, 8);
  }
  h.ball(0xef736d, 0, -0.022, 0.161, 0.015, 0.01, 0.009, 14);
  if (key === 'orange' || key === 'owner') {
    h.ball(0x7b352b, 0, -0.056, 0.146, 0.024, 0.023, 0.008, 14);
    h.ball(0xfa8372, 0, -0.064, 0.151, 0.017, 0.012, 0.005, 10);
  }
  b.ball(
    (x, y, z) => {
      if (tri && y > 0.003 && z < 0.045) return x + z * 0.58 > 0.01 ? markings : spot;
      if (tab && y > 0.007 + Math.abs(z) * 0.12 && Math.cos(z * 61) > 0.04 + Math.abs(x) * 4) return markings;
      if ((tab || c.chest) && (y < -0.064 || z > 0.13)) return hex(c.chest, milk);
      return fur;
    },
    0,
    0,
    0,
    0.136,
    0.133,
    0.222,
    22,
  );
  feet.ball(hex(c.legs, fur), 0, -0.065, 0, 0.047, 0.092, 0.052, 14);
  feet.ball(paw, 0, -0.135, 0.013, 0.051, 0.037, 0.061, 14);
  for (let i = -1; i <= 1; i++) feet.ball(paw, 0.024 * i, -0.142, 0.052 - 0.004 * Math.abs(i), 0.021, 0.025, 0.023, 8);
  feet.ball(pink, 0, -0.171, 0.017, 0.021, 0.006, 0.019, 8);
  for (let i = -1; i <= 1; i++) feet.ball(pink, 0.019 * i, -0.166, 0.043 - 0.007 * Math.abs(i), 0.008, 0.005, 0.008, 7);
  const tails = [0, 1, 2].map((i) => {
    const g = new T.CapsuleGeometry(0.042 - i * 0.002, 0.084, 4, 12);
    paint(g, (_, y) =>
      tab
        ? y > 0.012 && y < 0.053
          ? markings
          : fur
        : tri
          ? i === 2
            ? spot
            : markings
          : hex(i === 2 ? c.tailTip || c.tail : c.tail, fur),
    );
    g.translate(0, 0.049, 0);
    return g;
  });
  // 中距離的貓保留花色貼圖與全部關節，縮減肉球、鬍鬚和眼睛的細節。
  const socks = new Parts(),
    cheeks = new Parts(),
    pupils = new Parts();
  socks.ball(hex(c.legs, fur), 0, -0.064, 0, 0.047, 0.092, 0.052, 7);
  socks.ball(paw, 0, -0.136, 0.016, 0.052, 0.038, 0.061, 7);
  for (const side of [-1, 1]) {
    const ear = tri ? (side === 1 ? markings : spot) : hex(c.ear, fur);
    cheeks.cyl(ear, side * 0.103, 0.125, 0, 0.012, 0.065, 0.145, 8, [0, 0, -side * 0.3]);
    cheeks.cyl(pink, side * 0.105, 0.125, 0.024, 0.007, 0.043, 0.093, 6, [0, 0, -side * 0.3]);
    cheeks.ball(cream, side * 0.021, -0.041, 0.143, 0.032, 0.022, 0.017, 7);
    cheeks.ball(dark ? 0xc77272 : 0xff9182, side * 0.104, -0.047, 0.115, 0.027, 0.012, 0.006, 6, [0, side * 0.52, side * 0.1]);
    pupils.ball(0x311c12, side * 0.065, 0, 0.004, 0.032, 0.035, 0.024, 8);
    pupils.ball(0xfffef3, side * 0.065 - 0.01, 0.015, 0.026, 0.0085, 0.0085, 0.0055, 5);
  }
  cheeks.ball(0xef736d, 0, -0.022, 0.161, 0.015, 0.01, 0.009, 7);
  const mid = {
    feet: socks.geo(),
    features: cheeks.geo(),
    eyes: pupils.geo(),
    face: new T.SphereGeometry(1, 16, 10).scale(0.179, 0.148, 0.153),
  };
  // 遠景沿用主色和花色，只合併不可辨識的細節，仍跟著身體與頭部動。
  const low = new Parts(),
    lowFace = new Parts();
  low.ball(fur, 0, 0.12, 0.12, 0.132, 0.137, 0.219, 7);
  for (const side of [-1, 1]) {
    low.ball(paw, side * 0.066, 0.001, 0.12, 0.05, 0.088, 0.176, 5);
    lowFace.cyl(tri ? (side === 1 ? markings : spot) : hex(c.ear, fur), side * 0.103, 0.127, 0, 0.009, 0.064, 0.133, 5, [
      0,
      0,
      -side * 0.3,
    ]);
    lowFace.ball(0x311c12, side * 0.064, 0, 0.136, 0.026, 0.031, 0.019, 5);
  }
  low.branch(hex(c.tail, tri ? markings : fur), [0, 0.12, -0.055], [0, 0.33, -0.155], 0.043, 0.031, 5);
  lowFace.ball(
    (x, y, z) => (tri && x > 0.032 && y > 0 ? markings : tab && y > 0.09 && Math.abs(x) < 0.065 ? markings : fur),
    0,
    0,
    0,
    0.178,
    0.15,
    0.15,
    8,
  );
  return {
    mid,
    low: low.geo(),
    lowFace: lowFace.geo(),
    body: b.geo(),
    face,
    features: h.geo(),
    skin,
    eyes: eyes.geo(),
    feet: feet.geo(),
    tails,
  };
}
const crown = new Parts();
crown.cyl(0xe9a419, 0, 0, 0, 0.072, 0.068, 0.045);
for (let i = 0; i < 5; i++) {
  const a = i * pi * 0.4,
    x = 0.062 * Math.sin(a),
    z = 0.062 * Math.cos(a);
  crown.cyl(0xffbe27, x, 0.04, z, 0.006, 0.031, 0.055, 5);
  crown.ball(0xffe296, x, 0.07, z, 0.01, 0.01, 0.01, 6);
}
crown.ball(0xd93c49, 0, 0.004, 0.071, 0.016);
const tiara = crown.geo();
export function buildCatModel(data) {
  const key = data.coatKey || { [-1]: 'coach', [-2]: 'teacher', [-3]: 'owner' }[data.index];
  if (!cache.has(key)) cache.set(key, sculpt(key, data.coat));
  const g = cache.get(key);
  const root = new T.Group(),
    spin = put(root, new T.Group(), 0, 0.2, 0),
    rig = put(spin, new T.Group(), 0, -0.12, -0.12);
  root.scale.setScalar(data.size);
  const head = put(rig, new T.Group(), 0, 0.23, 0.31);
  function piece(parent, geometry, x, y, z, material = clay, cast = false) {
    const m = put(parent, new T.Mesh(geometry, material), x, y, z);
    m.castShadow = cast;
    return m;
  }
  const body = piece(rig, g.body, 0, 0.12, 0.12, clay, true);
  body.scale.x = data.chubby;
  const face = piece(head, g.face, 0, 0.04, 0.03, g.skin, true);
  const features = piece(face, g.features, 0, 0, 0, clay, true);
  const eyes = piece(head, g.eyes, 0, 0.043, 0.167, enamel);
  const crown = piece(head, tiara, 0, 0.192, 0.01, enamel);
  crown.rotation.x = -0.15;
  crown.visible = false;
  const legs = [
    [-1, 0.11],
    [1, 0.11],
    [-1, -0.11],
    [1, -0.11],
  ].map(([side, z]) => {
    const joint = put(rig, new T.Group(), side * 0.071 * data.chubby, 0.09, 0.12 + z);
    piece(joint, g.feet, 0, 0, 0);
    return joint;
  });
  const tail = [];
  g.tails.forEach((part, i) => {
    const joint = i ? put(tail[i - 1], new T.Group(), 0, 0.1, 0) : put(rig, new T.Group(), 0, 0.17, -0.08);
    piece(joint, part, 0, 0, 0);
    tail.push(joint);
  });
  const farBody = piece(rig, g.low, 0, 0, 0),
    farHead = piece(head, g.lowFace, 0, 0.04, 0.03);
  farBody.scale.x = data.chubby;
  farBody.visible = farHead.visible = false;
  const pickables = [body, face, features, farBody, farHead];
  for (const part of pickables) part.userData.pick = { type: 'cat', index: data.index };
  const shadow = contact(root, 0, 0.016, 0.04, 0.52, 0.86);
  const near = [body, face, eyes, ...legs, tail[0]];
  function setMedium(medium) {
    const detail = medium ? g.mid : g;
    face.geometry = detail.face;
    features.geometry = detail.features;
    eyes.geometry = detail.eyes;
    for (const leg of legs) leg.children[0].geometry = detail.feet;
  }
  return {
    root,
    spin,
    rig,
    head,
    eyes,
    legs,
    tail,
    crown,
    pickables,
    shadow,
    near,
    farBody,
    farHead,
    setMedium,
    medium: false,
  };
}
export function animateClay(cat, t, reduce, camera) {
  const m = cat.model;
  const dist = camera.position.distanceTo(cat.pos);
  const performing = cat.state === 'perform' || cat.state === 'air' || cat.state === 'race' || cat.state === 'raceWait';
  const limit = performing ? 39 : 16;
  const far = dist > limit - (m.farBody.visible ? 2 : 0) && !cat.followed && cat.index >= 0;
  if (far !== m.farBody.visible) {
    m.farBody.visible = m.farHead.visible = far;
    for (const mesh of m.near) mesh.visible = !far;
  }
  m.shadow.visible = !far && cat.hop < 0.025 && cat.state !== 'air' && !cat.spot?.box;
  if (far) return;
  const medium = dist > (m.medium ? 8 : 9.5) && !cat.followed && cat.index >= 0;
  if (medium !== m.medium) {
    m.setMedium(medium);
    m.medium = medium;
  }
  if (reduce) return;
  const breath = Math.sin(t * 2.35 + cat.phase);
  m.head.position.y = 0.23 + 0.0035 * breath;
  if (cat.pose === 'sit' || cat.pose === 'stand') m.head.rotation.z += 0.085 * Math.sin(t * 1.15 + cat.phase);
  if (cat.pose === 'sit' || cat.pose === 'stand') m.head.rotation.x -= 0.17;
  const k = cat.greet || 0;
  if (k > 0) {
    const e = Math.sin(pi * Math.min(1, k / 1.5)) ** 0.7;
    m.head.rotation.z += 0.24 * e;
    m.head.rotation.x -= 0.12 * e;
    m.legs[1].rotation.x -= 2.56 * e;
    m.legs[1].rotation.z += (1.02 + 0.17 * Math.sin(t * 13)) * e;
    m.tail[2].rotation.z += 0.5 * e;
  }
}
// 裝飾跟著頭和手的關節一起動。老師眼鏡的鏡框避開眨眼的位置。
export function addHeadband(model) {
  const b = new Parts();
  for (const [r, width, c] of [
    [0.158, 0.021, 0xde3d55],
    [0.173, 0.005, 0xfff3d2],
  ]) {
    b.hoop(c, 0, 0, 0, r, width, [pi / 2, 0, 0], 32).scale(1.072, 1, 1);
  }
  for (const s of [-1, 1]) {
    b.box(0xe64762, s * 0.034, -0.05, -0.141, 0.035, 0.132, 0.017, 0.007, [0.47, 0, s * 0.47]);
  }
  b.ball(0xf34962, 0, 0.003, -0.153, 0.038, 0.031, 0.038, 10);
  const band = b.finish(model.head, clay, false, false);
  band.position.set(0, 0.115, 0.03);
  band.rotation.x = 0.08;
}
export function addGlasses(model) {
  const b = new Parts(),
    pointer = new Parts(),
    ink = 0x472831;
  b.line(ink, 0.005, [
    [-0.02, 0.002, 0],
    [0, 0.011, 0.004],
    [0.02, 0.002, 0],
  ]);
  for (const s of [-1, 1]) {
    b.hoop(ink, s * 0.065, 0, 0, 0.046, 0.006, null, 26);
    b.line(ink, 0.004, [
      [s * 0.111, 0, 0],
      [s * 0.159, 0, -0.062],
      [s * 0.168, 0.015, -0.135],
    ]);
    b.ball(0xe9a354, s * 0.113, 0, 0, 0.007);
  }
  b.finish(model.head, enamel, false, false).position.set(0, 0.043, 0.205);
  pointer.branch(0x945532, [0, -0.155, 0.036], [0, -0.45, 0.036], 0.011, 0.007);
  pointer.ball(0xffbf3b, 0, -0.448, 0.036, 0.019);
  pointer.finish(model.legs[1], clay, false, false);
}
