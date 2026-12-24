import { concert } from './concert.js?v=carols-2';
import { carolPose } from './carol-pose.js';

// 清醒鎖由系統決定能否取得。背景、退場或延遲核准都不能留下舊鎖。
function keepAwake(signal) {
  if (!navigator.wakeLock) return;
  let lock, turn = 0;
  async function update() {
    const ticket = ++turn;
    if (document.hidden || signal.aborted) {
      lock?.release().catch(() => {});
      lock = null;
      return;
    }
    if (lock && !lock.released) return;
    try {
      const next = await navigator.wakeLock.request('screen');
      if (turn === ticket) lock = next;
      else await next.release();
    } catch { /* 省電模式可能不允許 */ }
  }
  document.addEventListener('visibilitychange', update, { signal });
  signal.addEventListener('abort', update, { once: true });
  update();
}

export function openChoir({ scene, sound, cats, owned, avatar, signal, finish, minimize, toggle }) {
  const overlay = document.createElement('div');
  overlay.id = 'choir';
  overlay.className = 'carol-show';
  overlay.tabIndex = -1;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '全島貓貓耶誕合唱會');
  overlay.innerHTML = `
    <div class="actions">
      <button id="choir-exit">‹ 回到表演區</button>
      <button id="choir-full" hidden>全螢幕</button>
      <button id="choir-sound"></button>
    </div>
    <div class="carol-controls">
      <div class="carol-now"><b id="carol-title" aria-live="polite"></b><span id="carol-count"></span></div>
      <label>音量<input id="carol-volume" type="range" min="0" max="100"></label>
      <button id="choir-mini">邊逛邊聽</button>
    </div>`;
  const $ = id => overlay.querySelector('#' + id);
  const full = $('choir-full'), volume = $('carol-volume');
  const root = document.documentElement;
  const fullElement = () => document.fullscreenElement || document.webkitFullscreenElement;
  const requestFull = root.requestFullscreen || root.webkitRequestFullscreen;
  const exitFull = document.exitFullscreen || document.webkitExitFullscreen;
  let timer, release, ownsFull = false, keyboard = false;
  function reveal() {
    overlay.classList.remove('unobstructed');
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (overlay.matches(':active') || keyboard) return;
      overlay.classList.add('unobstructed');
    }, 4200);
  }
  function controls() {
    $('choir-sound').textContent = sound.on ? '聲音開' : '聲音關';
    $('choir-sound').setAttribute('aria-pressed', String(sound.on));
    volume.value = Math.round(sound.musicLevel * 200);
    full.textContent = fullElement() ? '退出全螢幕' : '全螢幕';
    if (!fullElement()) ownsFull = false;
    reveal();
  }
  if (requestFull && exitFull && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    full.hidden = false;
    full.onclick = async () => {
      try {
        if (fullElement()) await exitFull.call(document);
        else {
          await requestFull.call(root);
          ownsFull = true;
          if (signal.aborted && fullElement() === root) await exitFull.call(document);
        }
      } catch { full.hidden = true; }
    };
    for (const type of ['fullscreenchange', 'webkitfullscreenchange'])
      document.addEventListener(type, controls, { signal });
  }
  $('choir-exit').onclick = finish;
  $('choir-mini').onclick = minimize;
  $('choir-sound').onclick = () => { toggle(); controls(); };
  volume.oninput = () => { sound.level('music', volume.valueAsNumber / 200); reveal(); };
  overlay.onpointerdown = () => { keyboard = false; reveal(); };
  overlay.onpointerup = overlay.onpointercancel = overlay.onfocusin = reveal;
  overlay.onkeydown = () => { keyboard = true; reveal(); };
  window.addEventListener('pagehide', finish, { signal });
  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    if (ownsFull && fullElement() === root) Promise.resolve(exitFull.call(document)).catch(() => {});
    release?.();
    overlay.remove();
  }, { once: true });

  let lastTitle, roster = '', entered, lastFrame = -Infinity;
  function fail(error) {
    console.warn('耶誕合唱', error);
    finish();
  }
  function seat(ids) {
    release?.();
    roster = ids.join(',');
    $('carol-count').textContent = ids.length + ' 隻貓咪・三首循環';
    entered = performance.now();
    release = scene.concert(options => concert(options, {
      ids, cats, avatar: avatar(), lang: 'carols', tick, fail,
    }));
  }
  function tick(paint) {
    const now = performance.now();
    if (document.hidden || now - lastFrame < 1000 / 30 - 1) return;
    lastFrame = now;
    const title = sound.carolTitle;
    if (title !== lastTitle) {
      lastTitle = title;
      $('carol-title').textContent = title || '貓貓正在暖嗓…';
      if (title) {
        const ids = owned();
        if (ids.join(',') !== roster) return seat(ids);
      }
    }
    // 入場、飄雪用連續時間。嘴型讀媒體時鐘，循環回零時不重跑入場。
    paint({ time: (now - entered) / 1000, after: -1, carol: carolPose(sound.carolTime) });
  }
  document.body.append(overlay);
  overlay.focus({ preventScroll: true });
  controls();
  seat(owned());
  keepAwake(signal);
}
