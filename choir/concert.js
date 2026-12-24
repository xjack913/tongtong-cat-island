import * as T from 'three';
import { put, Parts } from '../art-mesh.js';
import { decorateRole } from '../figurines.js';
import { buildHuman, animateHuman, disposeModel } from '../avatar.js';
import { tilt, arrange } from './seats.js';
import { buildStage } from './stage.js?v=carols-2';
import { beat, response, score } from './score.js';
import { photograph } from './photo.js';

const { sin, cos, PI } = Math;
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => x * x * (3 - 2 * x);
const group = (...args) => put(args[0], new T.Group(), ...args.slice(1));

// Empty pivots in clay.js coordinates feed the original Apricot pose, texture and accessory batches.
function puppet(data, seat, mouths) {
  const root = new T.Group(),
    rig = group(root, 0, 0.08, -0.12);
  const head = group(rig, 0, 0.23, 0.31);
  const legs = [-1, 1, -1, 1].map((s, i) => group(rig, s * 0.071 * data.chubby, 0.09, i < 2 ? 0.23 : 0.01));
  const model = { root, rig, head, legs, eyes: group(head), tail: [group(rig)] };
  const stamp = new T.Matrix4(),
    scale = new T.Matrix4();
  const actor = {
    ...data,
    seat,
    model,
    phase: data.index * 2.399,
    pos: root.position,
    hop: 0,
    open: 0,
    mouth(matrix) {
      if (actor.open < 0.05) return;
      stamp
        .copy(matrix)
        .multiply(scale.makeTranslation(0, -0.624, 1.68))
        .multiply(scale.makeScale(0.3, 0.09 + 0.23 * actor.open, 0.24));
      mouths.setMatrixAt(mouths.count++, stamp);
    },
  };
  root.scale.setScalar(data.size);
  return actor;
}
function move(c, t, poses, singing, vowel, wish, jump, photo, reduced, edge, pulse) {
  const m = c.model,
    { x, y, z, side, delay, duration } = c.seat;
  const host = c.index < 0,
    u = host ? 1 : clamp((t - delay) / duration);
  m.root.visible = u > 0;
  if (!u) return;
  const run = 1 - ease(clamp((u - 0.74) / 0.26));
  const beatPhase = pulse + 0.21 * sin(c.phase);
  const sway = reduced || photo ? 0 : sin(beatPhase) * (0.07 + 0.035 * cos(c.phase));
  const stride = sin(t * 20 + c.phase) * run;
  const hop = reduced ? 0 : Math.max(0, sin(jump * PI)) * (0.28 + 0.04 * cos(c.phase));
  const start = side * (edge + 2.9);
  c.pos.set(x + (start - x) * (1 - u) ** 1.35, y + 0.073 * Math.abs(stride) + hop, z + 0.2 * run);
  m.root.rotation.y = -side * run * 1.39 + (photo ? 0 : -0.024 * x);
  const p = poses.sit;
  m.rig.position.y = 0.08 + p.lift * (1 - run);
  m.rig.rotation.set(p.pitch * (1 - run), 0, sway);
  m.head.rotation.set(
    (0.24 + (host && wish ? 0.56 : 0)) * (1 - run) + 0.035 * sin(beatPhase * 2) * Number(singing),
    0,
    sway * 0.84 + (photo ? 0.041 * sin(c.phase) : 0),
  );
  m.tail[0].rotation.set(-1.03, 0, 0.78 * sin(t * 3.5 + c.phase));
  m.eyes.scale.y = !photo && (t + Math.abs(c.phase)) % 4.3 < 0.09 ? 0.086 : 1;
  c.open = singing ? clamp(vowel * (0.95 + 0.12 * cos(c.phase))) : jump > 0 ? 1 : 0;
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1,
      front = i < 2;
    const clap = front && (jump > 0 || (singing && c.index % 4 === 1));
    const a = clap ? poses.cheer : p;
    const leg = m.legs[i];
    leg.scale.y = run + (1 - run) * (front ? a.lf : a.lr);
    leg.rotation.set(
      (front ? a.front : a.rear) * (1 - run) + s * stride * (front ? 1 : -1) - (clap ? 1.68 : 0),
      0,
      0,
    );
    leg.position.x = s * 0.071 * c.chubby * (clap ? 0.71 + 0.53 * cos(beatPhase * 2) : 1);
  }
}

