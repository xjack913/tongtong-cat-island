import { cotton } from './hills.js';
import * as PK from './park.js';
import { buildBear, animateBear, decorateRole } from './figurines.js';
import * as PS from './playsets.js';
import { makeMailbox, market, coinDetails, houseFlag } from './houses.js';
// 依桐桐的手稿保留群島、路網與互動。場景負責關節動畫和邏輯，外觀由共用模型建構。
import { buildCatModel, animateClay } from './clay.js';
import { cottage, signPost, petBed, scratch } from './houses.js';
import { batchSite, softBox } from './art-mesh.js';
import { tung, finishGround, finishPlanks, forestLight, cliffMaterial, siteFloor, fieldMaterials } from './forest.js';
import { makeBench, makeBox, makeFish, makeFlag, makeYarn, makeCushion, makeBowl, makeDesk, makeLamp, makeFood,
  shopDetails, goDetails, jumpDetails, medalDetails, pondFlowers, diaryDetails, classDetails, trackDetails, stageDetails } from './props.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ISLANDS, BRIDGES, LEVELS, UNLOCK, needBadge, PAPER_ICON, SKETCH, PERFECT, TRICKS, TRICK_KEYS, TRACK, fromSketch, meterAt, peakHeight, toCm, autoPower, maxCm, mulberry32, laneRadius, trackOuter, insideTrack, trackPoint } from './logic.js';
import { buildHuman, animateHuman, disposeModel } from './avatar.js';
import { BOARD_SIZE, STAR_POINTS } from './go-rules.js';
import { mapLabels } from './map-labels.js';
import { createWeatherScene } from './weather-scene.js';

const TAU = Math.PI * 2;
const TOP = 0.8;
const GRAVITY = 7;
const RUN = 2.1;
const PATH_HALF = 0.2;
const TAG_DISTANCE = 15;
const FLY_MS = 1000;
const INTRO_MS = 1800;
const RIG_Y = -0.12;
const RIG_Z = -0.12;
const FONT = '"Huninn", "PingFang TC", "Microsoft JhengHei", sans-serif';
const NUM_FONT = '"Fredoka", "Huninn", "Arial Rounded MT Bold", Arial, sans-serif';

const C = {
  grass: 0xa8db8a, sand: 0xf7e8c6,
  path: 0xf6eddc, plank: 0xd09c63, plankDark: 0xa7794b, wood: 0xc9894c, woodDark: 0x7c4829,
  white: 0xffffff, cream: 0xfff7e6, ink: 0x3e4bb8, sun: 0xffc93c, gold: 0xf2b200, silver: 0xb7c0cc, bronze: 0xcc8448,
  trunk: 0x8a6446,
  water: 0x8ad6dc, pond: 0x399fb7,
  pink: 0xffa8ba, lemon: 0xffe08a, lily: 0x6fbf6a, stone: 0xd9d4ca,
  stage: 0xf3d29b, stageEdge: 0xd9a95e, curtain: 0xcd3158, curtainDark: 0x94203f, floor: 0xe9c48f, floorDark: 0xc9a06a,
  paper: 0xfffdf6, rug: 0xbfc8ff, kibble: 0xb7834b, waterBowl: 0x7fc6e8,
  track: 0xc4533f, infield: 0x93bb56,
};

// 三座跳臺的場地：laneZ 是跑道在島上的南北位置，run 是樓梯水平長度，D 是從跳板尖到軟墊的距離，R 是軟墊半徑
const LANES = {
  low: { laneZ: 0.15, run: 0.7, deck: 0.8, board: 0.4, D: 1.3, R: 0.5, shift: 0, queueDir: [-0.3, 1], queueMax: 3, watch: null },
  mid: { laneZ: 0.45, run: 1.5, deck: 0.8, board: 0.45, D: 1.7, R: 0.55, shift: -0.2, queueDir: [-1, 0], queueMax: 4, watch: [1.3, -1.75] },
  high: { laneZ: 0.6, run: 2.2, deck: 0.9, board: 0.5, D: 2.1, R: 0.6, shift: 0.2, queueDir: [-1, 0], queueMax: 4, watch: [1.3, -1.9] },
};

// 貓的姿勢參數：lift 身體高度、pitch 身體前後傾（負的是抬頭）、hp／hy／hr 頭、front／rear 前後腳角度、lf／lr 腳長、
// swing 走路擺腳、tail／t2／t3 尾巴三節、side 尾巴往旁邊捲、wag 尾巴搖、eye 眼睛張開、wiggle 準備撲之前扭屁股
const POSE_KEYS = ['lift', 'pitch', 'hp', 'hy', 'hr', 'front', 'rear', 'lf', 'lr', 'swing', 'tail', 't2', 't3', 'side', 'wag', 'eye', 'wiggle'];
const BASE_POSE = { lift: 0, pitch: 0, hp: 0, hy: 0, hr: 0, front: 0, rear: 0, lf: 1, lr: 1, swing: 0, tail: -0.3, t2: -0.25, t3: 0.55, side: 0, wag: 0.18, eye: 1, wiggle: 0 };
const POSES = {};
POSES.stand = { ...BASE_POSE };
POSES.walk = { ...BASE_POSE, swing: 0.55, tail: -0.15, t2: -0.15, t3: 0.5, wag: 0.25 };
POSES.run = { ...BASE_POSE, swing: 0.85, pitch: 0.04, tail: -1.2, t2: 0.1, t3: 0.2, wag: 0.08 };
POSES.sit = { ...BASE_POSE, lift: -0.06, pitch: -0.55, hp: 0.45, front: 0.55, rear: -0.65, lf: 1.42, lr: 0.8, tail: -1.25, t2: 0.2, t3: 0.2, side: 0.7, wag: 0.06 };
POSES.proud = { ...POSES.sit, hp: 0.25 };
POSES.groom = { ...POSES.sit, hp: 0.6, hy: 0.5 };
POSES.loaf = { ...BASE_POSE, lift: -0.085, hp: 0.05, front: -1.4, rear: 1.4, lf: 0.45, lr: 0.45, tail: -1.6, t2: 0.1, t3: 0.1, side: 1, wag: 0.03 };
POSES.sleep = { ...POSES.loaf, hp: 0.45, hy: 0.3, hr: 0.35, eye: 0.06, wag: 0 };
POSES.inbox = { ...POSES.loaf, lift: -0.15 };
POSES.eat = { ...BASE_POSE, pitch: 0.1, hp: 0.8, front: -0.1 };
POSES.wiggle = { ...BASE_POSE, lift: -0.03, pitch: 0.06, front: -0.2, rear: 0.25, lf: 0.88, lr: 0.85, tail: -1.35, t2: 0, t3: 0.15, wag: 0.4, wiggle: 1 };
POSES.crouch = { ...POSES.wiggle, lift: -0.08, front: -0.45, rear: 0.5, lf: 0.7, lr: 0.65, wiggle: 0.3 };
POSES.air = { ...BASE_POSE, front: -1.15, rear: 1.05, lf: 1.12, lr: 1.12, tail: -1.5, t2: 0.05, t3: 0, wag: 0 };
POSES.land = { ...BASE_POSE, lift: -0.05, front: -0.3, rear: 0.3, lf: 0.85, lr: 0.85 };
POSES.hide = { ...POSES.loaf, lift: -0.3 };
// 兩隻腳站起來：身體往後仰到快直立，後腳、前腳和頭再轉回來朝下、朝前（教練、表演都用）
POSES.upright = { ...BASE_POSE, lift: 0.07, pitch: -1.42, hp: 1.3, front: 1.25, rear: 1.42, lf: 0.85, lr: 1, tail: -0.1, t2: -0.6, t3: -0.5, wag: 0.25 };
POSES.uprightWalk = { ...POSES.upright, swing: 0.4 };
POSES.wave = { ...POSES.upright };
POSES.point = { ...POSES.upright };
POSES.bow = { ...BASE_POSE, lift: -0.02, pitch: 0.3, hp: 0.55, front: -0.5, rear: 0.1, lf: 0.75, tail: -1.5, t2: 0.1, t3: 0.2, wag: 0.4 };
POSES.sing = { ...POSES.sit, hp: -0.15, wag: 0.3 };
POSES.cheer = { ...POSES.sit, hp: 0.15, lf: 1.05 };
POSES.write = { ...POSES.sit, hp: 0.75 };

const matCache = new Map();
function mat(color, extra) {
  if (extra) return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.9, metalness: 0, flatShading: false }, extra));
  let material = matCache.get(color);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, flatShading: false });
    matCache.set(color, material);
  }
  return material;
}

function makeMesh(geometry, material, cast = true, receive = true) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

function put(parent, object, x = 0, y = 0, z = 0) {
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function damp(a, b, rate, dt) {
  return a + (b - a) * (1 - Math.exp(-rate * dt));
}

function dampAngle(a, b, rate, dt) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * (1 - Math.exp(-rate * dt));
}

function easeOutQuart(t) {
  return 1 - Math.pow(1 - t, 4);
}

function lighten(hex, amount) {
  return new THREE.Color(hex).lerp(new THREE.Color(0xffffff), amount).getHex();
}

// 島形：本機座標 { x, z }，畫成 Shape 時 z 要反過來（ShapeGeometry 轉平後 y→-z）
function shapeOf(points, Kind = THREE.Shape) {
  const shape = new Kind();
  points.forEach((p, i) => (i ? shape.lineTo(p.x, -p.z) : shape.moveTo(p.x, -p.z)));
  shape.closePath();
  return shape;
}

function scalePts(points, k) {
  return points.map((p) => ({ x: p.x * k, z: p.z * k }));
}

// 從島中心往 (dx, dz) 方向，走多遠會碰到島邊
function rayToEdge(points, dx, dz) {
  let best = Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const ex = b.x - a.x;
    const ez = b.z - a.z;
    const den = dx * ez - dz * ex;
    if (Math.abs(den) < 1e-9) continue;
    const t = (a.x * ez - a.z * ex) / den;
    const u = (a.x * dz - a.z * dx) / den;
    if (t > 0 && u >= 0 && u <= 1) best = Math.min(best, t);
  }
  return best;
}

function segDist(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const len2 = vx * vx + vz * vz;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / len2)) : 0;
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

function insidePoly(points, x, z) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i];
    const b = points[j];
    if ((a.z > z) !== (b.z > z) && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}

function edgeDist(points, x, z) {
  let best = Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    best = Math.min(best, segDist(x, z, a.x, a.z, b.x, b.z));
  }
  return best;
}

function flatMesh(shape, color, y, extra) {
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), extra ? mat(color, extra) : mat(color));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  return mesh;
}

