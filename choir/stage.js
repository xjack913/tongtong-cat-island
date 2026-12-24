import * as T from 'three';
import { Parts, bloom, put, tau, pi } from '../art-mesh.js';
import { depth, rise, tilt } from './seats.js';

const cream = 0xffedcd,
  berry = 0xde355f,
  gold = 0xffb739,
  mint = 0x55cbbc;
const sweets = [0xff8398, mint, gold, 0xbb97ef, 0xffb081, 0x7ad1ee];
const sin = Math.sin,
  cos = Math.cos;
function paw(b, x, y, z, r) {
  b.ball(berry, x, y - r * 0.21, z, r * 0.55, r * 0.42, r * 0.17);
  for (let i = -1; i <= 1; i++)
    b.ball(berry, x + i * r * 0.49, y + r * (0.49 - 0.2 * Math.abs(i)), z, r * 0.2, r * 0.245, r * 0.16);
}
function star(b, x, y, z, r, color) {
  const path = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (-i * pi) / 5,
      s = r * (i % 2 ? 0.53 : 1);
    path[i ? 'lineTo' : 'moveTo'](s * sin(a), s * cos(a));
  }
  path.closePath();
  b.add(
    new T.ExtrudeGeometry(path, {
      depth: r * 0.24,
      bevelSize: r * 0.07,
      bevelThickness: r * 0.08,
      bevelSegments: 2,
    }),
    color,
    x,
    y,
    z,
  );
}
function sign(world, lang, y, z, span, clay) {
  const b = new Parts(),
    en = lang === 'en';
  const w = Math.min(Math.max(span * 1.16, en ? 4.85 : 4.28), en ? 6.4 : 5.3),
    h = 1.04;
  b.box(0xb54359, 0, 0, 0, w + 0.2, h + 0.18, 0.27, 0.129);
  b.box(gold, 0, 0.03, 0.06, w + 0.11, h + 0.09, 0.23, 0.109);
  b.box(cream, 0, 0.03, 0.11, w, h, 0.21, 0.1);
  for (const side of [-1, 1]) {
    paw(b, side * (w / 2 - 0.38), 0, 0.22, 0.35);
    star(b, side * (w / 2 + 0.26), 0.18, 0.14, 0.32, gold);
    bloom(b, side * (w / 2 + 0.17), -0.24, 0.2, 0.23);
  }
  const root = put(world, new T.Group(), 0, y, z);
  root.rotation.x = -tilt;
  b.finish(root, clay, false, false);
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 320;
  const c = canvas.getContext('2d');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold ' + (en ? 188 : 235) + 'px "Arial Rounded MT Bold","Huninn","Microsoft JhengHei",sans-serif';
  c.lineJoin = 'round';
  c.lineWidth = 10;
  const text = lang === 'carols' ? '耶誕快樂' : en ? 'Happy Birthday!' : '生日快樂';
  c.strokeStyle = '#ffb493';
  c.strokeText(text, 768, 183, 1490);
  c.fillStyle = '#c02953';
  c.fillText(text, 768, 168, 1490);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false });
  put(root, new T.Mesh(new T.PlaneGeometry(w - 1.46, Math.min(0.93, (w - 1.46) / 4.35)), material), 0, 0.031, 0.223);
}

