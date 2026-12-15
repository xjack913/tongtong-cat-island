import * as THREE from 'three';
import { mulberry32 } from './logic.js';

const PALETTES = {
  dawn: { sky: 0xf4c5a4, water: 0x8dbbbe, far: 0x8f88aa, near: 0x708d8b, light: 0xffd4ae, sun: 1.65, ambient: 1.1 },
  day: { sky: 0xbdeaf9, water: 0xb5e5e1, far: 0x9ccad4, near: 0x79bab3, light: 0xfff1dd, sun: 2.5, ambient: 1.25 },
  dusk: { sky: 0xe6a598, water: 0x789bb3, far: 0x8984a9, near: 0x6a7c90, light: 0xffc199, sun: 1.5, ambient: 1.05 },
  night: { sky: 0x26365c, water: 0x375c78, far: 0x485779, near: 0x395573, light: 0xbbd1ff, sun: 0.52, ambient: 0.93 },
};
const OVERCAST = { sky: 0x9db5c9, water: 0x688fa7, far: 0x8395a7, near: 0x647d88, light: 0xd8e6f4 };

// 兩圈小山包圍群島。用頂點色畫出水氣、樹林和受光面，不用環景貼圖。
function ridge(radius, height, seed) {
  const random = mulberry32(seed);
  const points = [],
    colors = [],
    faces = [];
  const count = 22;
  for (let i = 0; i < count; i++) {
    const angle = ((i + random() * 0.36) * 2 * Math.PI) / count;
    const x = Math.cos(angle),
      z = Math.sin(angle);
    const h = height * (0.36 + 0.64 * random());
    const w = radius * (0.104 + random() * 0.101);
    const depth = w * 0.58,
      range = radius + random() * 7;
    const base = points.length / 3;
    // Round the summit and stretch out the foot of each hill.
    for (let j = 0; j <= 6; j++) {
      const t = j / 6,
        k = Math.cos(t * Math.PI * 0.5);
      for (let a = 0; a <= 16; a++) {
        const f = (Math.PI * a) / 8;
        const r = range + Math.sin(f) * depth * k;
        const u = Math.cos(f) * w * k * (1 - 0.39 * t);
        points.push(x * r - z * u, h * Math.sin(t * Math.PI * 0.5) - 0.52, z * r + x * u);
        const l = 0.89 + 0.18 * Math.cos(f) * k + 0.2 * t;
        colors.push(l * (0.86 + 0.36 * t), l * (0.94 + 0.18 * t), l * (1.1 - 0.21 * t));
        if (j === 6 || a === 16) continue;
        const p = base + j * 17 + a;
        faces.push(p, p + 17, p + 1, p + 1, p + 17, p + 18);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(faces);
  return new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      fog: false,
      transparent: true,
    }),
  );
}

function sunTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(64, 64, 15, 64, 64, 63);
  glow.addColorStop(0, 'rgba(255,255,255,.75)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(64, 64, 28, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

export function createWeatherScene({ scene, camera, water, sun, ambient, fill, clouds, controls, reducedMotion }) {
  const far = ridge(85, 11, 762);
  const near = ridge(58, 6, 247);
  const sky = new THREE.Color(PALETTES.day.sky);
  scene.background = sky;
  const texture = sunTexture();
  const disk = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      color: 0xffdf92,
      fog: false,
      depthTest: true,
      depthWrite: false,
      transparent: true,
      toneMapped: false,
    }),
  );
  // 遠景先畫，避免近處的透明招牌或雲層在山頭留下矩形缺口。
  disk.renderOrder = -50;
  far.renderOrder = -40;
  near.renderOrder = -30;
  const count = 440;
  const random = mulberry32(7624);
  const drops = Array.from({ length: count }, () => [random() - 0.5, random() * 13, random() - 0.5, 8 + random() * 4]);
  const rainVertices = new THREE.Float32BufferAttribute(new Float32Array(count * 6), 3).setUsage(THREE.DynamicDrawUsage);
  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute('position', rainVertices);
  const rainMaterial = new THREE.LineBasicMaterial({
    color: 0xd5edff,
    transparent: true,
    opacity: 0.66,
    depthWrite: false,
    fog: false,
  });
  const rain = new THREE.LineSegments(rainGeometry, rainMaterial);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(far, near, disk, rain);

  const target = {};
  const mist = new THREE.Color();
  const cloudColour = new THREE.Color();
  const discPosition = new THREE.Vector3();
  const cameraDirection = new THREE.Vector3();
  let sunPosition = 0.5;
  let sunVisible = true;
  let moonVisible = false;
  let rainVisible = false;
  let rainDirty = false;
  let rainSpan = 0;
  const stars = new THREE.BufferGeometry();
  const field = [];
  for (let i = 0; i < 1100; i++) {
    const a = random() * Math.PI * 2,
      y = random() * 0.35 + 0.04;
    field.push(Math.sin(a) * 143, y * 143, Math.cos(a) * 143);
  }
  stars.setAttribute('position', new THREE.Float32BufferAttribute(field, 3));
  const skyLights = new THREE.Points(
    stars,
    new THREE.PointsMaterial({
      size: 0.76,
      color: 0xfff6de,
      fog: false,
      depthWrite: false,
      transparent: true,
      map: texture,
    }),
  );
  skyLights.renderOrder = -60;
  scene.add(skyLights);
  let isNight = false;
  let initial = true;

  function setWeather(state) {
    const palette = PALETTES[state.phase] ?? PALETTES.day;
    isNight = state.phase === 'night';
    const overcast = Math.min(1, state.cloud * 0.57 + (state.raining ? 0.55 : 0));
    for (const key of ['sky', 'water', 'far', 'near', 'light']) {
      target[key] = new THREE.Color(palette[key]).lerp(mist.setHex(OVERCAST[key]), overcast * (isNight ? 0.26 : 0.8));
    }
    target.cloud = cloudColour.setHex(isNight ? 0x8f9ebc : 0xffffff).lerp(mist.setHex(0x819ab1), overcast * 0.65);
    target.sun = palette.sun * (1 - overcast * 0.62);
    target.near.lerp(target.sky, 0.31);
    target.far.lerp(target.sky, 0.43);
    target.ambient = palette.ambient * (1 - overcast * 0.13);
    target.fill = isNight ? 0.66 : 0.4;
    sunPosition = state.solar;
    sunVisible = state.sunUp && !state.raining && state.cloud < 0.95;
    moonVisible = isNight && !state.raining && state.cloud < 0.85;
    rainDirty = rainDirty || rainVisible !== state.raining;
    rainVisible = state.raining;
    rainMaterial.opacity = state.rain >= 1 ? 0.74 : 0.55;
    rainGeometry.setDrawRange(0, (state.rain >= 1 ? count : 180) * 2);
  }

  function step(dt) {
    const t = initial || reducedMotion ? 1 : 1 - Math.exp(-2.5 * dt);
    initial = false;
    sky.lerp(target.sky, t);
    const eye = camera.position.y;
    const horizon = 1 - THREE.MathUtils.smoothstep(eye, 13, 28);
    far.visible = near.visible = horizon > 0.001;
    far.material.opacity = near.material.opacity = horizon;
    skyLights.visible = moonVisible && far.visible;
    skyLights.material.opacity = horizon;
    skyLights.position.copy(camera.position);
    // Keep the clouds above distant hills, out of the overhead map.
    for (const cloud of clouds) {
      cloud.visible = far.visible;
      cloud.material.fog = false;
      cloud.material.opacity = 0.86 * horizon;
    }
    scene.fog.color.copy(sky).lerp(target.water, 0.2);
    water.material.color.lerp(target.water, t);
    far.material.color.lerp(target.far, t);
    near.material.color.lerp(target.near, t);
    sun.color.lerp(target.light, t);
    sun.intensity = THREE.MathUtils.lerp(sun.intensity, target.sun, t);
    const sunArc = isNight ? 0.85 : sunPosition;
    const moonOrSunX = sun.target.position.x + Math.sin((sunArc - 0.5) * 1.65) * 23;
    const moonOrSunY = 9 + Math.sin(sunArc * Math.PI) * 18;
    sun.position.x = THREE.MathUtils.lerp(sun.position.x, moonOrSunX, t);
    sun.position.y = THREE.MathUtils.lerp(sun.position.y, moonOrSunY, t);
    ambient.intensity = THREE.MathUtils.lerp(ambient.intensity, target.ambient, t);
    fill.intensity = THREE.MathUtils.lerp(fill.intensity, target.fill, t);
    clouds.forEach((cloud) => cloud.material.color.lerp(target.cloud, t));
    disk.visible = horizon > 0 && (sunVisible || moonVisible);
    disk.material.opacity = horizon;
    if (disk.visible) {
      const x = isNight ? 0.39 : (sunPosition - 0.5) * 1.1;
      const y = isNight ? 0.55 : 0.32 + Math.sin(sunPosition * Math.PI) * 0.34;
      camera.getWorldPosition(disk.position);
      cameraDirection
        .copy(discPosition.set(x, y, 0.5).unproject(camera))
        .sub(disk.position)
        .normalize();
      disk.position.addScaledVector(cameraDirection, 180);
      disk.scale.setScalar(isNight ? 12 : 19);
      disk.material.color.setHex(isNight ? 0xdee7ff : 0xffdf92);
    }
    rain.visible = rainVisible;
    if (!rainVisible) return;
    const span = Math.max(11, camera.position.distanceTo(controls.target) * 1.28);
    rain.position.set(controls.target.x, 0, controls.target.z);
    if (reducedMotion && !rainDirty && Math.abs(rainSpan - span) < 0.2) return;
    rainSpan = span;
    rainDirty = false;
    for (const [i, drop] of drops.entries()) {
      const [x, y, z, speed] = drop;
      const nextY = reducedMotion ? y : y > 0.3 ? y - speed * dt : 13;
      drop[1] = nextY;
      rainVertices.setXYZ(i * 2, x * span, nextY, z * span);
      rainVertices.setXYZ(i * 2 + 1, x * span - 0.055, nextY + 0.24, z * span + 0.02);
    }
    rainVertices.needsUpdate = true;
  }

  setWeather({ phase: 'day', sunUp: true, solar: 0.55, cloud: 0.21, rain: 0, raining: false });
  return {
    setWeather,
    step,
    dispose() {
      for (const object of [far, near, disk, rain, skyLights]) {
        object.removeFromParent();
        if (object.isMesh || object.isLineSegments || object.isPoints) object.geometry.dispose();
        object.material.dispose();
      }
      texture.dispose();
    },
  };
}