// 一段平鋪在地上的小路（平面幾何，最後每座島合併成一個網格）
function stripGeometry(ax, az, bx, bz, width, y) {
  const length = Math.hypot(bx - ax, bz - az);
  const geometry = new THREE.PlaneGeometry(width, length + width * 0.6);
  geometry.rotateX(-Math.PI / 2);
  geometry.rotateY(Math.atan2(bx - ax, bz - az));
  geometry.translate((ax + bx) / 2, y, (az + bz) / 2);
  return geometry;
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function roundRectShape(w, h, r) {
  const shape = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  return shape;
}

// 桐桐的印章：圓耳朵小動物探頭在「桐」字名牌上面（草稿上蓋的那顆）
function drawStamp(ctx, cx, cy, size, ink) {
  const s = size / 120;
  ctx.save();
  ctx.translate(cx - 60 * s, cy - 60 * s);
  ctx.scale(s, s);
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.fillStyle = '#ffffff';
  for (const x of [37, 83]) {
    ctx.beginPath();
    ctx.arc(x, 24, 11, 0, TAU);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(60, 52, 30, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ink;
  for (const [x, y, r] of [[49, 41, 3.6], [71, 41, 3.6], [60, 31, 2.2], [51, 29, 1.8], [69, 29, 1.8]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  roundRectPath(ctx, 10, 50, 100, 58, 29);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = `44px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('桐', 60, 81);
  ctx.restore();
}

// present：一開始就在島上的貓（編號）；沒給就是全部的貓都在。其他的貓要等 arrive() 才會出現
// open：一開始就開放的島（id）；沒給就是全部都開
export function createScene(container, { models, cats: catData, present = null, open = null, hooks = {}, reducedMotion = false, seed = 7 }) {
  const random = mulberry32(seed);
  const rand = (a = 0, b = 1) => a + (b - a) * random();
  const pickOne = (list) => list[Math.floor(random() * list.length)];

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const labelRenderer = new CSS2DRenderer();
  labelRenderer.setSize(container.clientWidth, container.clientHeight);
  labelRenderer.domElement.className = 'scene-labels';
  container.appendChild(labelRenderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xdff4f3, 60, 170);
  const clock = new THREE.Clock();

  const camera = new THREE.PerspectiveCamera(34, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 400);
  // 群島東西約 -19.3～22.6、南北約 -21.1～29.8 公尺（鏡頭斜著看，近的島看起來比較大，要多留一點）
  const overview = { position: new THREE.Vector3(), target: new THREE.Vector3(1.4, 0.8, 5.4) };
  function fitOverview() {
    const halfV = THREE.MathUtils.degToRad(camera.fov / 2);
    const halfH = Math.atan(Math.tan(halfV) * camera.aspect);
    const distance = Math.max(22.8 / Math.tan(halfH), 29.5 / Math.tan(halfV)) * 1.03;
    const elevation = THREE.MathUtils.degToRad(52);
    overview.position.set(overview.target.x, overview.target.y + Math.sin(elevation) * distance, overview.target.z + Math.cos(elevation) * distance);
    overview.distance = distance;
    // 手機直拿時鏡頭要拉得很遠才放得下整個群島：霧往後推，免得整片島變白
    scene.fog.near = Math.max(60, distance * 0.95);
    scene.fog.far = Math.max(170, distance * 2);
  }
  fitOverview();
  camera.position.copy(overview.position).multiplyScalar(reducedMotion ? 1 : 1.35);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(overview.target);
  controls.enableDamping = !reducedMotion;
  controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI * 0.45;
  controls.minDistance = 2.5;
  controls.maxDistance = Math.max(110, overview.distance * 1.15);

  const ambient = new THREE.HemisphereLight(0xffffff, 0xbcae94, 1.25);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xfff1dd, 2.5);
  sun.target.position.set(1.6, 0, 5.7);
  sun.position.set(1.6 + 12, 24, 5.7 + 14);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2560, 2560);
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 110 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xc7dcff, 0.4);
  fill.position.set(-12, 9, -10);
  scene.add(fill);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: C.water, roughness: 0.55 }));
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  scene.add(water);

  const textures = [];
  function paintTexture(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.userData.repaint = () => {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, width, height);
      draw(ctx, width, height);
      texture.needsUpdate = true;
    };
    texture.userData.repaint();
    textures.push(texture);
    return texture;
  }

  const pickables = [];
  const pickHandlers = [];
  function pickable(object, pick) {
    object.traverse((child) => {
      if (child.isMesh) {
        child.userData.pick = pick;
        pickables.push(child);
      }
    });
  }

  // ---------- 島 ----------
  const islands = ISLANDS.map((def, index) => {
    const raw = def.outline.map(fromSketch);
    const center = raw.reduce((sum, p) => ({ x: sum.x + p.x / raw.length, z: sum.z + p.z / raw.length }), { x: 0, z: 0 });
    const local = raw.map((p) => ({ x: (p.x - center.x) * SKETCH.shrink, z: (p.z - center.z) * SKETCH.shrink }));
    const radius = local.reduce((sum, p) => sum + Math.hypot(p.x, p.z), 0) / local.length;
    const group = new THREE.Group();
    group.position.set(center.x, 0, center.z);
    scene.add(group);
    return {
      def, index, id: def.id, kind: def.kind, name: def.name, cx: center.x, cz: center.z, local, radius,
      ring: def.ring, group, ringNodes: [], obstacles: [], spurs: [], strips: [], spots: [], headPts: [], random: mulberry32(index * 131 + 7),
    };
  });
  const islandById = Object.fromEntries(islands.map((island) => [island.id, island]));
  // 開放的島：貓只會去開放的島玩（還沒開的島可以路過）。沒設定就是全部都開
  let openIds = new Set(open || islands.map((island) => island.id));
  const isOpen = (id) => openIds.has(id);
  const openIslands = () => islands.filter((island) => isOpen(island.id));
  const W =(island, x, y, z) => new THREE.Vector3(island.cx + x, y, island.cz + z);

  islands.forEach((island) => {
    const { local, group, index } = island;
    const pick = { type: 'island', id: island.id };
    const bevel = 0.07;
    // 各島保留獨立的地面，未開放時在上面覆蓋工地。
    island.grass = mat(C.grass, {});
    const body = makeMesh(new THREE.ExtrudeGeometry(shapeOf(local), { depth: TOP - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: 0.1, bevelSegments: 2 }),
      [island.grass, cliffMaterial(index)]);
    body.rotation.x = -Math.PI / 2;
    body.position.y = bevel;
    const beach = makeMesh(new THREE.ExtrudeGeometry(shapeOf(scalePts(local, 1.08)), { depth: 0.27, bevelThickness: 0.045, bevelSize: 0.055, bevelSegments: 2 }), mat(C.sand), false, true);
    beach.rotation.x = -Math.PI / 2;
    beach.position.y = -0.02;
    group.add(body, beach);
    body.userData.pick = pick;
    beach.userData.pick = pick;
    pickables.push(body, beach);

    // 環島步道
    const d = PATH_HALF / island.radius;
    const ringShape = shapeOf(scalePts(local, island.ring + d));
    ringShape.holes.push(shapeOf(scalePts(local, island.ring - d), THREE.Path));
    group.add(flatMesh(ringShape, C.path, TOP + 0.012));
    // 還沒開放時圍柵欄的地方：步道再往裡面一點，外圍的步道照樣可以走
    island.fence = scalePts(local, island.ring - d - 0.16 / island.radius);
    // 到這裡是島本身（地、沙灘、步道）；之後加上去的房子、跳臺、看板，島還沒開放時都藏起來
    island.terrain = new Set(group.children);
  });

  // ---------- 走路的路網：每座島一圈步道節點，再接橋頭、休息點、排隊處 ----------
  const nodes = [];
  const adj = [];
  function addNode(island, x, z, kind = 'spot') {
    const id = nodes.length;
    nodes.push({ id, island: island.id, x, z, kind, v: W(island, x, TOP + 0.005, z) });
    adj.push([]);
    return id;
  }
  function link(a, b, mid = []) {
    const pts = [nodes[a].v, ...mid, nodes[b].v];
    let len = 0;
    for (let i = 0; i < pts.length - 1; i++) len += pts[i].distanceTo(pts[i + 1]);
    adj[a].push({ to: b, pts, len });
    adj[b].push({ to: a, pts: pts.slice().reverse(), len });
  }
  function blocked(island, x, z, pad = 0.1) {
    return island.obstacles.some((o) => (o.r !== undefined
      ? Math.hypot(x - o.x, z - o.z) < o.r + pad
      : Math.abs(x - o.x) < o.w / 2 + pad && Math.abs(z - o.z) < o.d / 2 + pad));
  }
  function segmentClear(island, ax, az, bx, bz, pad = 0.1) {
    const length = Math.hypot(bx - ax, bz - az);
    const steps = Math.max(2, Math.ceil(length / 0.08));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (blocked(island, ax + (bx - ax) * t, az + (bz - az) * t, pad)) return false;
    }
    return true;
  }
  function nearestRing(island, x, z) {
    const sorted = island.ringNodes.slice().sort((a, b) => Math.hypot(nodes[a].x - x, nodes[a].z - z) - Math.hypot(nodes[b].x - x, nodes[b].z - z));
    return sorted.find((id) => segmentClear(island, x, z, nodes[id].x, nodes[id].z)) ?? sorted[0];
  }
  // 從某個節點鋪一段小路接到最近的環島步道
  function spur(island, id, draw = true) {
    const ring = nearestRing(island, nodes[id].x, nodes[id].z);
    link(id, ring);
    island.spurs.push([nodes[id].x, nodes[id].z, nodes[ring].x, nodes[ring].z]);
    if (draw) island.strips.push(stripGeometry(nodes[id].x, nodes[id].z, nodes[ring].x, nodes[ring].z, 0.36, TOP + 0.011));
    return ring;
  }

  islands.forEach((island) => {
    const ringPts = scalePts(island.local, island.ring);
    const list = [];
    ringPts.forEach((p, i) => {
      const q = ringPts[(i + 1) % ringPts.length];
      list.push(p, { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 });
    });
    island.ringNodes = list.map((p) => addNode(island, p.x, p.z, 'ring'));
    island.ringNodes.forEach((id, i) => link(id, island.ringNodes[(i + 1) % island.ringNodes.length]));
  });

  // 休息點：approach 是走過去的地面位置，pos 是最後跳上去的位置（長椅、貓床、頒獎臺）；
  // event 是貓坐下來之後要記進日記的事
  const spots = [];
  function addSpot(island, { approach, pos, face, poses, kind, doing, draw = true, event = null }) {
    const node = addNode(island, approach[0], approach[1], 'spot');
    const spot = { index: spots.length, island: island.id, kind, node, pos: W(island, pos[0], pos[1], pos[2]), face, poses, doing, event, occupant: null };
    spots.push(spot);
    island.spots.push(spot);
    spot.ring = spur(island, node, draw);
    return spot;
  }

  function addBench(island, x, z, face, { width = 0.9, seats = 2, kind = 'rest', poses = ['loaf', 'sleep', 'sit'], doing, side = false, event = null }) {
    const bench = PK.bench(width);
    bench.position.set(x, TOP, z);
    bench.rotation.y = face;
    island.group.add(bench);
    const ax = Math.cos(face);
    const az = -Math.sin(face);
    const fx = Math.sin(face);
    const fz = Math.cos(face);
    [-1, 0, 1].forEach((k) => island.obstacles.push({ x: x + ax * k * (width / 2 - 0.15), z: z + az * k * (width / 2 - 0.15), r: 0.2 }));
    for (let i = 0; i < seats; i++) {
      const u = (i - (seats - 1) / 2) * (width / seats);
      const sx = x + ax * u;
      const sz = z + az * u;
      const approach = side
        ? [x + ax * (width / 2 + 0.38) * (i < seats / 2 ? -1 : 1), z + az * (width / 2 + 0.38) * (i < seats / 2 ? -1 : 1)]
        : [sx + fx * 0.42, sz + fz * 0.42];
      addSpot(island, { approach, pos: [sx, TOP + 0.275, sz], face, poses, kind, doing, event });
    }
    return bench;
  }

  function addTreeAt(island, x, z, scale) {
    // 舊模型四團葉子各有三朵花，每朵消耗三個亂數，最後選一次顏色。
    // 保留這段序列，才不會改變下一棵樹、路邊花及碰撞物的位置。
    for (let i = 0; i < 37; i++) island.random();
    const tree = tung(scale);
    tree.position.set(x, TOP, z);
    tree.rotation.y = island.random() * TAU;
    island.group.add(tree);
    island.obstacles.push({ x, z, r: 0.35 });
  }

  function flowerSpot(island, x, z) {
    island.flowers = island.flowers || [];
    island.flowers.push([x, z]);
  }

  // ---------- 貓貓商店：桐桐畫的六角形島，條紋遮陽棚的攤子，櫃檯後面站著小女孩店員 ----------
  const shop = { island: null, frontNode: null, clerk: null, wave: 0, cheer: 0 };
  function buildShop(island) {
    const g = island.group;
    const sz = -0.55;
    const stall = new THREE.Group();
    stall.position.set(0, TOP, sz);
    g.add(stall);
    market(stall);
    // 招牌
    const signTexture = paintTexture(512, 128, (ctx, w, h) => {
      ctx.fillStyle = '#FFF4D1';
      roundRectPath(ctx, 4, 4, w - 8, h - 8, 36);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#E8466E';
      ctx.stroke();
      ctx.fillStyle = '#2A3490';
      ctx.font = `72px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('貓貓商店', w / 2, h / 2 + 4);
    });
    put(stall, makeMesh(softBox(1.5, 0.4, 0.05), mat(C.woodDark)), 0, 2.22, 0.3);
    put(stall, new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.355), new THREE.MeshBasicMaterial({ map: signTexture, transparent: true, toneMapped: false })), 0, 2.22, 0.33);

    // 旁邊立一枚小魚金幣的牌子（照桐桐畫的：橢圓裡一條小魚）
    const coinTexture = paintTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#F7C531';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 118, 0, TAU);
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#C99000';
      ctx.stroke();
      ctx.lineWidth = 11;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#8A5A00';
      ctx.beginPath();
      ctx.ellipse(112, 128, 62, 42, 0, 0, TAU);
      ctx.moveTo(172, 128);
      ctx.lineTo(214, 92);
      ctx.lineTo(214, 164);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = '#8A5A00';
      ctx.beginPath();
      ctx.arc(86, 118, 9, 0, TAU);
      ctx.fill();
    });
    const coinSign = new THREE.Group();
    coinSign.position.set(1.75, 0, 0.55);
    stall.add(coinSign);
    coinDetails(coinSign);
    put(coinSign, new THREE.Mesh(new THREE.CircleGeometry(0.29, 28), new THREE.MeshBasicMaterial({ map: coinTexture, transparent: true, toneMapped: false })), 0, 1.15, 0.027);

    pickable(stall, { type: 'shop' });
    island.obstacles.push({ x: 0, z: sz + 0.03, w: 2.7, d: 1.55 });
    island.obstacles.push({ x: 1.75, z: sz + 0.55, r: 0.2 });

    // 店員：站在櫃檯後面的小凳子上，看得到上半身
    const model = buildHuman('clerk');
    put(stall, makeMesh(softBox(0.5, 0.2, 0.36), mat(C.woodDark)), 0, 0.1, -0.12);
    model.root.position.set(0, 0.2, -0.12);
    stall.add(model.root);
    model.meshes.forEach((mesh) => {
      mesh.userData.pick = { type: 'shop' };
      pickables.push(mesh);
    });
    shop.clerk = { model, bubbleY: model.height + 0.3, speech: null };
    shop.island = island;

    // 攤子前面的小廣場
    const plaza = flatMesh(new THREE.Shape().absarc(0, 0, 0.72, 0, TAU), C.path, TOP + 0.011);
    plaza.position.set(0, TOP + 0.011, 0.85);
    g.add(plaza);
    shop.frontNode = addNode(island, 0, 0.85, 'spot');
    spur(island, shop.frontNode);
    // 貓貓也會來逛：坐在攤子前面看水果，或在旁邊的長椅上發呆
    [-0.95, 0.95].forEach((x) => {
      addSpot(island, { approach: [x, 0.75], pos: [x, TOP + 0.005, 0.62], face: Math.PI, poses: ['sit', 'loaf'], kind: 'rest', doing: '在貓貓商店看水果', draw: false });
    });
    addBench(island, -2.05, 0.95, 0.35, { width: 0.9, seats: 2, kind: 'rest', doing: '在貓貓商店的長椅上發呆' });
    [[1.5, 1.3], [-1.2, 1.55], [2.1, 0.2], [-2.2, -0.2]].forEach(([x, z]) => flowerSpot(island, x, z));
    island.extraTrees = [[-2.3, -1.3], [2.35, -1.25], [2.3, 1.45]];
    island.treeLimit = 3;
    island.labelY = TOP + 2.95;
    island.labelZ = sz;
  }

  // 店員平常站著，偶爾揮揮手；有人買東西就舉手歡呼、說一句話
  function stepShop(dt, t) {
    const clerk = shop.clerk;
    if (!clerk) return;
    shop.cheer = Math.max(0, shop.cheer - dt);
    shop.wave -= dt;
    if (shop.wave < -7) shop.wave = 1.6;
    animateHuman(clerk.model, shop.cheer > 0 ? 'cheer' : shop.wave > 0 ? 'wave' : 'stand', false, dt, t);
  }
  function shopSay(text, cheer = false) {
    if (!shop.clerk) return;
    if (cheer) shop.cheer = 1.6;
    else shop.wave = 1.6;
    say(shop.clerk, text, 2.4);
  }

  // 木頭招牌：白底圓角框，中間一行字
  function signBoard(text, { width = 1.5, height = 0.4, color = '#2A3490', edge = '#E8466E', bg = '#FFF4D1' } = {}) {
    const texture = paintTexture(512, Math.round(512 * (height / width)), (ctx, w, h) => {
      ctx.fillStyle = bg;
      roundRectPath(ctx, 4, 4, w - 8, h - 8, Math.min(36, h / 3));
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = edge;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = `${Math.round(h * 0.52)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w / 2, h / 2 + 4, w - 40);
    });
    const group = new THREE.Group();
    put(group, makeMesh(new THREE.BoxGeometry(width + 0.08, height + 0.06, 0.05), mat(C.woodDark)), 0, 0, 0);
    put(group, new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false })), 0, 0, 0.03);
    return group;
  }

  // ---------- 貓貓領養島：領養屋前面站著一個穿貓裝的人（桐桐說的「假扮成貓的人」） ----------
  // 他會隨機帶貓來給島主領養；出門去帶貓的時候，人不在島上，門口掛「出門找貓中」
  const adopt = { island: null, frontNode: null, arriveNode: null, person: null, wave: 0, cheer: 0, away: false, awaySign: null };
  function buildAdopt(island) {
    const g = island.group;
    const hz = -0.55;
    const house = new THREE.Group();
    cottage(house, 'adopt');
    house.position.set(0, TOP, hz);
    g.add(house);

    const sign = signBoard('貓貓領養島', { width: 1.6, height: 0.4, edge: '#F2A35A' });
    sign.position.set(0, 1.96, 0.85);
    house.add(sign);
    // 出門的時候門口掛的小牌子
    adopt.awaySign = signBoard('出門找貓中', { width: 0.9, height: 0.26, edge: '#7F8B9C', color: '#5B4435' });
    adopt.awaySign.position.set(0.62, 0.90, 0.83);
    adopt.awaySign.visible = false;
    house.add(adopt.awaySign);
    pickable(house, { type: 'adopt' });
    island.obstacles.push({ x: 0, z: hz, w: 2.7, d: 1.5 });

    // 假扮成貓的人：站在門口右邊
    const model = buildHuman('catsuit');
    model.root.position.set(0.95, TOP, hz + 0.95);
    g.add(model.root);
    model.meshes.forEach((mesh) => {
      mesh.userData.pick = { type: 'adopt' };
      pickables.push(mesh);
    });
    adopt.person = { model, bubbleY: model.height + 0.3, speech: null };
    island.obstacles.push({ x: 0.95, z: hz + 0.95, r: 0.25 });

    // 門前的小廣場：新來的貓從這裡走出來
    const plaza = flatMesh(new THREE.Shape().absarc(0, 0, 0.7, 0, TAU), C.path, TOP + 0.011);
    plaza.position.set(0, TOP + 0.011, 0.75);
    g.add(plaza);
    adopt.frontNode = addNode(island, 0, 0.75, 'spot');
    spur(island, adopt.frontNode);
    adopt.arriveNode = adopt.frontNode;
    // 等領養的貓坐的軟墊、旁邊一張長椅
    [-1.2, -0.75].forEach((x) => {
      const cushion = PK.cushion(0xffd0a8);
      cushion.position.set(x, TOP, 0.35);
      g.add(cushion);
      addSpot(island, { approach: [x, 0.75], pos: [x, TOP + 0.08, 0.35], face: 0, poses: ['loaf', 'sit', 'sleep'], kind: 'rest', doing: '在貓貓領養島的軟墊上休息', draw: false });
    });
    addBench(island, 1.6, 1.0, -0.5, { width: 0.9, seats: 2, kind: 'rest', doing: '在貓貓領養島的長椅上發呆' });
    [[-1.9, 0.9], [1.9, -0.3], [-1.6, -1.2]].forEach(([x, z]) => flowerSpot(island, x, z));
    island.extraTrees = [[-2.1, -0.6], [2.05, -1.05]];
    island.treeLimit = 2;
    island.labelY = TOP + 2.75;
    island.labelZ = hz;
    adopt.island = island;
  }

  function stepAdopt(dt, t) {
    const person = adopt.person;
    if (!person) return;
    person.model.root.visible = !adopt.away;
    adopt.awaySign.visible = adopt.away;
    if (adopt.away) return;
    adopt.cheer = Math.max(0, adopt.cheer - dt);
    adopt.wave -= dt;
    if (adopt.wave < -6) adopt.wave = 1.8;
    animateHuman(person.model, adopt.cheer > 0 ? 'cheer' : adopt.wave > 0 ? 'wave' : 'stand', false, dt, t);
  }
  function adoptSay(text, cheer = false) {
    if (!adopt.person || adopt.away) return;
    if (cheer) adopt.cheer = 1.8;
    else adopt.wave = 1.8;
    say(adopt.person, text, 2.6);
  }

  // ---------- 圍棋島：手稿上的棋桌、入口和小熊老師 ----------
  let islandTutor = null;
  function buildGoIsland(island) {
    const g = island.group;
    const table = new THREE.Group();
    const boardWidth = 1.48;
    const wood = mat(0xf2c689);
    const legs = mat(0xa86345);
    const ink = mat(0x68462f);
    put(g, table, -0.65, TOP, -0.45);
    PS.goban(table, BOARD_SIZE, STAR_POINTS);
    pickable(table, { type: 'goMatch' });
    island.obstacles.push({ x: -0.65, z: -0.45, w: 1.7, d: 1.7 });

    const bear = new THREE.Group();
    put(g, bear, 0.95, TOP, -0.36);
    islandTutor = buildBear(bear);
    pickable(bear, { type: 'goTeacher' });
    island.obstacles.push({ x: 0.95, z: -0.36, r: 0.42 });

    const sign = signBoard('圍棋島', { width: 1.22, height: 0.36, edge: '#3D8290' });
    put(g, sign, 0.67, TOP + 1.02, 1.40);
    for (const x of [-0.04, 1.38]) {
      put(g, makeMesh(softBox(0.1, 1.2, 0.1), legs), x, TOP + 0.6, 1.40);
      island.obstacles.push({ x, z: 1.40, r: 0.09 });
    }
    flowerSpot(island, 1.25, 0.72);
    island.treeLimit = 1;
    island.labelY = TOP + 2.3;
  }

  // ---------- 貓貓之家：藍屋頂房子，屋頂上掛桐桐的印章招牌 ----------
  let homeDoor = null;
  function buildHome(island) {
    const g = island.group;
    const hx = -0.5;
    const hz = -1.05;
    const wallW = 3.0;
    const wallD = 1.9;
    const wallH = 1.35;
    const house = new THREE.Group();
    house.position.set(hx, TOP, hz);
    g.add(house);
    if(models)models.house(house);
    else cottage(house, 'home');
    // 屋頂上的「桐」字招牌
    const ridge = 0.1 + wallH + 0.95;
    const signTexture = paintTexture(512, 512, (ctx, w, h) => {
      drawStamp(ctx, w / 2, h / 2 + 6, 460, '#3E4BB8');
    });
    signPost(house, signTexture, ridge);
    pickable(house, { type: 'island', id: island.id });
    island.obstacles.push({ x: hx, z: hz, w: wallW + 0.4, d: wallD + 0.5 });

    // 門口：走進去就躲進家裡
    const doorNode = addNode(island, hx, 0.4, 'spot');
    homeDoor = { node: doorNode, inside: W(island, hx, TOP + 0.005, hz + wallD / 2 - 0.05), island: island.id };
    // 門前小廣場
    const plaza = flatMesh(new THREE.Shape().absarc(0, 0, 0.95, 0, TAU), C.path, TOP + 0.011);
    plaza.position.set(hx, TOP + 0.011, 1.25);
    g.add(plaza);
    const plazaNode = addNode(island, hx, 1.25, 'spot');
    link(doorNode, plazaNode);
    spur(island, plazaNode);

    // 貓床（睡覺）、碗（吃飯）、廣場（坐著）
    [[2.3, -1.6, 0xffa8ba], [2.95, -0.4, 0x9ec9ff], [-3.0, -0.5, 0xffe08a]].forEach(([x, z, color], i) => {
      const bed = petBed(color);
      bed.position.set(x, TOP, z);
      g.add(bed);
      island.obstacles.push({ x, z, r: 0.38 });
      const approach = i === 2 ? [x, z + 0.5] : [x + 0.5, z];
      addSpot(island, { approach, pos: [x, TOP + 0.06, z], face: rand(0, TAU), poses: ['sleep', 'loaf'], kind: 'home', doing: '在貓貓之家的貓床睡覺', event: { type: 'sleep', place: '貓貓之家' } });
    });
    [[0.75, 0.62, 0xb7834b], [1.2, 0.62, 0x7fc6e8]].forEach(([x, z, fillColor], i) => {
      const bowl = PK.bowl(fillColor);
      bowl.position.set(x, TOP, z);
      g.add(bowl);
      island.obstacles.push({ x, z, r: 0.14 });
      addSpot(island, { approach: [x, z + 0.55], pos: [x, TOP + 0.005, z + 0.3], face: Math.PI, poses: ['eat'], kind: 'home', doing: i === 0 ? '在貓貓之家吃飯' : '在貓貓之家喝水', draw: false, event: { type: i === 0 ? 'eat' : 'drink' } });
      link(spots[spots.length - 1].node, plazaNode);
    });
    [[-1.25, 1.55], [0.2, 1.7]].forEach(([x, z]) => {
      const spot = addSpot(island, { approach: [x, z], pos: [x, TOP + 0.005, z], face: rand(-0.6, 0.6), poses: ['sit', 'groom', 'loaf'], kind: 'home', doing: '在貓貓之家門口曬太陽', draw: false });
      link(spot.node, plazaNode);
    });
    // 貓抓柱
    const post = new THREE.Group();
    post.position.set(-2.5, TOP, 1.0);
    g.add(post);
    scratch(post);
    island.obstacles.push({ x: -2.5, z: 1.0, r: 0.36 });
    [[-2.0, -0.05], [1.0, -0.05], [-1.75, 0.0], [0.55, 0.0]].forEach(([x, z]) => flowerSpot(island, x, z));
    island.labelY = TOP + 4.3;
    island.labelZ = hz;
    island.labelX = hx;
  }

  // ---------- 跳臺島：樓梯、平臺、跳板、軟墊、貓耳朵身高尺 ----------
  const platforms = [];
  function buildJump(island) {
    const level = LEVELS[island.def.level];
    const lane = LANES[level.key];
    const g = island.group;
    const H = level.tower;
    const L = lane.run + lane.deck + lane.board + lane.D + lane.R + 0.45;
    const x0 = -L / 2 + lane.shift;
    const z = lane.laneZ;
    const deckStart = x0 + lane.run;
    const deckEnd = deckStart + lane.deck;
    const tip = deckEnd + lane.board;
    const land = tip + lane.D;
    const exitX = land + lane.R + 0.45;
    const color = new THREE.Color(level.color).getHex();
    const maxM = maxCm(level.key) / 100;


    const boardPivot = put(g, new THREE.Group(), deckEnd, TOP + H - 0.01, z);

    const cushion = put(g, makeMesh(new THREE.SphereGeometry(lane.R, 24, 12, 0, TAU, 0, Math.PI / 2), mat(lighten(color, 0.5), { flatShading: false, roughness: 0.95 })), land, TOP, z);
    cushion.scale.y = 0.55;
    const rim = put(g, makeMesh(new THREE.TorusGeometry(lane.R * 0.97, 0.07, 8, 28), mat(color)), land, TOP + 0.05, z);
    rim.rotation.x = Math.PI / 2;
    PS.springboard(g, boardPivot, cushion, x0, z, H, lane, color, TOP);
    // 身高尺：上面長貓耳朵，每 10 公分一格、數字依照鏡頭距離排版
    const rulerH = maxM + 0.35;
    const rulerX = tip + lane.D * 0.42;
    const rulerZ = z - 0.62;
    const ruler = new THREE.Group();
    ruler.position.set(rulerX, TOP, rulerZ);
    g.add(ruler);
    PS.measure(ruler, rulerH, color);
    const rulerTexture = paintTexture(128, Math.min(2048, Math.round((128 * rulerH) / 0.42)), (ctx, w, h) => {
      const pxPerM = h / rulerH;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      const bands = ['#FFE7A3', '#CFEFD6', '#D9DEFF', '#FFD6DE'];
      for (let cm = 0, i = 0; cm < rulerH * 100; cm += 50, i += 1) {
        const y0 = h - (cm / 100) * pxPerM;
        const y1 = h - ((cm + 50) / 100) * pxPerM;
        ctx.fillStyle = bands[i % bands.length];
        ctx.fillRect(0, y1, w, y0 - y1);
      }
      ctx.strokeStyle = '#2A3490';
      ctx.fillStyle = '#2A3490';
      for (let cm = 10; cm < rulerH * 100 - 4; cm += 10) {
        const y = h - (cm / 100) * pxPerM;
        const major = cm % 50 === 0;
        ctx.lineWidth = cm % 100 === 0 ? 10 : major ? 7 : 4;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(cm % 100 === 0 ? 120 : major ? 87 : 46, y);
        ctx.stroke();
      }
    });
    put(ruler, new THREE.Mesh(new THREE.PlaneGeometry(0.42, rulerH), new THREE.MeshBasicMaterial({ map: rulerTexture, toneMapped: false })), 0, rulerH / 2, 0.031);

    // 剛跳的高度（粉紅箭頭）與這座跳臺的最高紀錄（金色橫條）
    const marker = put(ruler, new THREE.Group(), 0, 0, 0.05);
    const arrow = put(marker, makeMesh(new THREE.ConeGeometry(0.07, 0.16, 3), mat(0xff6f91), false), 0.33, 0, 0);
    arrow.rotation.z = Math.PI / 2;
    put(marker, makeMesh(new THREE.BoxGeometry(0.46, 0.025, 0.02), mat(0xff6f91), false), 0, 0, 0);
    marker.visible = false;
    const markerEl = document.createElement('div');
    markerEl.className = 'ruler-tag';
    const markerTag = new CSS2DObject(markerEl);
    markerTag.position.set(0.62, 0, 0);
    markerTag.center.set(0, 0.5);
    marker.add(markerTag);
    const best = put(ruler, new THREE.Group(), 0, 0, 0.06);
    put(best, makeMesh(new THREE.BoxGeometry(0.6, 0.035, 0.03), mat(C.gold), false), 0, 0, 0);
    best.visible = false;
    const bestEl = document.createElement('div');
    bestEl.className = 'ruler-tag ruler-tag--best';
    const bestTag = new CSS2DObject(bestEl);
    bestTag.position.set(-0.36, 0, 0);
    bestTag.center.set(1, 0.5);
    best.add(bestTag);

    const flag = PS.pennant(color, 1.0 + H);
    flag.position.set(deckStart + 0.05, TOP, z - 0.45);
    g.add(flag);
    pickable(ruler, { type: 'island', id: island.id });

    island.obstacles.push({ x: (x0 + land + lane.R) / 2, z, w: land + lane.R - x0 + 0.1, d: 1.0 });
    island.obstacles.push({ x: rulerX, z: rulerZ, w: 0.8, d: 0.4 });

    const qd = new THREE.Vector2(lane.queueDir[0], lane.queueDir[1]).normalize();
    const slotLocal = [];
    for (let k = 0; k < lane.queueMax; k++) slotLocal.push([x0 - 0.35 + qd.x * 0.68 * k, z + qd.y * 0.68 * k]);
    if(island.id==='mid')slotLocal.splice(2,2,[-4.32,-.15],[-4.32,-.83]);
    const queueNode = addNode(island, slotLocal[lane.queueMax - 1][0], slotLocal[lane.queueMax - 1][1], 'queue');
    spur(island, queueNode);
    const exitNode = addNode(island, exitX, z, 'exit');
    spur(island, exitNode);
    for(let k=1;k<slotLocal.length;k++)island.strips.push(stripGeometry(...slotLocal[k-1],...slotLocal[k],.42,TOP+.011));
    island.strips.push(stripGeometry(land + lane.R, z, exitX, z, 0.36, TOP + 0.011));

    if (lane.watch) {
      addBench(island, rulerX + lane.watch[0], z + lane.watch[1], 0, { width: 1.0, seats: 2, kind: 'watch', poses: ['sit', 'loaf'], doing: `在${level.name}看比賽`, side: true, event: { type: 'watchJump', level: level.key } });
    }

    const platform = {
      id: island.id, level: level.key, name: level.name, island, H, lane, maxM,
      rampBase: W(island, x0 - 0.05, TOP + 0.005, z),
      rampTop: W(island, deckStart + 0.08, TOP + H + 0.005, z),
      tipStand: W(island, tip - 0.17, TOP + H + 0.02, z),
      landTop: W(island, land, TOP + lane.R * 0.55, z),
      exitHop: W(island, land + lane.R + 0.22, TOP + 0.005, z),
      cushionTop: lane.R * 0.55,
      slots: slotLocal.map(([x, sz]) => W(island, x, TOP + 0.005, sz)),
      queueNode, exitNode, queueMax: lane.queueMax,
      queue: [], incoming: new Set(), climber: null, ready: null, charging: null, user: false,
      boardPivot, cushion, kick: 0, kickT: 9, squash: 0, marker, markerEl, best, bestEl, markerTag, bestTag, rulerH,
      center: W(island, (x0 + exitX) / 2, TOP + maxM * 0.42, z - 0.2),
      span: exitX - x0 + 1.4,
      summonTimer: 0,
    };
    platforms.push(platform);
    island.labelY = TOP + rulerH + 0.75;
    island.labelX = rulerX;
    island.labelZ = rulerZ;
  }

  // ---------- 排行榜島：草稿上的 2、1、3 頒獎臺，後面是獎盃和成績看板 ----------
  const podiumSpots = [];
  let boardRows = [];
  // 有跑步成績的時候，看板「這次跳最高」和「這次跑最快」輪流秀
  let raceRows = [];
  let boardMode = 'jump';
  let boardFlip = 8;
  function buildRank(island) {
    const g = island.group;
    const px = 0.2;
    const pz = -0.3;
    const podium = new THREE.Group();
    podium.position.set(px, TOP, pz);
    g.add(podium);
    const medal = [C.gold, C.silver, C.bronze];
    const blocks = [{ rank: 2, x: -0.85, h: 0.42 }, { rank: 1, x: 0, h: 0.62 }, { rank: 3, x: 0.85, h: 0.3 }];
    blocks.forEach(({ rank, x, h }) => {

      const digit = paintTexture(128, 128, (ctx, w, hh) => {
        ctx.fillStyle = '#3E4BB8';
        ctx.beginPath();
        ctx.arc(w / 2, hh / 2, 56, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = `600 80px ${NUM_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(rank), w / 2, hh / 2 + 4);
      });
      put(podium, new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: digit, transparent: true, toneMapped: false })), x, Math.max(0.17, h * 0.5), 0.361);
      podiumSpots[rank - 1] = { rank, x: px + x, h };
    });
    island.obstacles.push({ x: px, z: pz, w: 2.6, d: 0.8 });
    // 獎盃
    const cup = new THREE.Group();
    cup.position.set(px, TOP, -1.08);
    g.add(cup);

    island.obstacles.push({ x: px, z: -1.08, r: 0.32 });
    // 成績看板
    const board = new THREE.Group();
    board.position.set(px, TOP, -1.72);
    g.add(board);

    const boardTexture = paintTexture(1024, 600, (ctx, w, h) => {
      ctx.fillStyle = '#2A3490';
      roundRectPath(ctx, 0, 0, w, h, 52);
      ctx.fill();
      ctx.fillStyle = '#FFC93C';
      ctx.font = `66px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const racing = boardMode === 'race' && raceRows.length > 0;
      const rows = racing ? raceRows : boardRows;
      ctx.fillText(racing ? '這次跑最快' : '這次跳最高', w / 2, 78);
      if (!rows.length) {
        ctx.fillStyle = '#ffffff';
        ctx.font = `48px ${FONT}`;
        ctx.fillText('貓貓正在暖身…', w / 2, 330);
        return;
      }
      const medals = ['#F2B200', '#C3CBD6', '#D99559', '#8D96E8', '#8D96E8'];
      rows.slice(0, 5).forEach((row, i) => {
        const y = 168 + i * 88;
        ctx.fillStyle = medals[i];
        ctx.beginPath();
        ctx.arc(96, y, 32, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#22253A';
        ctx.font = `600 40px ${NUM_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(String(i + 1), 96, y + 2);
        ctx.fillStyle = '#ffffff';
        ctx.font = `52px ${FONT}`;
        ctx.textAlign = 'left';
        ctx.fillText(row.name, 156, y);
        ctx.textAlign = 'right';
        ctx.font = `30px ${FONT}`;
        ctx.fillText(racing ? '秒' : '公分', w - 56, y + 8);
        ctx.font = `600 58px ${NUM_FONT}`;
        ctx.fillStyle = '#FFC93C';
        ctx.fillText(racing ? row.sec : String(row.cm), racing ? w - 102 : w - 132, y + 2);
      });
    });

    put(board, new THREE.Mesh(new THREE.PlaneGeometry(2.44, 1.43), new THREE.MeshBasicMaterial({ map: boardTexture, transparent: true, toneMapped: false })), 0, 1.4 + 0.75, 0.0);
    island.obstacles.push({ x: px, z: -1.72, w: 2.6, d: 0.3 });
    island.boardTexture = boardTexture;
    PS.laurels(podium,cup,blocks,medal,board);
    pickable(podium, { type: 'facility', id: island.id });
    pickable(board, { type: 'facility', id: island.id });
    pickable(cup, { type: 'facility', id: island.id });
    [[-1.65, -0.9, C.ink], [2.05, -0.9, C.sun]].forEach(([x, fz, color]) => {
      const flag = PS.pennant(color, 1.4);
      flag.position.set(x, TOP, fz);
      g.add(flag);
      island.obstacles.push({ x, z: fz, r: 0.1 });
    });
    // 頒獎臺前面的走道，冠軍從這裡跳上去
    const fronts = podiumSpots.map((s) => {
      const node = addNode(island, s.x, pz + 0.75, 'podium');
      s.node = node;
      s.pos = W(island, s.x, TOP + s.h + 0.03, pz);
      s.face = 0;
      s.poses = ['sit'];
      s.island = island.id;
      return node;
    });
    // 由西到東串起來，中間（第一名前面）接到步道
    const sorted = fronts.slice().sort((a, b) => nodes[a].x - nodes[b].x);
    for (let i = 0; i < sorted.length - 1; i++) link(sorted[i], sorted[i + 1]);
    island.strips.push(stripGeometry(nodes[sorted[0]].x, nodes[sorted[0]].z, nodes[sorted[2]].x, nodes[sorted[2]].z, 0.4, TOP + 0.011));
    spur(island, fronts[0]);
    // 觀眾席
    addBench(island, -1.3, 1.45, Math.PI, { width: 1.0, seats: 2, kind: 'watch', poses: ['sit', 'loaf'], doing: '在排行榜島看頒獎臺', side: true });
    addBench(island, 1.7, 1.45, Math.PI, { width: 1.0, seats: 2, kind: 'watch', poses: ['sit', 'loaf'], doing: '在排行榜島看頒獎臺', side: true });
    island.labelY = TOP + 3.35;
    island.labelX = px;
    island.labelZ = -1.72;
  }

  // ---------- 島主之家：玩家的家（原本是紙箱公園）。一棟小房子、信箱、門前小廣場和兩張長椅 ----------
  const ownerHome = { doorNode: null, island: null, zzz: null };
  function buildOwnerHome(island) {
    const g = island.group;
    const hz = -0.7;
    const wallW = 2.5;
    const wallD = 1.15;
    const wallH = 1.05;
    const front = wallD / 2;
    const house = new THREE.Group();
    house.position.set(0, TOP, hz);
    g.add(house);
    cottage(house, 'park1');
    // 門上的招牌
    const signTexture = paintTexture(512, 128, (ctx, w, h) => {
      ctx.fillStyle = '#FFF4D1';
      roundRectPath(ctx, 4, 4, w - 8, h - 8, 36);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#3E4BB8';
      ctx.stroke();
      ctx.fillStyle = '#2A3490';
      ctx.font = `72px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('島主之家', w / 2, h / 2 + 4);
    });
    put(house, makeMesh(softBox(1.18, 0.35, 0.08), mat(C.woodDark)), 0, 1.23, front + 0.31);
    put(house, new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.29), new THREE.MeshBasicMaterial({ map: signTexture, transparent: true, toneMapped: false })), 0, 1.23, front + 0.355);
    const flag = houseFlag();
    flag.position.set(-0.95, wallH + 0.82, 0);
    house.add(flag);
    pickable(house, { type: 'ownerHome' });
    island.obstacles.push({ x: 0, z: hz, w: wallW + 0.3, d: wallD + 0.35 });

    // 信箱：新鮮事都放在這裡，點了就看得到
    const mailbox = new THREE.Group();
    mailbox.position.set(1.05, TOP, 0.2);
    g.add(mailbox);
    makeMailbox(mailbox);
    pickable(mailbox, { type: 'ownerHome' });
    island.obstacles.push({ x: 1.05, z: 0.2, r: 0.2 });

    // 門前小廣場
    const plaza = flatMesh(new THREE.Shape().absarc(0, 0, 0.62, 0, TAU), C.path, TOP + 0.011);
    plaza.position.set(0, TOP + 0.011, 0.5);
    g.add(plaza);
    ownerHome.island = island;
    ownerHome.doorNode = addNode(island, 0, 0.42, 'spot');
    spur(island, ownerHome.doorNode);

    [-1.75, 1.95].forEach((x) => {
      addBench(island, x, 0.62, 0, { width: 0.9, seats: 2, kind: 'rest', doing: '在島主之家的長椅上發呆', event: { type: 'sleep', place: '島主之家的長椅' } });
    });
    [[-0.75, 0.15], [-1.25, -0.05], [0.72, 0.42], [-0.55, 1.05], [0.5, 1.1]].forEach(([x, z]) => flowerSpot(island, x, z));
    island.extraTrees = [[-2.5, -0.9], [2.5, -0.95], [-2.75, 1.3], [2.85, 1.35]];
    island.treeLimit = 4;
    island.labelY = TOP + 2.55;
    island.labelZ = hz;
  }

  // 錦鯉：每條魚自己挑池子裡的下一個點游過去，有時慢慢晃、有時衝一小段，
  // 池邊有貓坐著看魚的時候，偶爾游到牠面前停一下；頭永遠朝游的方向（魚的模型頭朝本機 +z）
  const kois = [];
  const koiRandom = mulberry32(seed + 1013);
  function addKoi(island, color, cx, cz, pr) {
    const fish = PK.koi(color);
    island.group.add(fish);
    const a = koiRandom() * TAU;
    const d = Math.sqrt(koiRandom()) * pr * 0.6;
    // timer 0：第一格畫面才挑目標，那時貓已經在島上了
    const koi = { fish, island, cx, cz, limit: pr - 0.2, x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, heading: koiRandom() * TAU, speed: 0.15, want: 0.15, tx: cx, tz: cz, timer: 0, wiggle: koiRandom() * TAU, visit: null, visited: false, y: TOP + 0.005 };
    kois.push(koi);
  }
  // 這座島上「看魚」的位置，現在有貓坐好在看的
  function koiWatchers(koi) {
    return koi.island.spots.filter((s) => s.event && s.event.type === 'fish' && s.occupant !== null
      && cats[s.occupant].spot === s && cats[s.occupant].state === 'rest');
  }
  function towardSpot(koi, spot) {
    const dx = spot.pos.x - koi.island.cx - koi.cx;
    const dz = spot.pos.z - koi.island.cz - koi.cz;
    const len = Math.hypot(dx, dz) || 1;
    return [dx / len, dz / len];
  }
  // room：目標最遠可以到池子可游範圍的幾成
  function setKoiGoal(koi, x, z, room) {
    let tx = x - koi.cx;
    let tz = z - koi.cz;
    const reach = Math.hypot(tx, tz);
    const max = koi.limit * room;
    if (reach > max) {
      tx *= max / reach;
      tz *= max / reach;
    }
    koi.tx = koi.cx + tx;
    koi.tz = koi.cz + tz;
  }
  function pickKoiGoal(koi) {
    // 游到看魚的貓前面了：放慢、往牠那邊再靠一點，停在那裡給牠看
    if (koi.visit) {
      const spot = koi.visit;
      koi.visit = null;
      if (koiWatchers(koi).includes(spot)) {
        const [ux, uz] = towardSpot(koi, spot);
        koi.want = 0.03;
        koi.timer = 2.5 + koiRandom() * 2;
        koi.visited = true;
        setKoiGoal(koi, koi.x + ux * 0.12, koi.z + uz * 0.12, 0.97);
        return;
      }
    }
    // 有貓在看就偶爾游過去，同一隻貓前面最多兩條；剛看完的魚先游開
    const fresh = !koi.visited;
    koi.visited = false;
    const watched = koiWatchers(koi).filter((s) => kois.filter((k) => k.visit === s).length < 2);
    if (fresh && watched.length && koiRandom() < 0.4) {
      const spot = watched[Math.floor(koiRandom() * watched.length)];
      const [ux, uz] = towardSpot(koi, spot);
      const side = (koiRandom() - 0.5) * 0.5;
      koi.visit = spot;
      koi.want = 0.2 + koiRandom() * 0.1;
      koi.timer = 8;
      setKoiGoal(koi, koi.cx + (ux - uz * side) * koi.limit, koi.cz + (uz + ux * side) * koi.limit, 0.9);
      return;
    }
    const mood = koiRandom();
    const a = koiRandom() * TAU;
    let d;
    if (mood < 0.25) {
      // 慢慢晃到附近
      d = 0.15 + koiRandom() * 0.35;
      koi.want = 0.04 + koiRandom() * 0.08;
      koi.timer = 2 + koiRandom() * 3;
    } else if (mood < 0.37) {
      // 衝一小段
      d = 0.8 + koiRandom() * 0.6;
      koi.want = 0.55 + koiRandom() * 0.2;
      koi.timer = 1.6;
    } else {
      d = 0.4 + koiRandom() * 0.9;
      koi.want = 0.16 + koiRandom() * 0.16;
      koi.timer = 5 + koiRandom() * 4;
    }
    setKoiGoal(koi, koi.x + Math.cos(a) * d, koi.z + Math.sin(a) * d, 0.85);
  }
  function stepKoi(koi, dt) {
    koi.timer -= dt;
    if (koi.timer <= 0 || Math.hypot(koi.tx - koi.x, koi.tz - koi.z) < 0.08) pickKoiGoal(koi);
    const far = Math.hypot(koi.tx - koi.x, koi.tz - koi.z) || 1;
    let gx = (koi.tx - koi.x) / far;
    let gz = (koi.tz - koi.z) / far;
    // 同一個池子裡太靠近的魚互相讓開
    for (const other of kois) {
      if (other === koi || other.cx !== koi.cx || other.cz !== koi.cz) continue;
      const ox = koi.x - other.x;
      const oz = koi.z - other.z;
      const gap = Math.hypot(ox, oz);
      if (gap > 0 && gap < 0.3) {
        // 靠岸時減少讓路的力道，避免兩條魚把彼此擠在池邊。
        const room = koi.limit - Math.hypot(koi.x - koi.cx, koi.z - koi.cz);
        const push = ((0.3 - gap) / 0.3) * 1.5 * Math.min(1, room / 0.08);
        gx += (ox / gap) * push;
        gz += (oz / gap) * push;
      }
    }
    const goal = Math.atan2(gx, gz);
    const turn = Math.atan2(Math.sin(goal - koi.heading), Math.cos(goal - koi.heading));
    // 照現在的方向再游一下就會碰到池邊：轉快一點、放慢
    const ahead = 0.12 + koi.speed * 0.5;
    const nearEdge = Math.hypot(koi.x + Math.sin(koi.heading) * ahead - koi.cx, koi.z + Math.cos(koi.heading) * ahead - koi.cz) > koi.limit;
    const rate = (nearEdge ? 3.5 : 1.2) + koi.speed * 3;
    koi.heading += Math.max(-rate * dt, Math.min(rate * dt, turn));
    // 轉大彎的時候先放慢
    const want = koi.want * (0.35 + 0.65 * Math.max(0, Math.cos(turn))) * (nearEdge ? 0.4 : 1);
    koi.speed += (want - koi.speed) * (1 - Math.exp(-2.5 * dt));
    koi.x += Math.sin(koi.heading) * koi.speed * dt;
    koi.z += Math.cos(koi.heading) * koi.speed * dt;
    const rx = koi.x - koi.cx;
    const rz = koi.z - koi.cz;
    const out = Math.hypot(rx, rz);
    // 碰岸時只限制位置，沿用池內的目標和上面的轉速限制，避免突然轉頭。
    if (out > koi.limit) {
      const nx = rx / out;
      const nz = rz / out;
      koi.x = koi.cx + nx * koi.limit;
      koi.z = koi.cz + nz * koi.limit;
    }
    koi.fish.position.set(koi.x, koi.y, koi.z);
    // 只累加這一幀的擺動，變速時不會連之前的時間一起重算。
    koi.wiggle = (koi.wiggle + dt * (5 + koi.speed * 14)) % TAU;
    koi.fish.rotation.y = koi.heading + Math.sin(koi.wiggle) * (0.035 + koi.speed * 0.12);
  }

  function buildPark2(island) {
    const g = island.group;
    const px = 0.15;
    const pz = -0.1;
    const pr = 1.1;
    const pond = flatMesh(new THREE.Shape().absarc(0, 0, pr, 0, TAU), C.pond, TOP + 0.014, { flatShading: false, roughness: 0.25 });
    pond.position.set(px, TOP + 0.014, pz);
    g.add(pond);
    pondFlowers(g, px, TOP + 0.026, pz, pr);
    PK.lagoon(g,pond,px,pz,pr,TOP);
    for(let j=0;j<(pr>1?21:14);j++)island.random();
    [0xff8a3d, 0xffffff, 0xff8a3d].forEach((color) => addKoi(island, color, px, pz, pr));
    island.obstacles.push({ x: px, z: pz, r: pr + 0.15 });
    // 毛線球先放，等一下鋪小路才知道要繞開
    [[1.95, -1.0, 0xff8fab], [-1.75, 0.5, 0x8d9cf0]].forEach(([x, z, color]) => {
      const yarn = PK.yarn(color);
      yarn.position.set(x, TOP, z);
      g.add(yarn);
      island.obstacles.push({ x, z, r: 0.2 });
    });
    // 長椅面向魚池，正前方離池邊太近，從長椅兩頭上去
    [-0.6, 0.1].forEach((k) => {
      const x = px + Math.cos(Math.PI * k) * 1.55;
      const z = pz + Math.sin(Math.PI * k) * 1.55;
      addBench(island, x, z, Math.atan2(px - x, pz - z), { width: 0.9, seats: 2, kind: 'rest', side: true, doing: '在魚池公園的長椅上發呆', event: { type: 'sleep', place: '魚池公園的長椅上' } });
    });
    [Math.PI * 0.55, Math.PI, -Math.PI * 0.2].forEach((a) => {
      const x = px + Math.cos(a) * (pr + 0.37);
      const z = pz + Math.sin(a) * (pr + 0.37);
      addSpot(island, { approach: [x + Math.cos(a) * 0.15, z + Math.sin(a) * 0.15], pos: [x, TOP + 0.005, z], face: Math.atan2(px - x, pz - z), poses: ['sit', 'loaf'], kind: 'rest', doing: '在魚池公園看魚', event: { type: 'fish', place: '魚池公園' } });
    });
    island.labelY = TOP + 1.7;
  }

  // ---------- 表演區：草稿上左右兩階、中間最高的舞臺，前面是讓觀眾坐的木頭地板 ----------
  const show = { island: null, performer: null, waiting: null, last: null, user: false, summonTimer: 0 };
  function buildStage(island) {
    const g = island.group;
    const sz = -0.75;
    const stage = new THREE.Group();
    stage.position.set(0, TOP, sz);
    g.add(stage);

    const back = new THREE.Group();
    back.position.set(0, TOP + 0.25, sz - 0.47);
    g.add(back);

    const bannerTexture = paintTexture(512, 128, (ctx, w, h) => {
      ctx.fillStyle = '#FFF4D1';
      roundRectPath(ctx, 4, 4, w - 8, h - 8, 40);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#E8466E';
      ctx.stroke();
      ctx.fillStyle = '#B8304F';
      ctx.font = `68px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ 表演區 ★', w / 2, h / 2 + 4);
    });
    put(back, new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.42), new THREE.MeshBasicMaterial({ map: bannerTexture, transparent: true, toneMapped: false })), 0, 1.98, 0.07);
    PS.theatre(stage,back);
    pickable(stage, { type: 'island', id: island.id });
    pickable(back, { type: 'island', id: island.id });
    island.obstacles.push({ x: 0, z: sz, w: 3.4, d: 1.25 });

    // 觀眾席：木頭地板上一排坐墊，坐著看臺上
    const fz = 0.5;
    put(g, makeMesh(softBox(3.9, 0.05, 0.95), mat(C.floor)), 0, TOP + 0.025, fz);
    for (let k = -3; k <= 3; k++) put(g, makeMesh(new THREE.BoxGeometry(0.02, 0.012, 0.95), mat(C.floorDark), false), k * 0.55, TOP + 0.052, fz);
    const cushions = [0xff8fab, 0xffc93c, 0x8d9cf0, 0x7cc46c, 0xffa96b, 0xb8a2ff];
    cushions.forEach((color, i) => {
      const x = -1.55 + i * 0.62;
      const cushion = PS.seat(color);
      cushion.position.set(x, TOP + 0.05, fz);
      g.add(cushion);
      addSpot(island, { approach: [x, fz + 0.52], pos: [x, TOP + 0.135, fz], face: Math.PI, poses: ['sit'], kind: 'audience', doing: '在表演區看表演' });
    });
    island.obstacles.push({ x: 0, z: fz, w: 3.9, d: 0.95 });

    // 等著上臺的位置在舞臺右邊，表演完從左邊下去
    show.island = island;
    show.waitNode = addNode(island, 2.25, sz + 0.15, 'spot');
    spur(island, show.waitNode);
    show.exitNode = addNode(island, -2.25, sz + 0.15, 'spot');
    spur(island, show.exitNode);
    const climb = (x, y, z, hop) => {
      const p = W(island, x, TOP + y + 0.005, z);
      p.hop = hop;
      return p;
    };
    show.climb = [climb(1.32, 0.27, sz, true), climb(0.55, 0.54, sz - 0.1, true), climb(0, 0.54, sz - 0.1, false)];
    show.descend = [climb(-0.55, 0.54, sz - 0.1, false), climb(-1.32, 0.27, sz, true), climb(-2.25, 0, sz + 0.15, true)];
    show.stand = W(island, 0, TOP + 0.545, sz - 0.1);
    show.ownerSpot = climb(1.05, 0.27, sz + 0.12, true);
    island.treeFilter = (x, z) => z < sz - 0.2;
    island.treeLimit = 3;
    island.labelY = TOP + 2.95;
    island.labelZ = sz - 0.47;
  }

  // ---------- 多多紙箱區：滿地紙箱，貓鑽進去只露出耳朵，或整隻躲起來讓紙箱晃來晃去 ----------
  const boxSpots = [];
  function addBoxSpot(island, x, z, place) {
    const box = makeBox();
    box.position.set(x, TOP, z);
    box.rotation.y = island.random() * 1.2 - 0.6;
    box.scale.setScalar(0.92 + island.random() * 0.22);
    island.group.add(box);
    island.obstacles.push({ x, z, r: 0.34 });
    // 從紙箱往步道那一邊找一個沒被擋住的地方當入口
    let approach = null;
    const ring = scalePts(island.local, island.ring);
    const base = Math.atan2(-z, -x);
    for (let k = 0; k < 8 && !approach; k++) {
      const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 4);
      const ax = x + Math.cos(a) * 0.52;
      const az = z + Math.sin(a) * 0.52;
      if (!blocked(island, ax, az, 0.02) && insidePoly(island.local, ax, az) && edgeDist(island.local, ax, az) > 0.25) approach = [ax, az];
    }
    approach = approach || [x * 0.7, z * 0.7];
    const spot = addSpot(island, {
      approach, pos: [x, TOP + 0.03, z], face: Math.atan2(approach[0] - x, approach[1] - z), poses: ['inbox', 'hide'], kind: 'box',
      doing: `躲在${place}的紙箱裡`, draw: false, event: { type: 'box', place },
    });
    spot.box = box;
    spot.boxTurn = box.rotation.y;
    boxSpots.push(spot);
    pickable(box, { type: 'box', spot: spot.index });
    return spot;
  }

  function buildBoxes(island) {
    const { local, random: r } = island;
    const ring = scalePts(local, island.ring);
    const inner = scalePts(local, 0.86);
    const xs = local.map((p) => p.x);
    const zs = local.map((p) => p.z);
    const candidates = [];
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += 0.5) {
      for (let z = Math.min(...zs); z <= Math.max(...zs); z += 0.5) {
        candidates.push([x + (r() - 0.5) * 0.25, z + (r() - 0.5) * 0.25, r()]);
      }
    }
    candidates.sort((a, b) => a[2] - b[2]);
    // 步道裡面和步道外面都擺，彼此隔一點讓貓走得進去
    const placed = [];
    for (const [x, z] of candidates) {
      if (placed.length >= 16) break;
      if (!insidePoly(inner, x, z) || edgeDist(ring, x, z) < 0.46 || edgeDist(local, x, z) < 0.42) continue;
      if (island.headPts.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 0.95)) continue;
      if (placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 0.66)) continue;
      placed.push([x, z]);
      addBoxSpot(island, x, z, '多多紙箱區');
    }
    // 角落疊一座紙箱塔當招牌
    const tower = new THREE.Group();
    const corner = inner.reduce((best, p) => (edgeDist(ring, p.x, p.z) > edgeDist(ring, best.x, best.z) ? p : best), inner[0]);
    const tx = corner.x * 0.92;
    const tz = corner.z * 0.92;
    if (!blocked(island, tx, tz, 0.3)) {
      tower.position.set(tx, TOP, tz);
      [[0, 0, 0, 1.1], [0.05, 0.33, 0.6, 0.9], [-0.02, 0.6, 1.1, 0.7]].forEach(([dx, y, turn, s]) => {
        const box = makeBox();
        box.position.set(dx, y, 0);
        box.rotation.y = turn;
        box.scale.setScalar(s);
        tower.add(box);
      });
      island.group.add(tower);
      island.obstacles.push({ x: tx, z: tz, r: 0.4 });
      pickable(tower, { type: 'island', id: island.id });
    }
    island.treeLimit = 2;
    island.labelY = TOP + 1.7;
  }

  // ---------- 日記區：一排小書桌，後面立一本大大的貓貓日記 ----------
  const diaryDesks = [];
  function buildDiary(island) {
    const g = island.group;
    const rug = flatMesh(new THREE.Shape().absarc(0, 0, 1, 0, TAU), C.rug, TOP + 0.013);
    rug.scale.set(1.75, 0.62, 1);
    rug.position.set(0, TOP + 0.013, 0.2);
    g.add(rug);
    [-1.05, -0.35, 0.35, 1.05].forEach((x) => {
      const desk = PS.writingDesk(true);
      desk.position.set(x, TOP, 0);
      desk.rotation.y = Math.PI;
      g.add(desk);
      island.obstacles.push({ x, z: 0, w: 0.6, d: 0.4 });
      const spot = addSpot(island, { approach: [x, 0.72], pos: [x, TOP + 0.005, 0.37], face: Math.PI, poses: ['write'], kind: 'diary', doing: '在日記區寫日記' });
      diaryDesks.push(spot);
    });
    // 大日記本：兩頁攤開斜斜立著，點了就打開日記
    const bookTexture = paintTexture(512, 360, (ctx, w, h) => {
      ctx.fillStyle = '#FFFDF6';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#DCE0F3';
      ctx.lineWidth = 3;
      for (let y = 96; y < h - 20; y += 44) {
        ctx.beginPath();
        ctx.moveTo(24, y);
        ctx.lineTo(w - 24, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#3E4BB8';
      ctx.font = `64px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('貓貓日記', w / 2, 52);
      ctx.fillStyle = '#FF8FAB';
      [[150, 210], [300, 250], [380, 170], [210, 300]].forEach(([x, y], i) => {
        const s = i % 2 ? 0.8 : 1;
        ctx.beginPath();
        ctx.ellipse(x, y + 12 * s, 26 * s, 21 * s, 0, 0, TAU);
        ctx.fill();
        [[-26, -12], [-10, -28], [10, -28], [26, -12]].forEach(([dx, dy]) => {
          ctx.beginPath();
          ctx.ellipse(x + dx * s, y + dy * s, 9 * s, 11 * s, 0, 0, TAU);
          ctx.fill();
        });
      });
    });
    const book = new THREE.Group();
    book.position.set(0.3, TOP, -1.2);
    g.add(book);
    PS.journal(book);
    const pages = put(book, new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.94), new THREE.MeshBasicMaterial({ map: bookTexture, toneMapped: false })), 0, 0.99, 0.02);
    pages.rotation.x = -0.32;

    pickable(book, { type: 'facility', id: island.id });
    island.obstacles.push({ x: 0.3, z: -1.2, w: 1.6, d: 0.6 });
    island.obstacles.push({ x: 0, z: 0.3, w: 3.3, d: 0.9 });
    const lamp = PS.readingLight();
    lamp.position.set(-1.25, TOP, -0.85);
    g.add(lamp);
    island.obstacles.push({ x: -1.25, z: -0.85, r: 0.22 });
    island.treeLimit = 3;
    island.labelY = TOP + 2.25;
    island.labelX = 0.3;
    island.labelZ = -1.2;
  }

  // ---------- 合體公園：一個紙箱、看魚的池子、水碗和飼料碗全部合在一起 ----------
  function buildCombo(island) {
    const g = island.group;
    const px = 0;
    const pz = -0.3;
    const pr = 0.7;
    const pond = flatMesh(new THREE.Shape().absarc(0, 0, pr, 0, TAU), C.pond, TOP + 0.014, { flatShading: false, roughness: 0.25 });
    pond.position.set(px, TOP + 0.014, pz);
    g.add(pond);
    pondFlowers(g, px, TOP + 0.026, pz, pr);
    PK.lagoon(g,pond,px,pz,pr,TOP);
    for(let j=0;j<(pr>1?21:14);j++)island.random();
    [0xff8a3d, 0xffffff, 0xffc93c].forEach((color) => addKoi(island, color, px, pz, pr));
    island.obstacles.push({ x: px, z: pz, r: pr + 0.15 });
    [[Math.PI, 1.05], [-0.15 * Math.PI, 1.05], [0.3 * Math.PI, 1.05]].forEach(([a, r]) => {
      const x = px + Math.cos(a) * r;
      const z = pz + Math.sin(a) * r;
      addSpot(island, { approach: [x + Math.cos(a) * 0.15, z + Math.sin(a) * 0.15], pos: [x, TOP + 0.005, z], face: Math.atan2(px - x, pz - z), poses: ['sit', 'loaf'], kind: 'rest', doing: '在合體公園看魚', event: { type: 'fish', place: '合體公園' } });
    });
    addBoxSpot(island, 0.95, -1.45, '合體公園');
    [[-0.5, 1.0, C.waterBowl, '在合體公園喝水', 'drink'], [0.35, 1.2, C.kibble, '在合體公園吃飯', 'eat']].forEach(([x, z, fill, doing, type]) => {
      const bowl = PK.bowl(fill);
      bowl.position.set(x, TOP, z);
      bowl.scale.setScalar(1.15);
      g.add(bowl);

      island.obstacles.push({ x, z, r: 0.16 });
      addSpot(island, { approach: [x, z + 0.55], pos: [x, TOP + 0.005, z + 0.3], face: Math.PI, poses: ['eat'], kind: 'eat', doing, event: { type } });
    });
    island.treeLimit = 3;
    island.labelY = TOP + 1.7;
  }

  // ---------- 學習數學島：黑板、講桌上一疊作業、一排課桌，貓貓老師站在黑板前 ----------
  // classCats：島上的貓都會自己去課桌寫作業
  const learn = { island: null, teacherPos: null, faceClass: 0.15, faceBoard: 1.98, classCats: null };
  const inClass = (cat) => !learn.classCats || learn.classCats.has(cat.index);
  function buildLearn(island) {
    const g = island.group;
    const bx = 0.4;
    const bz = -1.4;
    const board = new THREE.Group();
    board.position.set(bx, TOP, bz);
    g.add(board);

    const boardTexture = paintTexture(1024, 420, (ctx, w, h) => {
      ctx.fillStyle = '#2F5D50';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let i = 0; i < 40; i++) ctx.fillRect((i * 97) % w, (i * 53) % h, 60, 3);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#F4F1E8';
      ctx.font = `600 50px ${NUM_FONT}`;
      ctx.fillText('1  2  3  4  5  6  7  8  9  10', w / 2, 62);
      ctx.fillStyle = '#FFE08A';
      ctx.font = `600 64px ${NUM_FONT}`;
      ctx.fillText('3 + 4 = 7', w * 0.3, 190);
      ctx.fillStyle = '#FFB3C4';
      ctx.fillText('8 − 3 = 5', w * 0.3, 300);
      // 粉筆畫的時鐘、三角形和貓臉
      ctx.strokeStyle = '#F4F1E8';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w * 0.68, 240, 78, 0, TAU);
      ctx.moveTo(w * 0.68, 240);
      ctx.lineTo(w * 0.68, 180);
      ctx.moveTo(w * 0.68, 240);
      ctx.lineTo(w * 0.68 + 44, 240);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.86, 300);
      ctx.lineTo(w * 0.93, 180);
      ctx.lineTo(w * 0.99 - 10, 300);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.88, 110 + 250, 30, 0, TAU);
      ctx.stroke();
    });
    put(board, new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.23), new THREE.MeshBasicMaterial({ map: boardTexture, toneMapped: false })), 0, 1.15, 0.056);

    const signTexture = paintTexture(512, 128, (ctx, w, h) => {
      ctx.fillStyle = '#FFF4D1';
      roundRectPath(ctx, 4, 4, w - 8, h - 8, 40);
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#3E4BB8';
      ctx.stroke();
      ctx.fillStyle = '#2A3490';
      ctx.font = `68px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('學習數學島', w / 2, h / 2 + 4);
    });
    put(board, new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), new THREE.MeshBasicMaterial({ map: signTexture, transparent: true, toneMapped: false })), 0, 2.041, 0.337);
    // 點黑板：貓貓老師上課
    island.obstacles.push({ x: bx, z: bz, w: 3.4, d: 0.4 });

    // 講桌（講台）：一疊作業、一支紅筆、一顆蘋果，點了就開始改作業
    const desk = new THREE.Group();
    desk.position.set(-2.1, TOP, -0.75);
    g.add(desk);
    PS.classroom(board,desk,random);
    pickable(board, { type: 'board' });
    pickable(desk, { type: 'podium' });
    island.obstacles.push({ x: -2.1, z: -0.75, w: 1.1, d: 0.6 });
    // 講桌上面的小牌子：貓寫好、還沒改的作業有幾張（圖示加數字）
    const pileEl = document.createElement('button');
    pileEl.type = 'button';
    pileEl.className = 'pile-tag';
    pileEl.hidden = true;
    pileEl.addEventListener('click', (event) => {
      event.stopPropagation();
      pickHandlers.forEach((cb) => cb({ type: 'podium' }));
    });
    learn.pileEl = pileEl;
    learn.pileTag = new CSS2DObject(pileEl);
    learn.pileTag.position.set(-2.1, TOP + 1.15, -0.75);
    g.add(learn.pileTag);
    learn.island = island;
    learn.teacherPos = W(island, -1.0, TOP + 0.005, -0.8);
    island.obstacles.push({ x: -1.0, z: -0.8, r: 0.3 });

    // 一排課桌，貓坐著寫數學作業
    const rug = flatMesh(new THREE.Shape().absarc(0, 0, 1, 0, TAU), 0xfff1c4, TOP + 0.013);
    rug.scale.set(3.3, 0.62, 1);
    rug.position.set(0, TOP + 0.013, 0.45);
    g.add(rug);
    [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].forEach((x) => {
      const studyDesk = PS.writingDesk(false);
      studyDesk.position.set(x, TOP, 0.3);
      studyDesk.rotation.y = Math.PI;
      g.add(studyDesk);
      addSpot(island, { approach: [x, 1.08], pos: [x, TOP + 0.005, 0.67], face: Math.PI, poses: ['write'], kind: 'study', doing: '在學習數學島寫作業', event: { type: 'study' } });
    });
    island.obstacles.push({ x: 0, z: 0.45, w: 6.0, d: 0.9 });

    // 書櫃
    const shelf = new THREE.Group();
    shelf.position.set(3.3, TOP, -0.9);
    shelf.rotation.y = -Math.PI / 2;
    g.add(shelf);
    PS.bookcase(shelf);
    island.obstacles.push({ x: 3.3, z: -0.9, w: 0.5, d: 1.0 });
    island.treeFilter = (x, z) => z < -1.7 || Math.abs(x) > 3.7;
    island.treeLimit = 3;
    island.labelY = TOP + 2.75;
    island.labelX = bx;
    island.labelZ = bz;
  }

  // 橋頭的位置先算好，島上擺東西時才知道要讓開
  // ---------- 跑步田徑場島：七條跑道的橢圓跑道，外面一大片草場讓貓貓奔跑（桐桐畫的） ----------
  const race = { island: null, phase: 'idle', runners: [], order: [], top: [], t: 0, next: 8, count: 0, finished: 0, user: false, gateNode: null, summon: 0, fieldLoop: [] };
  const trackRing = (r, n = 160) => Array.from({ length: n }, (_, i) => {
    const p = trackPoint(r, i / n);
    return { x: p.x + TRACK.center.x, z: p.z + TRACK.center.z };
  });

  function buildTrack(island) {
    const g = island.group;
    const { center, inner, lanes, laneWidth, startX } = TRACK;
    const outer = trackOuter();
    const lifted = (factor) => ({ polygonOffset: true, polygonOffsetFactor: factor, polygonOffsetUnits: factor });
    const surface = shapeOf(trackRing(outer));
    surface.holes.push(shapeOf(trackRing(inner), THREE.Path));
    const track = flatMesh(surface, C.track, TOP + 0.012, lifted(-1));
    const field = flatMesh(shapeOf(trackRing(inner)), C.infield, TOP + 0.01, lifted(-1));
    fieldMaterials(track, field, center);
    g.add(track, field);
    PS.raceTrim(g, TRACK, TOP);
    // 八條白線分出七條跑道
    for (let i = 0; i <= lanes; i++) {
      const r = inner + i * laneWidth;
      const line = shapeOf(trackRing(r + 0.02));
      line.holes.push(shapeOf(trackRing(r - 0.02), THREE.Path));
      g.add(flatMesh(line, C.white, TOP + 0.02, lifted(-2)));
    }
    // 起跑線（也是終點線）：黑白格子
    const span = outer - inner;
    const lineTexture = paintTexture(64, 512, (ctx, w, h) => {
      const size = w / 2;
      for (let row = 0; row * size < h; row++) {
        for (let col = 0; col < 2; col++) {
          ctx.fillStyle = (row + col) % 2 ? '#22253A' : '#FFFFFF';
          ctx.fillRect(col * size, row * size, size, size);
        }
      }
    });
    const startLine = new THREE.Mesh(new THREE.PlaneGeometry(0.26, span), new THREE.MeshBasicMaterial({ map: lineTexture, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    startLine.rotation.x = -Math.PI / 2;
    put(g, startLine, center.x + startX, TOP + 0.026, center.z + inner + span / 2);
    // 每條跑道起跑線後面的號碼
    for (let i = 0; i < lanes; i++) {
      const texture = paintTexture(64, 64, (ctx, w, h) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `600 50px ${NUM_FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(i + 1), w / 2, h / 2 + 3);
      });
      const number = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.38), new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      number.rotation.x = -Math.PI / 2;
      put(g, number, center.x + startX - 1, TOP + 0.03, center.z + laneRadius(i));
    }
    // 起跑線兩頭的旗子
    [[inner - 0.3, C.sun], [outer + 0.3, C.pink]].forEach(([z, color]) => {
      put(g, PS.pennant(color, 1.1), center.x + startX, TOP, center.z + z);
      island.obstacles.push({ x: center.x + startX, z: center.z + z, r: 0.12 });
    });
    // 跑道後面的大招牌
    const signZ = center.z - outer - 1.05;
    const sign = new THREE.Group();
    sign.position.set(center.x, TOP, signZ);
    g.add(sign);
    [-2.1, 2.1].forEach((x) => {

      island.obstacles.push({ x: center.x + x, z: signZ, r: 0.2 });
    });
    const signTexture = paintTexture(768, 160, (ctx, w, h) => {
      ctx.fillStyle = '#FFF4D1';
      roundRectPath(ctx, 5, 5, w - 10, h - 10, 46);
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#D8694E';
      ctx.stroke();
      ctx.fillStyle = '#8E3420';
      ctx.font = `84px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ 跑步田徑場 ★', w / 2, h / 2 + 4);
    });
    put(sign, new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.94), new THREE.MeshBasicMaterial({ map: signTexture, transparent: true, toneMapped: false })), 0, 1.5, 0.1);
    PS.stadium(sign);
    pickable(sign, { type: 'island', id: island.id });
    // 要去比賽的貓先到起跑線旁邊集合
    race.island = island;
    race.gateNode = addNode(island, center.x + startX - 0.5, center.z + outer + 0.75, 'spot');
    spur(island, race.gateNode);
    // 草場：跑道外面到島邊這一圈，貓貓在上面繞著跑
    const shifted = island.local.map((p) => ({ x: p.x - center.x, z: p.z - center.z }));
    const FIELD_STEPS = 48;
    for (let i = 0; i < FIELD_STEPS; i++) {
      const a = (i / FIELD_STEPS) * TAU;
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      let rIn = 0;
      while (insideTrack(dx * rIn, dz * rIn, outer + 0.3)) rIn += 0.05;
      race.fieldLoop.push({ dx, dz, rIn, rOut: rayToEdge(shifted, dx, dz) - 0.55 });
    }
    // 草場上多種一點花
    for (let i = 0; i < 26; i++) {
      const f = race.fieldLoop[Math.floor(island.random() * FIELD_STEPS)];
      if (f.rOut <= f.rIn) continue;
      const r = f.rIn + (f.rOut - f.rIn) * island.random();
      flowerSpot(island, center.x + f.dx * r, center.z + f.dz * r);
    }
    const offTrack = (x, z) => !insideTrack(x - center.x, z - center.z, outer + 0.45) && Math.hypot(x - center.x, z - signZ) > 2.8;
    island.treeFilter = offTrack;
    island.flowerFilter = offTrack;
    // 招牌兩側和彎道外的小樹叢。靠鏡頭的樹矮一些，留出起跑線和進場小路。
    island.extraTrees = [
      [-6.95, -7.45, 1.18], [-5.85, -6.85, 1.38], [-4.72, -7.3, 1.03], [-3.55, -6.84, 0.92],
      [-7.4, -5.92, 0.98],
      [2.9, -6.82, 1.04], [4.25, -6.78, 1.3], [5.4, -6.28, 1.15], [6.23, -5.46, 0.88],
      [8.96, 0.26, 0.88],
      [-9.62, 0.58, 0.96], [-9.72, 1.85, 1.14], [-9.22, 2.98, 1.24], [-8.28, 3.69, 0.83],
      [-5.68, 5.46, 0.78], [-4.47, 6.1, 0.95],
      [0.12, 6.1, 0.74], [1.22, 5.98, 0.86],
      [4.87, 5.65, 0.75], [5.94, 5.26, 0.91], [6.75, 4.31, 0.72],
    ];
    island.treeLimit = island.extraTrees.length + 1;
    island.labelX = center.x;
    island.labelY = TOP + 2.5;
    island.labelZ = signZ;
  }

  const bridgePlans = BRIDGES.map((def, index) => {
    const pts = def.points.map(fromSketch);
    const sides = [[islandById[def.a], pts[0]]];
    if (!def.join) sides.push([islandById[def.b], pts[pts.length - 1]]);
    const ends = sides.map(([island, p]) => {
      const dx = p.x - island.cx;
      const dz = p.z - island.cz;
      const d = Math.hypot(dx, dz);
      const ux = dx / d;
      const uz = dz / d;
      const edge = rayToEdge(island.local, ux, uz);
      island.headPts.push([ux * (edge - 0.8), uz * (edge - 0.8)]);
      return { island, ux, uz, edge };
    });
    return { index, def, pts, ends };
  });

  islands.forEach((island) => {
    if (island.kind === 'home') buildHome(island);
    else if (island.kind === 'jump') buildJump(island);
    else if (island.kind === 'rank') buildRank(island);
    else if (island.kind === 'stage') buildStage(island);
    else if (island.kind === 'boxes') buildBoxes(island);
    else if (island.kind === 'diary') buildDiary(island);
    else if (island.kind === 'combo') buildCombo(island);
    else if (island.kind === 'learn') buildLearn(island);
    else if (island.kind === 'track') buildTrack(island);
    else if (island.kind === 'owner') buildOwnerHome(island);
    else if (island.kind === 'shop') buildShop(island);
    else if (island.kind === 'adopt') buildAdopt(island);
    else if (island.kind === 'go') buildGoIsland(island);
    else if (island.id === 'park2') buildPark2(island);
  });
  const platformById = Object.fromEntries(platforms.map((p) => [p.id, p]));

  // ---------- 木板橋：照草稿畫成一格一格的木板 ----------
  const plankMatrices = [];
  const beamGeos = [];
  const pillarGeos = [];
  // 別的橋接上來的轉角（表演區那座橋接在長橋上），路網在那裡多一個岔路節點
  const junctionAt = new Map();
  BRIDGES.forEach((def) => def.join && junctionAt.set(def.join.join(':'), null));
  function addJunction(x, z) {
    const id = nodes.length;
    nodes.push({ id, island: null, x, z, kind: 'junction', v: new THREE.Vector3(x, TOP + 0.005, z) });
    adj.push([]);
    return id;
  }
  const edgePoint = (e) => ({ x: e.island.cx + e.ux * (e.edge - 0.35), z: e.island.cz + e.uz * (e.edge - 0.35) });
  const onDeck = (p) => new THREE.Vector3(p.x, TOP + 0.005, p.z);
  // 橋面的每一段（世界座標），島主用搖桿走的時候判斷是不是還在橋上
  const bridgeSegs = [];
  bridgePlans.filter((plan) => !plan.def.join).concat(bridgePlans.filter((plan) => plan.def.join)).forEach(({ index, def, pts, ends }) => {
    const deck = def.join
      ? [edgePoint(ends[0]), ...pts.slice(1)]
      : [edgePoint(ends[0]), ...pts.slice(1, -1), edgePoint(ends[1])];
    for (let i = 0; i < deck.length - 1; i++) {
      const a = deck[i];
      const b = deck[i + 1];
      bridgeSegs.push([a.x, a.z, b.x, b.z]);
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      const angle = Math.atan2(b.x - a.x, b.z - a.z);
      const count = Math.max(2, Math.round(length / 0.3));
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count;
        plankMatrices.push(new THREE.Matrix4().compose(
          new THREE.Vector3(a.x + (b.x - a.x) * t, TOP - 0.008, a.z + (b.z - a.z) * t),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle),
          new THREE.Vector3(1.51, 1, 1),
        ));
      }
      const px = Math.cos(angle);
      const pz = -Math.sin(angle);
      [-0.3, 0.3].forEach((side) => {
        const beam = new THREE.BoxGeometry(0.08, 0.1, length + 0.1);
        beam.rotateY(angle);
        beam.translate((a.x + b.x) / 2 + px * side, TOP - 0.08, (a.z + b.z) / 2 + pz * side);
        beamGeos.push(beam);
      });
      const pillars = Math.floor(length / 2.6);
      for (let k = 1; k <= pillars; k++) {
        const t = k / (pillars + 1);
        [-0.3, 0.3].forEach((side) => {
          const pillar = new THREE.CylinderGeometry(0.07, 0.09, TOP, 6);
          pillar.translate(a.x + (b.x - a.x) * t + px * side, TOP / 2 - 0.08, a.z + (b.z - a.z) * t + pz * side);
          pillarGeos.push(pillar);
        });
      }
    }
    // 轉角的平臺
    pts.slice(1, -1).forEach((p) => {
      plankMatrices.push(new THREE.Matrix4().compose(new THREE.Vector3(p.x, TOP - 0.008, p.z), new THREE.Quaternion(), new THREE.Vector3(1.51, 1, 5.62)));
    });
    // 兩端橋頭，接到島上的步道
    const heads = ends.map(({ island, ux, uz, edge }) => {
      const lx = ux * (edge - 0.8);
      const lz = uz * (edge - 0.8);
      const id = addNode(island, lx, lz, 'head');
      spur(island, id);
      return id;
    });
    if (def.join) {
      link(heads[0], junctionAt.get(def.join.join(':')), deck.slice(0, -1).map(onDeck));
      return;
    }
    let from = heads[0];
    let start = 0;
    for (let k = 1; k < pts.length - 1; k++) {
      const key = `${index}:${k}`;
      if (!junctionAt.has(key)) continue;
      const id = addJunction(pts[k].x, pts[k].z);
      junctionAt.set(key, id);
      link(from, id, deck.slice(start, k).map(onDeck));
      from = id;
      start = k + 1;
    }
    link(from, heads[1], deck.slice(start).map(onDeck));
  });
  const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.82, 0.05, 0.22), mat(C.plank), plankMatrices.length);
  plankMatrices.forEach((m, i) => planks.setMatrixAt(i, m));
  planks.castShadow = true;
  planks.receiveShadow = true;
  finishPlanks(planks);PK.studs(scene,planks);
  scene.add(planks);
  scene.add(makeMesh(mergeGeometries(beamGeos, false), mat(C.plankDark), false, true));
  if (pillarGeos.length) scene.add(makeMesh(mergeGeometries(pillarGeos, false), mat(C.woodDark), false, false));

  // ---------- 樹、花、小路 ----------
  islands.forEach((island) => {
    const { local, random: r } = island;
    const ringPts = scalePts(local, island.ring);
    const clearForTree = (x, z) => insidePoly(local, x, z)
      && edgeDist(local, x, z) > 0.45
      && edgeDist(ringPts, x, z) > 0.55
      && !blocked(island, x, z, 0.35)
      && !island.spurs.some(([ax, az, bx, bz]) => segDist(x, z, ax, az, bx, bz) < 0.6)
      && (!island.treeFilter || island.treeFilter(x, z));
    const candidates = scalePts(local, 0.86).map((p) => [p.x, p.z]);
    (island.extraTrees || []).forEach((p) => candidates.push(p));
    for (let i = 0; i < 40; i++) {
      const a = r() * TAU;
      const k = island.ring + 0.12 + r() * (0.92 - island.ring - 0.12);
      const reach = rayToEdge(local, Math.cos(a), Math.sin(a));
      candidates.push([Math.cos(a) * reach * k, Math.sin(a) * reach * k]);
    }
    const limit = island.treeLimit ?? (island.kind === 'home' ? 7 : island.kind === 'jump' ? 5 : 4);
    let planted = 0;
    candidates.forEach(([x, z, scale]) => {
      if (planted >= limit || !clearForTree(x, z)) return;
      addTreeAt(island, x, z, scale ?? (0.85 + r() * 0.35));
      planted += 1;
    });
    for (let i = 0; i < 18; i++) {
      const a = r() * TAU;
      const reach = rayToEdge(local, Math.cos(a), Math.sin(a));
      const k = 0.2 + r() * 0.7;
      const x = Math.cos(a) * reach * k;
      const z = Math.sin(a) * reach * k;
      if (edgeDist(ringPts, x, z) > 0.4 && edgeDist(local, x, z) > 0.3 && !blocked(island, x, z, 0.2) && (!island.flowerFilter || island.flowerFilter(x, z))
        && !island.spurs.some(([ax, az, bx, bz]) => segDist(x, z, ax, az, bx, bz) < 0.35)) flowerSpot(island, x, z);
    }
    if (island.strips.length) island.group.add(makeMesh(mergeGeometries(island.strips, false), mat(C.path), false, true));
  });
  islands.forEach((island) => finishGround(island, mat(C.path)));
  for(const island of islands)for(const bed of island.flowers||[])for(let k=0;k<8;k++)random();
  for(let i=0;i<7*19;i++)random();
  const clouds=Array.from({length:23},(_,i)=>{const cloud=cotton(i);cloud.scale.setScalar(.72+(i%5)*.135);scene.add(cloud);return cloud;});
  const weather = createWeatherScene({ scene, camera, water, sun, ambient, fill, clouds, controls, reducedMotion });

  const landscape = forestLight({ scene, sun, ambient, water, renderer, controls, camera, islands, reducedMotion });

  // 偶爾有魚跳出海面
  const jumper = PK.koi(0xff8a3d);
  jumper.scale.setScalar(1.6);
  jumper.visible = false;
  scene.add(jumper);
  const splash = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
  splash.rotation.x = -Math.PI / 2;
  scene.add(splash);
  const seaFish = { t: 0, next: 3, from: new THREE.Vector3(), to: new THREE.Vector3(), active: false, splashT: 9 };

  // ---------- 島名牌（可以點） ----------
  islands.forEach((island) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `island-pill island-pill--${island.kind}`;
    if (island.kind === 'jump') {
      const level = LEVELS[island.def.level];
      button.style.setProperty('--level', level.color);
      const stars = document.createElement('span');
      stars.className = 'island-pill__stars';
      stars.textContent = '★'.repeat(level.stars);
      stars.setAttribute('aria-hidden', 'true');
      button.append(stars);
      island.pillStars = stars;
    }
    const name = document.createElement('span');
    name.textContent = island.name;
    button.append(name);
    island.pillName = name;
    // 還沒開放的島：名牌下面寫還要幾隻貓
    const need = document.createElement('small');
    need.className = 'island-pill__need';
    need.hidden = true;
    button.append(need);
    if(island.id==='high')button.classList.add('high-nameplate');
    island.pill = button;
    island.pillNeed = need;
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      pickHandlers.forEach((cb) => cb({ type: 'island', id: island.id }));
    });
    const label = new CSS2DObject(button);
    island.nameplate = label;
    label.position.set(island.labelX ?? 0, island.labelY ?? TOP + 1.6, island.labelZ ?? 0);
    island.group.add(label);
  });

  // ---------- 貓 ----------
  const cats = catData.map((data) => {
    const model = buildCatModel(data);
    scene.add(model.root);
    model.pickables.forEach((m) => pickables.push(m));
    const tagEl = document.createElement('div');
    tagEl.className = 'cat-tag';
    const dot = document.createElement('i');
    dot.style.background = data.coat.body;
    const name = document.createElement('span');
    name.textContent = data.name;
    tagEl.append(dot, name);
    const tag = new CSS2DObject(tagEl);
    tag.position.set(0, 0.68, 0);
    model.root.add(tag);
    const pp = { ...POSES.stand };
    return {
      ...data, model, tag, tagEl, pp,
      pos: new THREE.Vector3(), heading: random() * TAU, targetHeading: 0, hop: 0, moving: false,
      state: 'idle', pose: 'stand', purpose: 'idle', doing: '在島上散步', timer: 1, node: 0, spot: null, reserved: null,
      path: null, pi: 0, pathSpeed: data.speed, onArrive: null, segLen: 0,
      platform: null, charge: 0, crouchFor: 0, crouchAmt: 0, autoPower: 0, byTong: false, jump: null, vy: 0, spinX: 0, spinY: 0, squash: 0,
      podiumSlot: null, gait: random() * TAU, phase: random() * TAU, blink: rand(1, 5), look: 0, nod: 0, nodT: 0,
      tailSide: random() < 0.5 ? -1 : 1, zzz: null, followed: false,
      news: 0, restPose: 'sit', peekT: 0, cheerT: 0, lostMark: null, trick: null, lastPodium: null,
      // 還沒被領養的貓不在島上：不畫出來、不動
      away: false,
    };
  });
  const presentSet = present ? new Set(present) : null;
  cats.forEach((cat) => {
    if (presentSet && !presentSet.has(cat.index)) {
      cat.away = true;
      cat.state = 'away';
      cat.model.root.visible = false;
    }
  });
  models?.attach(scene, camera, cats, reducedMotion);
  const presentCats = () => cats.filter((c) => !c.away);

  // ---------- 島上的大人貓：兩腳站著，不參加比賽 ----------
  function makeHelper(data, decorate, tagClass, pickType) {
    const model = buildCatModel(data);
    decorate(model);
    scene.add(model.root);
    model.pickables.forEach((m) => {
      m.userData.pick = { type: pickType };
      pickables.push(m);
    });
    const tagEl = document.createElement('div');
    tagEl.className = `cat-tag ${tagClass}`;
    const name = document.createElement('span');
    name.textContent = data.name;
    tagEl.append(name);
    const tag = new CSS2DObject(tagEl);
    tag.position.set(0, 0.86, 0);
    model.root.add(tag);
    return {
      ...data, model, tag, tagEl, pp: { ...POSES.upright }, bubbleY: 1.12,
      pos: new THREE.Vector3(), heading: 0, targetHeading: 0, hop: 0, moving: false,
      state: 'idle', pose: 'upright', timer: 2.5, node: 0, spot: null,
      path: null, pi: 0, pathSpeed: 1, onArrive: null, segLen: 0, vy: 0, spinX: 0, spinY: 0, squash: 0,
      gait: 0, phase: 1.3, blink: 2, look: 0, nodT: 0, tailSide: 1, followed: false,
    };
  }

  // 貓貓教練：頭上綁頭帶，到處找晃來晃去的貓
  const coach = Object.assign(
    makeHelper({ index: -1, name: '貓貓教練', coat: { label: '教練', body: '#FAF8F3', eye: '#5DAE5A' }, size: 1.12, chubby: 1, speed: 1.2 },m=>decorateRole(m,'coach'), 'cat-tag--coach', 'coach'),
    { purpose: 'patrol', doing: '在島上巡邏', target: null, talkLevel: null, sent: 0, scanT: 0 },
  );

  // 貓貓老師：戴圓眼鏡，站在學習數學島的黑板前，桐桐改錯作業時會提醒她
  const teacher = Object.assign(
    makeHelper({ index: -2, name: '貓貓老師', coat: { label: '老師', body: '#A4A9B1', stripe: '#7F858E', muzzle: '#E6E8EC' }, size: 1.1, chubby: 1.05, speed: 0.8 },m=>decorateRole(m,'teacher'), 'cat-tag--teacher', 'teacher'),
    { mode: 'class', timer: 4, sayT: 0, doing: '在學習數學島上課' },
  );
  if (learn.teacherPos) {
    teacher.pos.copy(learn.teacherPos);
    teacher.heading = learn.faceClass;
    teacher.targetHeading = learn.faceClass;
  } else {
    teacher.model.root.visible = false;
  }

  // ---------- 島主：玩家自己。選了樣子才會出現在島上 ----------
  models?.roles(coach,teacher);
  const owner = {
    index: -3, name: '島主', kind: '', model: null, pp: { ...POSES.upright }, bubbleY: 1.3, size: 1.1, speed: 1.2,
    pos: new THREE.Vector3(), heading: 0, targetHeading: 0, hop: 0, moving: false,
    state: 'idle', pose: 'stand', poseT: 0, timer: 0, node: 0, spot: null, purpose: '', doing: '',
    path: null, pi: 0, pathSpeed: 1.8, onArrive: null, segLen: 0, vy: 0, spinX: 0, spinY: 0, squash: 0,
    gait: 0, phase: 1.7, blink: 2, look: 0, nodT: 0, tailSide: 1, followed: false,
    islandId: null, placed: false, sitSpot: null, cushion: null, charge: 0, jump: null, trick: null, race: null, chatting: null, onStage: false,
  };
  owner.tagEl = document.createElement('div');
  owner.tagEl.className = 'cat-tag cat-tag--owner';
  owner.tagName = document.createElement('span');
  owner.tagEl.append(owner.tagName);
  owner.tag = new CSS2DObject(owner.tagEl);
  // Three independent podiums. Animate within each slot, never over a neighbour.
  const results = document.createElement('div');
  results.className = 'jump-results';
  results.setAttribute('aria-label', '各座跳臺的成績');
  const bottom = container.closest('.app')?.querySelector('#bottom') ?? container;
  bottom.prepend(results);
  const scoreSlots = new Map();
  for (const p of platforms) {
    const level = LEVELS[p.level];
    const slot = document.createElement('div');
    slot.className = 'jump-slot';
    slot.dataset.level = p.id;
    slot.style.gridColumn = String(level.stars);
    slot.style.setProperty('--ribbon', level.color);
    results.append(slot);
    scoreSlots.set(p.id, { slot, queue: [], until: 0 });
  }
  function enqueuePeak(cat, p, el, j) {
    const entry = scoreSlots.get(p.id);
    const cap = document.createElement('strong');
    cap.className = 'jump-caption';
    const note = el.querySelector('em');
    const grade = LEVELS[p.level];
    const stars = document.createElement('i');
    stars.textContent = '★'.repeat(grade.stars);
    stars.setAttribute('aria-hidden', 'true');
    const caption = note || document.createElement('em');
    if (!note) caption.textContent = grade.name;
    cap.append(stars, caption);
    el.prepend(cap);
    const wrap = document.createElement('div');
    wrap.className = 'floating-score';
    wrap.setAttribute('aria-label', grade.name + ' ' + cat.name + ' ' + caption.textContent + ' ' + j.cm + ' 公分');
    wrap.append(el);
    entry.queue.push({ wrap, cat, peak: cat.pos.clone(), player: j.tong });
  }
  const scoreProjection = new THREE.Vector3();
  function tickScores(t) {
    for (const [id, s] of scoreSlots) {
      if (s.current && t >= s.until) {
        s.current.wrap.remove();
        s.current = null;
      }
      if (!s.current && s.queue.length) {
        s.current = s.queue.shift();
        s.until = t + 2.6;
        s.slot.replaceChildren(s.current.wrap);
      }
      if (!s.current) continue;
      const a = s.current;
      // A close-up keeps just the relevant platform. Other results stay in the leaderboard.
      const pt = scoreProjection.copy(a.peak).project(camera);
      const show =
        focusId === 'overview' ||
        (focusId === id && !a.player) ||
        followed === a.cat ||
        (!followed &&
          !platformById[focusId] &&
          focusId !== 'track' &&
          focusId !== 'stage' &&
          Math.abs(pt.x) < 1 &&
          Math.abs(pt.y) < 1 &&
          Math.abs(pt.z) < 1);
      if (a.wrap.hidden === show) a.wrap.hidden = !show;
    }
  }

  const labels = mapLabels(
    labelRenderer.domElement,
    islands,
    learn.pileTag,
    owner.tag,
    platforms.flatMap((p) => [p.markerTag, p.bestTag]),
    platforms,
  );

  let champions = [];
  function championSlot(cat) {
    const k = champions.indexOf(cat.index);
    return k >= 0 ? k : null;
  }

  // ---------- 找路（Dijkstra） ----------
  function shutNode(i) {
    const node = nodes[i];
    if (!node.island || isOpen(node.island)) return false;
    return insidePoly(islandById[node.island].fence, node.x, node.z);
  }
  function routePoints(from, to) {
    if (from === to) return [];
    const n = nodes.length;
    const dist = new Float64Array(n).fill(Infinity);
    const prev = new Int32Array(n).fill(-1);
    const prevEdge = new Array(n);
    const done = new Uint8Array(n);
    dist[from] = 0;
    for (;;) {
      let u = -1;
      let best = Infinity;
      for (let i = 0; i < n; i++) {
        if (!done[i] && dist[i] < best) {
          best = dist[i];
          u = i;
        }
      }
      if (u < 0 || u === to) break;
      done[u] = 1;
      for (const e of adj[u]) {
        // 還沒開放的島：柵欄裡面的路不能穿過去（目的地本身除外）
        if (e.to !== to && shutNode(e.to)) continue;
        const nd = dist[u] + e.len;
        if (nd < dist[e.to]) {
          dist[e.to] = nd;
          prev[e.to] = u;
          prevEdge[e.to] = e;
        }
      }
    }
    if (prev[to] < 0) return [];
    const edges = [];
    for (let v = to; v !== from; v = prev[v]) edges.push(prevEdge[v]);
    edges.reverse();
    const out = [];
    for (const e of edges) for (let i = 1; i < e.pts.length; i++) out.push(e.pts[i].clone());
    return out;
  }

  function setPath(cat, pts, speed, then) {
    cat.path = pts;
    cat.pi = 0;cat.cartonProgress=0;
    cat.pathSpeed = speed;
    cat.onArrive = then;
    cat.segLen = pts.length ? cat.pos.distanceTo(pts[0]) : 0;
    if (!pts.length) {
      cat.path = null;
      cat.onArrive = null;
      if (then) then();
    }
  }

  function followPath(cat, dt) {
    const p = platformById[cat.platform];
    let speed = cat.pathSpeed;
    if (p?.user && cat.state === 'walk') {
      if (cat.purpose === 'climb') speed = 2.5;
      else if (cat.purpose === 'jump' && p.incoming.has(cat.index)) {
        const vacant = p.ready === null && p.climber === null && !p.queue.length;
        if (vacant && cat.rushPath !== cat.path) {
          cat.rushPath = cat.path;
          let length = cat.pos.distanceTo(cat.path[cat.pi]);
          for (let i = cat.pi + 1; i < cat.path.length; i++) length += cat.path[i - 1].distanceTo(cat.path[i]);
          cat.runIn = Math.min(10, Math.max(3.1, length / 3.2));
        }
        speed = Math.max(speed, vacant ? cat.runIn : 2.8);
      }
    }
    // 點進田徑場後，沿原本的橋和步道趕到入口，再放慢腳步排隊。
    if (race.user && race.phase === 'gather' && cat.race && (cat === owner ? race.ownerIn : isRunner(cat))) {
      if (cat.race.route !== cat.path) {
        cat.race.route = cat.path;
        let distance = cat.pos.distanceTo(cat.path[cat.pi]);
        for (let i = cat.pi + 1; i < cat.path.length; i++) distance += cat.path[i - 1].distanceTo(cat.path[i]);
        const liningUp = cat.node === race.gateNode;
        cat.race.arrivalSpeed = Math.min(liningUp ? 4 : 18, distance / (liningUp ? 1.2 : 3.5));
      }
      speed = Math.max(speed, cat.race.arrivalSpeed);
    } else if (needsRunners() && cats[cat.index] === cat && cat.state === 'walk'
      && cat.purpose !== 'climb' && cat.purpose !== 'climbStage' && championSlot(cat) === null) {
      // 先沿原路走完，讓入座、排隊等回呼正常結束，再由 fillLanes 招募。
      speed = Math.max(speed, 12);
    }
    cat.travellingFast = speed > 1.3;
    if (cat.path?.[cat.pi]?.carton) {
      parcelFlight(cat, dt);
      return;
    }

    let move = speed * dt;
    cat.moving = false;
    while (cat.path && move > 0) {
      const target = cat.path[cat.pi];
      const dx = target.x - cat.pos.x;
      const dy = target.y - cat.pos.y;
      const dz = target.z - cat.pos.z;
      const d = Math.hypot(dx, dy, dz);
      if (d <= move) {
        cat.pos.copy(target);
        move -= d;
        cat.pi += 1;
        cat.hop = 0;
        if (cat.pi >= cat.path.length) {
          const then = cat.onArrive;
          cat.path = null;
          cat.onArrive = null;
          if (then) then();
          return;
        }
        cat.segLen = cat.pos.distanceTo(cat.path[cat.pi]);
        continue;
      }
      cat.pos.x += (dx / d) * move;
      cat.pos.y += (dy / d) * move;
      cat.pos.z += (dz / d) * move;
      if (Math.hypot(dx, dz) > 0.02) cat.targetHeading = Math.atan2(dx, dz);
      const progress = cat.segLen > 0 ? 1 - (d - move) / cat.segLen : 1;
      cat.hop = target.hop ? Math.sin(Math.PI * Math.min(1, Math.max(0, progress))) * (target.carton ? .55 : .24) : 0;
      cat.moving = true;
      move = 0;
    }
  }

  function go(cat, toId, then, { speed = cat.speed, purpose = 'walk', doing = '' } = {}) {
    const pts = [];
    const here = nodes[cat.node];
    if (cat.pos.distanceTo(here.v) > 0.05) {
      const p = here.v.clone();
      if(cat.spot?.box){p.hop=true;p.carton='out'}else if (Math.abs(cat.pos.y - p.y) > 0.05) p.hop = true;
      pts.push(p);
    }
    routePoints(cat.node, toId).forEach((p) => pts.push(p));
    cat.spot = null;
    cat.state = 'walk';
    cat.purpose = purpose;
    if (doing) cat.doing = doing;
    setPath(cat, pts, speed, () => {
      cat.node = toId;
      if (then) then();
    });
  }

  function hopInto(cat, spot, then) {
    const p = spot.pos.clone();
    p.hop = Math.abs(p.y - cat.pos.y) > 0.03 || spot.poses.includes('inbox');if(spot.box)p.carton='in';
    cat.state = 'walk';
    setPath(cat, [p], Math.min(cat.speed, 0.8), () => {
      cat.spot = spot;
      cat.targetHeading = spot.face;
      then();
    });
  }

  function releaseSpot(cat) {
    if (cat.reserved && cat.reserved.occupant === cat.index) cat.reserved.occupant = null;
    cat.reserved = null;
  }

  function showSleep(cat) {
    if (cat.zzz) return;
    const el = document.createElement('div');
    el.className = 'zzz';
    el.textContent = 'z Z';
    const wrap = document.createElement('div');
    wrap.setAttribute('aria-hidden', 'true');
    wrap.append(el);
    cat.zzz = new CSS2DObject(wrap);
    cat.zzz.position.set(0.12, 0.55, 0);
    cat.model.root.add(cat.zzz);
  }
  function clearSleep(cat) {
    if (!cat.zzz) return;
    cat.model.root.remove(cat.zzz);
    cat.zzz = null;
  }

  function idle(cat, a, b, pose) {
    cat.state = 'idle';
    cat.timer = rand(a, b);
    cat.pose = pose || (cat.sitter ? pickOne(['sit', 'sit', 'groom', 'stand']) : pickOne(['stand', 'stand', 'sit', 'groom']));
    cat.moving = false;
  }

  function islandName(id) {
    return islandById[id] ? islandById[id].name : '';
  }

  // 記一件今天做過的事，貓去日記區時會寫進日記
  function emit(cat, data) {
    cat.news += 1;
    if (hooks.event) hooks.event(cat.index, data);
  }

  // 被叫走之前先把手上的事放下：起床、讓出位子、停止拍手和探頭
  function freeUp(cat) {
    clearSleep(cat);
    releaseSpot(cat);
    cat.cheerT = 0;
    cat.peekT = 0;
  }

  // ---------- 貓要做什麼 ----------
  function decide(cat) {
    // 寫完日記：做過兩件以上的事才交出去，而且全島隔一陣子才收一篇（桐桐在日記區時快一點，做過一件就能寫）
    const watching = focusId === 'diary';
    if (cat.state === 'rest' && cat.spot && cat.spot.kind === 'diary' && cat.news >= (watching ? 1 : 2)
      && clock.elapsedTime - lastDiaryAt > (watching ? 10 : 35)) {
      lastDiaryAt = clock.elapsedTime;
      cat.news = 0;
      if (hooks.diary) hooks.diary(cat.index);
    }
    freeUp(cat);
    clearLost(cat);
    cat.race = null;
    if (show.waiting === cat.index) show.waiting = null;
    if (show.performer === cat.index) show.performer = null;
    cat.byTong = false;
    cat.trick = null;
    cat.spinY = 0;
    if (championSlot(cat) !== null) {
      goPodium(cat);
      return;
    }
    if (needsRunners() && !isRunner(cat)) {
      idle(cat, 0.5, 1, 'stand');
      return;
    }
    const userPlatform = platforms.find((p) => p.user);
    const lostCount = cats.filter((c) => c.state === 'lost' || c.purpose === 'lost').length;
    const weights = [
      ['jump', 0.36 + 0.4 * cat.sporty + (userPlatform ? 0.3 : 0)],
      ['rest', 0.12 + 0.3 * cat.sleepy],
      ['home', 0.14],
      ['wander', 0.16],
      ['watch', 0.05 + (cat.sporty < 0.25 ? 0.15 : 0)],
      ['box', 0.12],
      ['eat', 0.05],
      ['show', 0.05 + (show.performer !== null ? 0.12 : 0) + (show.user ? 0.1 : 0)],
      ['perform', show.waiting === null ? 0.04 + 0.06 * cat.sporty : 0],
      ['diary', cat.news >= 3 ? 0.12 : 0.02],
      ['lost', lostCount < 2 ? 0.06 : 0],
      ['study', learn.island && inClass(cat) ? 0.25 : 0],
      ['field', 0.06 + (race.user ? 0.1 : 0)],
    ];
    let r = random() * weights.reduce((sum, [, w]) => sum + w, 0);
    for (const [kind, w] of weights) {
      r -= w;
      if (r > 0) continue;
      if (kind === 'jump' && goJump(cat)) return;
      if (kind === 'rest' && goSpot(cat, 'rest')) return;
      if (kind === 'home' && goHome(cat)) return;
      if (kind === 'watch' && goSpot(cat, 'watch')) return;
      if (kind === 'box' && goSpot(cat, 'box')) return;
      if (kind === 'eat' && goSpot(cat, 'eat')) return;
      if (kind === 'show' && goSpot(cat, 'audience')) return;
      if (kind === 'perform' && goPerform(cat)) return;
      if (kind === 'diary' && goSpot(cat, 'diary')) return;
      if (kind === 'lost' && goLost(cat)) return;
      if (kind === 'study' && goSpot(cat, 'study')) return;
      if (kind === 'field' && goField(cat)) return;
      break;
    }
    wander(cat);
  }

  // ---------- 晃來晃去、不知道要做什麼的貓：頭上冒問號，等教練來 ----------
  function goLost(cat) {
    const here = nodes[cat.node] && islandById[nodes[cat.node].island];
    const open = openIslands();
    const island = here && isOpen(here.id) ? here : pickOne(open.length ? open : islands);
    const target = pickOne(island.ringNodes);
    go(cat, target, () => {
      cat.state = 'lost';
      cat.lostT = 0;
      cat.coachComing = false;
      cat.waitCoach = false;
      cat.timer = rand(0.3, 1.2);
      cat.lostHome = cat.pos.clone();
      cat.pose = 'stand';
      cat.doing = '晃來晃去，還沒想好要做什麼';
      markLost(cat, '？');
    }, { purpose: 'lost', doing: `在${island.name}晃來晃去` });
    return true;
  }

  function markLost(cat, text) {
    if (!cat.lostMark) {
      const el = document.createElement('div');
      el.className = 'lost-mark';
      const wrap = document.createElement('div');
      wrap.setAttribute('aria-hidden', 'true');
      wrap.append(el);
      cat.lostMark = new CSS2DObject(wrap);
      cat.lostMark.position.set(0, 1.0, 0);
      cat.model.root.add(cat.lostMark);
    }
    const el = cat.lostMark.element.firstChild;
    el.textContent = text;
    el.classList.toggle('lost-mark--got', text !== '？');
  }

  function clearLost(cat) {
    if (cat.lostMark) {
      cat.lostMark.removeFromParent();
      cat.lostMark = null;
    }
    cat.coachComing = false;
    cat.waitCoach = false;
  }

  function stepLost(cat, dt) {
    cat.lostT += dt;
    if (cat.waitCoach) {
      cat.moving = false;
      cat.pose = 'stand';
      cat.targetHeading = Math.atan2(coach.pos.x - cat.pos.x, coach.pos.z - cat.pos.z);
      return;
    }
    if (!cat.coachComing && cat.lostT > 40) {
      decide(cat);
      return;
    }
    if (cat.path) {
      followPath(cat, dt);
      cat.pose = cat.moving ? 'walk' : 'stand';
      return;
    }
    cat.pose = 'stand';
    cat.moving = false;
    cat.timer -= dt;
    if (cat.timer > 0) return;
    const p = cat.lostHome.clone();
    p.x += rand(-0.45, 0.45);
    p.z += rand(-0.45, 0.45);
    setPath(cat, [p], 0.4, () => {
      cat.timer = rand(0.8, 2.4);
    });
  }

  // 頭上冒出一句話（教練說話、表演的動作名稱、愛心、音符）
  function say(who, text, seconds, className = 'speech') {
    const el = document.createElement('div');
    el.className = className;
    el.textContent = text;
    const wrap = document.createElement('div');
    if (className !== 'speech' && className !== 'trick-tag') wrap.setAttribute('aria-hidden', 'true');
    wrap.append(el);
    const bubble = new CSS2DObject(wrap);
    if (className === 'notes') bubble.position.set(0.32, 0.62, 0);
    else bubble.position.set(0, who.bubbleY || 0.92, 0);
    // 同一隻貓說新的話，舊的泡泡先收掉，免得疊在一起
    if (className === 'speech') {
      if (who.speech) who.speech.removeFromParent();
      who.speech = bubble;
    }
    who.model.root.add(bubble);
    transient.push({ object: bubble, until: clock.elapsedTime + seconds });
  }

  // ---------- 貓貓教練 ----------
  // 看貓的彈力和準度決定叫牠去哪一座；那一座排滿了就換有空位的
  function levelFor(cat) {
    const score = ((cat.spring - 0.86) / 0.14) * 0.5 + ((cat.skill - 0.45) / 0.4) * 0.5;
    const want = score > 0.62 ? 'high' : score > 0.33 ? 'mid' : 'low';
    const room = (p) => p.queueMax - p.queue.length - p.incoming.size;
    if (room(platformById[want]) > 0) return want;
    const other = platforms.filter((p) => room(p) > 0).sort((a, b) => room(b) - room(a))[0];
    return other ? other.level : want;
  }

  function coachNext() {
    coach.target = null;
    const lost = cats.filter((c) => c.state === 'lost' && !c.waitCoach);
    if (lost.length) {
      const cat = lost.reduce((a, b) => (a.pos.distanceTo(coach.pos) <= b.pos.distanceTo(coach.pos) ? a : b));
      coach.target = cat.index;
      cat.coachComing = true;
      go(coach, cat.node, () => coachApproach(cat), { speed: 1.4, purpose: 'coach', doing: `要去找${cat.name}` });
      return;
    }
    const pool = random() < 0.6 ? islands.filter((i) => i.kind === 'jump') : islands;
    go(coach, pickOne(pickOne(pool).ringNodes), () => {
      coach.state = 'idle';
      coach.timer = rand(2.5, 5);
      coach.doing = `在${islandName(nodes[coach.node].island)}看大家`;
    }, { speed: 1.0, purpose: 'patrol', doing: '在島上巡邏，找晃來晃去的貓' });
  }

  function coachApproach(cat) {
    if (cat.state !== 'lost') {
      coachNext();
      return;
    }
    cat.waitCoach = true;
    const dx = coach.pos.x - cat.pos.x;
    const dz = coach.pos.z - cat.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    const p = new THREE.Vector3(cat.pos.x + (d > 0.05 ? dx / d : 0) * 0.55, cat.pos.y, cat.pos.z + (d > 0.05 ? dz / d : 1) * 0.55);
    coach.state = 'walk';
    setPath(coach, [p], 0.9, () => {
      coach.state = 'talk';
      coach.timer = 1.9;
      coach.moving = false;
      coach.targetHeading = Math.atan2(cat.pos.x - coach.pos.x, cat.pos.z - coach.pos.z);
      coach.talkLevel = levelFor(cat);
      say(coach, `去${LEVELS[coach.talkLevel].short}跳臺跳！`, 2.1);
      markLost(cat, '！');
      cat.nodT = 0.7;
      coach.doing = `叫${cat.name}去${LEVELS[coach.talkLevel].name}跳`;
      if (hooks.sound) hooks.sound('whistle', nodes[cat.node].island);
    });
  }

  function updateCoach(dt) {
    if (coach.state === 'walk') {
      followPath(coach, dt);
      coach.pose = coach.moving ? 'uprightWalk' : 'upright';
      return;
    }
    if (coach.state === 'talk') {
      coach.pose = 'point';
      coach.timer -= dt;
      if (coach.timer > 0) return;
      const cat = coach.target !== null ? cats[coach.target] : null;
      if (cat && cat.state === 'lost') {
        const level = coach.talkLevel;
        clearLost(cat);
        emit(cat, { type: 'coach', level });
        coach.sent += 1;
        if (!goJump(cat, platformById[level], true)) decide(cat);
      }
      coach.target = null;
      coach.state = 'idle';
      coach.timer = rand(1, 2);
      return;
    }
    coach.pose = 'upright';
    coach.timer -= dt;
    if (coach.timer <= 0 || cats.some((c) => c.state === 'lost' && !c.coachComing)) coachNext();
  }

  // ---------- 表演區 ----------
  const clonePt = (p) => {
    const q = p.clone();
    q.hop = p.hop;
    return q;
  };

  function goPerform(cat, fast = false) {
    if (show.waiting !== null || !show.island || !isOpen('stage')) return false;
    show.waiting = cat.index;
    go(cat, show.waitNode, () => {
      cat.state = 'stageWait';
      cat.pose = cat.sitter ? 'sit' : 'stand';
      cat.targetHeading = -Math.PI / 2;
      cat.doing = '在表演區等著上臺';
    }, { speed: fast ? RUN : cat.speed, purpose: 'perform', doing: '要去表演區表演' });
    return true;
  }

  function audienceCats() {
    return cats.filter((c) => c.state === 'rest' && c.spot && c.spot.kind === 'audience');
  }

  function startPerform(cat) {
    cat.state = 'perform';
    cat.pose = 'stand';
    cat.targetHeading = 0;
    cat.trick = null;
    cat.tricks = [];
    cat.claps = 0;
    cat.leaving = false;
    cat.nextTrick = show.user ? 1.5 : 0.8;
    cat.leaveAt = clock.elapsedTime + (show.user ? 40 : rand(12, 18));
    cat.doing = '在表演區的舞臺上表演';
    audienceCats().forEach((c) => {
      c.doing = `在表演區看${cat.name}表演`;
    });
  }

  function startTrick(cat, name) {
    cat.trick = { name, t: 0, dur: name === 'bow' ? 1.3 : TRICKS[name].dur };
    cat.spinX = 0;
    cat.spinY = 0;
    cat.hop = 0;
    if (name === 'bow') return;
    const label = TRICKS[name].label;
    if (!cat.tricks.includes(label)) cat.tricks.push(label);
    if (!platformById[focusId]) say(cat, `${label}！`, 1.7, 'trick-tag');
    if (name === 'sing') say(cat, '♪ ♫ ♪', 2.6, 'notes');
    cat.doing = `在表演區表演${label}`;
    audienceCats().forEach((c) => {
      c.doing = `在表演區看${cat.name}${label}`;
    });
    if (hooks.sound) hooks.sound(name === 'flip' ? 'boing' : name, 'stage', cat.index);
  }

  function leaveStage(cat) {
    cat.leaving = false;
    cat.state = 'walk';
    cat.purpose = 'exitStage';
    cat.doing = '表演完，走下舞臺';
    setPath(cat, show.descend.map(clonePt), 0.75, () => {
      cat.node = show.exitNode;
      show.last = cat.index;
      if (show.performer === cat.index) show.performer = null;
      emit(cat, { type: 'perform', tricks: cat.tricks.slice(), claps: cat.claps });
      idle(cat, 1, 2.5, 'stand');
      cat.doing = '剛表演完，好開心';
    });
  }

  function stepPerform(cat, dt) {
    const tr = cat.trick;
    if (tr) {
      tr.t += dt;
      const k = Math.min(1, tr.t / tr.dur);
      if (tr.name === 'spin') {
        cat.pose = 'upright';
        cat.spinY = easeInOut(k) * TAU;
      } else if (tr.name === 'wave') cat.pose = 'wave';
      else if (tr.name === 'flip') {
        cat.pose = k < 0.85 ? 'air' : 'land';
        cat.hop = Math.sin(Math.PI * k) * 0.6;
        cat.spinX = easeInOut(k) * TAU;
      } else if (tr.name === 'sing') cat.pose = 'sing';
      else cat.pose = 'bow';
      if (tr.t < tr.dur) return;
      cat.trick = null;
      cat.spinX = 0;
      cat.spinY = 0;
      cat.hop = 0;
      cat.pose = 'stand';
      if (tr.name === 'flip') cat.squash = 0.8;
      if (tr.name !== 'bow' && random() < 0.55) cheerAudience(false);
      cat.nextTrick = show.user ? 7 : rand(1, 2);
      if (cat.leaving) leaveStage(cat);
      return;
    }
    cat.pose = 'stand';
    cat.targetHeading = 0;
    if (clock.elapsedTime >= cat.leaveAt && !cat.leaving) {
      cat.leaving = true;
      startTrick(cat, 'bow');
      return;
    }
    if (show.user && hooks.caroling?.()) {
      cat.pose = 'sing';
      return;
    }
    cat.nextTrick -= dt;
    if (cat.nextTrick <= 0) startTrick(cat, pickOne(TRICK_KEYS));
  }

  // 臺下的貓一起拍手；hearts 為 true 時每隻頭上飄愛心
  function cheerAudience(hearts) {
    const list = audienceCats();
    list.forEach((c) => {
      c.cheerT = rand(1.3, 2);
      if (hearts) say(c, '♥', 1.5, 'heart');
    });
    return list.length;
  }

  function stepShow(dt) {
    if (!show.island || !isOpen('stage')) return;
    if (show.performer === null && show.waiting !== null) {
      const cat = cats[show.waiting];
      if (cat.state === 'stageWait') {
        show.waiting = null;
        show.performer = cat.index;
        cat.state = 'walk';
        cat.purpose = 'climbStage';
        cat.doing = '正在走上表演區的舞臺';
        setPath(cat, show.climb.map(clonePt), 0.75, () => startPerform(cat));
      }
    }
    if (!show.user) return;
    show.summonTimer -= dt;
    if (show.summonTimer > 0) return;
    show.summonTimer = 1.5;
    const free = (c) => (c.state === 'idle' || c.state === 'rest') && c.model.root.visible && championSlot(c) === null
      && !(c.spot && (c.spot.kind === 'diary' || c.spot.kind === 'audience'));
    if (show.performer === null && show.waiting === null) {
      // 剛表演完的那隻先休息，換別隻上臺
      const target = nodes[show.waitNode].v;
      const cat = cats.filter((c) => free(c) && c.index !== show.last).sort((a, b) => a.pos.distanceTo(target) - b.pos.distanceTo(target))[0];
      if (cat) {
        freeUp(cat);
        goPerform(cat, true);
      }
    }
    let need = 4 - audienceCats().length - cats.filter((c) => c.state === 'walk' && c.purpose === 'audience').length;
    if (need <= 0) return;
    const list = cats.filter(free).sort((a, b) => a.pos.distanceTo(show.stand) - b.pos.distanceTo(show.stand));
    for (const cat of list) {
      if (need <= 0) break;
      freeUp(cat);
      if (goSpot(cat, 'audience', undefined, RUN)) need -= 1;
    }
  }

  // ---------- 跑步比賽：七隻貓各站一條跑道，到齊後倒數開跑，跑一圈回到起跑線 ----------
  // 平常隔一陣子自己比一場；桐桐在這座島上時，等她按「開始比賽」才開跑
  const LAP_SECONDS = 13;
  const isRunner = (cat) => race.runners.includes(cat.index);
  const runnerOf = (i) => (i === owner.index ? owner : cats[i]);
  const freeToRace = (c) => (c.state === 'idle' || c.state === 'rest') && c.model.root.visible && championSlot(c) === null
    && !(c.spot && ['diary', 'audience', 'study'].includes(c.spot.kind));

  // 島民少時，光等閒逛的貓不一定能湊滿七條跑道。只找能安全離開原位的貓。
  function needsRunners() {
    return race.user && race.phase === 'gather' && race.runners.length + (race.ownerIn ? 1 : 0) < TRACK.lanes;
  }

  function canJoinRace(cat) {
    if (cat.away || isRunner(cat) || championSlot(cat) !== null) return false;
    if (freeToRace(cat)) return true;
    return race.user && (cat.state === 'rest' || cat.state === 'queue' || cat.state === 'inside');
  }

  function sendToLane(cat, lane) {
    if (cat.state === 'queue') {
      const platform = platformById[cat.platform];
      platform.queue = platform.queue.filter((i) => i !== cat.index);
      cat.platform = null;
    }
    if (cat.state === 'inside') cat.model.root.visible = true;
    freeUp(cat);
    clearLost(cat);
    cat.byTong = false;
    cat.trick = null;
    cat.spinY = 0;
    cat.race = { lane, u: 0, v: 0, pace: 0, place: null, f: 1, ph: 0 };
    race.runners.push(cat.index);
    const start = trackPoint(laneRadius(lane), 0);
    const spot = W(race.island, TRACK.center.x + start.x - 0.24, TOP + 0.02, TRACK.center.z + start.z);
    go(cat, race.gateNode, () => {
      if (!isRunner(cat)) {
        idle(cat, 0.5, 2);
        return;
      }
      cat.state = 'walk';
      cat.purpose = 'raceLine';
      setPath(cat, [spot], 1.3, () => {
        if (!isRunner(cat)) {
          idle(cat, 0.5, 2);
          return;
        }
        cat.state = 'raceWait';
        cat.pose = 'stand';
        cat.moving = false;
        cat.targetHeading = Math.PI / 2;
        cat.doing = `站在第 ${lane + 1} 道準備比賽`;
      });
    }, { speed: RUN, purpose: 'race', doing: '跑去跑步田徑場比賽' });
  }

  // 空的跑道找貓補上。桐桐在看的時候找最近的，不然從近一點的貓裡隨機挑，每場才會不一樣
  function fillLanes() {
    const taken = new Set(race.runners.map((i) => cats[i].race.lane));
    if (race.ownerIn) taken.add(owner.race.lane);
    const open = [];
    for (let lane = 0; lane < TRACK.lanes; lane++) if (!taken.has(lane)) open.push(lane);
    if (!open.length) return;
    const gate = nodes[race.gateNode].v;
    const free = cats.filter(canJoinRace).sort((a, b) => a.pos.distanceTo(gate) - b.pos.distanceTo(gate));
    const pool = race.user ? free : free.slice(0, 20).sort(() => random() - 0.5);
    open.sort(() => random() - 0.5).forEach((lane, i) => {
      if (pool[i]) sendToLane(pool[i], lane);
    });
  }

  function raceBubble(text, seconds) {
    const el = document.createElement('div');
    el.className = 'trick-tag';
    el.textContent = text;
    const wrap = document.createElement('div');
    wrap.append(el);
    const bubble = new CSS2DObject(wrap);
    bubble.position.copy(W(race.island, TRACK.center.x + TRACK.startX, TOP + 1.7, TRACK.center.z + (TRACK.inner + trackOuter()) / 2));
    scene.add(bubble);
    transient.push({ object: bubble, until: clock.elapsedTime + seconds });
  }

  function startCountdown() {
    race.phase = 'countdown';
    race.t = 0;
    race.count = 3;
    race.runners.forEach((i) => {
      cats[i].pose = 'wiggle';
    });
    if (race.ownerIn) owner.pose = 'ready';
    raceBubble('3', 0.95);
    if (hooks.sound) hooks.sound('pop', 'track');
  }

  function startRun() {
    race.phase = 'running';
    race.t = 0;
    race.finished = 0;
    race.order = [];
    race.runners.forEach((i) => {
      const cat = cats[i];
      cat.state = 'race';
      cat.race.pace = (0.93 + 0.12 * cat.sporty + (cat.speed - 0.8) * 0.2 + rand(-0.035, 0.035)) / LAP_SECONDS;
      cat.race.f = rand(0.7, 1.4);
      cat.race.ph = rand(0, TAU);
      cat.doing = `正在第 ${cat.race.lane + 1} 道比賽`;
    });
    if (race.ownerIn) owner.state = 'race';
    raceBubble('開跑！', 1.1);
    if (hooks.sound) hooks.sound('whistle', 'track');
  }

  function stepRunner(cat, dt) {
    const r = cat.race;
    const boost = r.boost || 0;
    r.boost = damp(boost, 0, 2.2, dt);
    const target = r.place === null ? r.pace * (1 + 0.08 * Math.sin(race.t * r.f + r.ph)) * (1 + boost) : 0;
    r.v = damp(r.v, target, r.place === null ? 3 : 1.4, dt);
    r.u += r.v * dt;
    if (r.place === null && r.u >= 1) {
      race.finished += 1;
      r.place = race.finished;
      // 剛好跑完一圈的那一刻（這一格多跑出去的那一點扣回來），排行榜島要用
      r.time = Math.max(0.1, race.t - (r.u - 1) / Math.max(r.v, 1e-6));
      race.order.push(cat.index);
      say(cat, `第 ${r.place} 名`, 5.5, 'trick-tag');
      if (hooks.sound) hooks.sound(r.place === 1 ? 'record' : 'pop', 'track');
    }
    const p = trackPoint(laneRadius(r.lane), r.u);
    cat.pos.set(race.island.cx + TRACK.center.x + p.x, TOP + 0.02, race.island.cz + TRACK.center.z + p.z);
    cat.targetHeading = Math.atan2(p.dx, p.dz);
    cat.moving = true;
    cat.pose = 'run';
    if (r.place !== null && r.v < 0.004) {
      cat.state = 'raceDone';
      cat.moving = false;
      if (cat === owner) cat.pose = r.place === 1 ? 'cheer' : 'stand';
      else cat.pose = r.place === 1 ? 'proud' : r.place <= 3 ? 'sit' : 'stand';
      cat.doing = `在跑步田徑場跑了第 ${r.place} 名`;
    }
  }

  function ownerLeaveRace() {
    race.ownerIn = false;
    owner.race = null;
    owner.state = 'idle';
    owner.pose = 'stand';
    owner.node = race.gateNode;
  }

  function endRace() {
    race.runners.forEach((i) => {
      const cat = cats[i];
      emit(cat, { type: 'race', place: cat.race.place });
      cat.race = null;
      idle(cat, 0.5, 3, 'stand');
      cat.doing = '剛比完賽，在跑道上喘口氣';
    });
    if (race.ownerIn) {
      ownerLeaveRace();
      owner.islandId = 'track';
    }
    race.runners = [];
    race.phase = 'idle';
    race.t = 0;
    race.next = race.user ? 2.5 : rand(25, 50);
  }

  function raceStanding() {
    const entrants = race.ownerIn ? [...race.runners, owner.index] : race.runners.slice();
    return entrants.sort((a, b) => {
      const ra = runnerOf(a).race;
      const rb = runnerOf(b).race;
      return (ra.place ?? 99) - (rb.place ?? 99) || rb.u - ra.u;
    });
  }

  function stepRace(dt) {
    if (!race.island || !isOpen('track')) return;
    race.t += dt;
    race.top = race.phase === 'running' || race.phase === 'finish' ? raceStanding().slice(0, 3) : [];
    if (race.phase === 'idle') {
      race.next -= dt;
      if (race.next <= 0) {
        race.phase = 'gather';
        race.t = 0;
        race.order = [];
        race.fill = 0;
      }
    } else if (race.phase === 'gather') {
      race.fill -= dt;
      if (race.fill <= 0) {
        race.fill = race.user ? 0.35 : 1.5;
        fillLanes();
      }
      const here = race.runners.filter((i) => cats[i].state === 'raceWait');
      const ownerHere = race.ownerIn && owner.state === 'raceWait';
      const count = here.length + (ownerHere ? 1 : 0);
      // 等太久的貓就不等了（還在路上的走到就自己解散），至少三位才比；島主一定要等
      const full = count === TRACK.lanes;
      if (full || (race.t > 35 && count >= 3 && (!race.ownerIn || ownerHere))) {
        race.runners = here;
        race.phase = 'ready';
        race.t = 0;
      }
    } else if (race.phase === 'ready') {
      if (!race.user && race.t > 2) startCountdown();
    } else if (race.phase === 'countdown') {
      const left = 3 - Math.floor(race.t);
      if (left !== race.count) {
        race.count = left;
        if (left > 0) {
          raceBubble(String(left), 0.95);
          if (hooks.sound) hooks.sound('pop', 'track');
        } else {
          startRun();
        }
      }
    } else if (race.phase === 'running') {
      if (race.runners.every((i) => cats[i].state === 'raceDone') && (!race.ownerIn || owner.state === 'raceDone')) {
        race.phase = 'finish';
        race.t = 0;
        if (hooks.raceEnd) hooks.raceEnd(race.order.slice(), race.order.map((i) => runnerOf(i).race.time));
      }
    } else if (race.phase === 'finish' && race.t > 5) {
      endRace();
    }
    // 桐桐來看的時候，草場上至少有兩隻貓在跑
    if (!race.user || race.phase === 'gather' || race.phase === 'idle') return;
    race.summon -= dt;
    if (race.summon > 0) return;
    race.summon = 4;
    if (cats.filter((c) => c.purpose === 'field' && c.state === 'walk').length >= 2) return;
    const center = W(race.island, TRACK.center.x, TOP, TRACK.center.z);
    const cat = cats.filter((c) => freeToRace(c) && !isRunner(c)).sort((a, b) => a.pos.distanceTo(center) - b.pos.distanceTo(center))[0];
    if (cat) {
      freeUp(cat);
      goField(cat, true);
    }
  }

  // 去草場奔跑：走到島邊的步道，在草地上繞著跑一段，再回到步道
  function goField(cat, fast = false) {
    if (!race.island || !isOpen('track')) return false;
    const ring = pickOne(race.island.ringNodes);
    go(cat, ring, () => runOnField(cat, ring), { speed: fast ? RUN : cat.speed, purpose: 'field', doing: '要去跑步田徑場的草場奔跑' });
    return true;
  }

  function runOnField(cat, ring) {
    const island = race.island;
    const node = nodes[ring];
    const { center } = TRACK;
    const loop = race.fieldLoop;
    let i = Math.round((Math.atan2(node.z - center.z, node.x - center.x) / TAU) * loop.length);
    const dir = random() < 0.5 ? 1 : -1;
    const pts = [];
    const steps = 6 + Math.floor(random() * 7);
    // 連同跑回步道的路段一起檢查，避免貓咪在兩個落點之間穿過樹幹或切進跑道。
    const clearRun = (ax, az, bx, bz) => [0.25, 0.5, 0.75].every((k) =>
      !insideTrack(ax + (bx - ax) * k - center.x, az + (bz - az) * k - center.z, trackOuter() + 0.15))
      && segmentClear(island, ax, az, bx, bz, 0.15);
    let end = ring;
    let px = node.x;
    let pz = node.z;
    for (let s = 0; s < steps; s++) {
      i = (i + dir * (2 + Math.floor(random() * 3)) + loop.length * 20) % loop.length;
      const f = loop[i];
      if (f.rOut <= f.rIn) continue;
      const r = rand(f.rIn, f.rOut);
      const x = center.x + f.dx * r;
      const z = center.z + f.dz * r;
      if (blocked(island, x, z, 0.2) || !clearRun(px, pz, x, z)) continue;
      const exit = nearestRing(island, x, z);
      if (!clearRun(x, z, nodes[exit].x, nodes[exit].z)) continue;
      end = exit;
      pts.push(W(island, x, TOP + 0.005, z));
      px = x;
      pz = z;
    }
    if (pts.length) pts.push(nodes[end].v.clone());
    // 草場太窄或被樹叢擋住時，沿著環島步道繼續跑，免得在原地停下。
    const path = island.ringNodes;
    while (pts.length < Math.ceil(steps / 2)) {
      end = path[(path.indexOf(end) + dir + path.length) % path.length];
      pts.push(nodes[end].v.clone());
    }
    cat.state = 'walk';
    cat.purpose = 'field';
    cat.doing = '在跑步田徑場的草場奔跑';
    setPath(cat, pts, RUN * 1.15, () => {
      cat.node = end;
      emit(cat, { type: 'field' });
      idle(cat, 1, 4, 'stand');
      cat.doing = '跑完了，在草場上喘口氣';
    });
  }

  // ---------- 島主：換樣子 ----------
  const OWNER_CAT_POSE = { eat: 'point', drink: 'point', stand: 'upright', walk: 'uprightWalk', run: 'run', sit: 'sit', cheer: 'cheer', wave: 'wave', pet: 'point', crouch: 'crouch', jump: 'air', sing: 'sing', ready: 'wiggle' };

  function setOwnerLook(kind) {
    if (owner.kind === kind) return;
    const old = owner.model;
    if (old) {
      dropFood();
      old.root.remove(owner.tag);
      scene.remove(old.root);
      const list = old.pickables || old.meshes;
      for (let i = pickables.length - 1; i >= 0; i--) if (list.includes(pickables[i])) pickables.splice(i, 1);
      // 貓的身體和材質共用，只有腳下的影子平面是這次換裝單獨建立的。
      if (old.isCat) old.shadow.geometry.dispose();
      else disposeModel(old);
    }
    owner.food = null;
    owner.eating = false;
    owner.kind = kind;
    owner.model = null;models?.owner(null);
    if (!kind) return;
    let model;
    if (kind === 'cat') {
      model = buildCatModel({ index: owner.index, name: '島主', coat: { label: '島主', body: '#F2A35A', stripe: '#DD7F33', muzzle: '#FFE6C9' }, size: 1.18, chubby: 1, speed: 1.2 });
      model.crown.visible = true;decorateRole(model,'owner');
      model.isCat = true;
      owner.bubbleY = 1.2;
      owner.tag.position.set(0, 1.02, 0);
    } else {
      model = buildHuman(kind);
      owner.bubbleY = model.height + 0.62;
      owner.tag.position.set(0, model.height / model.root.scale.x + 0.16, 0);
    }
    (model.pickables || model.meshes).forEach((mesh) => {
      mesh.userData.pick = { type: 'owner' };
      pickables.push(mesh);
    });
    // 正在睡覺的時候換樣子：人還在屋子裡
    model.root.visible = !owner.asleep;
    model.root.add(owner.tag);
    scene.add(model.root);
    owner.model = model;models?.owner(owner);
    if (!owner.placed) {
      owner.placed = true;
      owner.node = ownerHome.doorNode;
      owner.pos.copy(nodes[owner.node].v);
      owner.islandId = 'park1';
      owner.heading = 0;
      owner.targetHeading = 0;
    }
  }

  function setOwnerName(name) {
    owner.name = name;
    owner.tagName.textContent = `島主 ${name}`;
  }

  // ---------- 島主：走路 ----------
  const OWNER_WALK = 1.8;
  const OWNER_RUN = 3.4;
  const ownerBusy = () => !owner.model || !!owner.asleep || owner.state === 'air' || owner.state === 'charge' || (!!race.ownerIn && race.phase !== 'finish');

  // 放下手上的事：從椅子起來、下舞臺、離開軟墊
  function ownerStop() {
    if (race.ownerIn && race.phase === 'finish') ownerLeaveRace();
    if (owner.sitSpot) owner.sitSpot.ownerHere = false;
    owner.sitSpot = null;
    owner.cushion = null;
    owner.onStage = false;
    owner.trick = null;
    owner.spinX = 0;
    owner.spinY = 0;
    owner.hop = 0;
    owner.poseT = 0;
  }

  function ownerArrived(then) {
    owner.state = 'idle';
    owner.moving = false;
    owner.pose = 'stand';
    if (then) then();
  }

  function ownerGo(node, speed, then) {
    go(owner, node, () => ownerArrived(then), { speed, purpose: 'owner' });
  }

  function ownerPath(pts, speed, then) {
    owner.state = 'walk';
    setPath(owner, pts, speed, () => ownerArrived(then));
  }

  // 走到島上的某一點：同一座島而且中間沒擋到就直接走，不然沿著路走
  function ownerWalkTo(point, islandId, then) {
    const island = islandById[islandId];
    if (!island || ownerBusy()) return false;
    const lx = point.x - island.cx;
    const lz = point.z - island.cz;
    if (!insidePoly(island.local, lx, lz)) return false;
    ownerStop();
    const ring = nearestRing(island, lx, lz);
    const open = edgeDist(island.local, lx, lz) > 0.25 && !blocked(island, lx, lz, 0.15) && !fenced(island, lx, lz);
    const dest = open ? W(island, lx, TOP + 0.005, lz) : null;
    const done = () => {
      owner.islandId = island.id;
      if (then) then();
    };
    const fromX = owner.pos.x - island.cx;
    const fromZ = owner.pos.z - island.cz;
    const onGround = Math.abs(owner.pos.y - (TOP + 0.005)) < 0.05;
    if (dest && owner.islandId === island.id && onGround
        && segmentClear(island, fromX, fromZ, lx, lz, 0.12)
        && lineWalkable(owner.pos.x, owner.pos.z, point.x, point.z)) {
      owner.node = ring;
      ownerPath([dest], OWNER_WALK, done);
      return true;
    }
    const speed = owner.pos.distanceTo(nodes[ring].v) > 7 ? OWNER_RUN : OWNER_WALK;
    ownerGo(ring, speed, () => {
      owner.islandId = island.id;
      if (dest) ownerPath([dest], OWNER_WALK, done);
      else done();
    });
    return true;
  }

  // 每座島島主落腳的地方
  function ownerEntry(island) {
    if (island.kind === 'owner') return ownerHome.doorNode;
    if (island.kind === 'jump') return platformById[island.id].exitNode;
    if (island.kind === 'stage') return show.waitNode;
    if (island.kind === 'track') return race.gateNode;
    if (island.kind === 'shop') return shop.frontNode;
    if (island.kind === 'adopt') return adopt.frontNode;
    return island.ringNodes.slice().sort((a, b) => nodes[b].z - nodes[a].z)[0];
  }

  // 按導覽列去別的島：近的跑過去，遠的「咻」一下就到
  function ownerGoIsland(id) {
    const island = islandById[id];
    if (!island || ownerBusy() || owner.islandId === id) return false;
    ownerStop();
    const entry = ownerEntry(island);
    owner.islandId = id;
    // 到了就轉過來面向鏡頭，看得到島主的臉
    const faceFront = () => { owner.targetHeading = 0; };
    if (owner.pos.distanceTo(nodes[entry].v) < 9) {
      ownerGo(entry, OWNER_RUN, faceFront);
      return true;
    }
    owner.path = null;
    owner.onArrive = null;
    owner.pos.copy(nodes[entry].v);
    owner.node = entry;
    ownerArrived(faceFront);
    say(owner, '咻！', 1, 'trick-tag');
    return true;
  }

  // ---------- 島主：跟貓聊天。閒著的貓會停下來看著島主 ----------
  function holdCat(cat) {
    if (!['idle', 'rest', 'walk'].includes(cat.state)) return false;
    cat.held = { state: cat.state, pose: cat.pose };
    if (cat.pose === 'sleep') clearSleep(cat);
    cat.state = 'chat';
    cat.moving = false;
    cat.pose = cat.spot ? 'sit' : 'stand';
    return true;
  }

  function chatEnd() {
    const index = owner.chatting;
    owner.chatting = null;
    if (index === null) return;
    const cat = cats[index];
    if (cat.state !== 'chat' || !cat.held) return;
    cat.state = cat.held.state;
    cat.pose = cat.held.pose;
    if (cat.pose === 'sleep') showSleep(cat);
    cat.held = null;
  }

  function faceEachOther(cat) {
    owner.targetHeading = Math.atan2(cat.pos.x - owner.pos.x, cat.pos.z - owner.pos.z);
    if (!cat.spot && cat.state === 'chat') cat.targetHeading = Math.atan2(owner.pos.x - cat.pos.x, owner.pos.z - cat.pos.z);
  }
  function chatStart(index) {
    const cat = cats[index];
    if (!cat) return { busy: true };
    chatEnd();
    const held = holdCat(cat);
    owner.chatting = index;
    if (held && owner.model && !ownerBusy()) {
      const dx = owner.pos.x - cat.pos.x;
      const dz = owner.pos.z - cat.pos.z;
      const d = Math.hypot(dx, dz);
      // 已經在旁邊就不用走
      if (d > 1.05) {
        const islandId = nodes[cat.node] ? nodes[cat.node].island : null;
        const point = new THREE.Vector3(cat.pos.x + (dx / (d || 1)) * 0.72, TOP, cat.pos.z + (dz / (d || 1)) * 0.72);
        if (islandId) ownerWalkTo(point, islandId, () => faceEachOther(cat));
      } else {
        // 走到一半遇到這隻貓就停下來，不然聊到一半島主會走掉
        if (owner.path) {
          owner.path = null;
          owner.onArrive = null;
          if (nodes[cat.node]) owner.islandId = nodes[cat.node].island;
          ownerArrived();
        }
        faceEachOther(cat);
      }
      // 坐在長椅、窩在紙箱裡的貓不轉身，站著的才轉過來
      if (!cat.spot) cat.targetHeading = Math.atan2(dx, dz);
    }
    return { busy: !held };
  }

  function chatPet() {
    const index = owner.chatting;
    if (index === null) return;
    say(cats[index], '♥', 1.5, 'heart');
    meow(index);
    cats[index].greet = 1.5;
    if (owner.model && owner.state === 'idle') {
      owner.pose = 'pet';
      owner.poseT = 1.1;
    }
  }

  // ---------- 島主：回家睡覺。人進屋子裡，屋頂上冒 z Z；睡覺的時候不能走路、不能玩 ----------
  function ownerSleep(on) {
    if (on === !!owner.asleep) return true;
    if (on) {
      if (owner.state === 'air' || owner.state === 'charge' || (race.ownerIn && race.phase !== 'finish')) return false;
      chatEnd();
      ownerStop();
      owner.path = null;
      owner.onArrive = null;
      owner.state = 'idle';
      owner.moving = false;
      owner.pose = 'stand';
      owner.node = ownerHome.doorNode;
      owner.pos.copy(nodes[owner.node].v);
      owner.islandId = 'park1';
      owner.heading = 0;
      owner.targetHeading = 0;
      owner.asleep = true;
      if (owner.model) owner.model.root.visible = false;
      if (!ownerHome.zzz) {
        const el = document.createElement('div');
        el.className = 'zzz zzz--home';
        el.textContent = 'z Z';
        const wrap = document.createElement('div');
        wrap.setAttribute('aria-hidden', 'true');
        wrap.append(el);
        ownerHome.zzz = new CSS2DObject(wrap);
        ownerHome.zzz.position.set(1.45, TOP + 2.1, -0.7);
      }
      ownerHome.island.group.add(ownerHome.zzz);
      return true;
    }
    owner.asleep = false;
    if (ownerHome.zzz) ownerHome.zzz.removeFromParent();
    if (owner.model) {
      owner.model.root.visible = true;
      owner.pose = 'cheer';
      owner.poseT = 1.2;
      say(owner, '睡飽了！', 1.6, 'trick-tag');
    }
    return true;
  }

  // ---------- 島主：在貓貓商店買了東西，當場吃掉、喝掉 ----------
  function dropFood() {
    if (!owner.food) return;
    owner.food.removeFromParent();
    owner.food.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    owner.food = null;
  }
  // 回傳 true 表示島主有做動作（沒選樣子、在睡覺、正在比賽或跳的時候不做）
  function ownerEat(kind) {
    if (ownerBusy()) return false;
    // 人不在商店（例如在家看島）：先過來，到了再吃
    if (owner.islandId !== 'shop' && owner.state !== 'walk') ownerGoIsland('shop');
    if (owner.state !== 'idle') {
      owner.wantFood = kind;
      return true;
    }
    owner.wantFood = null;
    dropFood();
    const drinking = kind !== 'fruit';
    owner.trick = null;
    owner.pose = drinking ? 'drink' : 'eat';
    owner.poseT = 2.6;
    owner.eating = true;
    // 轉過來面向鏡頭，看得到在吃
    if (!owner.sitSpot) owner.targetHeading = 0;
    const food = makeFood(kind);
    if (owner.model.isCat) {
      // 貓的樣子：東西飄在嘴巴前面
      food.position.set(0, 0.62, 0.3);
      owner.model.root.add(food);
    } else {
      // 人的樣子：拿在右手上
      food.position.set(0, -0.3, 0.05);
      food.rotation.x = Math.PI;
      owner.model.arms[1].add(food);
    }
    owner.food = food;
    say(owner, drinking ? '咕嚕咕嚕！' : '啊姆啊姆！', 2.2, 'trick-tag');
    return true;
  }

  // ---------- 島主：坐下來 ----------
  const SIT_KINDS = ['rest', 'watch', 'audience'];
  const seatsOn = (id) => spots.filter((s) => s.island === id && SIT_KINDS.includes(s.kind) && s.occupant === null && !s.ownerHere);

  function ownerSit(id) {
    if (ownerBusy()) return false;
    const list = seatsOn(id).sort((a, b) => a.pos.distanceTo(owner.pos) - b.pos.distanceTo(owner.pos));
    if (!list.length) return false;
    ownerStop();
    const seat = list[0];
    seat.ownerHere = true;
    owner.sitSpot = seat;
    ownerGo(seat.node, OWNER_WALK, () => {
      owner.islandId = id;
      owner.state = 'walk';
      hopInto(owner, seat, () => {
        owner.state = 'idle';
        owner.pose = 'sit';
        owner.spot = null;
        owner.targetHeading = seat.face;
      });
    });
    return true;
  }

  // ---------- 島主：上表演區舞臺，按動作時跟著一起做 ----------
  function ownerStage(on) {
    if (!show.island || ownerBusy()) return false;
    ownerStop();
    if (!on) {
      ownerGo(show.waitNode, OWNER_WALK);
      return true;
    }
    owner.islandId = 'stage';
    ownerGo(show.waitNode, OWNER_RUN, () => {
      ownerPath([clonePt(show.ownerSpot)], 1.1, () => {
        owner.onStage = true;
        owner.targetHeading = 0;
      });
    });
    return true;
  }

  function ownerTrick(name) {
    if (!owner.model || !owner.onStage || owner.state !== 'idle' || !TRICKS[name]) return false;
    owner.trick = { name, t: 0, dur: TRICKS[name].dur };
    if (name === 'sing') say(owner, '♪ ♫ ♪', 2.6, 'notes');
    return true;
  }

  function stepOwnerTrick(dt) {
    const tr = owner.trick;
    tr.t += dt;
    const k = Math.min(1, tr.t / tr.dur);
    if (tr.name === 'spin') {
      owner.pose = 'stand';
      owner.spinY = easeInOut(k) * TAU;
    } else if (tr.name === 'wave') {
      owner.pose = 'wave';
    } else if (tr.name === 'flip') {
      owner.pose = k < 0.85 ? 'jump' : 'stand';
      owner.hop = Math.sin(Math.PI * k) * 0.6;
      owner.spinX = easeInOut(k) * TAU;
    } else {
      owner.pose = 'sing';
    }
    if (tr.t < tr.dur) return;
    owner.trick = null;
    owner.spinX = 0;
    owner.spinY = 0;
    owner.hop = 0;
    owner.pose = 'stand';
  }

  function ownerCheer() {
    if (!owner.model || owner.state !== 'idle' || owner.trick) return;
    owner.pose = 'cheer';
    owner.poseT = 1.4;
  }

  // ---------- 島主：站上跳臺的軟墊自己跳，能量條和貓一樣 ----------
  function ownerCushion(on, id) {
    const p = platformById[id];
    if (!p || ownerBusy()) return false;
    ownerStop();
    if (!on) {
      ownerGo(p.exitNode, OWNER_WALK);
      return true;
    }
    owner.islandId = id;
    ownerGo(p.exitNode, OWNER_RUN, () => {
      const top = p.landTop.clone();
      top.hop = true;
      ownerPath([top], 1.1, () => {
        owner.cushion = p;
        owner.state = 'cushion';
        owner.targetHeading = -Math.PI / 2;
      });
    });
    return true;
  }

  function ownerJumpView() {
    const p = owner.cushion;
    return {
      ready: !!p && owner.state === 'cushion',
      charging: !!p && owner.state === 'charge',
      meter: p && owner.state === 'charge' ? meterAt(p.level, owner.charge) : 0,
    };
  }

  function ownerJumpPress() {
    if (!owner.cushion || owner.state !== 'cushion') return false;
    owner.state = 'charge';
    owner.charge = 0;
    owner.pose = 'crouch';
    return true;
  }

  function ownerJumpRelease() {
    const p = owner.cushion;
    if (!p || owner.state !== 'charge') return null;
    const power = meterAt(p.level, owner.charge);
    const peak = peakHeight(p.level, power, 1, random());
    const vy = Math.sqrt(2 * GRAVITY * Math.max(0.2, peak - p.cushionTop));
    owner.jump = { t: 0, T: (2 * vy) / GRAVITY, vy, y: p.landTop.y, cm: toCm(peak), perfect: power >= PERFECT, peaked: false };
    owner.state = 'air';
    owner.pose = 'jump';
    p.squash = 1;
    if (hooks.sound) hooks.sound('boing', p.id);
    return { power };
  }

  function stepOwnerAir(dt) {
    const j = owner.jump;
    const p = owner.cushion;
    j.t += dt;
    owner.pos.y = j.y + j.vy * j.t - (GRAVITY * j.t * j.t) / 2;
    owner.spinX = j.perfect ? easeInOut(Math.min(1, j.t / j.T)) * TAU : 0;
    if (!j.peaked && j.t >= j.T / 2) {
      j.peaked = true;
      say(owner, `${j.cm} 公分${j.perfect ? '，完美跳！' : ''}`, 1.8, 'trick-tag');
    }
    if (j.t < j.T) return;
    owner.pos.y = j.y;
    owner.spinX = 0;
    owner.state = 'cushion';
    owner.pose = 'stand';
    p.squash = 1;
    if (hooks.sound) hooks.sound('land', p.id);
    if (hooks.ownerJump) hooks.ownerJump({ level: p.level, cm: j.cm, perfect: j.perfect });
    owner.jump = null;
  }

  // ---------- 島主：下場跑步。最外面那條跑道讓給島主；開跑後連按加速 ----------
  function raceJoin() {
    if (!owner.model || race.ownerIn || owner.state === 'air' || owner.state === 'charge' || !['gather', 'ready'].includes(race.phase)) return false;
    ownerStop();
    const lane = TRACK.lanes - 1;
    const taken = race.runners.find((i) => cats[i].race.lane === lane);
    if (taken !== undefined) {
      const cat = cats[taken];
      race.runners = race.runners.filter((i) => i !== taken);
      if (cat.state === 'raceWait') {
        cat.race = null;
        idle(cat, 0.5, 2, 'stand');
      }
    }
    race.ownerIn = true;
    owner.race = { lane, u: 0, v: 0, pace: 0.97 / LAP_SECONDS, place: null, f: 0.9, ph: 1, boost: 0 };
    race.phase = 'gather';
    race.t = 0;
    race.fill = 0;
    owner.islandId = 'track';
    const start = trackPoint(laneRadius(lane), 0);
    const spot = W(race.island, TRACK.center.x + start.x - 0.24, TOP + 0.02, TRACK.center.z + start.z);
    ownerGo(race.gateNode, OWNER_RUN, () => {
      ownerPath([spot], OWNER_WALK, () => {
        owner.state = 'raceWait';
        owner.pose = 'ready';
        owner.targetHeading = Math.PI / 2;
      });
    });
    return true;
  }

  function raceBoost() {
    if (owner.state !== 'race' || !owner.race || owner.race.place !== null) return false;
    owner.race.boost = Math.min(0.55, (owner.race.boost || 0) + 0.13);
    return true;
  }

  // ---------- 島主：搖桿走路 ----------
  // 搖桿往上是往鏡頭看過去的方向走；只能走在島上和橋上，碰到東西或走到海邊就停，斜著撞到會沿著邊滑過去
  const stick = { x: 0, y: 0 };
  const STICK_DEAD = 0.15;
  const GROUND_Y = TOP + 0.005;
  function ownerStick(x, y) {
    stick.x = Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0;
    stick.y = Number.isFinite(y) ? Math.max(-1, Math.min(1, y)) : 0;
  }
  function islandAt(x, z) {
    return islands.find((island) => insidePoly(island.local, x - island.cx, z - island.cz)) || null;
  }
  const onBridge = (x, z, pad) => bridgeSegs.some(([ax, az, bx, bz]) => segDist(x, z, ax, az, bx, bz) < pad);
  // strict：離海邊和東西留一點距離；站的地方本來就太靠近（例如剛從門口出來），就先放寬讓島主走得出來
  function walkable(x, z, strict = true) {
    const island = islandAt(x, z);
    if (island) {
      if (fenced(island, x - island.cx, z - island.cz)) return false;
      if (!strict) return true;
      const lx = x - island.cx;
      const lz = z - island.cz;
      if (edgeDist(island.local, lx, lz) > 0.22 && !blocked(island, lx, lz, 0.12)) return true;
    }
    return onBridge(x, z, strict ? 0.3 : 0.4);
  }
  function lineWalkable(ax, az, bx, bz) {
    const steps = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.15));
    for (let i = 1; i < steps; i++) {
      const k = i / steps;
      if (!walkable(ax + (bx - ax) * k, az + (bz - az) * k, false)) return false;
    }
    return true;
  }
  // 停下來的時候找一個走得到的路網節點，之後點地上或換島才找得到路
  function settleOwnerNode() {
    const here = islandAt(owner.pos.x, owner.pos.z);
    if (here) owner.islandId = here.id;
    const near = nodes.map((n, i) => [i, Math.hypot(n.v.x - owner.pos.x, n.v.z - owner.pos.z)]).sort((a, b) => a[1] - b[1]).slice(0, 12);
    const reach = near.find(([i]) => lineWalkable(owner.pos.x, owner.pos.z, nodes[i].v.x, nodes[i].v.z));
    owner.node = (reach || near[0])[0];
  }
  function stepStick(dt) {
    const onGround = Math.abs(owner.pos.y - GROUND_Y) < 0.05;
    if (owner.state !== 'stick') {
      // 正在從椅子、舞臺或軟墊跳下來，等落地
      if (owner.state === 'walk' && !onGround) return;
      ownerStop();
      owner.path = null;
      owner.onArrive = null;
      if (!onGround) {
        ownerGo(owner.node, OWNER_WALK);
        return;
      }
      owner.state = 'stick';
    }
    const fx = controls.target.x - camera.position.x;
    const fz = controls.target.z - camera.position.z;
    const fl = Math.hypot(fx, fz) || 1;
    const ux = fx / fl;
    const uz = fz / fl;
    // 往前是鏡頭看過去的方向、往右是畫面的右邊；搖桿往上的 y 是負的
    const mx = ux * -stick.y - uz * stick.x;
    const mz = uz * -stick.y + ux * stick.x;
    const ml = Math.hypot(mx, mz) || 1;
    const mag = Math.min(1, Math.hypot(stick.x, stick.y));
    const speed = mag > 0.85 ? OWNER_RUN : OWNER_WALK * Math.max(0.45, mag / 0.85);
    const dx = (mx / ml) * speed * dt;
    const dz = (mz / ml) * speed * dt;
    owner.targetHeading = Math.atan2(mx, mz);
    const px = owner.pos.x;
    const pz = owner.pos.z;
    const strict = walkable(px, pz);
    let moved = false;
    for (const [sx, sz] of [[dx, dz], [dx, 0], [0, dz]]) {
      if (Math.hypot(sx, sz) < 1e-6 || !walkable(px + sx, pz + sz, strict)) continue;
      owner.pos.x = px + sx;
      owner.pos.z = pz + sz;
      moved = true;
      break;
    }
    owner.pos.y = GROUND_Y;
    owner.hop = 0;
    owner.moving = moved;
    owner.pathSpeed = speed;
    owner.pose = moved ? (speed > 2.2 ? 'run' : 'walk') : 'stand';
    if (moved) {
      const here = islandAt(owner.pos.x, owner.pos.z);
      if (here) owner.islandId = here.id;
    }
  }
  function stopStick() {
    owner.state = 'idle';
    owner.moving = false;
    owner.pose = 'stand';
    settleOwnerNode();
  }

  // ---------- 島主：每一幀 ----------
  function updateOwner(dt, t) {
    const m = owner.model;
    if (!m) return;
    const pushing = Math.hypot(stick.x, stick.y) > STICK_DEAD;
    if (pushing && !ownerBusy()) stepStick(dt);
    else if (owner.state === 'stick') stopStick();
    if (owner.state === 'walk') {
      followPath(owner, dt);
      if (owner.state === 'walk') owner.pose = owner.moving ? (owner.pathSpeed > 2.2 ? 'run' : 'walk') : 'stand';
    } else if (owner.state === 'race') {
      stepRunner(owner, dt);
    } else if (owner.state === 'charge') {
      owner.charge += dt;
      owner.pose = 'crouch';
    } else if (owner.state === 'air') {
      stepOwnerAir(dt);
    }
    if (owner.trick) stepOwnerTrick(dt);
    if (owner.poseT > 0) {
      owner.poseT -= dt;
      if (owner.poseT <= 0 && owner.state === 'idle' && !owner.trick) owner.pose = owner.sitSpot ? 'sit' : 'stand';
    }
    // 買的時候還在走路：到了站好再吃
    if (owner.wantFood && owner.state === 'idle') {
      if (owner.islandId === 'shop') ownerEat(owner.wantFood);
      else owner.wantFood = null;
    }
    // 吃完了、或吃到一半走開：手上的東西收掉
    if (owner.eating && owner.pose !== 'eat' && owner.pose !== 'drink') {
      owner.eating = false;
      dropFood();
      if (owner.state === 'idle') say(owner, '♥', 1.2, 'heart');
    }
    // 聊天的時候貓和島主看著對方
    if (owner.chatting !== null) {
      const cat = cats[owner.chatting];
      if (cat.state === 'chat') cat.targetHeading = Math.atan2(owner.pos.x - cat.pos.x, owner.pos.z - cat.pos.z);
      if (owner.state === 'idle' && !owner.sitSpot) owner.targetHeading = Math.atan2(cat.pos.x - owner.pos.x, cat.pos.z - owner.pos.z);
    }
    if (m.isCat) {
      const pose = owner.pose;
      owner.pose = OWNER_CAT_POSE[pose] || 'upright';
      applyPose(owner, dt, t);
      owner.pose = pose;
    } else {
      animateHuman(m, owner.pose, owner.moving, dt, t);
      m.shadow.visible = owner.hop < 0.025 && owner.state !== 'air';
      owner.heading = dampAngle(owner.heading, owner.targetHeading, 10, dt);
      m.root.position.set(owner.pos.x, owner.pos.y + owner.hop, owner.pos.z);
      m.root.rotation.y = owner.heading + owner.spinY;
      m.spin.rotation.x = owner.spinX;
    }
  }

  // ---------- 學習數學島：桐桐在改作業時，課桌前至少坐 4 隻貓；老師輪流看黑板、看大家 ----------
  let studyTimer = 0;
  function stepLearn(dt) {
    if (focusId !== 'learn' || !learn.island) return;
    studyTimer -= dt;
    if (studyTimer > 0) return;
    studyTimer = 2;
    const studying = cats.filter((c) => (c.state === 'rest' && c.spot && c.spot.kind === 'study') || (c.state === 'walk' && c.purpose === 'study')).length;
    if (studying >= 4) return;
    const target = learn.teacherPos;
    const free = cats.filter((c) => (c.state === 'idle' || c.state === 'rest') && c.model.root.visible && championSlot(c) === null && inClass(c)
      && !(c.spot && (c.spot.kind === 'diary' || c.spot.kind === 'study')))
      .sort((a, b) => a.pos.distanceTo(target) - b.pos.distanceTo(target));
    if (free[0]) {
      freeUp(free[0]);
      goSpot(free[0], 'study', undefined, RUN);
    }
  }

  function updateTeacher(dt) {
    if (!learn.island) return;
    teacher.moving = false;
    if (teacher.sayT > 0) {
      teacher.sayT -= dt;
      teacher.pose = 'point';
      teacher.targetHeading = learn.faceClass;
      return;
    }
    teacher.timer -= dt;
    if (teacher.mode === 'board') {
      teacher.pose = 'point';
      teacher.targetHeading = learn.faceBoard;
      teacher.doing = '指著黑板上課';
      if (teacher.timer <= 0) {
        teacher.mode = 'class';
        teacher.timer = rand(5, 9);
      }
    } else {
      teacher.pose = 'upright';
      teacher.targetHeading = learn.faceClass;
      teacher.doing = '看大家寫數學作業';
      if (teacher.timer <= 0) {
        teacher.mode = 'board';
        teacher.timer = 2;
      }
    }
  }

  // 老師轉向前面說一句話（桐桐改錯作業時提醒、改對時稱讚）
  function teacherSay(text, seconds = 2.6) {
    if (!learn.island) return;
    say(teacher, text, seconds);
    teacher.sayT = seconds;
    teacher.nodT = 0.7;
  }

  // ---------- 日記區：桐桐在看日記區時，至少要有貓在書桌前寫 ----------
  let diaryTimer = 0;
  let lastDiaryAt = -30;
  function stepDiary(dt) {
    if (focusId !== 'diary') return;
    diaryTimer -= dt;
    if (diaryTimer > 0) return;
    diaryTimer = 2;
    const writing = cats.filter((c) => (c.state === 'rest' && c.spot && c.spot.kind === 'diary') || (c.state === 'walk' && c.purpose === 'diary')).length;
    if (writing >= 2) return;
    const free = cats.filter((c) => (c.state === 'idle' || c.state === 'rest') && c.model.root.visible && championSlot(c) === null && !(c.spot && c.spot.kind === 'diary'))
      .sort((a, b) => b.news - a.news);
    if (free[0]) {
      freeUp(free[0]);
      goSpot(free[0], 'diary', undefined, RUN);
    }
  }

  function wander(cat) {
    const here = nodes[cat.node].island;
    let island = islandById[here];
    const open = openIslands();
    if (random() < 0.35 || !isOpen(here)) island = open.length ? pickOne(open) : island;
    const target = pickOne(island.ringNodes);
    go(cat, target, () => {
      const p = nodes[target].v.clone();
      p.x += (random() - 0.5) * 0.36;
      p.z += (random() - 0.5) * 0.36;
      setPath(cat, [p], cat.speed, () => {
        idle(cat, 2, 6);
        cat.doing = `在${islandName(island.id)}散步`;
      });
    }, { purpose: 'wander', doing: island.id === here ? `在${islandName(here)}散步` : `要去${islandName(island.id)}逛逛` });
  }

  function goJump(cat, prefer = null, fast = false) {
    const options = platforms.filter((p) => isOpen(p.id) && p.queue.length + p.incoming.size < p.queueMax);
    if (!options.length) return false;
    let p = prefer && options.includes(prefer) ? prefer : null;
    if (!p) {
      const user = options.find((o) => o.user);
      if (user && random() < 0.6) {
        p = user;
      } else {
        const weight = (o) => (o.level === 'high' ? 0.6 + cat.sporty : o.level === 'mid' ? 1 : 1.3 - cat.sporty * 0.6) / (1 + o.queue.length + o.incoming.size);
        let r = random() * options.reduce((sum, o) => sum + weight(o), 0);
        p = options.find((o) => (r -= weight(o)) <= 0) || options[0];
      }
    }
    cat.rushPath=null;
    p.incoming.add(cat.index);
    cat.platform = p.id;
    go(cat, p.queueNode, () => {
      p.incoming.delete(cat.index);
      if (championSlot(cat) !== null) {
        goPodium(cat);
        return;
      }
      p.queue.push(cat.index);
      cat.state = 'queue';
      cat.doing = `在${p.name}排隊`;
    }, { speed: fast ? RUN : cat.speed, purpose: 'jump', doing: fast ? `跑去${p.name}排隊` : `要去${p.name}排隊` });
    return true;
  }

  const GO_DOING = {
    watch: (name) => `要去${name}看比賽`,
    box: (name) => `要去${name}躲紙箱`,
    eat: (name) => `要去${name}吃東西`,
    audience: () => '要去表演區看表演',
    diary: () => '要去日記區寫日記',
    study: () => '要去學習數學島寫作業',
  };

  function goSpot(cat, kind, filter = () => true, speed = cat.speed) {
    const free = spots.filter((s) => s.kind === kind && s.occupant === null && !s.ownerHere && isOpen(s.island) && filter(s));
    if (!free.length) return false;
    const spot = pickOne(free);
    spot.occupant = cat.index;
    cat.reserved = spot;
    go(cat, spot.node, () => hopInto(cat, spot, () => settle(cat, spot)), {
      speed,
      purpose: kind,
      doing: (GO_DOING[kind] || ((name) => `要去${name}休息`))(islandName(spot.island)),
    });
    return true;
  }

  function settle(cat, spot) {
    let pose = pickOne(spot.poses);
    if (spot.poses.includes('sleep') && random() < cat.sleepy) pose = 'sleep';
    cat.pose = pose;
    cat.restPose = pose;
    cat.state = 'rest';
    cat.doing = pose === 'sleep' && !spot.doing.includes('睡') ? spot.doing.replace('休息', '睡覺') : spot.doing;
    if (spot.kind === 'audience') cat.doing = show.performer !== null ? `在表演區看${cats[show.performer].name}表演` : '在表演區等表演開始';
    const base = spot.kind === 'watch' ? rand(8, 16)
      : pose === 'eat' ? rand(4, 8)
        : spot.kind === 'audience' ? rand(10, 18)
          : spot.kind === 'diary' ? rand(7, 11)
            : spot.kind === 'study' ? rand(10, 16)
            : spot.kind === 'box' ? rand(8, 18)
              : rand(12, 26) * (0.7 + cat.sleepy);
    cat.timer = base;
    if (pose === 'sleep') showSleep(cat);
    if (spot.event && !(spot.event.type === 'sleep' && pose !== 'sleep')) emit(cat, { ...spot.event, slept: pose === 'hide' && cat.sleepy > 0.6 });
    if (spot.kind === 'audience') emit(cat, { type: 'watch', performer: show.performer !== null ? cats[show.performer].name : null });
  }

  function goHome(cat) {
    if (!isOpen('home')) return false;
    if (random() < 0.3 && homeDoor) {
      go(cat, homeDoor.node, () => {
        setPath(cat, [homeDoor.inside.clone()], cat.speed, () => {
          cat.state = 'inside';
          cat.timer = rand(6, 16);
          cat.model.root.visible = false;
          cat.doing = '躲在貓貓之家裡面';
        });
      }, { purpose: 'home', doing: '要回貓貓之家' });
      return true;
    }
    return goSpot(cat, 'home');
  }

  function leaveHouse(cat) {
    cat.model.root.visible = true;
    cat.state = 'walk';
    cat.doing = '從貓貓之家走出來';
    setPath(cat, [nodes[homeDoor.node].v.clone()], cat.speed, () => {
      cat.node = homeDoor.node;
      idle(cat, 1, 3);
    });
  }

  function goPodium(cat) {
    const k = championSlot(cat);
    if (k === null) {
      decide(cat);
      return;
    }
    const spot = podiumSpots[k];
    cat.podiumSlot = k;
    go(cat, spot.node, () => hopInto(cat, spot, () => {
      cat.state = 'podium';
      cat.pose = k === 0 ? 'proud' : 'sit';
      cat.doing = `站在頒獎臺上（第 ${k + 1} 名）`;
      if (cat.lastPodium !== k) {
        cat.lastPodium = k;
        emit(cat, { type: 'podium', rank: k + 1 });
      }
    }), { speed: Math.max(cat.speed, 1.5), purpose: 'podium', doing: '跑去頒獎臺領獎' });
  }

  // 一打開島時，上一次留下來的前三名直接站在頒獎臺上
  function placeOnPodium(cat, k) {
    clearSleep(cat);
    releaseSpot(cat);
    clearLost(cat);
    if (show.waiting === cat.index) show.waiting = null;
    const p = cat.platform ? platformById[cat.platform] : null;
    if (p) {
      p.queue = p.queue.filter((i) => i !== cat.index);
      p.incoming.delete(cat.index);
      if (p.ready === cat.index) p.ready = null;
      if (p.climber === cat.index) p.climber = null;
      if (p.charging === cat.index) p.charging = null;
    }
    const spot = podiumSpots[k];
    cat.model.root.visible = true;
    cat.path = null;
    cat.onArrive = null;
    cat.platform = null;
    cat.node = spot.node;
    cat.pos.copy(spot.pos);
    cat.spot = spot;
    cat.podiumSlot = k;
    cat.state = 'podium';
    cat.pose = k === 0 ? 'proud' : 'sit';
    cat.heading = 0;
    cat.targetHeading = 0;
    cat.hop = 0;
    cat.doing = `站在頒獎臺上（第 ${k + 1} 名）`;
    Object.assign(cat.pp, POSES[cat.pose]);
  }

  function stepPodium(cat) {
    const k = championSlot(cat);
    if (k === cat.podiumSlot) return;
    cat.podiumSlot = null;
    if (k === null) decide(cat);
    else goPodium(cat);
  }

  function afterJump(cat) {
    cat.byTong = false;
    cat.platform = null;
    if (championSlot(cat) !== null) {
      goPodium(cat);
      return;
    }
    if (random() < 0.3 * (0.5 + cat.sporty) && goJump(cat)) return;
    idle(cat, 1, 2.5, 'stand');
    cat.doing = '剛跳完，喘口氣';
  }

  // ---------- 跳臺 ----------
  function stepQueue(cat, dt) {
    const p = platformById[cat.platform];
    const k = p ? p.queue.indexOf(cat.index) : -1;
    if (k < 0) {
      decide(cat);
      return;
    }
    const aheadCat=k===0 ? p.climber : p.queue[k-1];
    const slot = p.slots[Math.min(k, p.slots.length - 1)];
    if(aheadCat!=null && cat.pos.distanceToSquared(cats[aheadCat].pos)<.67**2 && slot.distanceToSquared(cats[aheadCat].pos)<.67**2){
      cat.moving=false;cat.pose='stand';return;
    }
    const dx = slot.x - cat.pos.x;
    const dz = slot.z - cat.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 0.02) {
      const step = Math.min(d, (p.user?2.2:.75) * dt);
      cat.pos.x += (dx / d) * step;
      cat.pos.z += (dz / d) * step;
      cat.pos.y = slot.y;
      cat.targetHeading = Math.atan2(dx, dz);
      cat.pose = 'walk';
      cat.moving = true;
    } else {
      const ahead = k === 0 ? p.rampBase : p.slots[k - 1];
      cat.targetHeading = Math.atan2(ahead.x - cat.pos.x, ahead.z - cat.pos.z);
      cat.pose = cat.sitter ? 'sit' : 'stand';
      cat.moving = false;
    }
  }

  function stepPlatform(p, dt) {
    if (p.climber === null && p.ready === null && p.queue.length) {
      const front = cats[p.queue[0]];
      if (front.state === 'queue' && front.pos.distanceTo(p.slots[0]) < 0.06) {
        p.queue.shift();
        p.climber = front.index;
        front.state = 'walk';
        front.purpose = 'climb';
        front.doing = `正在爬上${p.name}`;
        setPath(front, [p.rampBase.clone(), p.rampTop.clone(), p.tipStand.clone()], 0.62, () => {
          p.climber = null;
          p.ready = front.index;
          front.state = 'ready';
          front.pose = 'wiggle';
          front.targetHeading = Math.PI / 2;
          front.timer = rand(0.7, 1.4);
          front.doing = `站在${p.name}上準備跳`;
        });
      }
    }
    // 跳板蓄力時往下壓、跳出去後彈一彈；軟墊被壓扁再回來
    let dip = 0;
    if (p.charging !== null || (p.ready !== null && cats[p.ready].state === 'crouch')) {
      dip = 0.16 * cats[p.ready].crouchAmt;
    }
    p.kickT += dt;
    const wobble = p.kick * Math.exp(-p.kickT * 4.5) * Math.cos(p.kickT * 24) * 0.2;
    p.boardPivot.rotation.z = -(dip + wobble);
    p.squash = damp(p.squash, 0, 5, dt);
    p.cushion.scale.set(1 + p.squash * 0.12, 0.55 * (1 - p.squash * 0.4), 1 + p.squash * 0.12);
    if (p.user) {
      p.summonTimer -= dt;
      if (p.summonTimer <= 0) {
        p.summonTimer = .55;
        summon(p);
      }
    }
  }

  function summon(p) {
    const have = p.queue.length + p.incoming.size + (p.climber !== null ? 1 : 0) + (p.ready !== null ? 1 : 0);
    let need = Math.min(3, p.queueMax) - have;
    if (need <= 0) return;
    const target = nodes[p.queueNode].v;
    const free = cats.filter((c) => (c.state === 'idle' || c.state === 'rest') && c.model.root.visible && championSlot(c) === null && !(c.spot && c.spot.kind === 'diary'))
      .sort((a, b) => a.pos.distanceTo(target) - b.pos.distanceTo(target));
    for (const cat of free) {
      if (need <= 0) break;
      freeUp(cat);
      if (goJump(cat, p, true)) need -= 1;
    }
  }

  function stepReady(cat, dt) {
    const p = platformById[cat.platform];
    cat.pose = 'wiggle';
    cat.targetHeading = Math.PI / 2;
    if (p.user && userCanJump) return;
    cat.timer -= dt;
    if (cat.timer > 0) return;
    cat.state = 'crouch';
    cat.charge = 0;
    cat.byTong = false;
    cat.autoPower = autoPower(cat.skill, random(), random());
    cat.crouchFor = 0.45 + cat.autoPower * 0.7;
    cat.crouchAmt = 0;
  }

  function stepCrouch(cat, dt) {
    const p = platformById[cat.platform];
    cat.charge += dt;
    cat.pose = 'crouch';
    if (cat.byTong) {
      cat.crouchAmt = meterAt(p.level, cat.charge);
      return;
    }
    cat.crouchAmt = Math.min(1, cat.charge / cat.crouchFor) * cat.autoPower;
    if (cat.charge >= cat.crouchFor) launch(cat, p, cat.autoPower);
  }

  function launch(cat, p, power) {
    const peak = peakHeight(p.level, power, cat.spring, random());
    const vy = Math.sqrt(2 * GRAVITY * Math.max(0.01, peak - p.H));
    const T = (vy + Math.sqrt(vy * vy + 2 * GRAVITY * (p.H - p.cushionTop))) / GRAVITY;
    cat.jump = {
      t: 0, T, vy, H: p.H, from: p.tipStand.clone(), to: p.landTop.clone(), peakAt: vy / GRAVITY, peakDone: false,
      cm: toCm(peak), peak, perfect: power >= PERFECT, tong: cat.byTong,
    };
    cat.state = 'air';
    cat.pose = 'air';
    cat.doing = `正在${p.name}上跳！`;
    p.ready = null;
    p.charging = null;
    p.kick = 1;
    p.kickT = 0;
    if (hooks.sound) hooks.sound('boing', p.id);
  }

  function stepAir(cat, dt) {
    const p = platformById[cat.platform];
    const j = cat.jump;
    j.t += dt;
    const t = Math.min(j.t, j.T);
    const k = t / j.T;
    cat.pos.x = j.from.x + (j.to.x - j.from.x) * k;
    cat.pos.z = j.from.z + (j.to.z - j.from.z) * k;
    cat.pos.y = TOP + j.H + j.vy * t - 0.5 * GRAVITY * t * t;
    cat.vy = j.vy - GRAVITY * t;
    cat.spinX = j.perfect ? easeInOut(k) * TAU : 0;
    if (!j.peakDone && j.t >= j.peakAt) {
      j.peakDone = true;
      const info = { cat: cat.index, level: p.level, cm: j.cm, tong: j.tong, perfect: j.perfect, platform: p.id };
      const judge = (hooks.onJump && hooks.onJump(info)) || {};
      showPeak(cat, p, j, judge);
      emit(cat, { type: 'jump', level: p.level, cm: j.cm, perfect: j.perfect, tong: j.tong, record: !!(judge.island || judge.platform) });
    }
    if (j.t >= j.T) {
      cat.pos.copy(p.landTop);
      cat.spinX = 0;
      cat.state = 'land';
      cat.pose = 'land';
      cat.squash = 1;
      cat.timer = 0.55;
      p.squash = 1;
      cat.doing = `剛落在${p.name}的軟墊上`;
      if (hooks.sound) hooks.sound('land', p.id);
    }
  }

  function easeInOut(t) {
    return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  }

  function leaveCushion(cat) {
    const p = platformById[cat.platform];
    const down = p.exitHop.clone();
    down.hop = true;
    cat.state = 'walk';
    cat.purpose = 'exit';
    setPath(cat, [down, nodes[p.exitNode].v.clone()], cat.speed, () => {
      cat.node = p.exitNode;
      afterJump(cat);
    });
  }

  // 跳到最高點時浮出的高度數字，粉紅箭頭也滑到身高尺上那一格
  const transient = [];
  function showPeak(cat, p, j, judge) {
    const el = document.createElement('div');
    el.className = 'peak-tag';
    if (judge.island) el.classList.add('peak-tag--island');
    else if (judge.platform) el.classList.add('peak-tag--record');
    const num = document.createElement('b');
    num.textContent = String(j.cm);
    const unit = document.createElement('span');
    unit.textContent = '公分';
    el.append(num, unit);
    if (judge.island || judge.platform) {
      const note = document.createElement('em');
      note.textContent = judge.island ? '全島新紀錄' : '新紀錄';
      el.prepend(note);
    } else if (j.perfect) {
      const note = document.createElement('em');
      note.textContent = '完美！';
      el.prepend(note);
    }
    enqueuePeak(cat,p,el,j);
    p.marker.visible = true;
    p.marker.position.y = j.peak;
    p.markerEl.textContent = String(j.cm);
  }

  // ---------- 每一幀的貓 ----------
  function updateCat(cat, dt) {
    switch (cat.state) {
      case 'walk':
        followPath(cat, dt);
        if (cat.moving) cat.pose = cat.travellingFast && cat.purpose!=='climb' ? 'run' : 'walk';
        break;
      case 'idle':
      case 'rest':
        // 被點到的紙箱貓探頭出來；臺下的觀眾拍手
        if(cat.followed && cat.spot?.box)cat.peekT=Math.max(.5,cat.peekT||0);
        if (cat.peekT > 0) {
          cat.peekT -= dt;
          cat.pose = cat.peekT > 0 ? 'sit' : cat.restPose;
        }
        if (cat.cheerT > 0) {
          cat.cheerT -= dt;
          cat.pose = cat.cheerT > 0 ? 'cheer' : cat.restPose;
        } else if (cat.spot?.kind === 'audience') {
          cat.pose = show.user && hooks.caroling?.() ? 'sing' : cat.restPose;
        }
        cat.timer -= dt;
        if (cat.timer <= 0) decide(cat);
        break;
      case 'lost':
        stepLost(cat, dt);
        break;
      case 'perform':
        stepPerform(cat, dt);
        break;
      case 'inside':
        cat.timer -= dt;
        if (cat.timer <= 0 || cat.followed) leaveHouse(cat);
        break;
      case 'queue':
        stepQueue(cat, dt);
        break;
      case 'ready':
        stepReady(cat, dt);
        break;
      case 'crouch':
        stepCrouch(cat, dt);
        break;
      case 'air':
        stepAir(cat, dt);
        break;
      case 'land':
        cat.timer -= dt;
        if (cat.timer <= 0) leaveCushion(cat);
        break;
      case 'podium':
        stepPodium(cat);
        break;
      case 'race':
        stepRunner(cat, dt);
        break;
      default:
        break;
    }
  }

  function applyPose(cat, dt, t) {
    const target = POSES[cat.pose] || POSES.stand;
    const pp = cat.pp;
    const k = 1 - Math.exp(-dt * (cat.state === 'air' ? 16 : 9));
    for (const key of POSE_KEYS) pp[key] += (target[key] - pp[key]) * k;
    const m = cat.model;
    const running = cat.pose === 'run';
    if (pp.swing > 0.05 && (cat.moving || cat.pose === 'walk' || running)) cat.gait += dt * (running ? 14 : 9.5);
    const s = Math.sin(cat.gait);
    const swing = cat.moving ? pp.swing : pp.swing * 0.2;
    const legs = [
      pp.front + swing * s,
      pp.front + swing * (running ? s : -s),
      pp.rear - swing * s,
      pp.rear + swing * (running ? -s : s),
    ];
    if (cat.pose === 'groom') legs[1] = -1.25 + Math.sin(t * 7 + cat.phase) * 0.15;
    // 揮手、指方向、寫日記、拍手：前腳另外擺
    let clap = 0;
    if (cat.pose === 'wave') legs[0] = -1.55 + Math.sin(t * 9 + cat.phase) * 0.45;
    else if (cat.pose === 'point') legs[1] = 0.15;
    else if (cat.pose === 'write') legs[1] = -0.55 + Math.sin(t * 11 + cat.phase) * 0.12;
    else if (cat.pose === 'cheer') {
      legs[0] = -0.85;
      legs[1] = -0.85;
      clap = 0.22 + Math.sin(t * 16 + cat.phase) * 0.2;
    }
    m.legs.forEach((leg, i) => {
      leg.rotation.x = legs[i];
      leg.rotation.z = i === 0 ? clap : i === 1 ? -clap : 0;
      leg.scale.y = i < 2 ? pp.lf : pp.lr;
    });
    const bob = swing * Math.abs(Math.sin(cat.gait)) * 0.03;
    m.rig.position.set(0, RIG_Y + pp.lift + bob, RIG_Z);
    let pitch = pp.pitch + (running && cat.moving ? Math.sin(cat.gait) * 0.12 : 0);
    if (cat.state === 'air') pitch = Math.max(-0.55, Math.min(0.55, -cat.vy * 0.09));
    m.rig.rotation.x = pitch;
    m.rig.rotation.z = pp.wiggle * Math.sin(t * 15 + cat.phase) * 0.09;
    const looking = cat.pose === 'stand' || cat.pose === 'sit' || cat.pose === 'proud' || cat.pose === 'upright';
    cat.look = damp(cat.look, looking ? Math.sin(t * 0.45 + cat.phase) * 0.45 : 0, 3, dt);
    if (cat.nodT > 0) cat.nodT -= dt;
    const nod = cat.nodT > 0 ? -Math.sin((cat.nodT / 0.7) * Math.PI) * 0.45 : 0;
    const eatBob = cat.pose === 'eat' ? Math.abs(Math.sin(t * 6 + cat.phase)) * 0.15 : 0;
    const groomBob = cat.pose === 'groom' ? Math.sin(t * 7 + cat.phase) * 0.1 : 0;
    const writeBob = cat.pose === 'write' ? Math.sin(t * 2.4 + cat.phase) * 0.06 : 0;
    const singSway = cat.pose === 'sing' ? Math.sin(t * 3.2 + cat.phase) * 0.25 : 0;
    m.head.rotation.set(
      pp.hp + eatBob + groomBob + writeBob + nod,
      pp.hy * cat.tailSide + cat.look,
      pp.hr * cat.tailSide + singSway,
    );
    const wag = Math.sin(t * 2.6 + cat.phase);
    const side = pp.side * cat.tailSide;
    m.tail[0].rotation.set(pp.tail, 0, side * 0.35 + pp.wag * wag);
    m.tail[1].rotation.set(pp.t2, 0, side * 0.6 + pp.wag * Math.sin(t * 2.6 + cat.phase - 0.7));
    m.tail[2].rotation.set(pp.t3, 0, side * 0.7 + pp.wag * Math.sin(t * 2.6 + cat.phase - 1.4) * 1.3);
    cat.blink -= dt;
    if (cat.blink < 0) cat.blink = rand(2, 6);
    m.eyes.scale.y = Math.max(0.08, pp.eye * (cat.blink < 0.12 ? 0.1 : 1));
    cat.squash = damp(cat.squash, 0, 7, dt);
    const breathe = cat.pose === 'sleep' || cat.pose === 'loaf' ? Math.sin(t * 2.2 + cat.phase) * 0.025 : 0;
    m.spin.rotation.x = cat.spinX;
    m.spin.scale.set(1 + cat.squash * 0.25, 1 - cat.squash * 0.32 + breathe, 1 + cat.squash * 0.25);
    cat.heading = dampAngle(cat.heading, cat.targetHeading, 10, dt);
    m.root.position.set(cat.pos.x, cat.pos.y + cat.hop, cat.pos.z);
    const ramp = cat.purpose === 'climb' && cat.state === 'walk' && platformById[cat.platform];
    let tilt = 0;
    if (ramp) {
      const along = cat.pos.x - ramp.rampBase.x - 0.05,
        run = ramp.lane.run;
      const step = 0.18 * cat.size;
      const a = THREE.MathUtils.clamp((along - step) / run, 0, 1) * ramp.H;
      const b = THREE.MathUtils.clamp((along + step) / run, 0, 1) * ramp.H;
      tilt = Math.atan2(b - a, 2 * step);
      m.root.position.y = Math.max(m.root.position.y, TOP + (a + b) * 0.5 + 0.023);
    }
    m.root.rotation.set(0, cat.heading + cat.spinY, tilt, 'ZYX');
    if (cat.greet > 0) cat.greet = Math.max(0, cat.greet - dt);
    m.head.position.y = 0.23;
    animateClay(cat, t, reducedMotion, camera);
    // Keep a curled-up cat centered below the rim, with a separate pose for peeking.
    const parcel = cat.state === 'rest' && cat.spot?.box;
    const standing = THREE.MathUtils.smoothstep(-pp.pitch, 0.55, 1.42);
    m.rig.position.z += 0.219 * standing;
    m.head.position.y -= 0.17 * standing;
    m.head.position.z = 0.31 + 0.012 * standing;
    m.tail[0].scale.setScalar(1);
    if (parcel) {
      const size = parcel.scale.x;
      const peek = cat.peekT > 0;
      const height = (peek ? 0.49 : cat.pose === 'hide' ? 0.107 : 0.283) * size;
      cat.boxY = damp(cat.boxY ?? height, height, 19, dt);
      const shrink = ((peek ? 0.861 : 0.791) * size) / cat.size;
      m.spin.scale.setScalar(shrink);
      m.rig.rotation.x = 0;
      m.rig.position.y = ((cat.boxY - 0.03) / cat.size - 0.2) / shrink - 0.312;
      m.head.rotation.x = peek ? -0.19 : 0.02;
      m.head.rotation.y *= 0.33;
      m.head.position.z = 0.178;
      m.tail[0].scale.setScalar(0.001);
    } else {
      cat.boxY = undefined;
      const step = cat.path?.[cat.pi];
      if (step?.carton) {
        const tuck = step.carton === 'out' ? cat.cartonProgress : 1 - cat.cartonProgress;
        const extend = THREE.MathUtils.smoothstep(tuck, 0.1, 0.25);
        m.spin.scale.multiplyScalar(THREE.MathUtils.lerp(0.69 / cat.size, 1, extend));
        m.head.position.z = THREE.MathUtils.lerp(0.13, 0.31, extend);
      }
    }
  }

  // A box opens directly onto the walking loop. Pick a clear landing on
  // that loop after all neighbours have been placed, in both directions.
  function nearParcel(v, r) {
    for (const spot of boxSpots) {
      if (
        Math.abs(v.x - spot.pos.x) < r &&
        Math.abs(v.z - spot.pos.z) < r &&
        (v.x - spot.pos.x) ** 2 + (v.z - spot.pos.z) ** 2 < r * r
      )
        return true;
    }
    return false;
  }
  for (const spot of boxSpots) {
    const island = islandById[spot.island];
    let best = null,
      score = Infinity;
    const ring = island.ringNodes;
    for (let i = 0; i < ring.length; i++) {
      const left = nodes[ring[i]],
        right = nodes[ring[(i + 1) % ring.length]];
      for (let k = 0; k < 8; k++) {
        const t = k / 8,
          point = left.v.clone().lerp(right.v, t);
        if (nearParcel(point, 0.89)) continue;
        const cost = point.distanceTo(spot.pos);
        if (cost >= score) continue;
        best = { left, right, point };
        score = cost;
      }
    }
    if (!best) continue;
    const { left, right, point } = best;
    // A private approach connects only to adjacent nodes on this edge.
    const id = addNode(island, point.x - island.cx, point.z - island.cz, 'parcel');
    link(id, left.id);
    link(id, right.id);
    spot.node = id;
    spot.face = Math.atan2(point.x - spot.pos.x, point.z - spot.pos.z);
  }
  function parcelFlight(c, dt) {
    const dest = c.path[c.pi];
    const origin = (dest.start ??= c.pos.clone());
    const length = origin.distanceTo(dest);
    const duration = 0.72 + Math.min(2.8, length) * 0.136;
    const t = (c.cartonProgress = Math.min(1, c.cartonProgress + dt / duration));
    const blend = THREE.MathUtils.smoothstep(t, 0.18, 0.82);
    c.pos.lerpVectors(origin, dest, blend);
    c.targetHeading = Math.atan2(dest.x - origin.x, dest.z - origin.z);
    c.moving = true;
    // Rise and tuck first, cross the flaps above their tallest corner, then
    // lower the feet. Walking speed cannot shorten this part of the jump.
    c.hop = (0.82 + Math.min(0.36, length * 0.11)) * 4 * t * (1 - t);
    if (t < 1) return;
    c.pos.copy(dest);
    c.cartonProgress = 0;
    c.hop = 0;
    if (++c.pi < c.path.length) {
      c.segLen = c.pos.distanceTo(c.path[c.pi]);
      return;
    }
    const then = c.onArrive;
    c.path = null;
    c.onArrive = null;
    if (then) then();
  }

  // 開場
  (function seedCats() {
    const order = presentCats().map((c) => c.index).sort(() => random() - 0.5);
    let i = 0;
    // 貓少的時候不先排跳臺，散在開放的島上就好
    const crowd = order.length >= 12;
    // 留七隻貓給跑道，避免小島一開場就有九隻在排跳臺。
    const reserve = isOpen('track') ? TRACK.lanes : 0;
    platforms.forEach((p) => {
      if (!crowd || !isOpen(p.id) || i + 3 + reserve > order.length) return;
      const top = cats[order[i++]];
      top.platform = p.id;
      top.node = p.exitNode;
      top.pos.copy(p.tipStand);
      top.state = 'ready';
      top.pose = 'wiggle';
      top.targetHeading = Math.PI / 2;
      top.heading = Math.PI / 2;
      top.timer = rand(0.8, 3);
      top.doing = `站在${p.name}上準備跳`;
      p.ready = top.index;
      for (let k = 0; k < 2; k++) {
        const q = cats[order[i++]];
        q.platform = p.id;
        q.node = p.queueNode;
        p.queue.push(q.index);
        q.pos.copy(p.slots[k]);
        q.state = 'queue';
        q.doing = `在${p.name}排隊`;
      }
    });
    // 表演區一開始就有一隻貓在臺上
    if (show.island && crowd && isOpen('stage') && i < order.length) {
      const star = cats[order[i++]];
      star.node = show.exitNode;
      star.pos.copy(show.stand);
      star.heading = 0;
      show.performer = star.index;
      startPerform(star);
    }
    const ringAll = openIslands().flatMap((island) => island.ringNodes);
    while (i < order.length) {
      const cat = cats[order[i++]];
      const free = spots.filter((s) => s.occupant === null && isOpen(s.island));
      if (random() < 0.5 && free.length) {
        const spot = pickOne(free);
        spot.occupant = cat.index;
        cat.reserved = spot;
        cat.spot = spot;
        cat.node = spot.node;
        cat.pos.copy(spot.pos);
        cat.heading = spot.face;
        cat.targetHeading = spot.face;
        settle(cat, spot);
        cat.timer = rand(3, 18);
      } else {
        const node = pickOne(ringAll);
        cat.node = node;
        cat.pos.copy(nodes[node].v);
        cat.pos.x += (random() - 0.5) * 0.3;
        cat.pos.z += (random() - 0.5) * 0.3;
        idle(cat, 0.5, 6);
        cat.doing = `在${islandName(nodes[node].island)}散步`;
      }
    }
    cats.forEach((cat) => {
      Object.assign(cat.pp, POSES[cat.pose] || POSES.stand);
      if (cat.state !== 'ready') cat.targetHeading = cat.heading;
    });
    coach.node = pickOne(islandById.home.ringNodes);
    coach.pos.copy(nodes[coach.node].v);
  })();

  // ---------- 鏡頭 ----------
  const marker = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 8, 28), new THREE.MeshBasicMaterial({ color: C.ink }));
  marker.rotation.x = Math.PI / 2;
  marker.visible = false;
  scene.add(marker);

  let flight = null;
  function startFlight(position, target, duration = FLY_MS, follow = null) {
    if (reducedMotion) {
      camera.position.copy(position);
      controls.target.copy(target);
      controls.update();
      flight = null;
      return;
    }
    flight = { start: performance.now(), duration, fromPosition: camera.position.clone(), fromTarget: controls.target.clone(), toPosition: position, toTarget: target, follow };
  }

  // insets：介面浮層在畫面上佔掉的像素，讓目標落在剩下可見區的中間
  // Probe real, two-sided island geometry. A ray starting *inside* the stage
  // backdrop still has to see the surface between the lens and the subject.
  const viewRay = new THREE.Raycaster(),
    probe = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  const probeHits = [],
    viewBox = new THREE.Box3(),
    nearMeshes = [],
    nearResidents = [];
  const faceProbe = new THREE.Vector3(),
    nearHead = new THREE.Vector3();
  function headAt(cat, out) {
    const m = cat.model;
    // A scene handoff can happen before the first pose has run.
    if (!m?.head?.isObject3D || m.root.position.distanceToSquared(visibleAt(cat)) > 0.25) return false;
    m.head.getWorldPosition(out);
    return out.distanceToSquared(visibleAt(cat)) < 2.25;
  }
  const viewPoint = new THREE.Vector3(),
    aim = new THREE.Vector3(),
    testPoint = new THREE.Vector3(),
    sideways = new THREE.Vector3();
  const checkedPosition = new THREE.Vector3(),
    checkedLens = new THREE.Vector3();
  let lastViewCheck = -Infinity,
    viewInsets = {},
    guardBlocked = 0;
  const eyeLevel = (cat) => (cat === owner ? 0.56 : cat === coach ? 0.5 : 0.35);
  function nearby(cat) {
    nearMeshes.length = nearResidents.length = 0;
    const reach = cat === owner ? 8 : 4.8;
    for (const island of islands) {
      if (Math.hypot(island.cx - visibleAt(cat).x, island.cz - visibleAt(cat).z) > island.radius + reach + 2) continue;
      island.group.updateWorldMatrix(true, false);
      function collect(o) {
        // The forest controller handles tree occlusion, including shade.
        if (!o.visible || o.userData.tungTree) return;
        if (o.isMesh && !o.isInstancedMesh && o.material.visible !== false && o.material.opacity > 0.62) {
          const g = o.geometry;
          if (!g.boundingBox) g.computeBoundingBox();
          o.updateWorldMatrix(true, false);
          viewBox.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
          if (viewBox.max.y > visibleAt(cat).y + 0.18 && viewBox.distanceToPoint(visibleAt(cat)) < reach) nearMeshes.push(o);
        }
        for (const child of o.children) collect(child);
      }
      collect(island.group);
    }
    for (const other of [...cats, owner, teacher, coach]) {
      if (
        other !== cat &&
        !other.away &&
        other.model?.root.visible &&
        visibleAt(other).distanceToSquared(visibleAt(cat)) < reach * reach
      )
        nearResidents.push(other);
    }
    const upright = cat.index < 0 || cat.pp?.pitch < -0.94;
    const lift = cat.spot?.box && cat.state === 'rest' ? 0.52 : upright ? 0.52 : 0.34;
    aim.copy(visibleAt(cat));
    aim.y += (cat.hop || 0) + lift;
    // A cat's face is in front of the torso. Test the silhouette, including the
    // cheek on the far side of the lens axis, not just a ray through its feet.
    const lead = upright ? 0.035 : cat.spot?.box ? 0.065 : 0.185;
    const radius = cat.size || 1;
    if (!cat.spot?.box && headAt(cat, faceProbe)) return;
    faceProbe.set(Math.sin(cat.heading) * lead * radius, 0.055, Math.cos(cat.heading) * lead * radius).add(aim);
  }
  function clearLine(cameraPoint, point) {
    const dir = viewRay.ray.direction;
    dir.subVectors(point, cameraPoint);
    const length = dir.length();
    if (length < 0.44) return true;
    dir.divideScalar(length);
    viewRay.ray.origin.copy(cameraPoint);
    viewRay.near = 0.008;
    viewRay.far = length - 0.105;
    for (const m of nearMeshes) {
      if (!viewRay.ray.intersectsBox(viewBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld))) continue;
      probe.geometry = m.geometry;
      probe.matrixWorld.copy(m.matrixWorld);
      probeHits.length = 0;
      probe.raycast(viewRay, probeHits);
      if (probeHits.length) return false;
    }
    return true;
  }
  function visibility(from, includeNeighbours) {
    if (!clearLine(from, aim)) return 0;
    let score = 4;
    // Avoid lining up two faces. A neighbour never masks a wall hit.
    if (includeNeighbours)
      for (const other of nearResidents) {
        testPoint.copy(visibleAt(other));
        testPoint.y += (other.hop || 0) + (other.index < 0 ? 0.56 : 0.34);
        const dist2 = (viewRay.far + 0.04) ** 2;
        if (
          (testPoint.distanceToSquared(from) < dist2 && viewRay.ray.distanceSqToPoint(testPoint) < 0.34 ** 2) ||
          (headAt(other, nearHead) &&
            nearHead.distanceToSquared(from) < dist2 &&
            viewRay.ray.distanceSqToPoint(nearHead) < 0.34 ** 2)
        ) {
          score -= 2;
          break;
        }
      }
    {
      sideways.subVectors(from, aim).setY(0).normalize();
      sideways.set(sideways.z, 0, -sideways.x);
      if (!clearLine(from, faceProbe)) score -= 0.75;
      for (const sign of [-1, 1]) {
        if (!clearLine(from, testPoint.copy(aim).addScaledVector(sideways, 0.31 * sign))) score -= 0.25;
        if (!clearLine(from, testPoint.copy(faceProbe).addScaledVector(sideways, 0.14 * sign))) score -= 0.35;
        if (!clearLine(from, testPoint.copy(faceProbe).addScaledVector(sideways, 0.255 * sign))) score -= 0.25;
      }
    }
    return score;
  }
  function chooseView(cat, insets, prior) {
    viewInsets = insets;
    guardBlocked = 0;
    lastViewCheck = performance.now();
    nearby(cat);
    const primary =
      prior ||
      (cat === owner
        ? new THREE.Vector3(0, 3.5, 5.4)
        : new THREE.Vector3(Math.sin(cat.heading + 0.38) * 3, 1.46, Math.cos(cat.heading + 0.38) * 3));
    const azimuth = Math.atan2(primary.x, primary.z),
      distance = primary.length();
    const pitch = Math.atan2(primary.y, Math.hypot(primary.x, primary.z));
    let best = -1,
      offset = primary;
    for (const [turn, rise] of [
      [0, pitch],
      [0, 0.88],
      [0.78, 0.59],
      [-0.78, 0.59],
      [1.56, 0.62],
      [-1.56, 0.62],
      [2.36, 0.69],
      [-2.36, 0.69],
      [Math.PI, 0.65],
      [0, 1.23],
      [Math.PI, 1.24],
      [0, 1.45],
    ]) {
      const next = new THREE.Vector3().setFromSphericalCoords(distance, Math.PI / 2 - rise, azimuth + turn);
      viewPoint.copy(visibleAt(cat)).add(framedShift(next, insets)).add(next);
      viewPoint.y += eyeLevel(cat);
      const score = visibility(viewPoint, true);
      if (score > best) {
        best = score;
        offset = next;
      }
      if (score === 4) break;
    }
    if (best <= 0) offset = new THREE.Vector3().setFromSphericalCoords(distance, 0.13, azimuth);
    return offset;
  }
  function guardView(now) {
    if (now - lastViewCheck < 150) return;
    if (
      !guardBlocked &&
      now - lastViewCheck < 310 &&
      checkedPosition.distanceToSquared(visibleAt(followed)) < 0.005 &&
      checkedLens.distanceToSquared(camera.position) < 0.014
    )
      return;
    lastViewCheck = now;
    checkedPosition.copy(visibleAt(followed));
    checkedLens.copy(camera.position);
    nearby(followed);
    // Require a sustained obstruction before adjusting during a walk.
    const clear = visibility(camera.position, true);
    if (clear === 4) {
      guardBlocked = 0;
      return;
    }
    if (++guardBlocked < 2 && clear > 2) return;
    const prior = camera.position.clone().sub(controls.target);
    const offset = chooseView(followed, viewInsets, prior);
    if (prior.distanceToSquared(offset) < 0.01) return;
    const shift = framedShift(offset, viewInsets);
    shift.y += eyeLevel(followed);
    const target = visibleAt(followed).clone().add(shift);
    startFlight(target.clone().add(offset), target, 230, { offset, shift });
  }

  function framedShift(offset, insets = {}) {
    const up = new THREE.Vector3(0, 1, 0);
    const forward = offset.clone().negate().normalize();
    const right = new THREE.Vector3().crossVectors(forward, up).normalize();
    const camUp = new THREE.Vector3().crossVectors(right, forward).normalize();
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const left = Math.min(Math.max(0, insets.left || 0), width * 0.7);
    const bottom = Math.min(Math.max(0, insets.bottom || 0), height * 0.7);
    const top = Math.min(Math.max(0, insets.top || 0), height * 0.5);
    const halfH = offset.length() * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const halfW = halfH * camera.aspect;
    return new THREE.Vector3()
      .addScaledVector(right, (((insets.right||0)-left) / width) * halfW)
      .addScaledVector(camUp, -((bottom - top) / height) * halfH);
  }

  let mode = 'overview';
  let focusId = 'overview';
  let followed = null;
  let lastFollow = null;
  // CSS2D uses transform to project each tag. Offsets are applied as margins
  // so the 3D position, framing and picking stay attached to the right cat.
  const heads = [],
    tagPoint = new THREE.Vector3(),
    viewSpace = new THREE.Vector3();
  // Positions are in the CSS2D layer. Prefix order gives the selected
  // character first choice, then leaves room for the other visible cats.
  const placedNames = [],
    shifted = new Set();
  const previous = { cat: null };
  const offsets = [[0, 0]];
  for (const d of [14, 28, 42, 56, 70, 84, 98]) {
    offsets.push(
      [0, d],
      [0, -d],
      [d, 0],
      [-d, 0],
      [d * 0.65, d * 0.7],
      [-d * 0.65, d * 0.7],
      [d * 0.65, -d * 0.7],
      [-d * 0.65, -d * 0.7],
    );
  }
  function placeNames() {
    renderer.getSize(nameSize);
    const w = nameSize.x,
      h = nameSize.y,
      hw = w / 2,
      hh = h / 2;
    let count = 0,
      used = 0;
    // Build the face disks once. All candidates then share the same list.
    for (const c of neighbours) {
      if (c.away || !c.model?.root?.visible || !c.model?.head?.isObject3D) continue;
      const pt = tagPoint.set(0, 0.082, -0.057).applyMatrix4(c.model.head.matrixWorld);
      const depth = -viewSpace.copy(pt).applyMatrix4(camera.matrixWorldInverse).z;
      if (depth <= 0 || depth > 11) continue;
      const r = (hh * 0.36 * camera.projectionMatrix.elements[5] * Math.max(1, c.size || 1)) / depth;
      pt.project(camera);
      const x = (pt.x + 1) * hw,
        y = (1 - pt.y) * hh;
      if (x + r < 0 || x - r > w || y + r < 0 || y - r > h) continue;
      const disk = (heads[used] ??= {});
      disk.x = x;
      disk.y = y;
      disk.r = r;
      used++;
    }
    function free(x, y, pad) {
      if (y < 17 || y > h - 18 || x < pad + 2 || x > w - pad - 2 || labels.inUse(x, y, pad, 15)) return false;
      for (let i = 0; i < count; i++) {
        const b = placedNames[i];
        if (Math.abs(x - b.x) < pad + b.pad + 4 && Math.abs(y - b.y) < 29) return false;
      }
      for (let i = 0; i < used; i++) {
        const b = heads[i];
        if (Math.max(0, Math.abs(x - b.x) - pad) ** 2 + Math.max(0, Math.abs(y - b.y) - 16) ** 2 < b.r * b.r) return false;
      }
      return true;
    }
    function place(c, primary) {
      if (!c?.tag?.visible || !c.model?.root?.visible) return;
      const tag = c.tag,
        el = tag.element;
      tagPoint.setFromMatrixPosition(tag.matrixWorld).project(camera);
      const anchorX = (1 + tagPoint.x) * hw,
        anchorY = (1 - tagPoint.y) * hh;
      let ax = anchorX,
        ay = anchorY;
      if (primary) {
        // The follow ring stays on the ground. Anchor its matching blue
        // caption on the camera side of the feet so that other cats walking
        // behind the subject cannot draw its caption toward their ears.
        tagPoint.setFromMatrixPosition(c.model.root.matrixWorld);
        const depth = -viewSpace.copy(tagPoint).applyMatrix4(camera.matrixWorldInverse).z;
        tagPoint.project(camera);
        ax = (1 + tagPoint.x) * hw;
        ay = Math.min(
          h - 88,
          (1 - tagPoint.y) * hh + Math.max(17, (0.2 * hh * camera.projectionMatrix.elements[5]) / Math.max(1, depth)) + 14,
        );
      }
      if (Math.abs(tagPoint.z) > 1 || (!primary && (ax < 0 || ay < 0 || ax > w || ay > h))) {
        tag.visible = false;
        if (c.zzz) c.zzz.visible = false;
        return;
      }
      const pad = c === owner ? 66 : c === coach || c === teacher ? 55 : primary ? 47 : 42;
      let x = ax,
        y = ay,
        found = false;
      // Prefer a nearby clear point on the same side as the previous frame.
      // Never interpolate through an occupied face or a menu.
      const leash = Math.min(86, w * 0.22);
      const steady = primary && previous.cat === c && previous.w === w && previous.h === h;
      const sx = steady ? previous.x : ax,
        sy = steady ? previous.y : ay;
      const dist = Math.hypot(ax - sx, ay - sy);
      if (!steady || dist < 9 || dist > 104) found = free(ax, ay, pad);
      if (!found && steady && Math.abs(sx - ax) < leash - 12 && dist < 110) {
        const k = Math.min(1, 8 / Math.max(1, dist));
        const nx = sx + (ax - sx) * k,
          ny = sy + (ay - sy) * k;
        if (free(nx, ny, pad)) {
          x = nx;
          y = ny;
          found = true;
        } else {
          let best = Infinity;
          for (let j = -2; j <= 2; j++)
            for (let i = -2; i <= 2; i++) {
              const px = sx + i * 5,
                py = sy + j * 5;
              const cost = (px - nx) ** 2 + (py - ny) ** 2;
              if (cost < best && free(px, py, pad)) {
                best = cost;
                x = px;
                y = py;
                found = true;
              }
            }
        }
      }
      if (!found && !primary) {
        // Background labels have a limited range so they stay by their cat.
        for (let i = 1; i < offsets.length; i++) {
          const a = offsets[i],
            px = ax + a[0],
            py = ay + a[1];
          if (!followed && Math.max(Math.abs(a[0]), Math.abs(a[1])) > 42) break;
          if (free(px, py, pad)) {
            x = px;
            y = py;
            found = true;
            break;
          }
        }
      }
      if (!found && primary) {
        let best = Infinity;
        for (let px = pad + 3; px <= w - pad - 2; px += 22)
          for (let py = 20; py <= h - 20; py += 16) {
            const d = (py - ay) ** 2 + 1.75 * (px - ax) ** 2 + (steady ? 0.52 * ((px - sx) ** 2 + (py - sy) ** 2) : 0);
            if (Math.abs(px - ax) > leash || Math.abs(py - ay) > 138) continue;
            if (d < best && free(px, py, pad)) {
              best = d;
              x = px;
              y = py;
              found = true;
            }
          }
        // If a crowd fills every spot, still keep the selected name in view.
        if (!found) {
          // If a tightly packed crowd leaves no gap at full padding, reduce
          // only the safety margin. Stay tethered to the tracked animal.
          for (let py = 20; py <= h - 20; py += 14)
            for (let px = pad + 4; px <= w - pad - 2; px += 16) {
              if (Math.abs(px - ax) > leash || labels.inUse(px, py, pad, 15)) continue;
              let penalty = 0;
              for (let i = 0; i < used; i++) {
                const b = heads[i],
                  dist = Math.hypot(Math.max(0, Math.abs(px - b.x) - pad), Math.max(0, Math.abs(py - b.y) - 14));
                penalty += Math.max(0, b.r - dist) ** 2 * 64;
              }
              const d = (py - ay) ** 2 + 2 * (px - ax) ** 2 + penalty;
              if (d < best) {
                best = d;
                x = px;
                y = py;
                found = true;
              }
            }
        }
      }
      if (!found && !primary) {
        tag.visible = false;
        if (c.zzz) c.zzz.visible = false;
        return;
      }
      if (primary) Object.assign(previous, { cat: c, w, h, x, y });
      const q = (placedNames[count] ??= {});
      q.x = x;
      q.y = y;
      q.pad = pad;
      count++;
      const dx = Math.round(x - anchorX),
        dy = Math.round(y - anchorY);
      if (dx || dy) {
        el.style.marginLeft = dx + 'px';
        el.style.marginTop = dy + 'px';
        shifted.add(el);
      } else if (shifted.delete(el)) {
        el.style.marginLeft = '';
        el.style.marginTop = '';
      }
    }
    if (followed) place(followed, true);
    else previous.cat = null;
    for (const c of neighbours) if (c !== followed) place(c, false);
  }
  // Leave the ascent side of the ruler clear until the jumping cat lands.
  // The gold tick stays on the ruler, and its text is still in the jump pad.
  let laneClear = false;
  function clearFlightLane() {
    const p = platformById[focusId];
    // Only the selected jump needs the airspace. Restore the island shortcuts
    // after landing, or immediately when the player leaves the jump view.
    const airborne =
      !!p && (owner.state === 'air' || residents.some((c) => c.platform === p.id && (c.state === 'air' || c.state === 'land')));
    if (airborne !== laneClear) {
      labelRenderer.domElement.classList.toggle('flight-clear', airborne);
      laneClear = airborne;
    }
    // Extend the clearance with the projection scale of the ruler itself.
    // Keep the height badge to the right of the cat as it somersaults.
    for (const stage of platforms) {
      const active = stage === p && airborne;
      // CSS2D 會走進隱藏的父物件，名牌要同時檢查開島狀態和是否已有成績。
      const visible = isOpen(stage.id) && (!p || stage === p);
      stage.markerTag.visible = visible && stage.marker.visible;
      stage.bestTag.visible = visible && stage.best.visible && !active;
      stage.markerTag.position.x = active ? 1.18 : 0.62;
    }
    if (airborne && owner.state !== 'air') owner.tag.visible = false;
  }

  // Keep the original route, action clocks and destinations. Only move the
  // walking rigs on the deck and paths. The ring, name, picking and camera
  // all use this same position, including transitions back to a fixed pose.
  const residents = presentCats();
  const walkers = [];
  const visibleAt = (c) => c.pavement?.at || c.pos;
  const passingRadius = 0.35;
  function deckDistance(x, z) {
    let d = 2;
    for (const [ax, az, bx, bz] of bridgeSegs) {
      if (x < Math.min(ax, bx) - d || x > Math.max(ax, bx) + d || z < Math.min(az, bz) - d || z > Math.max(az, bz) + d)
        continue;
      d = Math.min(d, segDist(x, z, ax, az, bx, bz));
    }
    return d;
  }
  function makeRoom(c, x, z) {
    const l = c.pavement,
      offX = x - c.pos.x,
      offZ = z - c.pos.z;
    if (offX * offX + offZ * offZ > 0.72 * 0.72) return false;
    // Leave space for paws at the water's edge.
    if (!onBridge(x, z, 0.415) && !walkable(x, z, true)) {
      const land = islandAt(x, z);
      if (
        !land ||
        fenced(land, x - land.cx, z - land.cz) ||
        edgeDist(land.local, x - land.cx, z - land.cz) < 0.15 ||
        blocked(land, x - land.cx, z - land.cz, 0.03)
      )
        return false;
    }
    l.at.x = x;
    l.at.z = z;
    return true;
  }
  // Near a fence or a box the normal direction can be blocked. Search both
  // tangents rather than letting the next step pass through the neighbour.
  function stepAside(c, dx, dz, amount, pass) {
    const a = c.pavement.at;
    if (makeRoom(c, a.x + dx * amount, a.z + dz * amount)) return true;
    if (pass === 0 || amount < 0.002) return false;
    for (const sign of [1, -1]) {
      if (makeRoom(c, a.x + (dx * 0.64 - dz * 0.87 * sign) * amount, a.z + (dz * 0.64 + dx * 0.87 * sign) * amount))
        return true;
    }
    return false;
  }
  function walkingRoom(dt) {
    walkers.length = 0;
    for (const c of residents) {
      const l = (c.pavement ??= { at: new THREE.Vector3(), ax: 0, az: 0 });
      l.at.copy(c.pos);
      if (c.path?.[c.pi]?.carton) l.at.y += 0.84 * c.hop;
      const ground = Math.abs(c.pos.y - TOP) < 0.08 && c.model.root.visible && !c.away && !c.spot?.box;
      if (!ground || (c.state === 'walk' && c.purpose === 'climb')) {
        l.ax = l.az = 0;
        continue;
      }
      l.walk = c.state === 'walk' && c.moving && c.hop < 0.035 && !c.path?.[c.pi]?.hop;
      l.x = Math.sin(c.heading);
      l.z = Math.cos(c.heading);
      l.r = Math.max(0.96, c.size || 1);
      if (l.walk) {
        // Establish two lanes before reaching the first plank. Keep right
        // through the exits even as the path bends back onto the island.
        const edge = deckDistance(c.pos.x, c.pos.z);
        const lane = passingRadius * (1 - THREE.MathUtils.smoothstep(edge, 0.53, 1.55));
        const f = 1 - Math.exp(-dt * 13);
        l.ax += (-l.z * lane - l.ax) * f;
        l.az += (l.x * lane - l.az) * f;
        if (l.ax * l.ax + l.az * l.az > 0.00001) makeRoom(c, c.pos.x + l.ax, c.pos.z + l.az);
      } else {
        l.ax = l.az = 0;
      }
      walkers.push(c);
    }
    // Two discs per cat model the body and the head separately. A single
    // centre disc would let two noses meet long before the paws do.
    for (let pass = 0; pass < 6; pass++) {
      let moved = false;
      for (let i = 0; i < walkers.length; i++) {
        const a = walkers[i],
          u = a.pavement;
        for (let j = i + 1; j < walkers.length; j++) {
          const b = walkers[j],
            v = b.pavement;
          if ((!u.walk && !v.walk) || Math.abs(u.at.x - v.at.x) > 1.4 || Math.abs(u.at.z - v.at.z) > 1.4) continue;
          for (let k = 0; k < 4; k++) {
            const ha = (k & 1) !== 0,
              hb = (k & 2) !== 0;
            const fa = (ha ? 0.245 : -0.055) * u.r,
              fb = (hb ? 0.245 : -0.055) * v.r;
            let dx = u.at.x + fa * u.x - v.at.x - fb * v.x,
              dz = u.at.z + fa * u.z - v.at.z - fb * v.z;
            const gap = (ha ? 0.29 : 0.237) * u.r + (hb ? 0.29 : 0.237) * v.r + 0.025;
            const d2 = dx * dx + dz * dz;
            if (d2 >= gap * gap) continue;
            const d = Math.sqrt(d2);
            if (d < 0.001) {
              dx = -u.z;
              dz = u.x;
            } else {
              dx /= d;
              dz /= d;
            }
            const shift = gap - d;
            const share = u.walk && v.walk ? 0.5 : 1;
            const ok = u.walk && stepAside(a, dx, dz, shift * share, pass);
            const other = ok ? share : 1;
            const done = v.walk && stepAside(b, -dx, -dz, shift * other, pass);
            if (!done && ok && share < 1) stepAside(a, dx, dz, shift * share, pass);
            moved = moved || ok || done;
          }
        }
      }
      if (!moved) break;
    }
    for (const c of walkers) {
      const l = c.pavement;
      if (!l.walk) continue;
      l.ax = l.at.x - c.pos.x;
      l.az = l.at.z - c.pos.z;
      c.model.root.position.x = l.at.x;
      c.model.root.position.z = l.at.z;
    }
  }

  // When traffic approaches, look down the lane early instead of waiting
  // for the other cat to cross the camera's line of sight.
  let passingUntil = -Infinity,
    passingTarget = null;
  function approachView(now) {
    const c = followed,
      u = c.pavement;
    if (!u?.walk || (c === passingTarget && now < passingUntil)) return false;
    for (const b of walkers) {
      if (b === c || !b.pavement.walk) continue;
      const v = b.pavement,
        dx = v.at.x - u.at.x,
        dz = v.at.z - u.at.z;
      if (dx * dx + dz * dz > 2.55 * 2.55 || dx * u.x + dz * u.z < 0.25 || u.x * v.x + u.z * v.z > 0.24) continue;
      if (Math.abs(dx * u.z - dz * u.x) > 1.2) continue;
      const radius = camera.position.distanceTo(controls.target);
      const front = new THREE.Vector3(u.x - 0.13 * u.z, 1.27, u.z + 0.13 * u.x).setLength(radius);
      const offset = chooseView(c, viewInsets, front);
      if (camera.position.clone().sub(controls.target).distanceToSquared(offset) > 0.08) {
        const shift = framedShift(offset, viewInsets);
        shift.y += eyeLevel(c);
        const target = u.at.clone().add(shift);
        startFlight(target.clone().add(offset), target, 380, { offset, shift });
      }
      passingTarget = c;
      passingUntil = now + 1650;
      return true;
    }
    return false;
  }

  // Tag visibility is built afresh by the normal game loop each frame.
  // Work in CSS pixels using the renderer's cached size and world matrices.
  const nameSize = new THREE.Vector2(),
    nmPoint = new THREE.Vector3();
  const neighbours = [...residents, owner, coach, teacher];
  const protectAreas = Array.from({ length: 1 + platforms.length * 2 }, () => ({ x: 0, y: 0, w: 0, h: 0 }));
  function clearSightLines() {
    if (!followed && !platformById[focusId]) return;
    renderer.getSize(nameSize);
    const hw = nameSize.x * 0.5,
      hh = nameSize.y * 0.5;
    let used = 0;
    if (followed?.model?.head?.isObject3D) {
      nmPoint.set(0, 0.082, -0.057).applyMatrix4(followed.model.head.matrixWorld);
      const radius = Math.min(
        hh * 0.55,
        Math.max(16, (0.34 * hh * camera.projectionMatrix.elements[5]) / Math.max(0.1, nmPoint.distanceTo(camera.position))),
      );
      nmPoint.project(camera);
      const a = protectAreas[used++];
      a.x = nmPoint.x * hw;
      a.y = -nmPoint.y * hh;
      a.w = radius;
      a.h = radius;
    }
    if (platformById[focusId])
      for (const p of platforms) {
        for (const tag of [p.markerTag, p.bestTag]) {
          if (!tag.parent.visible || !tag.visible) continue;
          nmPoint.setFromMatrixPosition(tag.matrixWorld).project(camera);
          if (Math.abs(nmPoint.z) > 1) continue;
          const a = protectAreas[used++];
          a.w = tag === p.markerTag ? 26 : 41;
          a.h = 14;
          a.x = nmPoint.x * hw + (1 - 2 * tag.center.x) * a.w;
          a.y = -nmPoint.y * hh;
        }
      }
    if (!used) return;
    for (const c of neighbours) {
      if (c === followed || !c.tag?.visible || !c.model?.root.visible) continue;
      nmPoint.setFromMatrixPosition(c.tag.matrixWorld).project(camera);
      const px = nmPoint.x * hw,
        py = -nmPoint.y * hh;
      const half = c === owner ? 62 : 48;
      for (let i = 0; i < used; i++) {
        const a = protectAreas[i];
        if (Math.abs(px - a.x) < a.w + half && Math.abs(py - a.y) < a.h + 19) {
          c.tag.visible = false;
          if (c.zzz) c.zzz.visible = false;
          break;
        }
      }
    }
  }

  function clearFollow() {
    if (followed) {
      followed.followed = false;
      followed.tagEl.classList.remove('cat-tag--strong');
    }
    followed = null;
    lastFollow = null;
    marker.visible = false;
  }

  let userCanJump = true;
  function setUser(p, on) {
    if (p.user === on) return;
    p.user = on;
    p.summonTimer = 0;
    if (!on) {
      if (p.charging !== null) {
        const cat = cats[p.charging];
        launch(cat, p, meterAt(p.level, cat.charge));
      } else if (p.ready !== null && cats[p.ready].state === 'ready') {
        cats[p.ready].timer = rand(0.4, 1);
      }
    }
  }

  function focus(id, insets = {}) {
    controls.maxPolarAngle=Math.PI*.45;
    clearFollow();
    focusId = id;
    labelRenderer.domElement.classList.toggle('visiting-high',id==='high');
    platforms.forEach((p) => setUser(p, p.id === id));
    show.user = id === 'stage';
    show.summonTimer = 0;
    if (id === 'track' && !race.user && race.phase === 'gather') {
      // 背景集合的逾時不算在玩家的等待時間內。
      race.t = 0;
      race.fill = 0;
    }
    race.user = id === 'track';
    race.summon = 0;
    if (race.user && race.phase === 'idle') race.next = Math.min(race.next, 0.3);
    diaryTimer = 0;
    studyTimer = 0;
    // 桐桐來看表演時，臺上那隻多待一會兒，等她按動作
    if (show.user && show.performer !== null && cats[show.performer].state === 'perform') {
      cats[show.performer].leaveAt = Math.max(cats[show.performer].leaveAt, clock.elapsedTime + 40);
    }
    const island = islandById[id];
    if (!island) {
      mode = 'overview';
      focusId = 'overview';
      startFlight(overview.position.clone(), overview.target.clone());
      return;
    }
    mode = id;
    const halfV = THREE.MathUtils.degToRad(camera.fov / 2);
    const visibleH = Math.max(0.3, 1 - ((insets.bottom || 0) + (insets.top || 0)) / Math.max(1, container.clientHeight));
    const visibleW = Math.max(0.3, 1 - ((insets.left || 0)+(insets.right || 0)) / Math.max(1, container.clientWidth));
    const halfH = Math.atan(Math.tan(halfV) * camera.aspect * visibleW);
    const halfVv = Math.atan(Math.tan(halfV) * visibleH);
    let target;
    let offset;
    if (island.kind === 'jump') {
      const p = platformById[id];
      const distance = Math.max((p.span / 2) / Math.tan(halfH), ((p.maxM + 2.2) / 2) / Math.tan(halfVv)) * 1.08;
      offset = new THREE.Vector3(0.12, 0.34, 1).normalize().multiplyScalar(distance);
      target = p.center.clone();
    } else if (island.kind === 'learn') {
      // 從課桌後面看黑板和老師
      const distance = Math.max(3.9 / Math.tan(halfH), 2.3 / Math.tan(halfVv)) * 1.05;
      offset = new THREE.Vector3(0.06, 0.72, 1).normalize().multiplyScalar(distance);
      target = W(island, 0.1, TOP + 0.75, -0.35);
    } else if (island.kind === 'home' || island.kind === 'owner') {
      // 鏡頭降到門口，屋頂印章、花圃和門前的貓可以一起入鏡。
      const home = island.kind === 'home';
      const distance = Math.max((home ? 3.7 : 3.55) / Math.tan(halfH), (home ? 2.85 : 2.39) / Math.tan(halfVv)) * 1.02;
      offset = new THREE.Vector3(home ? 0.28 : 0.16, 0.43, 1).normalize().multiplyScalar(distance);
      target = W(island, home ? -0.36 : 0, TOP + (home ? 1.16 : 0.88), home ? -0.44 : 0);
    } else if (island.kind === 'track') {
      // 從起跑線這一側看整條跑道
      const distance = Math.max(10.5 / Math.tan(halfH), 6.6 / Math.tan(halfVv)) * 1.05;
      offset = new THREE.Vector3(0, 0.95, 1).normalize().multiplyScalar(distance);
      target = W(island, TRACK.center.x, TOP + 0.3, TRACK.center.z);
    } else if (['adopt', 'exam', 'go'].includes(island.kind)) {
      // 從門前看小房子、門口的人和廣場
      const distance = Math.max(3.4 / Math.tan(halfH), 2.6 / Math.tan(halfVv)) * 1.05;
      offset = new THREE.Vector3(0.12, 0.55, 1).normalize().multiplyScalar(distance);
      target = W(island, 0, TOP + 0.85, 0);
    } else if (island.kind === 'shop') {
      // 從攤子前面看櫃檯和店員
      const distance = Math.max(3.3 / Math.tan(halfH), 2.5 / Math.tan(halfVv)) * 1.05;
      offset = new THREE.Vector3(0.1, 0.5, 1).normalize().multiplyScalar(distance);
      target = W(island, 0, TOP + 0.95, -0.1);
    } else if (island.kind === 'stage') {
      // 從觀眾席後面看舞臺
      const distance = Math.max(3.1 / Math.tan(halfH), 1.9 / Math.tan(halfVv)) * 1.05;
      offset = new THREE.Vector3(0.08, 0.5, 1).normalize().multiplyScalar(distance);
      target = W(island, 0, TOP + 0.75, -0.35);
    } else {
      // 新加的島比較長，用最遠的角來算，整座島才放得進畫面
      const far = Math.max(...island.local.map((p) => Math.hypot(p.x, p.z)));
      const reach = (['boxes', 'diary', 'combo'].includes(island.kind) ? far * 0.82 : island.radius * 0.85) + 0.6;
      const distance = Math.max(reach / Math.tan(halfH), (reach * 0.8) / Math.tan(halfVv)) * 1.05;
      offset = new THREE.Vector3(0.2, 0.85, 1).normalize().multiplyScalar(distance);
      target = new THREE.Vector3(island.cx, TOP + (island.kind === 'rank' ? 1.0 : 0.4), island.cz);
    }
    if(island.kind==='jump' && (insets.right || container.clientWidth<390)) {
      const room=container.clientWidth-(insets.right||0)-(insets.left||0);
      const reserve=insets.right?THREE.MathUtils.clamp(312-room,0,86):Math.min(48,(390-room)*.8);
      insets={...insets,right:(insets.right||0)+reserve};
    }
    target.add(framedShift(offset, insets));
    startFlight(target.clone().add(offset), target);
  }

  // index 是貓的編號，或 'coach' 跟著教練
  function follow(index, insets = {}) {
    const cat = index === 'coach' ? coach : index === 'owner' ? owner : cats[index];
    if (!cat || !cat.model) return false;
    clearFollow();
    platforms.forEach((p) => setUser(p, false));
    show.user = false;
    race.user = false;
    labelRenderer.domElement.classList.remove('visiting-high');
    focusId = 'follow';
    cat.followed = true;
    cat.tagEl.classList.add('cat-tag--strong');
    followed = cat;
    marker.visible = true;
    mode = 'follow';
    if(cat.state==='inside')leaveHouse(cat);
    if(cat.state==='rest'&&cat.spot?.box)cat.peekT=Math.max(cat.peekT||0,3);
    const offset = chooseView(cat,insets);
    const shift = framedShift(offset, insets);
    shift.y+=eyeLevel(cat);
    const target = visibleAt(cat).clone().add(shift);
    startFlight(target.clone().add(offset), target, FLY_MS, { offset, shift });
    if (reducedMotion) lastFollow = visibleAt(cat).clone();
    return true;
  }

  // ---------- 點選 ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downAt = null;
  function onPointerDown(event) {
    downAt = { x: event.clientX, y: event.clientY };
  }
  function onPointerUp(event) {
    if (!downAt || Math.hypot(event.clientX - downAt.x, event.clientY - downAt.y) > 8) return;
    downAt = null;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pickables, false).find(({ object }) => {
      for (let node = object; node; node = node.parent) if (!node.visible) return false;
      return true;
    });
    // 直接點到貓、教練、老師、黑板或講台就算數；黑板、講台不用讓給旁邊的貓
    if (hit && ['cat', 'coach', 'teacher', 'owner', 'ownerHome', 'shop', 'board', 'podium', 'goMatch', 'goTeacher','facility'].includes(hit.object.userData.pick.type)) {
      pickHandlers.forEach((cb) => cb(hit.object.userData.pick));
      return;
    }
    // 小朋友的手指點不準：鏡頭夠近時，點在貓旁邊 36 像素內也算點到牠
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;
    let near = null;
    let nearest = 36;
    for (const cat of cats.concat([coach, teacher], owner.model ? [owner] : [])) {
      if (!cat.model.root.visible || camera.position.distanceTo(cat.pos) > 26) continue;
      screenPoint.set(visibleAt(cat).x, cat.pos.y + cat.hop + 0.25 * cat.size, visibleAt(cat).z).project(camera);
      if (screenPoint.z > 1) continue;
      const d = Math.hypot(((screenPoint.x + 1) / 2) * rect.width - px, ((1 - screenPoint.y) / 2) * rect.height - py);
      if (d < nearest) {
        nearest = d;
        near = cat;
      }
    }
    let pick = near ? (near === coach ? { type: 'coach' } : near === teacher ? { type: 'teacher' } : near === owner ? { type: 'owner' } : { type: 'cat', index: near.index }) : hit && hit.object.userData.pick;
    // 點到島的地面：連點到的位置一起給，島主才知道要走去哪裡
    if (pick && pick.type === 'island' && hit) pick = { ...pick, point: hit.point.clone() };
    if (pick) pickHandlers.forEach((cb) => cb(pick));
  }
  const screenPoint = new THREE.Vector3();
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  // ---------- 主迴圈 ----------
  let concert = null;
  let frame = 0;
  function render(now) {
    frame = requestAnimationFrame(render);
    if (concert) {
      clock.oldTime = performance.now();
      concert.frame();
      return;
    }
    const dt = Math.min(0.05, clock.getDelta());
    const t = clock.elapsedTime;
    platforms.forEach((p) => stepPlatform(p, dt));
    stepShow(dt);
    stepDiary(dt);
    stepLearn(dt);
    stepRace(dt);
    stepBoard(dt);
    for (const cat of cats) {
      if (cat.away) continue;
      updateCat(cat, dt);
      applyPose(cat, dt, t);
    }
    stepAdopt(dt, t);
    stepSites(dt);
    updateCoach(dt);
    applyPose(coach, dt, t);
    updateTeacher(dt);
    applyPose(teacher, dt, t);
    updateOwner(dt, t);
    stepShop(dt, t);
    walkingRoom(dt);
    if(islandTutor)animateBear(islandTutor,t,reducedMotion);
    // 整隻躲起來的貓，紙箱偶爾會晃一晃
    boxSpots.forEach((spot) => {
      const cat = spot.occupant !== null ? cats[spot.occupant] : null;
      const hiding = !reducedMotion && cat && cat.spot === spot && cat.state === 'rest' && cat.pose === 'hide';
      const wobble = hiding && Math.sin(t * 0.8 + spot.index) > 0.72 ? Math.sin(t * 22) * 0.07 : 0;
      spot.box.rotation.z = damp(spot.box.rotation.z, wobble, 14, dt);
    });
    if (flight) {
      const k = Math.min(1, (now - flight.start) / flight.duration);
      const e = easeOutQuart(k);
      if (flight.follow && followed) {
        flight.toTarget = visibleAt(followed).clone().add(flight.follow.shift);
        flight.toPosition = flight.toTarget.clone().add(flight.follow.offset);
      }
      camera.position.lerpVectors(flight.fromPosition, flight.toPosition, e);
      controls.target.lerpVectors(flight.fromTarget, flight.toTarget, e);
      if (k >= 1) {
        flight = null;
        lastFollow = followed ? visibleAt(followed).clone() : null;
      }
    } else if (followed && lastFollow) {
      const dx = visibleAt(followed).x - lastFollow.x;
      const dy = visibleAt(followed).y - lastFollow.y;
      const dz = visibleAt(followed).z - lastFollow.z;
      camera.position.x += dx;
      camera.position.y += dy;
      camera.position.z += dz;
      controls.target.x += dx;
      controls.target.y += dy;
      controls.target.z += dz;
      lastFollow.copy(visibleAt(followed));
    }
    if(followed&&!flight&&!approachView(now))guardView(now);
    if(followed){
      marker.visible=!(followed.state==="walk"&&(followed.purpose==="climb"||followed.purpose==="exit"||followed.path?.[followed.pi]?.hop))&&!followed.spot?.box && !followed.path?.[followed.pi]?.carton && !nearParcel(visibleAt(followed),.74);
    }
    if (followed) marker.position.set(visibleAt(followed).x, visibleAt(followed).y + 0.02, visibleAt(followed).z);
    // 名牌：鏡頭近才出現；正在跳臺上的貓、被跟著的貓一定顯示
    const focusPlatform = platformById[focusId];
    for (const cat of cats) {
      const onStage = focusPlatform && cat.platform === focusPlatform.id && ['ready', 'crouch', 'air', 'land'].includes(cat.state);
      const performing = focusId === 'stage' && show.performer === cat.index;
      const racing = focusId === 'track' && race.top.includes(cat.index);
      cat.tag.visible = cat.model.root.visible && (cat.followed || onStage || performing || racing || camera.position.distanceTo(cat.pos) < TAG_DISTANCE);
      if (cat.zzz) cat.zzz.visible = cat.tag.visible;
    }
    owner.tag.visible = !!owner.model && owner.model.root.visible;
    coach.tag.visible = coach.followed || camera.position.distanceTo(coach.pos) < TAG_DISTANCE * 1.4;
    teacher.tag.visible = teacher.model.root.visible && camera.position.distanceTo(teacher.pos) < TAG_DISTANCE * 1.4;
    for (let i = transient.length - 1; i >= 0; i--) {
      if (t > transient[i].until) {
        transient[i].object.removeFromParent();
        transient.splice(i, 1);
      }
    }
    kois.forEach((koi) => stepKoi(koi, dt));
    if (!reducedMotion) {
      stepSeaFish(dt);
    }
    controls.update();
    weather.step(dt);
    landscape(t);
    models?.draw(t);
    clearFlightLane();
    renderer.render(scene, camera);
    labels.place(camera, camera.position.distanceTo(controls.target), !!platformById[focusId] && isOpen(focusId));
    tickScores(t);
    clearSightLines();
    placeNames();
    labelRenderer.render(scene, camera);
  }

  function stepSeaFish(dt) {
    seaFish.splashT += dt;
    splash.material.opacity = Math.max(0, 0.7 - seaFish.splashT * 0.9);
    splash.scale.setScalar(1 + seaFish.splashT * 2.2);
    if (!seaFish.active) {
      seaFish.next -= dt;
      if (seaFish.next > 0) return;
      const island = pickOne(islands);
      const a = random() * TAU;
      const reach = rayToEdge(island.local, Math.cos(a), Math.sin(a)) + 1.3 + random() * 1.5;
      seaFish.from.set(island.cx + Math.cos(a) * reach, 0, island.cz + Math.sin(a) * reach);
      const b = a + (random() < 0.5 ? 1 : -1) * Math.PI / 2;
      seaFish.to.set(seaFish.from.x + Math.cos(b) * 1.6, 0, seaFish.from.z + Math.sin(b) * 1.6);
      seaFish.t = 0;
      seaFish.active = true;
      jumper.visible = true;
      splash.position.set(seaFish.from.x, 0.02, seaFish.from.z);
      seaFish.splashT = 0;
      return;
    }
    seaFish.t += dt / 1.1;
    const k = Math.min(1, seaFish.t);
    jumper.position.lerpVectors(seaFish.from, seaFish.to, k);
    jumper.position.y = Math.sin(Math.PI * k) * 1.4 - 0.1;
    jumper.rotation.set(0, Math.atan2(seaFish.to.x - seaFish.from.x, seaFish.to.z - seaFish.from.z), 0);
    jumper.rotateX(-Math.cos(Math.PI * k) * 1.1);
    if (k >= 1) {
      seaFish.active = false;
      jumper.visible = false;
      seaFish.next = 3 + random() * 5;
      splash.position.set(seaFish.to.x, 0.02, seaFish.to.z);
      seaFish.splashT = 0;
    }
  }

  if (reducedMotion) camera.position.copy(overview.position);
  else startFlight(overview.position.clone(), overview.target.clone(), INTRO_MS);
  frame = requestAnimationFrame(render);

  // 字型載入後重畫看板、身高尺、招牌上的字
  if (document.fonts && document.fonts.load) {
    Promise.all([document.fonts.load(`40px ${FONT}`, '桐這次跳最高'), document.fonts.load(`600 40px ${NUM_FONT}`, '0123456789')])
      .catch(() => {})
      .then(() => textures.forEach((texture) => texture.userData.repaint()));
  }

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    camera.aspect = width / Math.max(1, height);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    labelRenderer.setSize(width, height);
    fitOverview();
    controls.maxDistance = Math.max(110, overview.distance * 1.15);
    if (mode === 'overview' && !flight) {
      camera.position.copy(overview.position);
      controls.target.copy(overview.target);
    }
  }

  // ---------- 給介面用的 ----------
  function press() {
    const p = platformById[focusId];
    if (!p || p.ready === null) return false;
    const cat = cats[p.ready];
    if (cat.state !== 'ready') return false;
    cat.state = 'crouch';
    cat.charge = 0;
    cat.crouchAmt = 0;
    cat.byTong = true;
    p.charging = cat.index;
    return true;
  }

  function release() {
    const p = platformById[focusId];
    if (!p || p.charging === null) return null;
    const cat = cats[p.charging];
    const power = meterAt(p.level, cat.charge);
    launch(cat, p, power);
    return { power, cat: cat.index };
  }

  function platformView(id) {
    const p = platformById[id];
    if (!p) return null;
    const readyCat = p.ready !== null ? cats[p.ready] : null;
    return {
      level: p.level,
      ready: readyCat && readyCat.state === 'ready' ? readyCat.index : null,
      charging: p.charging,
      meter: p.charging !== null ? meterAt(p.level, cats[p.charging].charge) : 0,
      climber: p.climber,
      queue: p.queue.slice(),
      incoming: p.incoming.size,
    };
  }

  function islandOf(cat) {
    if (cat.away) return null;
    if (['queue', 'ready', 'crouch', 'air', 'land'].includes(cat.state) || cat.purpose === 'climb' || cat.purpose === 'exit') return cat.platform;
    if (cat.state === 'chat') return nodes[cat.node] ? nodes[cat.node].island : null;
    if (cat.state === 'perform' || cat.purpose === 'climbStage' || cat.purpose === 'exitStage') return 'stage';
    if (['raceWait', 'race', 'raceDone'].includes(cat.state) || cat.purpose === 'raceLine') return 'track';
    if (cat.state === 'walk') return null;
    if (cat.state === 'inside') return 'home';
    return nodes[cat.node] ? nodes[cat.node].island : null;
  }

  function catInfo(index) {
    const cat = cats[index];
    if (!cat) return null;
    return {
      doing: cat.doing, island: islandOf(cat), sleeping: cat.pose === 'sleep', inside: cat.state === 'inside',
      lost: cat.state === 'lost', hiding: cat.state === 'rest' && !!cat.spot && cat.spot.kind === 'box',
      writing: cat.state === 'rest' && !!cat.spot && cat.spot.kind === 'diary', performing: cat.state === 'perform',
    };
  }

  // ---------- 表演區、紙箱、日記、教練給介面用的 ----------
  function stageView() {
    const cat = show.performer !== null ? cats[show.performer] : null;
    return {
      performer: cat ? cat.index : null,
      ready: !!cat && cat.state === 'perform',
      trick: cat && cat.trick ? cat.trick.name : null,
      waiting: show.waiting,
      audience: audienceCats().length,
    };
  }

  // 桐桐按了動作鈕：臺上的貓馬上做（正在做的動作快做完了才換下一個）
  function stageTrick(name) {
    const cat = show.performer !== null ? cats[show.performer] : null;
    if (!cat || cat.state !== 'perform' || !TRICKS[name]) return false;
    if (cat.trick && cat.trick.name !== 'bow' && cat.trick.t < cat.trick.dur * 0.7) return false;
    cat.leaving = false;
    startTrick(cat, name);
    cat.leaveAt = Math.max(cat.leaveAt, clock.elapsedTime + 15);
    return true;
  }

  function stageClap() {
    const count = cheerAudience(true);
    const cat = show.performer !== null ? cats[show.performer] : null;
    if (cat && cat.state === 'perform') {
      cat.claps += 1;
      say(cat, '♥', 1.5, 'heart');
      if (!cat.trick) startTrick(cat, 'bow');
      cat.leaveAt = Math.max(cat.leaveAt, clock.elapsedTime + 12);
    }
    return count;
  }

  // 跑步比賽給介面用的：phase 是 idle、gather、ready、countdown、running、finish
  function raceView() {
    return {
      phase: race.phase,
      count: race.count,
      total: race.runners.length,
      lanes: TRACK.lanes,
      arrived: race.runners.filter((i) => cats[i].state === 'raceWait').length + (race.ownerIn && owner.state === 'raceWait' ? 1 : 0),
      standing: raceStanding(),
      ownerIn: race.ownerIn === true,
      ownerIndex: owner.index,
    };
  }

  // 桐桐按「開始比賽」
  function raceStart() {
    if (race.phase !== 'ready') return false;
    startCountdown();
    return true;
  }

  // 點紙箱：有貓就探頭出來，沒有就冒一句「空的！」
  function peekBox(index) {
    const spot = spots[index];
    if (!spot || !spot.box) return null;
    const cat = spot.occupant !== null ? cats[spot.occupant] : null;
    if (cat && cat.spot === spot && cat.state === 'rest') {
      cat.peekT = 1.8;
      return cat.index;
    }
    const el = document.createElement('div');
    el.className = 'speech speech--small';
    el.textContent = '空的！';
    const wrap = document.createElement('div');
    wrap.append(el);
    const bubble = new CSS2DObject(wrap);
    spot.box.getWorldPosition(bubble.position);
    bubble.position.y += 0.6;
    scene.add(bubble);
    transient.push({ object: bubble, until: clock.elapsedTime + 1.4 });
    return null;
  }

  function writers() {
    return cats.filter((c) => c.state === 'rest' && c.spot && c.spot.kind === 'diary').map((c) => c.index);
  }

  function coachInfo() {
    return { doing: coach.doing, sent: coach.sent, following: coach.followed };
  }

  function islandCats(id) {
    return cats.filter((cat) => islandOf(cat) === id).map((cat) => cat.index);
  }

  function meow(index) {
    const cat = cats[index];
    if (!cat) return;
    cat.nodT = 0.7;
    if (cat.state === 'rest' && cat.spot && cat.spot.kind === 'box') cat.peekT = 1.8;
    const el = document.createElement('div');
    el.className = 'meow';
    el.textContent = '喵～';
    const wrap = document.createElement('div');
    wrap.append(el);
    const bubble = new CSS2DObject(wrap);
    bubble.position.set(0, 0.85, 0);
    cat.model.root.add(bubble);
    transient.push({ object: bubble, until: clock.elapsedTime + 1.6 });
    if (hooks.sound) hooks.sound('meow', null, index);
  }

  // app 給的成績摘要：冠軍（前三名的貓）、每座跳臺最高紀錄、看板前五名
  let boardReady = false;
  function updateBoard({ champions: list = [], best = {}, top = [], raceTop = [] }) {
    champions = list.slice(0, 3);
    const instant = !boardReady;
    boardReady = true;
    cats.forEach((cat) => {
      // 本機排行榜可能有另一張島主卡的成績。保留名次，但不把未領養的貓放上頒獎臺。
      if (cat.away) return;
      const k = championSlot(cat);
      cat.model.crown.visible = k === 0;
      cat.tagEl.classList.toggle('cat-tag--gold', k === 0);
      cat.tagEl.classList.toggle('cat-tag--silver', k === 1);
      cat.tagEl.classList.toggle('cat-tag--bronze', k === 2);
      if (k === null) return;
      if (instant && cat.state !== 'air' && cat.state !== 'perform') {
        placeOnPodium(cat, k);
      } else if (cat.state === 'idle' || cat.state === 'rest' || cat.state === 'lost' || cat.state === 'stageWait') {
        decide(cat);
      } else if (cat.state === 'queue') {
        const p = platformById[cat.platform];
        if (p) p.queue = p.queue.filter((i) => i !== cat.index);
        decide(cat);
      }
    });
    platforms.forEach((p) => {
      const record = best[p.level];
      p.best.visible = !!record;
      if (record) {
        p.best.position.y = record.cm / 100;
        p.bestEl.textContent = `最高 ${record.cm}`;
      }
    });
    boardRows = top;
    raceRows = raceTop;
    repaintRankBoard();
  }

  function repaintRankBoard() {
    const rank = islands.find((island) => island.kind === 'rank');
    if (rank && rank.boardTexture) rank.boardTexture.userData.repaint();
  }

  // 排行榜島的看板：有跑步成績才換著秀，每 8 秒換一次
  function stepBoard(dt) {
    if (!raceRows.length) return;
    boardFlip -= dt;
    if (boardFlip > 0) return;
    boardFlip = 8;
    boardMode = boardMode === 'jump' ? 'race' : 'jump';
    repaintRankBoard();
  }

  // ---------- 施工中：還沒開放的島用柵欄圍起來，裡面是灰灰的工地，看不出來是什麼島 ----------
  // 柵欄在環島步道的裡面，外圍的草地、步道和橋照樣可以走（要去別的島不用繞路）；開放的時候柵欄和工地沉到地下
  const sites = new Map();
  const siteMats = {
    post: mat(0xfff0cf),
    red: mat(0xec6747),
    white: mat(0xf7f7f2),
    cone: mat(0xf08a24),
    block: mat(0x9c9c96),
    blockDark: mat(0x85857f),
    stripeY: mat(0xf2c230),
    stripeK: mat(0x594054),
  };
  const makeCone=PS.cone,makeBarrier=PS.blockade;
  function makeSite(island) {
    const site = new THREE.Group();
    site.position.set(island.cx, 0, island.cz);
    const pick = { type: 'island', id: island.id };
    const r = mulberry32(island.index * 977 + 31);
    // 灰灰的工地地面
    const ground = flatMesh(shapeOf(scalePts(island.fence, 0.99)), 0xa7a7a1, TOP + 0.016);
    ground.material = siteFloor;
    site.add(ground);
    // 柵欄：白色柱子、紅白相間的兩條橫桿
    const pts = island.fence;
    let k = 0;
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length];
      const len = Math.hypot(q.x - p.x, q.z - p.z);
      const n = Math.max(1, Math.round(len / 0.55));
      for (let j = 0; j < n; j++) {
        const ax = p.x + ((q.x - p.x) * j) / n;
        const az = p.z + ((q.z - p.z) * j) / n;
        const bx = p.x + ((q.x - p.x) * (j + 1)) / n;
        const bz = p.z + ((q.z - p.z) * (j + 1)) / n;
        put(site, makeMesh(new THREE.BoxGeometry(0.07, 0.62, 0.07), siteMats.post), ax, TOP + 0.31, az);
        if (j === 0) put(site, makeMesh(new THREE.SphereGeometry(0.066, 7, 5), siteMats.stripeY), ax, TOP + 0.635, az);
        const seg = Math.hypot(bx - ax, bz - az);
        const angle = Math.atan2(bz - az, bx - ax);
        [0.27, 0.5].forEach((y, row) => {
          const rail = put(site, makeMesh(new THREE.BoxGeometry(seg, 0.08, 0.035), (k + row) % 2 ? siteMats.white : siteMats.red, false), (ax + bx) / 2, TOP + y, (az + bz) / 2);
          rail.rotation.y = -angle;
        });
        k++;
      }
    });
    // 工地裡的東西：三角錐、一堆灰磚、路障
    const inside = (x, z, pad) => insidePoly(island.fence, x, z) && edgeDist(island.fence, x, z) > pad;
    const spotAt = (pad) => {
      for (let t = 0; t < 40; t++) {
        const x = (r() - 0.5) * island.radius * 1.4;
        const z = (r() - 0.5) * island.radius * 1.4;
        if (inside(x, z, pad)) return [x, z];
      }
      return [0, 0];
    };
    const cones = Math.max(3, Math.round(island.radius * 1.2));
    for (let i = 0; i < cones; i++) {
      const [x, z] = spotAt(0.3);
      put(site, makeCone(), x, TOP, z);
    }
    const [bx, bz] = spotAt(0.7);
    const pile = new THREE.Group();
    [[0, 0, 0], [0.3, 0, 0.05], [-0.28, 0, -0.04], [0.02, 1, 0.02], [0.3, 1, 0], [0.15, 2, 0.02]].forEach(([x, layer, z], i) => {
      put(pile, makeMesh(softBox(0.28, 0.16, 0.2), i % 2 ? siteMats.block : siteMats.blockDark), x, 0.08 + layer * 0.16, z);
    });
    pile.rotation.y = r() * TAU;
    put(site, pile, bx, TOP, bz);
    const [rx, rz] = spotAt(0.6);
    const barrier = put(site, makeBarrier(), rx, TOP, rz);
    barrier.rotation.y = r() * TAU;
    batchSite(site);
    pickable(site, pick);
    scene.add(site);
    return { group: site, opening: -1 };
  }
  // 開放的動畫：柵欄和工地慢慢沉下去，兩秒後拿掉
  function stepSites(dt) {
    sites.forEach((site, id) => {
      if (site.opening < 0) return;
      site.opening += dt;
      const k = Math.min(1, site.opening / 2);
      site.group.position.y = -k * 0.9;
      if (k >= 1) {
        scene.remove(site.group);
        site.group.traverse((o) => {
          const i = pickables.indexOf(o);
          if (i >= 0) pickables.splice(i, 1);
          if (o.isMesh) o.geometry.dispose();
        });
        sites.delete(id);
      }
    });
  }
  // 柵欄裡面（還沒開放的島）不能走進去
  function fenced(island, lx, lz) {
    return (!isOpen(island.id) || island.def.construction) && insidePoly(island.fence, lx, lz);
  }

  // 開放的島：need 是 { 島 id: 還要幾隻貓 }，0 或沒寫就是開了。
  // 沒開的島圍著柵欄、在施工，名牌只寫「？？？」，下面用貓的圖示和數字（現在幾隻／要幾隻）；開了才看得到名字
  function setOpen(need) {
    openIds = new Set(islands.filter((island) => !(need[island.id] > 0)).map((island) => island.id));
    islands.forEach((island) => {
      const left = need[island.id] > 0 ? need[island.id] : 0;
      const goal = UNLOCK[island.id] || 0;
      island.pill.classList.toggle('island-pill--locked', !!left);
      const construction = !!island.def.construction;
      island.pillName.textContent = left ? '？？？' : construction ? `${island.name}・施工中` : island.name;
      if (island.pillStars) island.pillStars.textContent = left ? '' : '★'.repeat(LEVELS[island.def.level].stars);
      island.pill.setAttribute('aria-label', left ? `施工中的島，島上有 ${goal - left} 隻貓` + (construction ? `，${goal} 隻可以到外圍看看` : `，要 ${goal} 隻才開放`) : island.pillName.textContent);
      island.pillNeed.hidden = !left;
      if (left) island.pillNeed.innerHTML = needBadge(goal - left, goal);
      else island.pillNeed.replaceChildren();
      // 島上的設施：還沒開放就藏起來，名牌留著
      island.group.children.forEach((child) => {
        if (island.terrain.has(child) || child.isCSS2DObject) return;
        child.visible = !left && !construction;
        // 網頁做的小標籤（身高尺上的高度）不會跟著上一層藏起來，要自己藏
        child.traverse((o) => {
          if (o.isCSS2DObject) o.visible = !left && !construction;
        });
      });
      const site = sites.get(island.id);
      if ((left || construction) && !site) sites.set(island.id, makeSite(island));
      else if (!left && !construction && site && site.opening < 0) {
        // 剛開的島要有拆柵欄的動畫；一打開網頁就已經開的島直接拿掉
        site.opening = setOpen.ready && !reducedMotion ? 0 : 2;
      }
    });
    setOpen.ready = true;
  }

  // 領養的貓到了：從領養屋門口走出來，先在附近逛逛
  function arrive(index) {
    const cat = cats[index];
    if (!cat || !cat.away) return;
    cat.away = false;
    // 這次開島之後才領養的貓，也要加入避讓和名牌排版。
    residents.push(cat);
    neighbours.push(cat);
    cat.model.root.visible = true;
    const node = adopt.arriveNode ?? pickOne(openIslands()[0].ringNodes);
    cat.node = node;
    cat.pos.copy(nodes[node].v);
    cat.heading = 0;
    cat.targetHeading = 0;
    Object.assign(cat.pp, POSES.stand);
    idle(cat, 2.5, 4, 'stand');
    cat.doing = '剛搬來島上，在貓貓領養島看看新家';
    say(cat, '喵～', 2);
  }

  function dispose() {
    cancelAnimationFrame(frame);
    weather.dispose();
    labels.dispose();
    results.remove();
    renderer.domElement.removeEventListener('pointerdown', onPointerDown);
    renderer.domElement.removeEventListener('pointerup', onPointerUp);
    controls.dispose();
    // 材質和幾何會在同場景重用，統一在場景結束時各釋放一次。
    const resources = new Set(textures);
    scene.traverse((obj) => {
      if (obj.geometry) resources.add(obj.geometry);
      if (obj.isInstancedMesh) resources.add(obj);
      if (!obj.material) return;
      for (const material of [obj.material].flat()) {
        resources.add(material);
        if (material.map) resources.add(material.map);
      }
    });
    for (const resource of resources) resource.dispose();
    renderer.dispose();
    container.replaceChildren();
  }

  return {
    focus,
    setWeather: weather.setWeather,
    follow,
    clearFollow,
    press,
    release,
    platformView,
    catInfo,
    islandCats,
    meow,
    updateBoard,
    concert(factory) {
      if (!models || concert) throw new Error('請重新整理，讓貓貓穿好新衣服');
      const active = factory({ renderer, models, poses: POSES, reducedMotion });
      concert = active;
      return () => {
        if (concert !== active) return;
        concert = null;
        active.dispose();
        resize();
      };
    },
    stageView,
    stageTrick,
    stageClap,
    raceView,
    raceStart,
    raceJoin,
    raceBoost,
    setOwnerLook,
    setOwnerName,
    ownerWalkTo,
    ownerStick,
    ownerGoIsland,
    ownerSit,
    ownerSleep,
    ownerEat,
    shopSay,
    setOpen,
    isOpen,
    arrive,
    adoptSay,
    adoptAway(on) {
      adopt.away = !!on;
    },
    setUserCanJump(on) {
      userCanJump = !!on;
    },
    ownerCanSit: (id) => !!owner.model && seatsOn(id).length > 0,
    ownerStage,
    ownerTrick,
    ownerCheer,
    ownerCushion,
    ownerJumpView,
    ownerJumpPress,
    ownerJumpRelease,
    chatStart,
    chatEnd,
    chatPet,
    peekBox,
    writers,
    coachInfo,
    teacherSay,
    note(index, data) {
      if (cats[index]) emit(cats[index], data);
    },
    setClass(indices) {
      learn.classCats = new Set(indices);
    },
    // 講桌上還沒改的作業張數；學習數學島還沒開放就不顯示
    setPile(n) {
      const el = learn.pileEl;
      if (!el) return;
      const show = n > 0 && isOpen('learn');
      if (el.hidden !== !show) el.hidden = !show;
      const html = `${PAPER_ICON}<b>${n}</b>`;
      if (show && el.dataset.n !== String(n)) {
        el.dataset.n = String(n);
        el.innerHTML = html;
        el.setAttribute('aria-label', `講桌上有 ${n} 張作業可以改`);
      }
    },
    onPick(cb) {
      pickHandlers.push(cb);
    },
    get focusId() {
      return focusId;
    },
    resize,
    dispose,
  };
}
