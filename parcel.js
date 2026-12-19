import * as T from 'three';
import { Parts, pi, tau, clay, canvasMap } from './art-mesh.js';
import { mulberry32 } from './logic.js';
let order = 0;
const cartons = [],
  inks = [0xcc5e39, 0x388f91, 0xe4657d, 0x6961a1];
function print(type) {
  const map = canvasMap(512, (c, n) => {
    const accent = '#' + inks[type].toString(16);
    const r = mulberry32(676 + type);
    const brown = '#754126';
    const paper = c.createLinearGradient(0, 0, 0, 512);
    paper.addColorStop(0, '#ffcd86');
    paper.addColorStop(0.5, '#efae65');
    paper.addColorStop(1, '#c87b45');
    c.fillStyle = paper;
    c.fillRect(0, 0, 512, 512);
    const stroke = (pts, w, color) => {
      c.lineCap = 'round';
      c.lineJoin = 'round';
      c.lineWidth = w;
      c.strokeStyle = color;
      c.beginPath();
      pts.forEach(([x, y], i) => {
        if (!i) c.moveTo(x, y);
        else c.lineTo(x, y);
      });
      c.stroke();
    };
    const round = (x, y, w, h, rad, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x, y, w, h, rad);
      c.fill();
    };
    const oval = (x, y, w, h, color, a = 0) => {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, w, h, a, 0, tau);
      c.fill();
    };
    for (let i = 0; i < 512; i += 8) {
      c.fillStyle = '#7031080b';
      c.fillRect(i, 0, 2, 512);
    }
    for (let i = 0; i < 6800; i++) {
      c.fillStyle = i % 3 ? '#7c32151a' : '#fffbe72b';
      c.fillRect(r() * 512, r() * 512, r() * 6 + 1, r() * 2 + 0.6);
    }
    c.fillStyle = accent;
    c.fillRect(0, 419, 512, 57);
    for (let x = -20; x < 525; x += 42)
      stroke(
        [
          [x, 449],
          [x + 18, 449],
        ],
        6,
        '#fff4d4',
      );
    c.save();
    c.translate(170, 236);
    c.rotate(type % 2 ? 0.105 : -0.112);
    round(-102, -127, 208, 272, 29, '#985d38');
    round(-105, -136, 208, 272, 29, '#fff4dc');
    round(-87, -113, 172, 226, 16, accent);
    round(-81, -105, 160, 210, 13, '#fff8e3');
    c.scale(1, 1.38);
    if (type === 0) {
      oval(0, 18, 43, 32, accent);
      oval(0, 4, 28, 27, accent);
      for (let i = 0; i < 4; i++) oval((i - 1.5) * 29, i === 0 || i === 3 ? -21 : -41, 12, 17, accent, i * 0.3 - 0.5);
    } else if (type === 1) {
      stroke(
        [
          [37, 0],
          [63, -25],
          [63, 25],
          [37, 0],
        ],
        9,
        accent,
      );
      oval(-10, 0, 50, 35, accent);
      oval(-34, -4, 7, 7, '#fffbe6');
      for (let i = 0; i < 2; i++)
        stroke(
          [
            [2 + i * 16, 14],
            [11 + i * 16, 0],
            [2 + i * 16, -14],
          ],
          5,
          '#ffeec8',
        );
    } else if (type === 2) {
      for (let i = 0; i < 5; i++) {
        const a = (i * tau) / 5;
        oval(34 * Math.sin(a), -34 * Math.cos(a), 20, 30, accent, a);
      }
      oval(0, 0, 20, 20, '#ffb842');
    } else {
      stroke(
        [
          [-43, -6],
          [-49, -44],
          [-12, -27],
          [14, -27],
          [49, -44],
          [43, -6],
        ],
        13,
        accent,
      );
      oval(0, 4, 53, 40, accent);
      for (let s of [-1, 1]) oval(23 * s, 4, 5, 9, '#fff5d2');
      stroke(
        [
          [-9, 15],
          [0, 19],
          [9, 15],
        ],
        4,
        '#fff5d2',
      );
    }
    c.restore();
    for (let x = 327; x <= 407; x += 80) {
      stroke(
        [
          [x, 270],
          [x, 151],
        ],
        15,
        brown,
      );
      stroke(
        [
          [x - 25, 189],
          [x, 142],
          [x + 25, 189],
        ],
        14,
        brown,
      );
    }
    stroke(
      [
        [293, 301],
        [445, 301],
      ],
      13,
      brown,
    );
    for (let i = 0; i < 18; i++) round(290 + i * 9, 338, r() * 5 + 2, 36, 1, '#8c5130');
  });
  map.anisotropy = 2;
  return new T.MeshStandardMaterial({ map, roughness: 0.9 });
}
function make(type) {
  const b = new Parts(),
    accent = inks[type];
  const honey = 0xe4a467,
    edge = 0xffd38a,
    inner = 0xc58146;
  b.box(0x92522c, 0, 0.012, 0, 0.464, 0.024, 0.467, 0.008);
  b.box(0x9c5930, 0, 0.03, 0, 0.409, 0.022, 0.408, 0.008);
  for (const s of [-1, 1]) {
    b.box(inner, 0, 0.159, s * 0.224, 0.457, 0.307, 0.027, 0.009);
    b.box(honey, s * 0.225, 0.156, 0, 0.027, 0.308, 0.45, 0.009);
    b.box(edge, 0, 0.308, 0.226 * s, 0.457, 0.009, 0.029, 0.002);
    b.box(edge, s * 0.225, 0.306, 0, 0.028, 0.009, 0.435, 0.003);
    b.box(0xffd596, s * 0.239, 0.153, 0.099, 0.006, 0.29, 0.056, 0.002);
    b.box(accent, s * 0.239, 0.046, 0, 0.004, 0.031, 0.453);
    b.box(0x965126, s * 0.239, 0.205, -0.044, 0.005, 0.048, 0.157, 0.001);
    for (let j = -1; j <= 1; j++) b.box(accent, s * 0.24, 0.118, -0.028 + j * 0.044, 0.006, 0.048, 0.016);
  }
  for (let i = -10; i <= 10; i++) b.box(0xb26939, i * 0.021, 0.313, 0.225, 0.008, 0.003, 0.015);
  const tilt = type % 2 ? 0.94 : 1.17;
  b.box(honey, 0, 0.307 + 0.065 * Math.sin(tilt), -0.225 - 0.065 * Math.cos(tilt), 0.44, 0.016, 0.135, 0.005, [-tilt, 0, 0]);
  for (let s of [-1, 1]) {
    const angle = s === 1 ? 0.64 + type * 0.14 : -0.45 + type * 0.18;
    const x = s * (0.227 + 0.044 * Math.cos(angle)),
      h = 0.301 + 0.044 * Math.sin(angle);
    b.box(honey, x, h, 0, 0.095, 0.015, 0.411, 0.005, [0, 0, angle * s]);
    b.box(0xffce8c, x - s * 0.004, h + 0.007, 0.098, 0.093, 0.005, 0.058, 0.001, [0, 0, angle * s]);
    b.box(0x995531, s * 0.221, 0.302, 0, 0.007, 0.01, 0.421);
  }
  b.box(edge, 0.129, 0.303, 0.248, 0.054, 0.007, 0.062, 0.002, [0.22, 0, 0]);
  const mesh = new T.Mesh(b.geo(), clay);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const decal = new T.Mesh(new T.PlaneGeometry(0.455, 0.3), print(type));
  decal.position.set(0, 0.156, 0.2387);
  decal.receiveShadow = true;
  mesh.add(decal);
  mesh.name = 'Parcel · ' + type;
  return mesh;
}
export function parcel() {
  const type = order++ % 4;
  if (!cartons[type]) cartons[type] = make(type);
  return cartons[type].clone();
}
