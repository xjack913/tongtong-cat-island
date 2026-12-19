import {newTree,newLawn,gardenBeds} from './garden.js';
import {coast,tide} from './tide.js';
import * as T from 'three';

import { Parts, vec, pi, tau, contact, bloom, canvasMap } from './art-mesh.js';
import { mulberry32 } from './logic.js';
export const tung=newTree;
const foliage = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 });
// 圍繞原稿的多邊形做淺灘，不挪動可走範圍、點選區和橋頭。
const foam = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  depthWrite: false,
  side: T.DoubleSide,
  opacity:.94,forceSinglePass:true,
});
function dressShore(i,b){coast(i,b,foam)}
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
const grass=newLawn(138),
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
      if (i%3===0) (island.verge??=[]).push([x,z,true]);
    }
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
  const animateWater=tide(water,reducedMotion);const beds=gardenBeds(scene,islands);
  renderer.toneMapping = T.NoToneMapping;
  sun.shadow.mapSize.set(1536, 1536);
  sun.shadow.normalBias = 0.012;
  sun.shadow.bias = -0.00024;
  ambient.color.set(0xfff4f4);
  const petals = new T.InstancedMesh(new T.SphereGeometry(1, 8, 5), new T.MeshLambertMaterial({ color: 0xffecdf, emissive:0x533e38 }), 38);
  petals.frustumCulled = false;
  scene.add(petals);
  const obj = new T.Object3D();
  const center = vec(),
    ray = new T.Ray();
  const trees = islands.flatMap((i) => i.group.children.filter((m) => m.userData.tungTree));
  const smallGardens = islands.filter((i) => i.garden);
  return (t) => {
    animateWater(t);beds(camera);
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
      mesh.geometry=range>14?mesh.userData.lo:mesh.userData.hi;
      mesh.castShadow = range < 19;
      mesh.visible=range>distance-.7||range>5.5||ray.distanceToPoint(center)>.78;
      shade.visible = range < 19 && mesh.visible;
    }
    for (const island of smallGardens)
      island.garden.children[0].visible = camera.position.distanceTo(island.group.position) < 21;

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

    petals.visible=near&&sunStrength>.48&&trees.some(o=>center.copy(o.parent.position).add(o.position).distanceToSquared(controls.target)<26);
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