function cake(b, z) {
  b.cyl(0x4ebab5, 0, 0.09, z, 0.91, 0.8, 0.14, 48);
  b.hoop(cream, 0, 0.15, z, 0.88, 0.036, [pi / 2, 0, 0], 48);
  for (const [y, r, h] of [
    [0.16, 0.75, 0.38],
    [0.54, 0.51, 0.29],
  ]) {
    b.cyl(0xff9a93, 0, y + h / 2, z, r, r, h, 48);
    b.cyl(0xf35578, 0, y + 0.11, z, r + 0.008, r + 0.008, 0.054, 48);
    b.cyl(cream, 0, y + h, z, r + 0.009, r + 0.009, 0.068, 48);
    b.hoop(cream, 0, y + h, z, r - 0.012, 0.046, [pi / 2, 0, 0], 48);
    const n = Math.round(r * 36);
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n,
        x = r * sin(a),
        d = z + r * cos(a);
      b.ball(cream, x, y + h - 0.04, d, 0.081, i % 2 ? 0.084 : 0.13, 0.08, 9);
      b.ball(sweets[i % 6], x * 1.02, y + 0.065, z + (d - z) * 1.02, 0.034);
      if (i % 3 === 0) {
        b.ball(berry, x * 0.88, y + h + 0.099, z + (d - z) * 0.88, 0.085, 0.107, 0.084, 10);
        b.ball(0x6bba59, x * 0.88, y + h + 0.19, z + (d - z) * 0.88, 0.058, 0.028, 0.054, 7);
      }
    }
  }
  paw(b, 0, 0.34, z + 0.769, 0.137);
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.24;
    b.cyl(i ? mint : gold, x, 1, z, 0.048, 0.048, 0.32);
    for (let k = 0; k < 3; k++) b.cyl(cream, x, 0.9 + k * 0.088, z, 0.049, 0.049, 0.035, 12, [0, 0, 0.34]);
    b.cyl(0x824d44, x, 1.185, z, 0.009, 0.009, 0.06);
  }
}
function fir(b, shine, x, z, size) {
  b.cyl(0x975341, x, .23 * size, z, .12 * size, .15 * size, .46 * size);
  for (let k = 0; k < 3; k++) {
    const y = (.67 + .43 * k) * size, r = (.72 - .13 * k) * size;
    b.cyl([0x136048, 0x198056, 0x28a568][k], x, y, z, .04 * size, r, .94 * size, 18);
    b.cyl(0xfff6eb, x, y + .19 * size, z, .06 * size, r * .69, .6 * size, 18);
    for (let j = 0; j < 9; j++) {
      const a = tau * (j + .5 * k) / 9;
      const px = x + .84 * r * sin(a), pz = z + .84 * r * cos(a);
      (j % 2 ? b : shine).ball(j % 2 ? berry : 0xffdb79, px, y - .30 * size, pz, .071 * size);
    }
  }
  star(shine, x, 2.1 * size, z, .235 * size, 0xffcf4e);
}

function gifts(b, z) {
  for (const [x, s, color, ribbon] of [[-.57,.44,0x168b68,cream],[.55,.53,0xf5ba59,berry],[0,.66,berry,gold]]) {
    b.box(color, x, s * .43, z, s, s * .86, s, .055);
    b.box(color, x, s * .81, z, s * 1.08, s * .21, s * 1.08, .035);
    b.box(ribbon, x, s * .47, z, s * .19, s * .94, s * 1.1, .012);
    for (const side of [-1, 1])
      b.hoop(ribbon, x + side * .14 * s, s * 1.05, z, s * .125, .032, [0, 0, 0]);
  }
}