export function concert({ renderer, models, poses, reducedMotion }, { ids, cats, avatar, lang, tick, fail }) {
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-6, 6, 4, -4, 0.1, 110);
  const canvas = renderer.domElement,
    plan = arrange(ids);
  const stage = buildStage(
    world,
    plan,
    lang,
    reducedMotion,
    innerWidth < 800 || navigator.hardwareConcurrency <= 4,
  );
  const mouth = new Parts();
  mouth.ball(0x611f2a, 0, 0, 0, 1, 1, 1, 10);
  mouth.ball(0xff7774, 0, -0.36, 0.51, 0.64, 0.43, 0.53, 8);
  const mouths = new T.InstancedMesh(
    mouth.geo(),
    new T.MeshStandardMaterial({ vertexColors: true }),
    ids.length + 1,
  );
  mouths.frustumCulled = false;
  world.add(mouths);
  // Instanced contact shadows anchor every guest without a second shadow pass.
  const shade = document.createElement('canvas');
  shade.width = shade.height = 64;
  const ctx = shade.getContext('2d'),
    gradient = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  gradient.addColorStop(0, '#79321cc9');
  gradient.addColorStop(0.45, '#84321d76');
  gradient.addColorStop(1, '#96362200');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const shadows = new T.InstancedMesh(
    new T.PlaneGeometry(0.65, 0.68).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(shade), transparent: true, depthWrite: false }),
    ids.length + 1,
  );
  shadows.frustumCulled = false;
  const drop = new T.Matrix4();
  world.add(shadows);
  const singers = plan.seats.map((seat) => puppet(cats[seat.id], seat, mouths));
  let human, hostMouth, royal;
  if (avatar === 'cat') {
    royal = puppet({ index: -3, size: 1.62, chubby: 1 }, { x: 0, y: 0.5, z: 0.04, side: 1 }, mouths);
    decorateRole(royal.model, 'owner');
    world.add(royal.model.root);
    singers.push(royal);
  } else {
    human = buildHuman(avatar);
    human.root.scale.multiplyScalar(1.36 / human.height);
    world.add(human.root);
    hostMouth = put(
      human.head,
      new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: 0x822533 })),
      0,
      -0.082,
      0.202,
    );
  }
  const cast = models.borrow(world, singers);
  const oldShadow = renderer.shadowMap.enabled,
    ratio = renderer.getPixelRatio();
  renderer.shadowMap.enabled = false;
  renderer.setPixelRatio(Math.min(ratio, 1.22));
  const focus = new T.Vector3(),
    aim = new T.Vector3(0, sin(tilt), cos(tilt));
  function frame(cam, aspect, progress, photo = false) {
    const h = stage.top - stage.bottom;
    const full = Math.max(h * (photo ? 1.14 : 1.32), stage.width / aspect);
    const half = full * 0.5 * (1 + (1 - progress) * 0.32);
    cam.top = half;
    cam.bottom = -half;
    cam.left = -half * aspect;
    cam.right = half * aspect;
    const mid = (stage.top + stage.bottom) / 2 - (photo ? 0.041 : 0.022) * full;
    focus.set(0, mid / cos(tilt), 0);
    cam.position.copy(focus).addScaledVector(aim, 30);
    cam.position.x += (1 - progress) * 6;
    cam.position.y += (1 - progress) * 4;
    cam.lookAt(focus);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  const screen = new T.Vector3();
  let last = 0;
  function paint({ time: t, after, wish, photo, carol }) {
    const { mouth: vowel, lyric } = carol ?? score(t, lang);
    const pulse = carol?.pulse ?? (t * PI) / beat;
    const singing = carol ? carol.singing : !!lyric,
      jump = after >= 0 && after < 1.24 ? (after % 0.62) / 0.62 : 0;
    const dt = clamp(t - last);
    last = t;
    frame(camera, canvas.clientWidth / canvas.clientHeight, ease(clamp(t / 1.58)));
    mouths.count = shadows.count = 0;
    const left = carol ? 0 : response(t, -1),
      right = carol ? 0 : response(t, 1);
    for (const c of singers) {
      const meow = c.index < 0 ? 0 : c.seat.side < 0 ? left : right;
      move(c, t, poses, singing, vowel, wish, jump, photo, reducedMotion, plan.edge, pulse);
      if (meow > 0) c.open = Math.max(c.open, meow);
    }
    for (const c of singers) {
      if (!c.model.root.visible) continue;
      shadows.setMatrixAt(shadows.count++, drop.makeTranslation(c.pos.x, c.seat.y + 0.008, c.pos.z + 0.07));
    }
    shadows.instanceMatrix.needsUpdate = true;
    if (human) {
      human.root.position.y = 0.493 + 0.28 * sin(jump * PI);
      animateHuman(human, jump ? 'cheer' : singing ? 'sing' : 'stand', false, photo ? 1 : dt, t);
      human.head.rotation.x = wish ? 0.62 : -0.15;
      human.body.rotation.z = reducedMotion || photo ? 0 : 0.06 * sin(pulse);
      hostMouth.visible = singing && vowel > 0.05;
      hostMouth.scale.set(0.027, 0.012 + 0.022 * vowel, 0.013);
    }
    stage.animate(t, after);
    if (photo) stage.clearForeground();
    cast.draw(t, camera, photo);
    mouths.instanceMatrix.needsUpdate = true;
    renderer.render(world, camera);
    screen.copy(stage.cake).project(camera);
    return {
      x: (screen.x + 1) * 50,
      y: (1 - screen.y) * 50,
      width: (canvas.clientWidth * 1.95) / (camera.right - camera.left),
    };
  }
  return {
    frame() {
      try {
        tick(paint, () => photograph(renderer, world, camera.clone(), frame, lang));
      } catch (error) {
        fail(error);
      }
    },
    dispose() {
      cast.release();
      if (royal) royal.model.root.removeFromParent();
      if (human) {
        human.root.removeFromParent();
        disposeModel(human);
        hostMouth.geometry.dispose();
        hostMouth.material.dispose();
      }
      const materials = new Set();
      world.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
        if (o.isMesh) {
          o.geometry.dispose();
          materials.add(o.material);
        }
      });
      for (const mat of materials) {
        mat.map?.dispose();
        mat.dispose();
      }
      world.clear();
      renderer.shadowMap.enabled = oldShadow;
      renderer.setPixelRatio(ratio);
    },
  };
}
