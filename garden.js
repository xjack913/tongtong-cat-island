import * as T from 'three';
import { Parts, pi, tau, vec, contact, canvasMap } from './art-mesh.js';
import { mulberry32 } from './logic.js';
const { sin, cos, sqrt } = Math;
const moss = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 });
function shade(lo, hi) {
  const a = new T.Color(lo),
    b = new T.Color(hi),
    out = new T.Color();
  return (x, y, z) => out.copy(a).lerp(b, Math.max(0, Math.min(1, 0.46 + y * 0.43 - x * 0.13 + z * 0.05)));
}
// Soft hand-pressed shapes. Bake the gradient before scaling, so even the small pieces read well.
function drop(b, c, x, y, z, w, h, d, n = 9, rot = null, pinch = 0) {
  const geo = new T.SphereGeometry(1, n, Math.max(4, Math.floor(n * 0.63)));
  const pos = geo.attributes.position;
  if (pinch) {
    for (let k = 0; k < pos.count; k++) {
      const t = pos.getY(k);
      pos.setXYZ(k, pos.getX(k) * (1 - t * pinch), t, pos.getZ(k) * (1 - t * pinch) + t * t * 0.16);
    }
    geo.computeVertexNormals();
  }
  b.add(geo, c);
  geo.scale(w, h, d);
  if (rot) geo.applyQuaternion(rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...rot)));
  geo.translate(x, y, z);
}
const petals = [0xfff9e8, 0xffb29e, 0xffd05a, 0xffeff5, 0xc1a4fc, 0xff7890];
function blossom(b, x, y, z, r, face, color, fine, phase = 0) {
  const q = new T.Quaternion().setFromUnitVectors(vec(0, 0, 1), face.normalize());
  const pos = vec(x, y, z),
    normal = face;
  for (let j = 0; j < 5; j++) {
    const angle = phase + (j * tau) / 5;
    const v = vec(sin(angle) * 0.51 * r, cos(angle) * 0.51 * r, 0.09 * r)
      .applyQuaternion(q)
      .add(pos);
    const rot = q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0.19, 0, -angle)));
    drop(
      b,
      fine ? shade(new T.Color(color).multiplyScalar(0.75), color) : color,
      v.x,
      v.y,
      v.z,
      0.352 * r,
      0.53 * r,
      0.167 * r,
      fine ? 10 : 5,
      rot,
      -0.28,
    );
  }
  const heart = pos.clone().addScaledVector(normal, r * 0.29);
  drop(b, 0xffaf35, ...heart.toArray(), r * 0.275, r * 0.275, r * 0.22, fine ? 8 : 5, q);
  if (fine)
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3;
      const v = vec(sin(a) * 0.12 * r, cos(a) * 0.12 * r, 0.485 * r)
        .applyQuaternion(q)
        .add(pos);
      b.ball(0xffeb89, ...v.toArray(), 0.063 * r, 0.065 * r, 0.065 * r, 5);
    }
}
function leaf(b, base, tip, w, c, n = 6) {
  const axis = tip.clone().sub(base),
    p = base.clone().lerp(tip, 0.48);
  const q = new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), axis.clone().normalize());
  drop(b, c, p.x, p.y, p.z, w, axis.length() * 0.55, w * 0.47, n, q, 0.34);
}
const palette = [
  [0x2b7953, 0x70ac44, 0xb9d958, 0xfffcf1],
  [0x247863, 0x3ca577, 0x86cf7a, 0xffedef],
  [0x4b8e3e, 0x92bd3c, 0xd6e35e, 0xfffce0],
  [0x31845a, 0x6fb549, 0xbbdc60, 0xffc6bc],
];
const grove = new Map();
function canopy(type, fine) {
  const key = type + ':' + fine;
  if (grove.has(key)) return grove.get(key);
  const b = new Parts(),
    [dark, mid, top, bud] = palette[type],
    rng = mulberry32(384 + type);
  const trunk = 0x884125;
  if (fine) {
    b.line(
      trunk,
      0.082,
      [
        [0, 0.03, 0],
        [0.008, 0.29, 0],
        [-0.055, 0.46, 0.024],
        [0.02, 0.76, 0],
      ],
      9,
    );
    b.cyl(0x92502a, 0, 0.155, 0, 0.079, 0.121, 0.31, 10);
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5;
      b.branch(0x874126, [0, 0.075, 0], [0.178 * cos(a), 0.013, 0.178 * sin(a)], 0.085, 0.017);
      b.branch(0x995736, [-0.02, 0.32, 0], [0.305 * cos(a), 0.74, 0.305 * sin(a)], 0.054, 0.026);
      b.branch(0x73351e, [0.098 * cos(a), 0.08, 0.098 * sin(a)], [0.087 * cos(a), 0.237, 0.087 * sin(a)], 0.012, 0.006);
      leaf(b, vec(0.09 * cos(a), 0.01, 0.09 * sin(a)), vec(0.26 * cos(a), 0.13, 0.26 * sin(a)), 0.066, mid);
    }
  } else b.cyl(trunk, 0, 0.33, 0, 0.059, 0.098, 0.66, 7);
  const a0 = type * 0.47;
  for (let k = 0; k < 6; k++) {
    const a = a0 + (k * tau) / 6,
      dx = cos(a),
      dz = sin(a),
      y = 0.723 + 0.105 * rng();
    drop(b, shade(dark, k % 2 ? top : mid), 0.268 * dx, y, 0.268 * dz, 0.284, 0.239, 0.282, fine ? 18 : 8, null, 0.15);
    if (fine) {
      drop(b, shade(dark, mid), 0.2 * dx, y + 0.16, 0.2 * dz, 0.248, 0.237, 0.23, 14);
      for (let j = 0; j < 5; j++) {
        const u = a + j * 0.32,
          h = 0.68 + 0.35 * rng(),
          v = h > 0.91 ? 0.365 : 0.453;
        leaf(
          b,
          vec(cos(u) * v, h, sin(u) * v),
          vec(cos(u + 0.15) * (v + 0.098), h + 0.086, sin(u + 0.15) * (v + 0.098)),
          0.058,
          j % 2 ? top : mid,
        );
      }
    }
  }
  drop(b, shade(mid, top), 0.033, 1.015, -0.042, 0.387, 0.295, 0.372, fine ? 20 : 9, null, 0.18);
  for (let k = 0; k < (fine ? 17 : 10); k++) {
    const a = a0 + k * 2.4,
      h = k % 3 === 0 ? 0.814 : k % 3 === 1 ? 1.036 : 1.224,
      d = h < 0.9 ? 0.542 : h < 1.1 ? 0.392 : 0.255;
    const p = vec(d * cos(a), h, d * sin(a));
    if (fine) {
      blossom(b, ...p.toArray(), k % 4 ? 0.093 : 0.112, vec(cos(a), h < 1 ? 0.45 : h < 1.1 ? 0.74 : 1.4, sin(a)), bud, true, a);
      const tip = vec(p.x + 0.071 * sin(a) - 0.021 * cos(a), h + 0.063, p.z - 0.071 * cos(a) - 0.021 * sin(a));
      leaf(b, vec(0.84 * p.x, h - 0.073, 0.84 * p.z), tip, 0.042, mid, 7);
      b.ball(k % 3 ? 0xffe6c4 : 0xffbaa2, ...tip.toArray(), 0.032, 0.038, 0.032, 8);
    } else {
      const q = vec(cos(a), 0.7, sin(a)).normalize();
      drop(b, bud, ...p.toArray(), 0.082, 0.082, 0.043, 7, new T.Quaternion().setFromUnitVectors(vec(0, 0, 1), q));
      const core = p.clone().addScaledVector(q, 0.04);
      b.ball(0xffb343, ...core.toArray(), 0.026, 0.026, 0.026, 5);
    }
  }
  const g = b.geo();
  grove.set(key, g);
  return g;
}
let serial = 0;
export function newTree(scale) {
  const g = new T.Group(),
    type = [0, 1, 0, 2, 3, 0, 1][serial++ % 7];
  g.scale.setScalar(scale * 1.14);
  g.userData.tungTree = true;
  const mesh = new T.Mesh(canopy(type, false), moss);
  mesh.userData.hi = canopy(type, true);
  mesh.userData.lo = mesh.geometry;
  mesh.receiveShadow = true;
  g.add(mesh);
  contact(g, 0, 0.017, 0, 1.24, 1.24);
  return g;
}
export function newLawn(seed) {
  return canvasMap(512, (c, n) => {
    const r = mulberry32(seed);
    c.fillStyle = '#93c957';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 94; i++) {
      const x = r() * n,
        y = r() * n,
        w = 18 + 46 * r();
      for (const dx of [x, x + (x > 256 ? -512 : 512)])
        for (const dy of [y, y + (y > 256 ? -512 : 512)]) {
          const g = c.createRadialGradient(dx, dy, 0, dx, dy, w);
          g.addColorStop(0, i % 3 ? '#e1ee8550' : '#4cae6063');
          g.addColorStop(1, '#9ec85200');
          c.fillStyle = g;
          c.fillRect(dx - w, dy - w, w * 2, w * 2);
        }
    }
    for (let i = 0; i < 7900; i++) {
      const x = r() * n,
        y = r() * n;
      c.fillStyle = i % 3 ? '#fffbba30' : '#497b3929';
      c.beginPath();
      c.ellipse(x, y, 0.3 + r() * 1.8, 1 + r() * 2, r() * pi, 0, tau);
      c.fill();
    }
    c.lineCap = 'round';
    for (let i = 0; i < 80; i++) {
      const x = r() * n,
        y = r() * n;
      c.strokeStyle = i % 3 ? '#49854b46' : '#fcffa066';
      c.lineWidth = 2.6;
      for (let j = -1; j <= 1; j++) {
        c.beginPath();
        c.moveTo(x + j * 2, y);
        c.lineTo(x + j * 5, y - 4 - r() * 5);
        c.stroke();
      }
    }
  });
}
const clumps = new Map();
function clump(type, fine) {
  const key = type + ':' + fine;
  if (clumps.has(key)) return clumps.get(key);
  const b = new Parts(),
    rng = mulberry32(type + 341);
  for (let i = 0; i < (fine ? 13 : 5); i++) {
    const a = 2.4 * i,
      d = 0.08 + 0.215 * rng(),
      x = cos(a) * d,
      z = sin(a) * d,
      h = 0.075 + 0.14 * rng();
    const base = vec(x, 0, z);
    for (let k = 0; k < (fine ? 3 : 1); k++)
      leaf(
        b,
        base,
        vec(x + 0.065 * cos(k * 2 + a), h * (1 - 0.22 * k), z + 0.061 * sin(k * 2 + a)),
        0.024 + rng() * 0.021,
        [0x348752, 0x519e49, 0x78ad3b, 0x8ec53a][(i + k) % 4],
      );
  }
  for (let j = 0; j < (fine ? 5 : 3); j++) {
    const x = cos(j * 2.4) * 0.183,
      z = sin(j * 2.4) * 0.17,
      h = 0.132 + 0.045 * (j % 3);
    const color = j % 2 ? 0xfffcdf : petals[type];
    if (fine) {
      const tilt = vec(x * 0.7, 0.84, z + 0.55);
      b.branch(0x448543, [x - 0.035, 0, z], [x, h, z], 0.009, 0.006, 5);
      blossom(b, x, h, z, 0.082 + 0.018 * rng(), tilt, color, true, j * 1.7);
      if (j < 2) drop(b, color, x - 0.068, h - 0.01, z + 0.048, 0.036, 0.054, 0.035, 6, null, 0.3);
    } else {
      b.branch(0x408340, [x, 0, z], [x, h, z], 0.011, 0.009, 4);
      drop(b, color, x, h, z, 0.076, 0.048, 0.074, 5);
    }
  }
  const geo = b.geo();
  clumps.set(key, geo);
  return geo;
}
export function gardenBeds(scene, islands) {
  const view = new T.Frustum(),
    clip = new T.Matrix4(),
    bounds = new T.Sphere(vec(), 0.55);
  const families = petals.map(() => []);
  for (const island of islands) {
    const rng = mulberry32(801 + island.index);
    for (const [x, z, tiny] of [...(island.flowers || []), ...(island.verge || [])]) {
      const plant = new T.Object3D();
      plant.position.set(island.cx + x, 0.806, island.cz + z);
      plant.rotation.y = rng() * tau;
      const scale = tiny ? 0.54 : 0.72 + 0.32 * rng();
      plant.scale.setScalar(scale);
      plant.updateMatrix();
      families[tiny ? 0 : Math.floor(rng() * families.length)].push(plant);
    }
  }
  const sets = families.map((plants, type) => {
    const pair = [false, true].map((fine) => {
      const m = new T.InstancedMesh(clump(type, fine), moss, plants.length || 1);
      m.frustumCulled = false;
      m.receiveShadow = true;
      m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      scene.add(m);
      m.name = fine ? 'Meadow · petals' : 'Meadow · buds';
      return m;
    });
    return { plants, pair };
  });
  return (camera) => {
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const { plants, pair } of sets) {
      for (const m of pair) m.count = 0;
      for (const p of plants) {
        bounds.center.copy(p.position);
        if (!view.intersectsSphere(bounds)) continue;
        const d = camera.position.distanceToSquared(p.position),
          m = pair[d < 155 ? 1 : 0];
        m.setMatrixAt(m.count++, p.matrix);
      }
      for (const m of pair) {
        m.visible = m.count > 0;
        if (m.count) m.instanceMatrix.needsUpdate = true;
      }
    }
  };
}
export function lilies(g, x, y, z, r) {
  const b = new Parts();
  for (let i = 0; i < 6; i++) {
    const a = (i * 0.34 + 0.1) * pi,
      v = vec(x + cos(a) * r * 0.72, y + 0.014, z + sin(a) * r * 0.72);
    drop(b, shade(0x207b63, 0x5eb278), ...v.toArray(), 0.17, 0.018, 0.131, 11, [0, a, 0]);
    for (let k = 0; k < 10; k++) {
      const u = (k * tau) / 5 + i,
        d = k < 5 ? 0.061 : 0.036;
      drop(
        b,
        shade(0xfb98a3, k < 5 ? 0xffdae2 : 0xfff5e9),
        v.x + d * cos(u),
        v.y + (k < 5 ? 0.06 : 0.092),
        v.z + d * sin(u),
        0.035,
        0.066,
        0.031,
        7,
        [0, -u, k < 5 ? -0.91 : -0.38, 'YXZ'],
        -0.17,
      );
    }
    b.ball(0xffbf31, v.x, v.y + 0.113, v.z, 0.026, 0.028, 0.026, 7);
  }
  b.finish(g, moss, false);
}
