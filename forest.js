import * as T from 'three';

import { Parts, vec, pi, tau, contact, bloom, canvasMap } from './art-mesh.js';
import { mulberry32 } from './logic.js';
let crown, distant;
export function tung(scale) {
  const tree = new T.Group();
  tree.userData.tungTree = true;
  tree.scale.setScalar(scale * 1.12);
  if (!crown) {
    const silhouette = new Parts();
    silhouette.cyl(0x875436, 0, 0.31, 0, 0.052, 0.102, 0.62, 6);
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5;
      silhouette.ball(
        i % 2 ? 0x70972e : 0x8cab38,
        0.224 * Math.cos(a),
        0.747 + (i % 2) * 0.102,
        0.224 * Math.sin(a),
        0.304,
        0.243,
        0.28,
        6,
      );
    }
    silhouette.ball(0x90b63f, 0, 0.982, 0, 0.313, 0.226, 0.308, 7);
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8,
        r = i % 2 ? 0.433 : 0.236;
      silhouette.ball(0xfff7d6, r * Math.cos(a), i % 2 ? 0.936 : 1.113, r * Math.sin(a), 0.079, 0.058, 0.077, 5);
    }
    distant = silhouette.geo();
    const r = mulberry32(882),
      b = new Parts();
    b.cyl(0x774423, 0, 0.31, 0, 0.055, 0.104, 0.62, 8);
    for (let k = 0; k < 5; k++) {
      const a = (k * tau) / 5,
        x = 0.254 * Math.cos(a),
        z = 0.254 * Math.sin(a),
        y = 0.74 + 0.14 * r();
      b.branch(0x83502c, [0, 0.28, 0], [x, y, z], 0.052, 0.018);
      b.ball(k % 2 ? 0x5d842d : 0x6f9234, x, y, z, 0.269, 0.235, 0.246, 7);
    }
    b.ball(0x80a832, 0, 0.945, 0, 0.33, 0.262, 0.33, 8);
    for (let k = 0; k < 59; k++) {
      const a = tau * k * 0.618,
        y = r() * 0.99,
        radius = 0.475 * Math.sqrt(1 - y * y);
      const x = radius * Math.cos(a),
        z = radius * Math.sin(a);
      b.ball([0x7eaa34, 0x4d8425, 0x9dbb36, 0x647e27, 0xacc73d][k % 5], x, 0.72 + 0.45 * y, z, 0.075, 0.124, 0.055, 5, [
        0.3,
        a,
        a + 0.2,
      ]);
    }
    for (let k = 0; k < 12; k++) {
      const a = tau * k * 0.618,
        y = 0.29 + (k % 3) * 0.31,
        radius = 0.535 * Math.sqrt(1 - y * y);
      const x = radius * Math.cos(a),
        z = radius * Math.sin(a);
      bloom(b, x, 0.78 + y * 0.48, z, 0.093 + r() * 0.03, -1.13);
    }
    crown = b.geo();
  }
  const mesh = new T.Mesh(crown, foliage);
  mesh.castShadow = mesh.receiveShadow = true;
  tree.add(mesh);
  contact(tree, 0, 0.013, 0, 1.12, 1.12);
  return tree;
}
const foliage = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
// 圍繞原稿的多邊形做淺灘，不挪動可走範圍、點選區和橋頭。
const foam = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  opacity: 0.66,
});
function dressShore(island, garden) {
  const line = [],
    colors = [],
    indices = [],
    random = mulberry32(island.index + 560);
  const { local, group } = island;
  const palette = [0xcff6dc, 0xeaffeb, 0x79e2d4, 0x77d9df].map((x) => new T.Color(x));
  for (let i = 0; i < local.length; i++) {
    const p = local[i],
      q = local[(i + 1) % local.length],
      n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) * 5);
    for (let j = 0; j < n; j++) {
      const x = p.x + ((q.x - p.x) * j) / n,
        z = p.z + ((q.z - p.z) * j) / n;
      const wiggle = 0.015 * Math.cos(x * 6 + z * 4) + random() * 0.01;
      const edge = 0.105 + wiggle,
        outer = edge + 0.016 + random() * 0.017;
      for (const [k, spread] of [0.048, edge, outer, outer + 0.06 + random() * 0.019].entries()) {
        line.push(x * (1 + spread), 0.018 + island.index * 0.001, z * (1 + spread));
        colors.push(...palette[k].toArray(), [0.95, 0.97, 0.67, 0][k]);
      }
    }
    // Polished stones and leafy tufts, below the level of walking paws.
    for (let j = 0; j < 3; j++) {
      const t = 0.045 + random() * 0.9;
      const x = p.x + (q.x - p.x) * t,
        z = p.z + (q.z - p.z) * t;
      const scale = 1.05 + random() * 0.047;
      const size = 0.075 + random() * 0.106;
      garden.ball([0xc39a70, 0xf1c999, 0xe2b381][j], x * scale, 0.29, z * scale, size, 0.66 * size, size * 0.87, 6);
      if (j === 1) {
        for (let a = -1; a <= 1; a++)
          garden.ball(a === 0 ? 0x729541 : 0xa8b648, x * scale + a * 0.058, 0.4, z * scale, 0.046, 0.121, 0.042, 5, [
            a * 0.13,
            0,
            -a * 0.54,
          ]);
      }
    }
  }
  for (let i = 0; i < line.length / 3; i += 4) {
    const j = (i + 4) % (line.length / 3);
    for (let k = 0; k < 3; k++) indices.push(i + k, j + k, i + k + 1, j + k, j + k + 1, i + k + 1);
  }
  const band = new T.BufferGeometry();
  band.setAttribute('position', new T.Float32BufferAttribute(line, 3));
  band.setAttribute('color', new T.Float32BufferAttribute(colors, 4));
  band.setIndex(indices);
  const fringe = new T.Mesh(band, foam);
  group.add(fringe);
  island.terrain.add(fringe);
}
function surface(seed, grass) {
  const r = mulberry32(seed);
  return canvasMap(512, (c, n) => {
    c.fillStyle = grass ? '#a2bd58' : '#b29676';
    c.fillRect(0, 0, n, n);
    if (!grass) {
      for (let i = -1; i <= 8; i++)
        for (let j = 0; j < 10; j++) {
          c.fillStyle = ['#e3c297', '#e4c39f', '#eccda8', '#e6bd8f', '#ebceac'][Math.floor(r() * 5)];
          c.beginPath();
          (c.roundRect || c.rect).call(c, i * 64 + (j % 2) * 32 + 1, j * 51.2 + 1, 62, 49, 6 + r() * 5);
          c.fill();
        }
    }
    for (let k = 0; k < 24000; k++) {
      c.fillStyle = grass ? (k % 2 ? '#435c2826' : '#fff49542') : k % 2 ? '#a9806b21' : '#ffedca50';
      let x = r() * n,
        y = r() * n;
      c.beginPath();
      c.ellipse(x, y, 1 + r() * 1.5, 1 + r() * (grass ? 5 : 2), r() * pi, 0, tau);
      c.fill();
    }
    for (let k = 0; k < 68; k++) {
      const x = r() * n,
        y = r() * n,
        w = 15 + r() * 61;
      const grad = c.createRadialGradient(x, y, 0, x, y, w);
      grad.addColorStop(0, k % 3 ? '#55611f33' : '#fff4a854');
      grad.addColorStop(1, '#ffffff00');
      c.fillStyle = grad;
      c.fillRect(x - w, y - w, 2 * w, 2 * w);
    }
  });
}
const grass = surface(138, true),
  paving = surface(35, false);
