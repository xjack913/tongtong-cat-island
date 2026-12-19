// 島主的樣子：大人、小孩、男生、女生（貓的樣子在 scene.js，直接用貓的模型）。
// 模型的臉朝 +z、腳踩在 y = 0。每個姿勢是四肢的角度：往前抬是負的、往後是正的。
export { buildHuman } from './figurines.js';

const LEG_LENGTH = 0.3;

const POSE_ANGLES = {
  stand: { arm: [0, 0], leg: [0, 0], lean: 0, lift: 0 },
  walk: { arm: [0, 0], leg: [0, 0], lean: 0.04, lift: 0 },
  run: { arm: [-0.5, -0.5], leg: [0, 0], lean: 0.22, lift: 0 },
  sit: { arm: [-0.55, -0.55], leg: [-1.45, -1.45], lean: 0, lift: -LEG_LENGTH + 0.03 },
  cheer: { arm: [-2.7, -2.7], leg: [0, 0], lean: 0, lift: 0 },
  wave: { arm: [0, -2.8], leg: [0, 0], lean: 0, lift: 0 },
  pet: { arm: [0, -1.25], leg: [0, 0], lean: 0.2, lift: 0 },
  crouch: { arm: [0.5, 0.5], leg: [-0.75, -0.75], lean: 0.32, lift: -0.08 },
  jump: { arm: [-2.5, -2.5], leg: [0.35, -0.35], lean: 0, lift: 0 },
  sing: { arm: [-1.1, 0], leg: [0, 0], lean: -0.06, lift: 0 },
  ready: { arm: [0.4, -0.5], leg: [-0.45, 0.35], lean: 0.26, lift: -0.03 },
  // 吃東西：右手拿到嘴邊一口一口咬；喝東西：右手舉高、頭往後仰
  eat: { arm: [0, -2.05], leg: [0, 0], lean: 0.04, lift: 0 },
  drink: { arm: [0, -2.3], leg: [0, 0], lean: -0.08, lift: 0 },
};

// 每一幀把四肢轉到這個姿勢；走路、跑步時手腳前後擺
export function animateHuman(model, pose, moving, dt, t) {
  const target = POSE_ANGLES[pose] || POSE_ANGLES.stand;
  const a = model.angles;
  const still = !moving && pose === 'stand';
  const beat = Math.sin(t * 2.65);
  const blink = (t + model.kind.length * 0.7) % 4.3;
  model.eyeMesh.scale.y = blink < 0.14 ? Math.max(.08, Math.abs(blink - .07) / .07) : 1;
  model.bows.forEach((bow, i) => {
    bow.rotation.x = (moving ? Math.sin(model.gait - .5) * .32 : 0) + beat * .05;
    bow.rotation.z = (i ? 1 : -1) * .1 * beat;
  });
  const k = 1 - Math.exp(-dt * 12);
  const swinging = moving && (pose === 'walk' || pose === 'run');
  const amount = pose === 'run' ? 1.05 : 0.62;
  if (swinging) model.gait += dt * (pose === 'run' ? 15 : 9.5);
  const s = swinging ? Math.sin(model.gait) * amount : 0;
  let armR = target.arm[1];
  if (pose === 'wave') armR += Math.sin(t * 9) * 0.3;
  if (pose === 'cheer') armR += Math.sin(t * 14) * 0.2;
  if (pose === 'eat') armR += Math.max(0, Math.sin(t * 11)) * 0.45;
  const wanted = {
    arm: [target.arm[0] + s, armR - s],
    leg: [target.leg[0] - s, target.leg[1] + s],
  };
  [0, 1].forEach((i) => {
    a.arm[i] += (wanted.arm[i] - a.arm[i]) * k;
    a.leg[i] += (wanted.leg[i] - a.leg[i]) * k;
    model.arms[i].rotation.x = a.arm[i];
    model.legs[i].rotation.x = a.leg[i];
  });
  a.lean += (target.lean - a.lean) * k;
  a.lift += (target.lift - a.lift) * k;
  model.body.rotation.x = a.lean;
  model.body.position.y = -0.55 + a.lift + (swinging ? Math.abs(Math.sin(model.gait)) * 0.03 : 0);
  model.head.rotation.z = pose === 'sing' ? Math.sin(t * 3.2) * 0.14 : still ? .035 * beat : 0;
  // 吃的時候點頭嚼、喝的時候仰頭
  const nod = pose === 'eat' ? Math.sin(t * 11) * 0.1 : pose === 'drink' ? -0.38 : 0;
  model.head.rotation.x += (nod - model.head.rotation.x) * k;
}

export function disposeModel(model) {
  model.shadow.geometry.dispose();
  model.meshes.forEach((mesh) => mesh.geometry.dispose());
  model.meshes[0].material.dispose();
}
