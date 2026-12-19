import * as T from 'three';
import { Parts, pi, tau, vec, canvasMap } from './art-mesh.js';
import { mulberry32 } from './logic.js';
const { sin, cos, pow } = Math;
function clayColor(low, hi) {
  const a = new T.Color(low),
    b = new T.Color(hi),
    c = new T.Color();
  return (x, y, z) => c.copy(a).lerp(b, Math.max(0, Math.min(1, 0.53 + 0.39 * y - 0.28 * x + 0.1 * z)));
}
function puff(b, x, y, z, w, h, d, lo, hi, n = 12) {
  const geo = new T.SphereGeometry(1, n, Math.max(5, Math.floor(n * 0.7)));
  b.add(geo, clayColor(lo, hi));
  geo.scale(w, h, d);
  geo.translate(x, y, z);
}
function painted(g, opacity = 1) {
  return new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      toneMapped: false,
      fog: false,
      transparent: true,
      opacity,
      side: T.DoubleSide,
      forceSinglePass: true,
    }),
  );
}
// Shape each peak as a stack of irregular rings. Two close rings form the edge of the snow.
export function hills(far) {
  const b = new Parts(),
    r = mulberry32(far ? 762 : 247),
    count = far ? 18 : 26;
  for (let i = 0; i < count; i++) {
    const a = ((i + (r() - 0.5) * 0.28) * tau) / count;
    const R = (far ? 88 : 58) + r() * 8;
    const peak = far && (i % 4 === 0 || i === 1 || i === 5 || i === 14);
    const h = peak ? 12.0 + r() * 3.75 : far ? 5.1 + r() * 3.6 : 1.95 + r() * 3.75;
    const w = peak ? 16.3 + r() * 6.5 : far ? 12 + r() * 10 : 5.6 + r() * 6.8;
    const n = peak ? 40 : 24;
    const geo = new T.BufferGeometry(),
      pos = [],
      col = [],
      idx = [],
      uv = [];
    const slope = peak
      ? [
          [0, 1],
          [0.19, 0.79],
          [0.41, 0.59],
          [0.64, 0.425],
          [0.658, 0.432],
          [0.724, 0.387],
          [0.86, 0.304],
          [0.95, 0.24],
          [0.994, 0.17],
          [1, 0],
        ]
      : [
          [0, 1],
          [0.17, 0.934],
          [0.36, 0.789],
          [0.54, 0.675],
          [0.56, 0.67],
          [0.72, 0.563],
          [0.79, 0.474],
          [0.94, 0.29],
          [0.995, 0.118],
          [1, 0],
        ];
    const base = new T.Color(peak ? 0x6985bc : far ? 0x658eb4 : [0x268a79, 0x288484, 0x459168][i % 3]);
    const bright = new T.Color(peak ? 0x9ac7d7 : far ? 0xa4cfeb : [0x99d37a, 0x88ceab, 0xb9d683][i % 3]);
    for (let row = 0; row < slope.length; row++) {
      const [t, k] = slope[row];
      for (let j = 0; j <= n; j++) {
        const u = (tau * j) / n;
        const y =
          t + (peak && [3, 4, 5].includes(row) ? (0.032 * sin(u * 7) + 0.035 * cos(u * 11)) * (row === 5 ? 0.45 : 1) : 0);
        const f = 1 + 0.038 * cos(5 * u + i) + 0.054 * sin(3 * u + i + t * 3);
        const loc = cos(u) * w * k * f + sin(i * 3) * w * t * 0.124;
        const d = R + sin(u) * w * k * 0.69 * f;
        pos.push(d * sin(a) + loc * cos(a), y * h - 0.32, loc * sin(a) - d * cos(a));
        uv.push(j / n, t);
        const sun = 0.6 + 0.29 * cos(u + 0.7) + 0.11 * sin(u * 7 + i) * k;
        let c = base
          .clone()
          .lerp(bright, Math.min(1, t * 0.72 + sun * 0.44))
          .multiplyScalar(0.74 + sun * 0.36);
        if (peak && row >= 4) c.set(0xc5e0f6).lerp(new T.Color(0xfffae9), Math.min(1, y - 0.66 + sun * 0.82));
        if (peak && row === 3) c.multiplyScalar(0.82);
        if (!peak && !far) {
          if (row === 3) c.multiplyScalar(0.91);
          if (row >= 4) c.lerp(new T.Color(i % 3 === 0 ? 0xc6e978 : 0x92de85), 0.22 + 0.22 * (1 - t));
        }
        col.push(...c.toArray());
        if (j === n || row === slope.length - 1) continue;
        const p = row * (n + 1) + j;
        idx.push(p, p + 1, p + n + 1, p + n + 1, p + 1, p + n + 2);
      }
    }
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    b.list.push(geo);
    if (!far) {
      const rng = mulberry32(3391 + i);
      // Small groves wrap around the shoulders of each hill.
      for (let k = 0; k < 24; k++) {
        const angle = tau * 0.5 + pi * rng(),
          tier = k % 3;
        const height = [0.26, 0.49, 0.7][tier] + 0.08 * rng(),
          f = 1 + 0.038 * cos(5 * angle + i) + 0.054 * sin(3 * angle + i + height * 3);
        const d = [0.84, 0.699, 0.565][tier],
          ls = cos(angle) * w * d * f + sin(i * 3) * w * height * 0.124;
        const rad = R + sin(angle) * w * d * 0.69 * f;
        const px = sin(a) * rad + cos(a) * ls,
          pz = sin(a) * ls - cos(a) * rad,
          py = height * h - 0.32;
        const s = 0.25 + 0.65 * rng();
        if (k % 2) {
          b.cyl(0x35876c, px, py + s * 0.24, pz, 0.04 * s, 0.44 * s, 1.33 * s, 7);
          b.cyl(0x60ae7a, px, py + s * 0.61, pz, 0.022 * s, 0.347 * s, 0.95 * s, 7);
        } else puff(b, px, py + s * 0.18, pz, 0.52 * s, 0.68 * s, 0.5 * s, 0x3b946e, k % 4 ? 0x84c66a : 0xb4d968, 7);
      }
    }
    if (!far)
      for (let j = 0; j < 14; j++) {
        const u = r() * 1.75 - 0.875,
          loc = u * w,
          dist = R - w * 0.66 * Math.sqrt(1 - u * u);
        const x = sin(a) * dist + cos(a) * loc,
          z = sin(a) * loc - cos(a) * dist,
          ht = 0.33 + r() * 1.22;
        puff(b, x, ht * 0.32 - 0.04, z, ht * 0.65, ht * 0.83, ht * 0.56, 0x28776a, [0x7cc79c, 0xb2d77f, 0x64b695][j % 3], 6);
        if (j % 4 === 0) puff(b, x, 0.09, z, ht * 1.7, 0.24, ht * 1.39, 0xa1caba, 0xf1daa0, 6);
      }
  }
  const mesh = painted(b.geo());
  mesh.name = far ? 'Snow peaks' : 'Pistachio hills';
  return mesh;
}
const clouds = [];
export function cotton(i) {
  const type = i % 4;
  if (!clouds[type]) {
    const b = new Parts(),
      r = mulberry32(801 + type);
    puff(b, 0, 0.02, 0, 4.2, 0.81, 1.48, 0xc5dcf5, 0xfff8ef, 20);
    for (let j = -3; j <= 3; j++) {
      const s = 0.58 + r() * 0.44 + Math.max(0, 1.34 - 0.45 * Math.abs(j));
      puff(b, j * 1.13, s * 0.53 - 0.06, r() - 0.5, 1.09 + s * 0.22, s, s * 0.56 + 0.36, 0xc8d7f2, 0xfffdf2, 16);
    }
    for (let j = 0; j < 5; j++) puff(b, j * 1.65 - 3, 0.26, 1.12, 0.64 + r(), 0.53 + 0.58 * r(), 0.76, 0xd6e4ff, 0xfffbf6, 14);
    puff(b, 5.3, 0.05, 0, 0.55, 0.36, 0.37, 0xdbe6ff, 0xfff7e9, 9);
    clouds[type] = b.geo();
  }
  const m = painted(clouds[type]);
  m.renderOrder = -44;
  m.name = 'Cotton · ' + i;
  return m;
}
const skyVert = 'varying vec3 vSky;void main(){vSky=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
const skyFrag = [
  'uniform vec3 horizonColor; varying vec3 vSky;void main(){',
  'vec3 d=normalize(vSky);float phase=smoothstep(.1,.65,horizonColor.g);',
  'vec3 tint=mix(vec3(.35,.46,.74),vec3(.31,.77,1.),phase);',
  'vec3 col=horizonColor*mix(vec3(1.),tint,smoothstep(-.02,.34,d.y));',
  'col+=phase*vec3(.24,.09,.02)*exp(-max(0.,d.y)*13.);',
  'gl_FragColor=vec4(col,1.0);',
  '#include <colorspace_fragment>',
  '}',
].join('\n');
export function atmosphere(scene, sky, camera) {
  const skyball = new T.Mesh(
    new T.SphereGeometry(245, 40, 22),
    new T.ShaderMaterial({
      uniforms: { horizonColor: { value: sky } },
      vertexShader: skyVert,
      fragmentShader: skyFrag,
      side: T.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  skyball.renderOrder = -100;
  skyball.onBeforeRender = () => {
    skyball.position.copy(camera.position);
    skyball.updateMatrixWorld();
  };
  skyball.frustumCulled = false;
  scene.add(skyball);
}
export function celestial() {
  const b = new Parts();
  puff(b, 0, 0, 0, 0.355, 0.355, 0.254, 0xff9844, 0xffea73, 32);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    b.ball(i % 2 ? 0xffb84f : 0xffce47, 0.457 * sin(a), 0.457 * cos(a), 0, 0.038, i % 2 ? 0.064 : 0.083, 0.045, 10, [0, 0, -a]);
  }
  for (const s of [-1, 1]) {
    b.ball(0x753c2c, s * 0.121, 0.016, 0.241, 0.023, 0.035, 0.019, 12);
    b.ball(0xfff9ee, s * 0.121 - 0.005, 0.027, 0.258, 0.007, 0.009, 0.006, 7);
    b.ball(0xfa8060, s * 0.189, -0.056, 0.213, 0.048, 0.028, 0.016, 12, [0, 0.36 * s, 0]);
  }
  b.line(
    0x773933,
    0.011,
    [
      [-0.061, -0.041, 0.251],
      [-0.037, -0.069, 0.251],
      [0, -0.078, 0.251],
      [0.037, -0.069, 0.251],
      [0.061, -0.041, 0.251],
    ],
    16,
  );
  const day = b.geo();
  puff(b, 0, 0, 0, 0.37, 0.37, 0.235, 0xffda99, 0xfff8d6, 32);
  for (const s of [-1, 1]) {
    b.line(
      0x644858,
      0.011,
      [
        [0.14 * s - 0.049, 0, 0.222],
        [0.14 * s, -0.028, 0.224],
        [0.14 * s + 0.049, 0, 0.222],
      ],
      10,
    );
    b.ball(0xffb59a, s * 0.188, -0.077, 0.202, 0.045, 0.025, 0.011, 9);
  }
  b.ball(0x8c555e, 0, -0.084, 0.231, 0.018, 0.024, 0.009, 10);
  for (const [x, y, r] of [
    [0.18, 0.182, 0.05],
    [-0.22, 0.114, 0.031],
    [0.09, 0.24, 0.02],
    [-0.14, -0.23, 0.05],
  ]) {
    b.ball(0xffdf9d, x, y, 0.174, r, r, 0.02, 12);
  }
  const night = b.geo();
  const disk = painted(day);
  const glow = canvasMap(128, (c, n) => {
    const grd = c.createRadialGradient(64, 64, 5, 64, 64, 64);
    grd.addColorStop(0, '#ffffd6bb');
    grd.addColorStop(0.51, '#ffe29038');
    grd.addColorStop(1, '#ffe79300');
    c.fillStyle = grd;
    c.fillRect(0, 0, n, n);
  });
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, depthWrite: false, transparent: true, fog: false }));
  halo.scale.set(2.1, 2.1, 1);
  halo.position.z = -0.33;
  halo.renderOrder = -51;
  disk.add(halo);
  disk.userData.set = (isNight, camera, t) => {
    disk.geometry = isNight ? night : day;
    disk.quaternion.copy(camera.quaternion);
    disk.rotateZ(0.065 * sin(t * 0.9));
    halo.material.opacity = disk.material.opacity;
  };
  disk.userData.disposeExtras = () => {
    (disk.geometry === day ? night : day).dispose();
    halo.material.dispose();
    glow.dispose();
  };
  return disk;
}