export function finishGround(island, oldPath) {
  island.grass.color.setHex(0xffffff);
  island.grass.map = grass;
  grass.repeat.set(0.36, 0.36);
  for (const child of island.group.children) {
    if (child.material !== oldPath) continue;
    const g = child.geometry,
      pos = g.attributes.position;
    child.updateMatrix();
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      const v = vec().fromBufferAttribute(pos, i).applyMatrix4(child.matrix);
      uvs[i * 2] = v.x * 0.51;
      uvs[i * 2 + 1] = v.z * 0.51;
    }
    g.setAttribute('uv', new T.BufferAttribute(uvs, 2));
    child.material = road;
  }
  const b = new Parts(),
    r = mulberry32(island.index + 45);
  dressShore(island, b);
  // Tiny clover clusters keep the path, beds and hit targets clear.
  if (island.id === 'home') {
    for (let i = 0; i < 95; i++) {
      const a = (tau * i) / 95,
        x = Math.cos(a) * (2.91 + r() * 0.82) - 0.33,
        z = Math.sin(a) * (2.02 + r() * 0.56);
      if (
        (z < 0.25 && Math.abs(x + 0.5) < 1.78) ||
        island.obstacles.some((o) => o.r && Math.hypot(x - o.x, z - o.z) < o.r + 0.18)
      )
        continue;
      if (Math.abs(z) < 1.1 && x > 2.4) continue;
      for (let k = 0; k < 3; k++)
        b.ball(k === 1 ? 0x539332 : 0x8dac35, x + r() * 0.12, 0.837, z, 0.027, 0.068 + r() * 0.042, 0.026, 5, [
          0,
          0.6,
          k - 0.9,
        ]);
      if (i % 2 === 0) bloom(b, x, 0.86, z, 0.056, -1.2);
    }
  }
  for (const [x, z] of island.flowers || []) {
    for (let k = 0; k < 3; k++) bloom(b, x + r() * 0.46 - 0.23, 0.884, z + r() * 0.46 - 0.23, 0.049 + r() * 0.046, -pi * 0.44);
    for (let k = 0; k < 7; k++)
      b.ball(k % 2 ? 0x80a638 : 0x538127, x + r() * 0.58 - 0.29, 0.866, z + r() * 0.54 - 0.27, 0.03, 0.104, 0.028, 5, [
        0,
        r() * pi,
        r() - 0.5,
      ]);
  }
  if (b.list.length) {
    const garden = new T.Group();
    island.group.add(garden);
    b.finish(garden, foliage, false);
    island.garden = garden;
  }
}
// Paint the infield in local coordinates. The original seven lanes and finish line remain exact.
export function fieldMaterials(track, field, center) {
  const felt = canvasMap(512, (ctx, n) => {
    ctx.fillStyle = '#92b84f';
    ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = '#b7d55b75';
    for (let x = 0; x < n; x += 64) ctx.fillRect(x, 0, 32, n);
    const random = mulberry32(936);
    for (let i = 0; i < 10000; i++) {
      ctx.fillStyle = i % 2 ? '#fbffbb47' : '#335a282a';
      ctx.fillRect(n * random(), n * random(), 1, 2);
    }
    ctx.translate(n / 2, n / 2);
    ctx.strokeStyle = ctx.fillStyle = '#fcffd2b5';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, tau);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 13, 24, 18, 0, 0, tau);
    ctx.fill();
    for (const s of [-1, 1]) {
      for (const [x, y] of [
        [29, -9],
        [11, -24],
      ]) {
        ctx.beginPath();
        ctx.ellipse(s * x, y, 8, 11, s * 0.31, 0, tau);
        ctx.fill();
      }
      for (const i of [0, 1, 2]) {
        ctx.beginPath();
        ctx.moveTo(s * (81 + i * 20), -11);
        ctx.lineTo(s * (92 + i * 20), 0);
        ctx.lineTo(s * (81 + i * 20), 11);
        ctx.stroke();
      }
    }
  });
  const uv = field.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - center.x) / 12 + 0.5, (uv.getY(i) + center.z) / 12 + 0.5);
  field.material.map = felt;
  field.material.color.setHex(0xffffff);
  track.material.map = sandstone;
  track.material.color.setHex(0xcf685b);
}
const road = new T.MeshStandardMaterial({ map: paving, roughness: 0.95 });
const sandstone = canvasMap(256, (c, n) => {
  const r = mulberry32(230);
  c.fillStyle = '#f4dbbe';
  c.fillRect(0, 0, n, n);
  for (let i = 0; i < 1200; i++) {
    c.fillStyle = i % 3 ? '#a76d3c33' : '#ffffe550';
    c.beginPath();
    c.ellipse(r() * n, r() * n, r() * 4 + 0.5, r() * 2 + 0.6, 0, 0, tau);
    c.fill();
  }
});
export const siteFloor = new T.MeshStandardMaterial({ map: sandstone, color: 0xbfb9af, roughness: 0.95 });
const cliffs = [0xe7b68d, 0xdfaa83].map((color) => new T.MeshStandardMaterial({ color, map: sandstone, roughness: 0.98 }));
export const cliffMaterial = (index) => cliffs[index % 2];
export function finishPlanks(planks) {
  const r = mulberry32(17);
  // Clip the four plank corners in plan. The same instances still form all 31 spans.
  const outline = new T.Shape(
    [
      [-0.39, -0.11],
      [0.39, -0.11],
      [0.41, -0.088],
      [0.41, 0.088],
      [0.39, 0.11],
      [-0.39, 0.11],
      [-0.41, 0.088],
      [-0.41, -0.088],
    ].map((p) => new T.Vector2(...p)),
  );
  planks.geometry = new T.ExtrudeGeometry(outline, { depth: 0.056, bevelEnabled: false })
    .translate(0, 0, -0.028)
    .rotateX(-pi / 2);
  planks.material = new T.MeshStandardMaterial({ roughness: 0.78 });
  for (let i = 0; i < planks.count; i++) planks.setColorAt(i, new T.Color(0xc1864a).multiplyScalar(0.88 + 0.28 * r()));
}
export function forestLight({ scene, sun, ambient, water, renderer, controls, camera, islands, reducedMotion }) {
  const daylight = new T.Color(0xfff6ec),
    sandLight = new T.Color(0xffe3b5);
  const glitter = canvasMap(512, (c, n) => {
    c.fillStyle = '#69d7de';
    c.fillRect(0, 0, n, n);
    const r = mulberry32(134);
    for (let i = 0; i < 2500; i++) {
      const x = r() * 512,
        y = r() * 512;
      c.fillStyle = i % 15 === 0 ? '#f4ffebbd' : i % 3 === 0 ? '#d3fef84a' : '#0087aa30';
      c.beginPath();
      c.ellipse(x, y, 3 + r() * 23, 0.6 + r() * 2.1, r() * 0.1 - 0.05, 0, tau);
      c.fill();
    }
  });
  glitter.repeat.set(62, 62);
  water.material.map = glitter;
  water.material.roughness = 0.48;
  // Let the water texture continue to the foot of the hills. Buildings still fade sooner.
  water.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      `
      #ifdef USE_FOG
        float mist = smoothstep(fogNear, max(86.0, fogFar), vFogDepth);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, mist);
      #endif
    `,
    );
  };
  renderer.toneMapping = T.NoToneMapping;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.00024;
  ambient.color.set(0xfff4f4);
  const petals = new T.InstancedMesh(new T.SphereGeometry(1, 5, 4), new T.MeshLambertMaterial({ color: 0xfffaf2 }), 38);
  petals.frustumCulled = false;
  scene.add(petals);
  const obj = new T.Object3D();
  const center = vec(),
    ray = new T.Ray();
  const trees = islands.flatMap((i) => i.group.children.filter((m) => m.userData.tungTree));
  const smallGardens = islands.filter((i) => i.garden);
  return (t) => {
    const distance = camera.position.distanceTo(controls.target);
    const near = distance < 32;
    ray.origin.copy(camera.position);
    ray.direction.subVectors(controls.target, camera.position).normalize();
    for (const tree of trees) {
      if (!tree.visible) continue;
      center.copy(tree.parent.position).add(tree.position);
      center.y += 0.81 * tree.scale.y;
      const range = center.distanceTo(camera.position);
      const [mesh, shade] = tree.children;
      mesh.geometry = range > 13 ? distant : crown;
      mesh.castShadow = range < 19;
      mesh.visible = range > distance || range > 5.5 || ray.distanceToPoint(center) > 1.24;
      shade.visible = range < 19 && mesh.visible;
    }
    for (const island of smallGardens)
      island.garden.children[0].visible = camera.position.distanceTo(island.group.position) < 15;

    scene.fog.near = near
      ? Math.max(9, camera.position.distanceTo(controls.target) + 0.5)
      : Math.max(42, camera.position.length() * 0.91);
    scene.fog.far = near ? scene.fog.near + 24 : Math.max(150, camera.position.length() * 2);
    const limit = near ? 10 : 39;
    if (sun.shadow.camera.right !== limit) {
      Object.assign(sun.shadow.camera, { left: -limit, top: limit, right: limit, bottom: -limit });
      sun.shadow.camera.updateProjectionMatrix();
    }
    const dx = sun.position.x - sun.target.position.x;
    sun.target.position.set(near ? controls.target.x : 1.6, 0, near ? controls.target.z : 5.7);
    sun.position.x = sun.target.position.x + dx;
    sun.position.z = sun.target.position.z + 9;
    // Cooler shadows at night, warm plaster at noon.
    const sunStrength = Math.min(1, sun.intensity / 2.1);

    foam.color.setHex(0x779bbb).lerp(daylight, sunStrength);
    ambient.color.setHex(0x889ac9).lerp(daylight, sunStrength);
    ambient.groundColor.setHex(0x63567d).lerp(sandLight, sunStrength);

    if (reducedMotion) {
      petals.visible = false;
      return;
    }
    glitter.offset.x = t * 0.018;
    petals.visible = near && sunStrength > 0.48;
    if (!petals.visible) return;
    for (let i = 0; i < petals.count; i++) {
      const phase = t * 0.58 + i * 47.9,
        y = 4.7 - (phase % 3.87);
      obj.position.set(
        controls.target.x + Math.sin(i * 67.1) * 4.1 + Math.cos(phase) * 0.43,
        y,
        controls.target.z + Math.cos(i * 43.257) * 3.65 + Math.sin(phase) * 0.36,
      );
      obj.rotation.set(phase, i, t + i * 0.41);
      obj.scale.set(0.032, 0.009, 0.019);
      obj.updateMatrix();
      petals.setMatrixAt(i, obj.matrix);
    }
    petals.instanceMatrix.needsUpdate = true;
  };
}
