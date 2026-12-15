import * as T from 'three';
import { Parts, enamel, pi, tau, contact, put, bloom, canvasMap } from './art-mesh.js';
import { mulberry32 } from './logic.js';
const oak = 0x904821,
  beam = 0x60331f,
  biscuit = 0xe4bc86,
  trim = 0xffebc8;
export function cottage(p, kind) {
  const home = kind === 'home',
    adopt = kind === 'adopt';
  const wood = new Parts(),
    tile = new Parts(),
    glass = new Parts(),
    flower = new Parts();
  const rng = mulberry32(home ? 846 : 551);
  const w = home ? 3 : adopt ? 2.3 : 2.5,
    d = home ? 1.9 : 1.15,
    h = home ? 1.45 : adopt ? 1.08 : 1.13,
    rise = home ? 0.95 : 0.72;
  const glow = canvasMap(64, (ctx, n) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#ffb749b8');
    g.addColorStop(0.42, '#ff9b334a');
    g.addColorStop(1, '#ff952100');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, n, n);
  });
  const lamp = new T.SpriteMaterial({
    map: glow,
    transparent: true,
    blending: T.AdditiveBlending,
    opacity: 0.66,
    depthWrite: false,
  });
  const front = d / 2,
    lip = front + (home ? 0.28 : 0.22);
  const colours = home
    ? [0x5651b3, 0x645dc4, 0x746bd0, 0x5554ae, 0x6764c0]
    : adopt
      ? [0xd77525, 0xe28d31, 0xf6a443, 0xf08b26]
      : [0xcd4633, 0xef6440, 0xde5231, 0xd13531];
  wood.box(adopt ? 0xffefcd : 0xffe8ba, 0, h / 2, 0, w, h, d, 0.046);
  for (let s of [-1, 1]) {
    for (let j of [-1, 1]) {
      wood.box(oak, s * (w / 2 - 0.044), h / 2, j * (front - 0.036), 0.126, h, 0.13, 0.015);
      wood.box(beam, s * (w / 2 - 0.048), h - 0.105, j * (front + 0.023), 0.119, 0.21, 0.22, 0.02);
    }
    wood.box(beam, 0, h - 0.066, s * front, w + 0.26, 0.143, 0.14, 0.022);
    wood.box(beam, (s * w) / 2, h - 0.066, 0, 0.12, 0.143, d + 0.32, 0.018);
    wood.box(oak, (s * w) / 2, h + rise * 0.48, 0, 0.115, rise, 0.12, 0.015);
    for (let j = 0; j < 10; j++) {
      wood.box(
        [0xb09c80, 0xc7b18e, 0xd8ba9a][Math.floor(rng() * 3)],
        w * ((j + 0.5) / 10 - 0.5),
        0.084,
        s * front,
        w / 10 - 0.006,
        0.167,
        0.13,
        0.016,
      );
    }
    for (let j = 0; j < 6; j++)
      wood.box(0xbba17e, (s * w) / 2, 0.083, d * ((j + 0.5) / 6 - 0.5), 0.137, 0.166, d / 6 - 0.008, 0.018);
  }
  const shape = new T.Shape();
  shape.moveTo(-lip, 0);
  shape.lineTo(0, rise);
  shape.lineTo(lip, 0);
  shape.closePath();
  wood.add(new T.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }), 0xfbe3bb, -w / 2, h, 0, [0, pi / 2, 0]);
  const roofW = w + 0.43,
    n = home ? 13 : 11,
    pitch = Math.atan2(rise, lip),
    len = Math.hypot(lip, rise);
  for (let s of [-1, 1]) {
    const angle = s * pitch;
    wood.box(beam, 0, h + rise * 0.5, s * lip * 0.5, roofW, 0.118, len + 0.12, 0.018, [angle, 0, 0]);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * roofW;
      wood.box(oak, x, h - 0.061, s * lip, 0.115, 0.122, 0.193, 0.021, [angle, 0, 0]);
      for (let j = 0; j < 5; j++) {
        const k = (j + 0.51) / 5;
        const colour = colours[Math.floor(rng() * colours.length)];
        const y = h + rise * (1 - k) + 0.087,
          z = s * (lip * k + 0.039);
        tile.box(colour, x, y, z, roofW / n - 0.004, 0.074, len / 5 + 0.045, 0.031, [angle, 0, 0]);
        tile.cyl(colour, x, y + 0.034, z, 0.059, 0.066, len / 5 + 0.047, 10, [pi / 2 + angle, 0, 0]);
      }
      const cap = home ? 0x413786 : adopt ? 0xb55424 : 0x993428;
      tile.cyl(cap, x, h + 0.06, s * (lip + 0.078), 0.065, 0.065, 0.039, 12, [pi / 2 + angle, 0, 0]);
      tile.ball(home ? 0xa9a5ef : 0xffad72, x, h + 0.05, s * (lip + 0.1), 0.029, 0.029, 0.015, 8);
    }
  }
  for (let j = 0; j < n; j++) {
    tile.cyl(colours[j % 3], ((j + 0.5) / n - 0.5) * roofW, h + rise + 0.087, 0, 0.108, 0.103, roofW / n + 0.006, 16, [
      0,
      0,
      pi / 2,
    ]);
  }
  if (kind === 'park1') {
    wood.box(0xb2684c, 0.8, 1.65, -0.12, 0.27, 0.68, 0.26, 0.02);
    wood.box(0xecad7d, 0.8, 1.98, -0.12, 0.34, 0.09, 0.33, 0.015);
  }
  // Curved portal with a recessed cat flap
  const door = home ? 0.34 : 0.273,
    mid = home ? 0.737 : 0.57;
  for (const t of [0, 1]) {
    const r = door + (t ? 0 : 0.052),
      a = new T.Shape();
    a.moveTo(-r, 0.07);
    a.lineTo(-r, mid);
    a.absarc(0, mid, r, pi, 0, true);
    a.lineTo(r, 0.07);
    a.closePath();
    wood.add(
      new T.ExtrudeGeometry(a, { depth: 0.046, bevelSize: 0.012, bevelThickness: 0.008, bevelSegments: 2 }),
      t ? 0xb76a32 : beam,
      0,
      0,
      front + t * 0.04,
    );
  }
  for (let j = -2; j <= 2; j++) {
    let x = j * door * 0.394,
      end = mid + Math.sqrt(door ** 2 - x * x) - 0.012;
    wood.box(oak, x, (end + 0.08) / 2, front + 0.095, 0.009, end - 0.08, 0.011);
  }
  tile.ball(0xffb62f, door * 0.65, mid * 0.75, front + 0.137, 0.053, 0.053, 0.049, 14);
  if (home) {
    wood.box(biscuit, 0, 0.275, front + 0.104, 0.305, 0.304, 0.053, 0.033);
    wood.box(0x42271d, 0, 0.274, front + 0.131, 0.229, 0.225, 0.031, 0.028);
  }
  for (let i = 0; i < 4; i++) wood.box(0xd2b892, (i - 1.5) * 0.255, 0.054, front + 0.21, 0.25, 0.108, 0.3, 0.016);
  for (let s of [-1, 1]) {
    const x = s * w * 0.314,
      y = h * 0.54,
      r = home ? 0.252 : 0.205;
    wood.hoop(beam, x, y, front + 0.024, r + 0.012, 0.048);
    wood.hoop(trim, x, y, front + 0.07, r, 0.041);
    wood.box(trim, x, y, front + 0.079, r * 2, 0.033, 0.046, 0.007);
    wood.box(trim, x, y, front + 0.079, 0.033, r * 2, 0.046, 0.007);
    const light = put(p, new T.Sprite(lamp), x, y, front + 0.146);
    light.scale.setScalar(home ? 1.05 : 0.84);
    glass.cyl(0xffb84f, x, y, front + 0.035, r, r, 0.023, 32, [pi / 2, 0, 0]);
    glass.ball(0xffedaa, x - 0.086, y + 0.075, front + 0.049, 0.044, 0.047, 0.012);
    wood.hoop(beam, s * (w / 2 + 0.017), h * 0.59, 0, r * 0.83, 0.033, [0, pi / 2, 0]);
    glass.cyl(0xffb24a, s * (w / 2 + 0.009), h * 0.59, 0, r * 0.83, r * 0.83, 0.023, 28, [0, 0, pi / 2]);
    wood.box(trim, s * (w / 2 + 0.04), h * 0.59, 0, 0.04, 0.031, r * 1.64);
    wood.box(trim, s * (w / 2 + 0.04), h * 0.59, 0, 0.04, r * 1.64, 0.031);
    // Climbing tung flowers around the eaves, on the front and side
    for (let j = 0; j < 21; j++) {
      const u = j / 20;
      const x = s * (w / 2 - 0.052 + 0.084 * Math.sin(u * 9) - 0.52 * Math.max(0, (u - 0.73) * 3.7)),
        y = 0.17 + Math.min(0.96, u * 1.28) * (h - 0.29);
      const z = front + 0.114;
      flower.ball(j % 3 === 0 ? 0x548033 : 0x81a33a, x, y, z, 0.051, 0.092, 0.033, 6, [0, 0, j % 2 ? 0.7 : -0.6]);
      if (j % 7 === 2) bloom(flower, x, y, z + 0.05, 0.092, -0.45);
      if (u < 0.83)
        flower.ball(
          j % 2 ? 0x73962c : 0x3e6a30,
          s * (w / 2 + 0.061),
          y,
          front - 0.08 - 0.06 * Math.cos(j),
          0.042,
          0.082,
          0.059,
          6,
          [j, 0, 0],
        );
    }
  }
  wood.finish(p);
  tile.finish(p, enamel);
  flower.finish(p);
  glass.finish(
    p,
    new T.MeshStandardMaterial({ vertexColors: true, emissive: 0xff8422, emissiveIntensity: 0.83 }),
    false,
    false,
  );
  contact(p, 0, 0.014, 0, w * 1.79, d * 1.87);
}
export function signPost(p, texture, ridge) {
  const b = new Parts();
  b.cyl(beam, 0, ridge + 0.28, 0, 0.046, 0.052, 0.43);
  const y = ridge + 0.73;
  b.box(0x53519b, 0, y - 0.13, 0.012, 0.525, 0.556, 0.082, 0.04);
  for (let s of [-1, 1]) {
    b.cyl(0x53519b, s * 0.231, y + 0.278, 0.01, 0.134, 0.134, 0.09, 20, [pi / 2, 0, 0]);
    b.cyl(trim, s * 0.231, y + 0.278, 0.062, 0.099, 0.099, 0.03, 20, [pi / 2, 0, 0]);
    b.cyl(0x53519b, s * 0.218, y - 0.139, 0.018, 0.299, 0.299, 0.087, 24, [pi / 2, 0, 0]);
  }
  b.cyl(0x53519b, 0, y + 0.038, 0.014, 0.321, 0.321, 0.084, 28, [pi / 2, 0, 0]);
  b.finish(p);
  put(
    p,
    new T.Mesh(
      new T.PlaneGeometry(1.27, 1.27),
      new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false }),
    ),
    0,
    y,
    0.088,
  );
}
export function petBed(col) {
  const p = new T.Group(),
    b = new Parts();
  b.cyl(new T.Color(col).lerp(new T.Color(0xffffff), 0.3), 0, 0.038, 0, 0.27, 0.26, 0.059, 24);
  b.hoop(col, 0, 0.096, 0, 0.287, 0.091, [pi / 2, 0, 0], 32);
  for (let i = 0; i < 20; i++) {
    const t = (tau * i) / 20;
    b.hoop(
      new T.Color(col).multiplyScalar(0.86),
      Math.sin(t) * 0.287,
      0.096,
      Math.cos(t) * 0.287,
      0.092,
      0.004,
      [0, pi / 2 + t, 0],
      10,
    );
  }
  b.finish(p);
  contact(p, 0, 0.015, 0, 1.1, 1.1);
  return p;
}
export function scratch(p) {
  const b = new Parts();
  b.cyl(0xcd8444, 0, 0.045, 0, 0.301, 0.326, 0.09, 28);
  b.cyl(0xe0a65f, 0, 0.48, 0, 0.089, 0.089, 0.81);
  for (let j = 0; j < 20; j++) b.hoop(0xf6d7a1, 0, 0.119 + j * 0.039, 0, 0.09, 0.021, [pi / 2, 0, 0], 12);
  b.cyl(0xf98193, 0, 0.942, 0, 0.245, 0.236, 0.077, 24);
  b.hoop(0xffacb2, 0, 0.951, 0, 0.228, 0.027, [pi / 2, 0, 0]);
  b.cyl(0xcc9043, 0.174, 0.761, 0.03, 0.008, 0.008, 0.33, 6);
  b.ball(0xffb51e, 0.174, 0.575, 0.03, 0.077);
  b.finish(p);
  contact(p, 0, 0.014, 0, 0.93, 0.93);
}