export function buildStage(world, plan, lang, reduced, small) {
  const winter = lang === 'carols';
  const { rows, edge } = plan;
  const b = new Parts(),
    shine = new Parts(),
    clay = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const back = -(rows - 1) * depth - 1.27,
    height = (rows - 1) * rise + 1.99;
  const radius = Math.max(edge + 0.65, 3.27);
  // The front edge curves towards the audience at the wings.
  for (let row = 0; row < rows; row++) {
    const h = row * rise + 0.21,
      z = 0.17 - row * depth;
    for (let i = -12; i <= 12; i++) {
      const x = (i * radius) / 12,
        d = z + 0.014 * x * x;
      b.box(i % 2 ? 0xfbc78d : 0xffcf98, x, h - 0.066, d - 0.425, radius / 12 + 0.002, 0.13, 0.86, 0.011);
      b.box(row % 2 ? 0xe26d73 : 0xe99576, x, h - 0.315, d - 0.46, radius / 12 + 0.002, 0.38, 0.86);
    }
  }
  b.box(0xc64963, 0, -0.35, -0.12, radius * 2 + 0.7, 0.63, 7.32, 0.21);
  b.box(0xffc58a, 0, -0.064, -0.12, radius * 2 + 0.7, 0.13, 7.32, 0.059);
  // A short scalloped apron keeps the curtain visible below the stage on tall screens.
  for (let i = -8; i <= 8; i++) {
    const x = (i * radius) / 8;
    b.ball(0xdf4762, x, -0.46, 3.43, radius / 14, 0.25, 0.13, 14);
    shine.ball(0xffdb81, x, -0.44, 3.55, 0.061);
  }
  b.cyl(0xfc8b86, 0, 0.22, 0.09, 0.956, 1, 0.47, 48);
  b.cyl(cream, 0, 0.462, 0.09, 0.93, 0.945, 0.059, 48);
  b.cyl(gold, 0, 0.335, 0.09, 0.983, 0.983, 0.045, 48);
  const cakeZ = 2.53;
  if (winter) gifts(b, cakeZ);
  else cake(b, cakeZ);
  b.box(winter ? 0x073b38 : 0x84284e, 0, height * 0.46, back - 0.68, 40, height + 32, 0.35);
  for (let i = -23; i <= 23; i++) {
    const color = winter ? (i % 2 ? 0x0a534b : 0x0c6053) : (i % 2 ? 0xb33861 : 0xc64964);
    b.cyl(color, i * 0.64, height * 0.55, back - 0.59, 0.47, 0.47, height + 32, 16);
  }
  for (let i = -9; i <= 9; i++) {
    const x = (i * radius) / 8;
    b.ball(0xe65768, x, height + 0.93, back, 0.74, 0.62, 0.27, 18);
    b.ball(gold, x, height + 0.35, back + 0.04, 0.083);
  }
  for (const s of [-1, 1]) {
    if (winter) {
      fir(b, shine, s * (radius + .13), .8, 1.08 + .08 * rows);
      fir(b, shine, s * (radius - .36), 2.02, .64);
    } else for (let i = 0; i < 7; i++) {
      const x = s * (radius + 0.25 + (i % 2 ? 0.26 : -0.26) - Math.max(0, i - 4) * 0.275),
        y = height * (0.33 + i * 0.104),
        z = back + 0.29;
      b.line(cream, 0.012, [
        [s * radius, 0.02, z],
        [x + s * 0.12, y * 0.53, z],
        [x, y, z],
      ]);
      b.ball(sweets[(i + (s + 1)) % 6], x, y, z, 0.345, 0.439, 0.33, 18, [0, 0, -s * 0.13]);
      b.cyl(sweets[(i + (s + 1)) % 6], x, y - 0.437, z, 0.018, 0.065, 0.095);
      shine.ball(0xfff6dc, x - 0.105, y + 0.206, z + 0.273, 0.064, 0.089, 0.021);
    }
    for (let j = 0; j < 6; j++) {
      const x = s * (1.19 + ((radius - 1.43) * j) / 5);
      bloom(b, x, 0.028, 1.64 + 0.46 * cos(j * 1.6), 0.2 + 0.08 * (j % 2), -1.03);
      if (j % 2) star(b, x, 0.096, 1.29, 0.13, gold);
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (radius + 0.25 + i * 0.39);
      b.cyl(0xb73857, x, height * 0.45, back + 0.06, 0.38, 0.27, height + 3, 16);
      b.hoop(gold, x, height * 0.4, back + 0.06, 0.34, 0.053, [pi / 2, 0, 0]);
    }
    for (let i = 0; i < 11; i++) {
      const x = s * (radius + 0.51),
        z = back + 0.54;
      shine.ball(0xffe398, x, 0.4 + i * 0.55, z, 0.074);
    }
    const swag = [];
    for (let i = 0; i <= 16; i++) {
      const x = (s * radius * i) / 16,
        y = height + 0.41 - 0.58 * sin((i * pi) / 16);
      swag.push([x, y, back + 0.03]);
      if (i % 2 === 0) shine.ball(0xffe49b, x, y - 0.06, back + 0.045, 0.068);
    }
    b.line(gold, 0.019, swag, 26);
    for (let i = 0; i < 13; i++) {
      const x = s * (1.3 + i * 0.51);
      star(b, x, height + 0.08 + sin(i * 0.82) * 0.25, back + 0.03, 0.075 + (i % 3) * 0.032, gold);
    }
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 11; k++) {
      const x = s * (0.6 + (k % 4) * 1.45);
      star(b, x, height + 2.1 + k * 0.72, back + 0.14, 0.09 + 0.085 * (k % 3), gold);
      star(b, x, -3.8 - k * 0.82, back + 0.14, 0.09 + 0.06 * (k % 3), gold);
    }
  }
  sign(world, lang, height, back + 0.27, radius, clay);
  b.finish(world, clay, false, false);
  shine.finish(world, new T.MeshBasicMaterial({ vertexColors: true }), false, false);
  const light = put(world, new T.PointLight(0xffab35, 1.5, 2.55), 0, 1.49, cakeZ);
  const flames = winter ? [] : [-1, 0, 1].map((i) => {
    const part = new Parts();
    part.ball(0xff8622, 0, 0.088, 0, 0.064, 0.12, 0.064, 12);
    part.ball(0xfff693, 0, 0.07, 0.035, 0.049, 0.085, 0.047, 12);
    return put(
      world,
      part.finish(new T.Group(), new T.MeshBasicMaterial({ vertexColors: true }), false, false),
      i * 0.24,
      1.209,
      cakeZ,
    );
  });
  const count = reduced ? 16 : small ? 64 : 144;
  const spark = new Parts();
  star(spark, 0, 0, 0, 0.088, 0xffffff);
  const shapes = winter ? [new T.SphereGeometry(.035, 6, 4)] : [new T.BoxGeometry(0.062, 0.14, 0.013), spark.geo()];
  const flakes = shapes.map((g, j) => {
    const mesh = new T.InstancedMesh(g, new T.MeshBasicMaterial(), j ? Math.ceil(count / 4) : count);
    for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, new T.Color(winter ? 0xfff8e8 : j ? 0xffd949 : sweets[i % 6]));
    mesh.frustumCulled = false;
    world.add(mesh);
    return mesh;
  });
  const temp = new T.Object3D();
  world.add(new T.HemisphereLight(0xfff8ef, 0xffd5cd, 1.73));
  put(world, new T.DirectionalLight(0xffedd7, 2.04), 4, 9, 6);
  put(world, new T.DirectionalLight(0xffe6b3, 1.42), -5, 4, -4);
  return {
    width: (radius + 1.07) * 2,
    top: height * cos(tilt) - back * sin(tilt) + 0.78,
    bottom: -1.39,
    cake: new T.Vector3(0, 0.62, cakeZ),
    animate(t, after) {
      light.visible = !winter && after < 0;
      flames.forEach((m, i) => {
        m.visible = light.visible;
        m.scale.y = 1 + 0.15 * sin(t * 11 + i);
        m.rotation.z = 0.21 * sin(t * 7 + i * 0.8);
      });
      for (const [j, m] of flakes.entries()) {
        m.visible = winter ? !reduced : after >= 0;
        if (!m.visible) continue;
        for (let i = 0; i < m.count; i++) {
          const x = (2 * ((i * 0.618 + j * 0.13) % 1) - 1) * (radius + 1);
          const y = winter ? height + 5 - ((t * (.37 + .073 * (i % 5)) + i * 3.39) % (height + 10))
            : height + 2 - ((after * (1.6 + (i % 6) * 0.32) - (i % 9) * 0.22) % (height + 3));
          temp.position.set(x + 0.25 * sin(t * (winter ? .81 : 3) + i), y, winter && i % 4 ? back + .14 : 2.2 + (i % 4) * 0.18);
          temp.rotation.set(j ? 0.12 : t * 3 + i, i * 0.1 + t * (j ? 0.4 : 2), i + t * 1.8);
          temp.updateMatrix();
          m.setMatrixAt(i, temp.matrix);
        }
        m.instanceMatrix.needsUpdate = true;
      }
    },
    clearForeground() {
      flakes.forEach((m) => {
        m.visible = false;
      });
    },
  };
}
