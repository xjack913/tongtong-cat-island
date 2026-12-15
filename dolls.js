// 手作黏土島民。各關節單獨合併，讓衣服、髮飾和鞋子能跟動作走。
import * as T from 'three';
import { Parts, pi, bloom, put, contact } from './art-mesh.js';

const skin = 0xffd1aa,
  blush = 0xff9281,
  cream = 0xfff2d6,
  dark = 0x392128;
const looks = {
  man: [1, 0x483024, 0x4656ad, 0x314069],
  woman: [0.97, 0x6b3b2c, 0xe94a6b, 0xffac94],
  boy: [0.78, 0x382023, 0xffb631, 0x4563ae],
  girl: [0.78, 0x452731, 0x978de1, 0xfd94a6],
  clerk: [0.8, 0x85422a, 0x51a47b, 0xffe5a8],
  catsuit: [0.96, 0xfda356, 0xf69a3b, 0xf79b46],
};
export function buildHuman(kind) {
  const [scale, hair, top, bottom] = looks[kind] || looks.girl;
  const cat = kind === 'catsuit',
    clerk = kind === 'clerk',
    bunches = kind === 'girl' || clerk;
  const dress = bunches || kind === 'woman',
    child = scale <= 0.8;
  const root = new T.Group(),
    spin = put(root, new T.Group(), 0, 0.55),
    body = put(spin, new T.Group(), 0, -0.55);
  const head = put(body, new T.Group(), 0, 0.841);
  root.scale.setScalar(scale);
  head.scale.setScalar(child ? 1.135 : 1);
  const meshes = [],
    legs = [],
    arms = [],
    bows = [];
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
  function merge(p, g) {
    const mesh = g.finish(p, mat, true, false);
    meshes.push(mesh);
    return mesh;
  }
  const coat = new Parts(),
    face = new Parts(),
    eyes = new Parts();
  const sides = [-1, 1];
  for (let s of sides) {
    const leg = put(body, new T.Group(), s * 0.079, 0.34, 0);
    legs.push(leg);
    const shoe = new Parts();
    shoe.cyl(dress ? skin : bottom, 0, -0.109, 0, 0.059, 0.05, 0.23);
    shoe.cyl(cat ? bottom : cream, 0, -0.211, 0, 0.052, 0.047, 0.099);
    shoe.hoop(cat ? 0xdb702d : top, 0, -0.17, 0, 0.051, 0.006, [pi / 2, 0, 0], 10);
    shoe.ball(cat ? cream : top, 0, -0.282, 0.022, 0.064, 0.047, 0.092, 12);
    shoe.box(cream, 0, -0.318, 0.025, 0.126, 0.036, 0.185, 0.017);
    if (!cat) shoe.box(cream, 0, -0.26, 0.069, 0.087, 0.015, 0.018, 0.005);
    merge(leg, shoe);
    const arm = put(body, new T.Group(), s * 0.14, 0.625, 0);
    arms.push(arm);
    const sleeve = new Parts();
    sleeve.ball(top, s * 0.012, -0.05, 0, 0.065, 0.093, 0.064, 12);
    sleeve.cyl(cat ? top : skin, s * 0.019, -0.155, 0, 0.04, 0.038, 0.154);
    sleeve.cyl(cat ? 0xd87324 : cream, s * 0.015, -0.116, 0, 0.057, 0.054, 0.027);
    sleeve.ball(cat ? cream : skin, s * 0.02, -0.246, 0.003, 0.047, 0.058, 0.049, 12);
    sleeve.ball(cat ? cream : skin, s * 0.002, -0.232, 0.041, 0.021, 0.025, 0.02, 8);
    merge(arm, sleeve);
    arm.rotation.z = s * 0.108;
  }
  coat.ball(top, 0, 0.503, 0, 0.151, 0.197, 0.12, 18);
  if (dress) {
    coat.cyl(top, 0, 0.415, 0, 0.126, 0.199, 0.255, 20);
    coat.cyl(bottom, 0, 0.284, 0, 0.199, 0.205, 0.034, 20);
    coat.hoop(cream, 0, 0.32, 0, 0.19, 0.008, [pi / 2, 0, 0]);
    if (clerk) coat.ball(cream, 0, 0.417, 0.136, 0.116, 0.123, 0.046, 14);
    for (const s of sides) coat.ball(bottom, 0.042 * s, 0.487, 0.139, 0.049, 0.03, 0.019, 10, [0, 0, s * 0.24]);
    coat.ball(0xf7c34a, 0, 0.489, 0.153, 0.022);
  } else {
    coat.cyl(bottom, 0, 0.355, 0, 0.146, 0.138, 0.08, 20);
    coat.cyl(top, 0, 0.445, 0, 0.14, 0.158, 0.142, 20);
    if (cat) {
      coat.ball(cream, 0, 0.46, 0.102, 0.106, 0.146, 0.058, 12);
      coat.line(top, 0.038, [
        [0, 0.381, -0.09],
        [0.1, 0.412, -0.2],
        [0.17, 0.56, -0.257],
        [0.1, 0.64, -0.272],
      ]);
      coat.ball(cream, 0.1, 0.64, -0.272, 0.045);
    } else {
      coat.box(cream, 0.081, 0.54, 0.102, 0.065, 0.058, 0.025, 0.008, [0, 0.4, 0]);
      coat.box(bottom, 0.081, 0.557, 0.117, 0.052, 0.014, 0.01, 0.004, [0, 0.4, 0]);
      for (let j = 0; j < 2; j++) coat.ball(cream, 0, 0.56 - j * 0.046, 0.122, 0.01);
    }
  }
  for (let s of sides) coat.ball(cream, 0.043 * s, 0.619, 0.088, 0.059, 0.043, 0.025, 12, [0.22, 0, s * 0.34]);
  if (kind === 'man' || cat) {
    for (let s of sides) coat.ball(0xe94a56, 0.03 * s, 0.599, 0.132, 0.036, 0.025, 0.018);
    coat.ball(0xffc334, 0, 0.599, 0.145, 0.019);
  }
  merge(body, coat);
  face.ball(skin, 0, 0, 0, 0.202, 0.193, 0.194, 28);
  face.ball(skin, 0, -0.043, 0.017, 0.2, 0.15, 0.182, 24);
  for (let s of sides) {
    face.ball(skin, s * 0.197, -0.035, 0, 0.033, 0.047, 0.029);
    face.ball(blush, s * 0.2, -0.033, 0.022, 0.019, 0.025, 0.012);
    const x = s * 0.073;
    eyes.ball(dark, x, 0, 0.186, 0.023, 0.029, 0.016, 12);
    eyes.ball(0xffffff, x - 0.006, 0.011, 0.2, 0.007, 0.007, 0.004, 8);
    face.line(
      hair,
      0.005,
      [
        [x - 0.018, 0.039, 0.178],
        [x, 0.047, 0.179],
        [x + 0.018, 0.041, 0.172],
      ],
      5,
    );
    face.ball(blush, s * 0.121, -0.052, 0.155, 0.033, 0.015, 0.012, 10, [0, s * 0.62, 0.02]);
  }
  face.ball(cat ? 0xea7767 : 0xf5a17d, 0, -0.037, 0.199, 0.014, 0.01, 0.01);
  face.line(0x8b363d, 0.005, [
    [-0.028, -0.061, 0.195],
    [0, -0.077, 0.197],
    [0.028, -0.061, 0.195],
  ]);
  if (cat) {
    face.ball(hair, 0, 0.021, -0.049, 0.253, 0.245, 0.219, 24);
    face.hoop(top, 0, 0.008, 0.089, 0.196, 0.033, null, 36);
    for (let s of sides) {
      face.cyl(hair, s * 0.154, 0.199, -0.023, 0.014, 0.089, 0.168, 8, [0, 0.2, -s * 0.34]);
      face.cyl(0xff9083, s * 0.159, 0.207, 0.025, 0.005, 0.053, 0.101, 8, [0, 0.2, -s * 0.34]);
      for (let i = -1; i < 2; i++)
        face.branch(dark, [s * 0.143, -0.044 + i * 0.014, 0.158], [s * 0.243, -0.044 + i * 0.034, 0.132], 0.003);
    }
    for (let j = -1; j <= 1; j++) face.ball(0xbb5c25, j * 0.052, 0.212, 0.07, 0.014, 0.045, 0.014, 8, [-0.61, 0, 0]);
  } else {
    face.ball(hair, 0, 0.058, -0.064, 0.219, 0.181, 0.204, 24);
    for (let i = 0; i < 7; i++) {
      const t = (i / 6) * pi,
        x = Math.cos(t) * 0.164;
      face.ball(hair, x, 0.114 + 0.027 * Math.sin(t), 0.046 + 0.093 * Math.sin(t), 0.064, 0.069, 0.065, 12, [0, 0.05, -0.28]);
    }
    for (let s of sides) {
      face.ball(hair, s * 0.174, 0.049, 0.061, 0.038, 0.092, 0.05, 14, [0, 0, s * 0.13]);
      if (kind === 'woman') face.ball(hair, s * 0.118, -0.081, -0.112, 0.108, 0.215, 0.105, 16, [0.03, 0, s * 0.16]);
      if (bunches) {
        const braid = put(head, new T.Group(), s * 0.19, 0.028, -0.05);
        const hairdo = new Parts();
        hairdo.ball(hair, s * 0.053, -0.034, 0, 0.084, 0.103, 0.078, 14);
        if (clerk)
          for (let j = 1; j <= 3; j++)
            hairdo.ball(hair, s * (0.045 + j * 0.01), -0.088 - j * 0.055, 0, 0.058 - j * 0.006, 0.051, 0.052, 10);
        hairdo.ball(bottom, 0.021 * s, 0.045, 0.056, 0.061, 0.032, 0.024, 10, [0, 0, s * 0.75]);
        hairdo.ball(bottom, 0.05 * s, 0.012, 0.065, 0.048, 0.034, 0.02, 10, [0, 0, -s * 0.12]);
        merge(braid, hairdo);
        bows.push(braid);
      }
    }
    if (dress) bloom(face, -0.151, 0.115, 0.145, 0.048, -0.16);
    if (kind === 'boy') {
      face.ball(bottom, 0, 0.178, -0.034, 0.216, 0.101, 0.206, 20);
      face.ball(bottom, 0, 0.156, 0.137, 0.19, 0.023, 0.118, 18);
      face.ball(top, 0, 0.278, -0.04, 0.023);
    }
  }
  merge(head, face);
  const eyeMesh = merge(head, eyes);
  eyeMesh.position.y = -0.009;
  return {
    kind,
    shadow: contact(root, 0, 0.013, 0, 0.64, 0.48),
    root,
    spin,
    body,
    legs,
    arms,
    head,
    meshes,
    eyeMesh,
    bows,
    height: (child ? 1.31 : 1.27) * scale,
    angles: { arm: [0, 0], leg: [0, 0], lean: 0, lift: 0 },
    gait: 0,
  };
}
