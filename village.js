import lod from './lod.js';
import { palettes, styleOf, tailor, makeGifts } from './coats.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

// Each scene owns its batches, including any cats adopted after startup.
export async function loadModels() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [kitten, cottage] = await Promise.all(
    ['Apricot-webp.glb', 'Tung-webp.glb']
      .map((url) =>
        loader.loadAsync(url).then((g) => {
          if (url.startsWith('Apricot'))
            g.scene.traverse((o) => {
              if (o.isMesh) o.userData.part = g.parser.associations.get(o).meshes;
            });
          return g.scene;
        }),
      )
      .concat(palettes()),
  );
  await MeshoptDecoder.ready;
  kitten.updateMatrixWorld(true);
  const feet = ['Fore_L', 'Fore_R', 'Hind_L', 'Hind_R'];
  const axes = new Set(['Head', 'Chest', 'Plume', 'Blink', 'Ear_L', 'Ear_R', ...feet]);
  const mat = () => new T.Matrix4();
  const scratch = mat(),
    part = mat(),
    rotation = mat(),
    scale = new T.Vector3(0.1, 0.1, 0.1);
  const joint = Object.fromEntries([...axes].map((k) => [k, mat()]));
  const batches = [],
    reducedBatches = [];
  const viewVolume = new T.Frustum(),
    clip = mat(),
    bounds = new T.Sphere(new T.Vector3(), 1.35);

  function reducedPart(o) {
    const [source, n, b64] = lod[o.userData.part];
    if (o.geometry.index.count !== source) throw Error('Check Apricot mesh order');
    const local = o.geometry.clone(),
      indices = new Uint16Array(n);
    const data = Uint8Array.from(atob(b64), (v) => v.charCodeAt(0));
    MeshoptDecoder.decodeIndexBuffer(new Uint8Array(indices.buffer), n, 2, data);
    local.setIndex(new T.BufferAttribute(indices, 1));
    return { name: o.name, geometry: local, material: o.material };
  }
  const hidden = new T.MeshBasicMaterial({ visible: false });
  let cam,
    actors = [],
    reduce = false;
  function pose(c, t, p) {
    const m = c.model;
    // Align the imported Blender pivots with the live game rig. Both use +Z forward.
    joint.Head.copy(m.head.matrixWorld)
      .multiply(scratch.makeTranslation(0, 0.082, -0.057))
      .scale(scale);
    joint.Head.multiply(scratch.makeScale(p.width, p.height, 1));
    joint.Chest.copy(m.rig.matrixWorld)
      .multiply(scratch.makeTranslation(0, 0.113, 0.108))
      .multiply(scratch.makeScale(0.1 * (c.chubby || 1), 0.1, 0.1));
    joint.Plume.copy(m.rig.matrixWorld)
      .multiply(scratch.makeTranslation(0, 0.122, -0.054))
      .multiply(rotation.makeRotationX(0.19 * (m.tail[0].rotation.x + 0.5)))
      .multiply(
        rotation.makeRotationY(
          (p.turn - 1) * 0.22 + 0.65 * m.tail[0].rotation.z + (reduce ? 0 : 0.11 * Math.sin(2.4 * t + c.phase)),
        ),
      )
      .scale(scale);
    joint.Plume.multiply(scratch.makeScale(p.tailSize, p.tailSize, 0.8 + 0.2 * p.tailSize));
    joint.Blink.copy(joint.Head)
      .multiply(scratch.makeTranslation(0, 0.085, 0))
      .multiply(scratch.makeScale(1, m.eyes.scale.y, 1));
    for (let i = 0; i < 4; i++)
      joint[feet[i]]
        .copy(m.legs[i].matrixWorld)
        .multiply(
          scratch.makeTranslation(
            (i % 2 ? 1 : -1) * (i < 2 ? 0.0115 : 0.0233) * (c.chubby || 1),
            -0.003,
            i < 2 ? 0.003 : -0.0153,
          ),
        )
        .scale(scale);
    const crossing = c.path?.[c.pi]?.carton;
    if (crossing) {
      const t = crossing === 'out' ? c.cartonProgress : 1 - c.cartonProgress;
      const extent = T.MathUtils.smoothstep(t, 0.145, 0.26);
      const fold = scratch.makeScale(extent, extent, extent);
      joint.Plume.multiply(fold);
      for (const name of feet) joint[name].multiply(fold);
    }
    if (c.state === 'rest' && c.spot?.box) {
      joint.Plume.multiply(scratch.makeScale(0.001, 0.001, 0.001));
      for (const name of feet) joint[name].multiply(scratch.makeScale(0.001, 0.001, 0.001));
    }
    const twitch = reduce ? 0 : Math.pow(Math.max(0, Math.sin(t * 2.1 + c.phase)), 16) * 0.097;
    joint.Ear_L.copy(joint.Head)
      .multiply(scratch.makeTranslation(-1.28, 0.89, -0.06))
      .multiply(rotation.makeRotationZ(-twitch + p.lean))
      .multiply(scratch.makeScale(p.earX, p.earY, 1));
    joint.Ear_R.copy(joint.Head)
      .multiply(scratch.makeTranslation(1.28, 0.89, -0.06))
      .multiply(rotation.makeRotationZ(twitch - p.lean))
      .multiply(scratch.makeScale(p.earX, p.earY * (p.ear === 4 ? 0.63 : 1), 1));
  }
  const cast = new T.Group();
  let gifts,
    helpers = [];
  function register(c) {
    c.model.rig.traverse((o) => {
      if (o.isMesh && o !== c.model.crown && !o.userData.roleProp) {
        o.material = hidden;
        o.castShadow = false;
      }
    });
    if (c.index >= 0) {
      c.model.crown.position.y += 0.077;
      c.tag.position.y += 0.164;
    } else if (c.tag && c.index !== -3) c.tag.position.y = 1.0;
    return { c, on: false, design: styleOf(c) };
  }
  return {
    roles(coach, teacher) {
      helpers = [register(coach), register(teacher)];
    },
    owner(c) {
      helpers = helpers.filter((h) => h.c.index !== -3);
      if (c?.model?.isCat) helpers.push(register(c));
    },
    house(group) {
      cottage.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      group.add(cottage);
    },
    attach(scene, camera, cats, reduced) {
      cam = camera;
      reduce = reduced;
      // Keep the stable game index even while a cat is away. Visibility can change on arrival.
      actors = cats.map(register);
      const capacity = cats.length + 3;
      scene.add(cast);
      gifts = makeGifts(cast, capacity);
      kitten.traverse((o) => {
        if (!o.isMesh) return;
        let pivot = o.parent;
        while (pivot && !axes.has(pivot.name)) pivot = pivot.parent;
        if (!pivot) throw Error('Unknown pivot ' + o.name);
        const base = mat().copy(pivot.matrixWorld).invert().multiply(o.matrixWorld);
        for (const level of [batches, reducedBatches]) {
          const { mesh, put, dirty } = tailor(level === batches ? o : reducedPart(o), pivot.name, base, capacity);
          mesh.name = 'Cat · ' + o.name;
          mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
          mesh.frustumCulled = false;
          mesh.receiveShadow = true;
          mesh.count = 0;
          cast.add(mesh);
          level.push({ mesh, put, dirty, base, driver: joint[pivot.name] });
        }
      });
      if (batches.length !== 13) throw Error('Apricot meshes missing');
    },
    // Borrow only the instanced meshes. Island actors, their paths and helper roles stay untouched.
    borrow(world, singers) {
      const home = cast.parent;
      const roster = [singers.map(c => ({ c, design: styleOf(c) }))];
      world.add(cast);
      return {
        draw: (t, camera, detail) => this.draw(t, camera, roster, detail),
        release: () => home.add(cast),
      };
    },
    draw(t, camera = cam, roster = [actors, helpers], detail = null) {
      camera.updateMatrixWorld();
      viewVolume.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));

      gifts.reset();
      let close = 0,
        far = 0;
      for (const group of roster)
        for (const rec of group) {
          const c = rec.c;
          if (c.away || !c.model.root.visible) continue;
          bounds.center.copy(c.pavement?.at || c.pos);
          bounds.center.y += (c.path?.[c.pi]?.carton ? 0.16 : 1) * c.hop + 0.3;
          if (!viewVolume.intersectsSphere(bounds)) continue;
          const show = detail ?? (c.index < 0 || c.followed || camera.position.distanceToSquared(c.pos) < (rec.on ? 324 : 256));
          rec.on = show;
          c.model.rig.updateWorldMatrix(true, true);
          const p = rec.design;
          pose(c, t, p);
          c.mouth?.(joint.Head);
          const count = show ? close++ : far++;

          gifts.add(p, joint.Head);
          for (const b of show ? batches : reducedBatches) {
            b.mesh.setMatrixAt(count, part.multiplyMatrices(b.driver, b.base));
            b.put(count, p);
          }
        }
      gifts.flush();
      for (const level of [batches, reducedBatches])
        for (const b of level) {
          const count = level === batches ? close : far;
          b.mesh.visible = count !== 0;
          b.mesh.count = count;
          if (count) {
            b.mesh.instanceMatrix.needsUpdate = true;
            b.dirty();
          }
        }
    },
  };
}
