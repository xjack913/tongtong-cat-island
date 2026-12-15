import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const pi = Math.PI,
  tau = pi * 2,
  vec = (...p) => new T.Vector3(...p);
export const clay = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84 });
export const enamel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 });
export const timber = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.77 });
export const put = (p, m, x = 0, y = 0, z = 0) => {
  m.position.set(x, y, z);
  p.add(m);
  return m;
};
// Leave the original dimensions and local axes intact for pick tests and animation.
export function softBox(w, h, d) {
  return new RoundedBoxGeometry(w, h, d, 1, Math.min(0.052, Math.min(w, h, d) * 0.29));
}
const tint = new T.Color();
export function paint(g, c) {
  const a = g.attributes.position,
    colors = new Float32Array(3 * a.count);
  if (typeof c !== 'function') tint.set(c);
  for (let i = 0; i < a.count; i++) {
    if (typeof c === 'function') tint.set(c(a.getX(i), a.getY(i), a.getZ(i)));
    tint.toArray(colors, 3 * i);
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  return g;
}
// Batch parts that share a pivot. Vertex colours keep the little details to one draw.
export class Parts {
  constructor() {
    this.list = [];
  }
  add(g, c, x = 0, y = 0, z = 0, r = null) {
    paint(g, c);
    if (r) g.applyQuaternion(r.isQuaternion ? r : new T.Quaternion().setFromEuler(new T.Euler(...r)));
    g.translate(x, y, z);
    this.list.push(g);
    return g;
  }
  box(c, x, y, z, w, h, d, b = 0, r = null) {
    return this.add(b ? new RoundedBoxGeometry(w, h, d, 1, b) : new T.BoxGeometry(w, h, d), c, x, y, z, r);
  }
  ball(c, x, y, z, w, h = w, d = w, n = 10, r = null) {
    return this.add(new T.SphereGeometry(1, n, Math.max(4, Math.ceil(n * 0.65))).scale(w, h, d), c, x, y, z, r);
  }
  cyl(c, x, y, z, a, b, h, n = 12, r = null) {
    return this.add(new T.CylinderGeometry(a, b, h, n), c, x, y, z, r);
  }
  hoop(c, x, y, z, r, t, rot = null, n = 24) {
    return this.add(new T.TorusGeometry(r, t, 6, n), c, x, y, z, rot);
  }
  branch(c, a, b, r, s = r, n = 7) {
    const axis = vec(...b).sub(vec(...a)),
      mid = vec(...a).lerp(vec(...b), 0.5);
    this.cyl(
      c,
      ...mid.toArray(),
      s,
      r,
      axis.length(),
      n,
      new T.Quaternion().setFromUnitVectors(vec(0, 1, 0), axis.normalize()),
    );
  }
  line(c, r, pts, n = 8) {
    this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => vec(...p))), n, r, 5, false), c);
  }
  geo() {
    const mixed = this.list.some((g) => !g.index);
    const g = mergeGeometries(
      this.list.map((g) => (mixed && g.index ? g.toNonIndexed() : g)),
      false,
    );
    this.list.length = 0;
    return g;
  }
  finish(p, mat = timber, cast = true, receive = true) {
    const mesh = new T.Mesh(this.geo(), mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    p.add(mesh);
    return mesh;
  }
}
export function canvasMap(n, draw) {
  const can = document.createElement('canvas');
  can.width = can.height = n;
  draw(can.getContext('2d'), n);
  const map = new T.CanvasTexture(can);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
let shade;
export function contact(p, x, y, z, w, h) {
  if (!shade)
    shade = new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      opacity: 0.49,
      map: canvasMap(64, (c) => {
        const g = c.createRadialGradient(32, 32, 1, 32, 32, 32);
        g.addColorStop(0, '#3f230d');
        g.addColorStop(0.48, '#54260888');
        g.addColorStop(1, '#52250900');
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
      }),
    });
  const o = put(p, new T.Mesh(new T.PlaneGeometry(w, h), shade), x, y, z);
  o.rotation.x = -pi / 2;
  return o;
}
export function bloom(b, x, y, z, r, a = 0, c = 0xfffbee) {
  for (let i = 0; i < 5; i++) {
    const t = (tau * i) / 5 + 0.14,
      dy = Math.cos(t) * 0.54 * r;
    b.ball(c, x + Math.sin(t) * 0.54 * r, y + dy * Math.cos(a), z + dy * Math.sin(a), r * 0.31, r * 0.5, r * 0.16, 6, [
      a,
      0,
      -t,
    ]);
  }
  b.ball(0xffbc36, x, y - 0.1 * r * Math.sin(a), z + 0.1 * r * Math.cos(a), r * 0.25, r * 0.25, r * 0.25, 6);
}
export function batchSite(group) {
  const groups = new Map();
  group.updateWorldMatrix(true, true);
  const local = group.matrixWorld.clone().invert();
  for (const child of group.children) {
    child.traverse((m) => {
      if (!m.isMesh) return;
      let list = groups.get(m.material);
      if (!list) groups.set(m.material, (list = []));
      list.push(m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(local, m.matrixWorld)));
    });
  }
  group.clear();
  for (const [mat, list] of groups) {
    const mixed = list.some((g) => !g.index);
    const mesh = new T.Mesh(
      mergeGeometries(
        list.map((g) => (mixed && g.index ? g.toNonIndexed() : g)),
        false,
      ),
      mat,
    );
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}
