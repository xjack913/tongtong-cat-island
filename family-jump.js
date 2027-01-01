import * as T from 'three';
import { Parts, bloom, contact } from './art-mesh.js';
import { buildCatModel } from './clay.js';
import { makeCats, meterAt, PERFECT, peakHeight, toCm, LEVELS } from './logic.js';

const targets = [[PERFECT, 1], [.29, .63], [.59, .86]];
const cats = makeCats();
const paw = '<svg viewBox="0 0 32 32" width="27" height="27" aria-hidden="true" fill="currentColor"><ellipse cx="5" cy="13" rx="3" ry="4.5" transform="rotate(-23 5 13)"/><ellipse cx="12" cy="7" rx="3.3" ry="4.6"/><ellipse cx="20" cy="7" rx="3.3" ry="4.6"/><ellipse cx="27" cy="13" rx="3" ry="4.5" transform="rotate(23 27 13)"/><path d="M16 14C10 14 3 23 7 27C10 30 13 27 16 27S22 30 25 27C29 23 22 14 16 14Z"/></svg>';

// 模型素材由主島共用。小場景使用自己的 GPU 資源，關閉時不碰主島的快取。
function makeStage(host, team) {
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
  host.append(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, .1, 32);
  camera.position.set(.18, 3.85, 9);
  camera.lookAt(0, .78, 0);
  const sunlight = new T.DirectionalLight(0xfff2cc, 2.25);
  sunlight.position.set(-4, 7, 4);
  scene.add(sunlight, new T.HemisphereLight(0xfffcf4, 0xffe5cb, 2.05));
  function fit() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    const size = Math.max(3.02, 4.08 * h / w);
    camera.top = size / 2;
    camera.bottom = -camera.top;
    camera.right = size * w / h / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const observer = new ResizeObserver(fit);
  observer.observe(host);
  fit();

  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .87 });
  const land = new Parts();
  // 低跳臺、木階與軟墊，腳下留出一圈白浪。
  for (const [y, r, c] of [[-.25, 2.54, 0xe8ffff], [-.21, 2.46, 0xf5ce86], [-.13, 2.32, 0xffe6ab], [-.062, 2.18, 0x9ad66f]]) {
    land.cyl(c, 0, y, 0, r, r + .03, .12, 64).scale(1, 1, .6);
  }
  for (const side of [-1, 1]) {
    const x = side * 1.63;
    land.ball(0x79bd68, x, .072, -.57, .47, .205, .27);
    land.ball(0x5ea95c, x + .19, .04, -.38, .27, .21, .23);
    for (let i = 0; i < 4; i++) bloom(land, x + .145 * i - .21, .16 + .055 * (i % 2), -.29, .072, -.31);
    const tx = side * 2.08;
    land.cyl(0xa16845, tx, .25, -.48, .068, .091, .64);
    for (let i = 0; i < 3; i++) {
      land.ball([0x63b177, 0x7fce77, 0xa3df79][i], tx + (i - 1) * .22, .55 + (i === 1 ? .32 : .03), -.49, .355, .398, .33, 12);
    }
    for (let i = 0; i < 4; i++) bloom(land, tx + (i - 1.5) * .16, .75 + .11 * Math.sin(i * 4), -.16, .07);
    for (let i = 0; i < 3; i++) {
      const cx = side * (2.85 + i * .31);
      land.ball(0xfffdf3, cx, 1.06 + (i % 2) * .12, -1.2, .375, .16 + .1 * (i % 2), .22, 12);
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = i * 2.4, d = 2.85 + (i % 8) * .42;
    land.ball(0xdcfcf9, d * Math.sin(a), -.19, .61 * d * Math.cos(a), .065 + .035 * (i % 4), .01, .025, 6);
  }
  for (let i = 0; i < 4; i++) {
    const h = .09 * (i + 1);
    land.box(0xc78952, -1.52 + i * .206, h / 2, 0, .205, h, .67, .021);
    land.box(0xffcf80, -1.52 + i * .206, h, 0, .212, .049, .69, .019);
  }
  for (const x of [-.73, -.44]) land.box(0x9f6035, x, .17, 0, .112, .34, .61, .028);
  // 貓耳高度尺
  land.box(0xf5b662, 1.31, .835, -.29, .24, 1.67, .096, .047);
  for (const dx of [-.078, .078]) land.cyl(0xf5b662, 1.31 + dx, 1.685, -.29, .012, .056, .112, 6);
  for (let i = 0; i < 15; i++) land.box(i % 5 ? 0xa2582e : 0xfff9df, 1.25, .1 + .1 * i, -.236, i % 5 ? .075 : .163, .018, .015);
  const p = new Parts();
  p.box(0x209a77, 0, -.051, 0, .89, .102, .754, .041);
  p.box(0xb6f5c4, 0, -.012, 0, .864, .033, .749, .015);
  const plank = p.finish(scene, mat);
  plank.position.set(-.631, .4, 0);
  const q = new Parts();
  q.cyl(0xf47454, 0, .065, 0, .516, .47, .126, 32);
  q.cyl(0xfff4da, 0, .129, 0, .486, .505, .036, 32);
  q.cyl(0xffab62, 0, .161, 0, .414, .478, .041, 32);
  q.cyl(0xffe8b6, 0, .184, 0, .218, .224, .01, 28);
  const cushion = q.finish(scene, mat);
  cushion.position.x = .77;
  land.finish(scene, mat);
  const shadow = contact(scene, .77, .194, 0, .92, .71);
  shadow.material = shadow.material.clone();
  const models = team.map(({ id }) => buildCatModel(cats[id]));
  const copies = new Map();
  function copy(resource) {
    if (!copies.has(resource)) copies.set(resource, resource.clone());
    return copies.get(resource);
  }
  for (const model of models) {
    model.root.traverse(obj => {
      if (!obj.isMesh || obj === model.shadow) return;
      obj.geometry = copy(obj.geometry);
      obj.material = copy(obj.material);
    });
    // contact() 的幾何體非共用。
    model.shadow.material = copy(model.shadow.material);
    scene.add(model.root);
  }
  const materials = new Set();
  scene.traverse(obj => { if (obj.material?.map) materials.add(obj.material); });
  for (const material of materials) material.map = copy(material.map);

  function draw(index, t, power, jump) {
    const u = jump?.progress || 0;
    const lift = jump ? jump.v * jump.time - 3.5 * jump.time ** 2 : 0;
    const bounce = jump && u === 1 ? .31 * Math.sin(Math.PI * jump.squash) : 0;
    cushion.scale.y = 1 - bounce;
    plank.rotation.z = -.095 * power + .062 * Math.sin(26 * u) * Math.exp(-6 * u);
    shadow.visible = !!jump;
    shadow.scale.setScalar(.97 - .32 * lift);
    shadow.material.opacity = .48 - .25 * lift;
    shadow.position.y = .195 * cushion.scale.y;
    for (let i = 0; i < models.length; i++) {
      const { root, spin, head, legs, tail, eyes, shadow: foot } = models[i];
      const current = i === index;
      const size = cats[team[i].id].size;
      const squeeze = current ? .19 * power + bounce * .56 : 0;
      const side = (i - index + 3) % 3 === 1 ? -1 : 1;
      root.position.set(current ? -.61 + 1.38 * u : 1.35 * side,
        current ? .4 + lift - bounce * .19 : 0, current ? 0 : .43);
      root.scale.set(size, size * (1 - squeeze), size);
      root.rotation.y = current ? .65 + .5 * Math.sin(Math.PI * u) - .91 * u : -.36 * side;
      spin.rotation.x = current && jump?.perfect ? 2 * Math.PI * u * u * (3 - 2 * u) : 0;
      head.rotation.z = .085 * Math.sin(t * 2.7 + 2 * i);
      head.rotation.x = -.21 + squeeze * .78;
      eyes.scale.y = (t + i) % 4 < .11 ? .12 : 1;
      foot.visible = !current || !jump;
      legs.forEach((leg, k) => {
        leg.rotation.x = current ? (k < 2 ? -1 : 1) * Math.sin(Math.PI * u) : 0;
      });
      tail.forEach((joint, k) => {
        joint.rotation.x = k === 0 ? -.82 : .46;
        joint.rotation.z = .22 * Math.sin(3.1 * t + k * .77 + i);
      });
    }
    renderer.render(scene, camera);
  }

  function dispose() {
    observer.disconnect();
    const objects = new Set();
    scene.traverse(o => {
      if (!o.isMesh) return;
      objects.add(o.geometry);
      objects.add(o.material);
      if (o.material.map) objects.add(o.material.map);
    });
    objects.forEach(o => o.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { draw, dispose };
}

export function openJump({ team, guide, onExit, onGuess, onReplay, canReplay, onRest, onLand, onTeach, sound = true }) {
  const panel = document.createElement('section');
  panel.className = 'fj';
  panel.setAttribute('aria-label', '三貓照樣跳');
  panel.innerHTML = `
    <div class="fj-top">
      <button type="button" class="fj-exit">‹ 回選單</button>
      <h2>${guide?'第 1 關 · ':''}三貓照樣跳</h2>
      <div class="fj-options">${onTeach?'<button type="button" class="fj-teach">改作業</button>':''}<span class="fj-round">1 / 3</span></div>
    </div>
    <div class="fj-play">
      <div class="fj-instruction" role="status"></div>
      <div class="fj-stage" aria-hidden="true"></div>
      <div class="fj-deck">
        <div class="fj-coach">
          <span class="fj-demo-tag" aria-hidden="true">示範</span>
          <strong class="fj-action"></strong>
        </div>
        <div class="fj-gauge" aria-hidden="true">
          <span class="fj-fill"></span>
          <span class="fj-zone">${paw}</span>
          <span class="fj-tip"></span>
        </div>
        <div class="fj-touch">
          <button type="button" class="fj-hold" aria-label="按住，紅線碰到貓掌就放開">按住這裡</button>
          <svg class="fj-hand" viewBox="0 0 90 94" aria-hidden="true">
            <g stroke="#512f21" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
              <path fill="#ffdaae" d="M30 73 7 50C0 42 9 34 16 39L28 47V12Q28 5 35 5Q42 5 42 12V34Q48 24 56 33Q63 26 70 37Q83 32 83 45V57Q82 72 73 78L71 87H36Z"/>
              <path fill="none" d="M42 34V41M56 33V43M70 37V46"/>
              <rect fill="#70d4b3" x="30" y="75" width="46" height="15" rx="6"/>
            </g>
            <circle fill="#fff9de" cx="66" cy="82" r="3.5"/>
          </svg>
        </div>
        <small>${guide==='practice'?'練習不扣電，也不算金幣':'一人幫一隻，每跳用 3 電'}</small>
      </div>
    </div>
    <div class="fj-end" hidden>
      <div class="fj-sheet">
        <h3></h3><p></p>
        <div class="fj-results"></div>
        <button type="button" class="fj-guess">${guide?'第 2 關 · ':''}猜猜誰在喵 →</button>
        <button type="button" class="fj-again" ${guide?'hidden':''}>再跳一次 · 9 電</button>
      </div>
    </div>`;
  document.getElementById('family-root').append(panel);
  const find = s => panel.querySelector(s);
  const hold = find('.fj-hold');
  const gauge = find('.fj-gauge');
  const cue = find('.fj-instruction');
  const coach = find('.fj-action');
  // 示範只改提示和指針，實際起跳一定要等玩家按下再放開。
  const hints = {
    'demo-start': '先看小手怎麼按',
    'demo-tap': '按久一點，跟我做',
    'demo-hold': '按住，看紅線移動',
    'demo-release': '碰到了，放開！',
    ready: '換你！到貓掌就放開',
    holding: '繼續按住…',
    release: '現在放開！',
    past: '超過了，先放開',
    early: '太早了，再按久一點',
    late: '太晚了，早一點放開',
    hit: '剛剛好！',
  };
  function prompt(next) {
    if (panel.dataset.phase === next) return;
    panel.dataset.phase = next;
    coach.textContent = hints[next];
    if (next === 'holding') hold.textContent = '蓄力中';
    if (next === 'ready') hold.textContent = '按住這裡';
    if (next === 'demo-release' || next === 'release' || next === 'past') hold.textContent = '放開！';
  }
  let demoStart, shortTap = false;
  const events = new AbortController();
  const results = [];
  const boing = sound ? new Audio('audio/boing.mp3') : null;
  function stopAudio() { boing?.pause(); }
  let stage, index = 0, pointer = null, started = 0, flight, lastFrame = 0, frame, closed = false;
  function leave(callback) {
    if (closed) return;
    closed = true;
    stopAudio();
    events.abort();
    cancelAnimationFrame(frame);
    stage?.dispose();
    panel.remove();
    callback();
  }
  if(onTeach) find('.fj-teach').onclick = () => leave(onTeach);
  find('.fj-exit').onclick = () => leave(onExit);
  find('.fj-guess').onclick = () => leave(onGuess);

  try {
    stage = makeStage(find('.fj-stage'), team);
  } catch (error) {
    console.error(error);
    cue.textContent = '跳臺還沒準備好，回選單再試一次吧。';
    find('.fj-deck').hidden = true;
    return;
  }
  function ready(tapped = false) {
    shortTap = tapped;
    const [a, b] = targets[index];
    find('.fj-round').textContent = (index + 1) + ' / 3';
    cue.textContent = index ? '換' + team[index].name + '了！這次貓掌在' + (index === 1 ? '中間' : '右邊') : '幫' + team[index].name + '翻跟斗！貓掌在最右邊';
    gauge.style.setProperty('--from', a * 100 + '%');
    gauge.style.setProperty('--zone', (b - a) * 100 + '%');
    gauge.style.setProperty('--pos', '0%');
    gauge.classList.remove('fj-hit');
    hold.textContent = '按住這裡';
    hold.disabled = false;
    demoStart = null;
    prompt(shortTap ? 'demo-tap' : 'demo-start');
  }
  function finish() {
    find('.fj-play').hidden = true;
    find('.fj-end').hidden = false;
    find('.fj-round').textContent = '完成';
    if(!guide){
      const replay=canReplay();
      const again=find('.fj-again');
      if(!replay)again.textContent='回選單補電';
      again.onclick=()=>leave(replay?onReplay:onRest);
    }
    const hits = results.filter(r => r.hit).length;
    find('h3').textContent = hits === 3 ? '三隻貓都成功了！' : '三隻貓都跳完了！';
    find('.fj-sheet p').textContent = '命中 ' + hits + ' 次' + (guide==='practice' ? '，來聽貓叫吧！' : '，得到 ' + results.reduce((s, r) => s + r.coins, 0) + ' 個小魚金幣');
    results.forEach(({ id, cm, hit, perfect, power }, i) => {
      const card = document.createElement('div');
      card.innerHTML = '<img alt=""><b></b><span></span><small></small>';
      card.querySelector('img').src = 'portraits/' + id + '.webp';
      card.querySelector('b').textContent = team[i].name;
      card.querySelector('span').textContent = cm + ' 公分';
      card.querySelector('small').textContent = hit ? (perfect ? '翻跟斗！' : '命中！') : power < targets[i][0] ? '太早放開' : '太晚放開';
      if (hit) card.className = 'fj-won';
      find('.fj-results').append(card);
    });
    stage.dispose();
    stage = null;
    find('.fj-guess').focus({ preventScroll: true });
  }
  function begin(id) {
    if (pointer !== null || flight || closed || !stage || hold.disabled) return;
    pointer = id;
    started = performance.now();
    setGauge(0);
    prompt('holding');
  }
  function cancel(tapped = false) {
    if (pointer === null) return;
    pointer = null;
    ready(tapped);
  }
  const inZone = p => p >= targets[index][0] && p <= targets[index][1];
  function setGauge(power) {
    gauge.style.setProperty('--pos', power * 100 + '%');
    gauge.classList.toggle('fj-hit', panel.dataset.phase !== 'demo-hold' && inZone(power));
  }
  // 示範和正式遊戲共用蓄力速度，讓小朋友可以直接照著節奏按。
  function demonstrate(now) {
    if (demoStart === null) demoStart = now;
    const elapsed = (now - demoStart) % 7600;
    const [low, high] = targets[index];
    const mark = index === 0 ? 1 : (low + high) / 2;
    const held = (elapsed - 950) / 1000;
    let power = 0;
    if (held < 0) {
      prompt(shortTap ? 'demo-tap' : 'demo-start');
    } else if (held < LEVELS.low.fill * mark) {
      shortTap = false;
      power = meterAt('low', held);
      prompt('demo-hold');
    } else if (elapsed < 3550) {
      power = mark;
      prompt('demo-release');
    } else {
      if (panel.dataset.phase === 'ready') return;
      prompt('ready');
    }
    setGauge(power);
  }
  function release(id) {
    if (id !== pointer || pointer === null) return;
    const now = performance.now();
    if (now - started < 110) return cancel(true);
    pointer = null;
    const power = meterAt('low', (now - started) / 1000);
    const catId = team[index].id;
    const peak = peakHeight('low', power, cats[catId].spring, Math.random());
    const result = { id: catId, power, perfect: power >= PERFECT, hit: inZone(power), cm: toCm(peak) };
    const v = Math.sqrt(14 * (peak - LEVELS.low.tower));
    flight = { v, start: now, duration: (v + Math.sqrt(v ** 2 + 14 * (.4 - .19))) / 7, perfect: result.perfect };
    prompt(result.hit ? 'hit' : power < targets[index][0] ? 'early' : 'late');
    hold.disabled = true;
    hold.textContent = '跳！';
    setGauge(power);
    const coins = onLand(result);
    if (boing) {
      boing.currentTime = 0;
      boing.play().catch(() => {});
    }
    results.push({ ...result, coins: Number(coins) || 0 });
  }
  hold.onpointerdown = event => {
    if (event.button !== 0 || !event.isPrimary || pointer !== null) return;
    event.preventDefault();
    hold.setPointerCapture(event.pointerId);
    begin(event.pointerId);
  };
  hold.onpointerup = event => release(event.pointerId);
  hold.onpointercancel = hold.onlostpointercapture = event => {
    if (event.pointerId === pointer) cancel();
  };
  hold.oncontextmenu = event => event.preventDefault();
  const isKey = e => e.code === 'Space' || e.code === 'Enter';
  hold.onkeydown = event => {
    if (!isKey(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) begin(event.code);
  };
  hold.onkeyup = event => {
    if (!isKey(event)) return;
    event.preventDefault();
    event.stopPropagation();
    release(event.code);
  };
  hold.onblur = () => { if (typeof pointer === 'string') cancel(); };
  window.addEventListener('blur', () => cancel(), { signal: events.signal });
  document.addEventListener('visibilitychange', () => cancel(), { signal: events.signal });
  document.addEventListener('visibilitychange', stopAudio, { signal: events.signal });
  function loop(now) {
    if (closed || !stage) return;
    frame = requestAnimationFrame(loop);
    if (!flight && pointer === null && now - lastFrame < 50) return;
    lastFrame = now;
    let power = 0;
    if (pointer !== null) {
      power = meterAt('low', (now - started) / 1000);
      setGauge(power);
      prompt(inZone(power) ? 'release' : power > targets[index][1] ? 'past' : 'holding');
    } else if (!flight) {
      demonstrate(now);
    }
    if (flight) {
      const t = Math.max(0, (now - flight.start) / 1000);
      flight.time = Math.min(flight.duration, t);
      flight.progress = flight.time / flight.duration;
      const after = t - flight.duration;
      flight.squash = Math.max(0, Math.min(1, after / .28));
      if (after >= 0 && !flight.landed) {
        flight.landed = true;
        const { perfect, hit, cm } = results[index];
        hold.textContent = cm + ' 公分';
        cue.textContent = team[index].name + (hit ? (perfect ? '翻跟斗成功！' : '命中掌印！') : '安全落地！') +
          (index < 2 ? ' 換下一位' : '');
      }
      if (after > (results[index].hit ? 1.25 : 1.9)) {
        flight = null;
        if (++index === 3) return finish();
        ready();
      }
    }
    stage.draw(index, now / 1000, power, flight);
  }
  ready();
  frame = requestAnimationFrame(loop);
}
