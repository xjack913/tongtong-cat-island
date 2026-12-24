// 2.1。每隻貓的聲音和肖像使用相同的固定編號，與領養順序無關。
export function voiceKey(index) {
  if (!Number.isInteger(index) || index < 0 || index >= 100) return null;
  return 'cats/' + index;
}

export function soundscape(island) {
  const garden = ['park1', 'park2', 'home', 'boxes', 'combo', 'diary', 'learn', 'go', 'track', 'shop', 'adopt'];
  const quiet = ['park1', 'home', 'diary', 'learn', 'go'];
  const sporty = ['high', 'mid', 'low', 'track', 'combo', 'stage', 'rank'];
  return {
    nature: garden.includes(island) ? 'grove' : 'coast',
    music: quiet.includes(island) ? 'nap' : sporty.includes(island) ? 'play' : 'wander',
  };
}

const cues = {
  boing: 'boing', land: 'land', record: 'confetti', spin: 'spin', wave: 'bell',
  whistle: 'whistle', stamp: 'stamp', pop: 'pop', munch: 'munch', gulp: 'gulp',
  page: 'page', clap: 'clap', stone: 'stone', box: 'box', door: 'door',
  coins: 'coins', purr: 'purr', blow: 'blow', confetti: 'confetti',
};
const volumes = { land: .44, whistle: .27, boing: .48, pop: .58, stamp: .58, clap: .52,
  box: .56, coins: .56, stone: .64, purr: .58, record: .7, confetti: .72, page: .5 };

// WebKit 只在手勢中解鎖。合唱團沿用同一個時鐘，靜音時仍能倒數及拍照。
export function createSound(enabled, onCarols = () => {}) {
  let ctx, bus, charge, island = 'overview', on = enabled, solo = false, reading = false;
  let away = document.hidden, epoch = 0, voiceTicket = 0, listening = false, loadingVoice = false;
  const cache = new Map(), pending = new Map(), live = new Map(), last = new Map();
  const layers = { nature: { level: .21 }, music: { level: .25 } };
  let carols = null, onStage = false;
  let mediaOnly = false;
  const canPlay = () => (ctx || mediaOnly) && on && !away && !solo && !onStage;
  const url = key => new URL('./audio/' + key + '.mp3', import.meta.url);
  const ramp = (gain, value, time) => {
    gain.cancelScheduledValues(ctx.currentTime);
    gain.setTargetAtTime(value, ctx.currentTime, time);
  };
  async function buffer(key) {
    if (cache.has(key)) {
      const b = cache.get(key);
      cache.delete(key);
      cache.set(key, b);
      return b;
    }
    if (pending.has(key)) return pending.get(key);
    const download = (async () => {
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 10000);
      try {
        const response = await fetch(url(key), { signal: abort.signal });
        if (!response.ok) return null;
        const b = await ctx.decodeAudioData(await response.arrayBuffer());
        cache.set(key, b);
        // 限制 iPad 解碼後常駐的 PCM。正在播放的音源仍持有自己的緩衝區。
        let bytes = 0;
        for (const v of cache.values()) bytes += v.length * v.numberOfChannels * 4;
        for (const [id, v] of cache) {
          if (bytes <= 17 * 1024 * 1024 && cache.size <= 24) break;
          cache.delete(id);
          bytes -= v.length * v.numberOfChannels * 4;
        }
        return b;
      } catch { return null; } finally { clearTimeout(timer); }
    })();
    pending.set(key, download);
    try { return await download; } finally { pending.delete(key); }
  }
  function source(b, level, loop = false) {
    const node = ctx.createBufferSource(), mix = ctx.createGain();
    node.buffer = b;
    node.loop = loop;
    mix.gain.value = level;
    node.connect(mix).connect(bus);
    node.onended = () => { live.delete(node); node.disconnect(); mix.disconnect(); };
    node.start();
    return { node, gain: mix.gain };
  }
  // 某些 WebKit 只能透過媒體元素播放。合唱團同樣會切到自己的媒體時鐘。
  function media(key, level, loop) {
    const node = new Audio(url(key).href);
    node.loop = loop;
    node.volume = level;
    const track = { node, media: true };
    node.onended = () => live.delete(node);
    track.ready = node.play().then(() => true, () => { live.delete(node); return false; });
    return track;
  }
  function stop(track, fade = .018) {
    if (!track) return;
    if (track.media) {
      track.node.pause();
      live.delete(track.node);
      return;
    }
    ramp(track.gain, 0, fade);
    track.node.stop(ctx.currentTime + fade * 5);
    live.delete(track.node);
  }
  function volume(type) {
    return layers[type].level * (reading ? .18 : listening ? .32 : 1);
  }
  function balance() {
    for (const [type, layer] of Object.entries(layers)) {
      if (layer.track?.media) layer.track.node.volume = volume(type);
      else if (layer.track) ramp(layer.track.gain, volume(type), .07);
    }
    if (carols?.gain) ramp(carols.gain, volume('music'), .07);
    else if (carols) carols.audio.volume = volume('music');
  }
  // 整組曲由同一個媒體元素串流循環，不把長音檔解碼放進島上短音效的快取。
  function stopCarols(failed = false) {
    const track = carols;
    if (!track) return;
    carols = null;
    track.audio.onerror = track.audio.onseeked = null;
    track.audio.pause();
    track.audio.removeAttribute('src');
    track.audio.load();
    track.mix?.disconnect();
    onCarols(failed ? 'error' : 'off');
    background();
  }
  function syncCarols() {
    const track = carols;
    if (!track) return;
    // 在舞臺上靜音仍要對嘴。縮到背景才依一般音樂規則暫停。
    track.audio.muted = !on || !layers.music.level;
    const play = onStage ? !away : canPlay() && layers.music.level > 0;
    if (play === track.play) return;
    track.play = play;
    const turn = ++track.turn;
    if (!play) {
      track.audio.pause();
      onCarols('paused');
      return;
    }
    onCarols('loading');
    track.audio.play().then(() => {
      if (track === carols && turn === track.turn) onCarols('playing');
    }, () => {
      if (track === carols && turn === track.turn) stopCarols(true);
    });
  }
  function toggleCarols() {
    if (carols) return stopCarols();
    if (!onStage && (!on || solo || away || !layers.music.level)) return onCarols('muted');
    unlock(onStage);
    const audio = new Audio();
    const track = carols = { audio, turn: 0 };
    audio.loop = true;
    // 有些 WebKit 在 loop 回到零秒時會一併暫停。手動靜音、切背景或離場不能重啟。
    audio.onseeked = () => {
      if (track === carols && track.play && audio.paused && audio.currentTime === 0) {
        track.play = false;
        syncCarols();
      }
    };
    audio.onerror = () => { if (carols === track) stopCarols(true); };
    if (ctx?.createMediaElementSource) {
      try {
        track.mix = ctx.createGain();
        track.gain = track.mix.gain;
        track.gain.value = 0;
        ctx.createMediaElementSource(audio).connect(track.mix).connect(bus);
      } catch { return stopCarols(true); }
    }
    audio.src = url('carols').href;
    balance();
    background();
  }
  function background() {
    const scene = soundscape(island);
    if (carols) scene.music = null;
    for (const [type, layer] of Object.entries(layers)) {
      const key = canPlay() && layer.level > 0 ? scene[type] : null;
      if (layer.key === key) continue;
      stop(layer.track, key ? .18 : .024);
      layer.track = null;
      layer.key = key;
      const token = layer.token = {};
      if (!key) continue;
      if (mediaOnly) {
        layer.track = media(key, volume(type), true);
        layer.track.ready.then(ok => {
          if (!ok && token === layer.token) layer.key = null;
        });
        continue;
      }
      buffer(key).then(b => {
        if (layer.token !== token || !canPlay()) return;
        if (!b) { layer.key = null; return; }
        layer.track = source(b, 0, true);
        ramp(layer.track.gain, volume(type), .28);
      });
    }
    syncCarols();
  }
  function unlock(force = false) {
    if ((!on && !force) || away) return null;
    if (!ctx && !mediaOnly) {
      const AC = window.AudioContext || window.webkitAudioContext;
      try {
        ctx = new AC();
        bus = ctx.createGain();
        bus.connect(ctx.destination);
      } catch { ctx = null; mediaOnly = true; }
    }
    if (ctx?.state === 'suspended' || ctx?.state === 'interrupted') ctx.resume().catch(() => {});
    background();
    return ctx ?? null;
  }
  function quiet() {
    epoch++;
    voiceTicket++;
    loadingVoice = false;
    if (bus) ramp(bus.gain, on && !away ? 1 : 0, .01);
    last.clear();
    stopCharge();
    for (const track of live.values()) stop(track);
    background();
  }
  function stopCharge() {
    if (!charge) return;
    stop(charge);
    charge = null;
  }
  function stopVoice() {
    voiceTicket++;
    loadingVoice = false;
    for (const track of live.values()) if (track.voice) stop(track);
  }
  async function play(name, index, inShow = false) {
    if ((!ctx && !mediaOnly) || !on || away || onStage || solo !== inShow) return false;
    if (listening && name !== 'meow') return false;
    const voice = name === 'meow' || name === 'sing';
    const key = voice ? voiceKey(index) : Object.hasOwn(cues, name) ? cues[name] : null;
    if (!key) return false;
    const now = performance.now();
    if (!voice && now - (last.get(name) ?? -Infinity) < (name === 'record' ? 710 : 105)) return false;
    last.set(name, now);
    if (voice) { stopVoice(); loadingVoice = true; }
    const ticket = voiceTicket, turn = epoch;
    const b = mediaOnly ? null : await buffer(key);
    if (voice && ticket === voiceTicket) loadingVoice = false;
    if ((!mediaOnly && !b) || turn !== epoch || (voice && ticket !== voiceTicket)) return false;
    if (!voice && performance.now() - now > 1400) return false;
    if (live.size >= 5) {
      const old = [...live.values()].find(t => !t.voice);
      if (old) stop(old);
    }
    const gain = voice ? .88 : volumes[name] ?? .65;
    const track = mediaOnly ? media(key, gain, false) : source(b, gain);
    track.voice = voice;
    live.set(track.node, track);
    if (name === 'record') play('clap');
    return track.ready ?? true;
  }
  function visibility(hidden) {
    if (away === hidden) return;
    away = hidden;
    if (away) quiet();
    else {
      if (bus && on) ramp(bus.gain, 1, .01);
      if ((ctx || mediaOnly) && !solo) unlock(onStage);
    }
  }
  document.addEventListener('visibilitychange', () => visibility(document.hidden));
  window.addEventListener('pagehide', () => visibility(true));
  window.addEventListener('pageshow', () => visibility(document.hidden));
  return {
    toggleCarols, stopCarols,
    carolStage(active) {
      onStage = active;
      quiet();
      if (active && !carols) toggleCarols();
    },
    get carolTime() { return carols?.audio.currentTime || 0; },
    get musicLevel() { return layers.music.level; },
    get caroling() { return !!carols?.play && !carols.audio.paused && carols.audio.readyState >= 2; },
    get carolTitle() {
      if (!this.caroling) return '';
      const t = carols.audio.currentTime;
      return t < 84.268 ? '鈴兒響叮噹' : t < 198.936 ? '裝飾大廳' : '平安夜';
    },
    get on() { return on; },
    get meowing() { return loadingVoice || [...live.values()].some(t => t.voice); },
    set(value) {
      if (on === value) return;
      on = value;
      quiet();
    },
    solo(active) {
      solo = active;
      quiet();
      if (active && ctx && on) { buffer('blow'); buffer('confetti'); }
    },
    scene(id) {
      if (id !== island) {
        island = id;
        quiet();
      }
    },
    reading(value) { reading = value; balance(); },
    listening(value) { listening = value; quiet(); balance(); },
    level(type, value) {
      if (!Object.hasOwn(layers, type) || !Number.isFinite(value)) return;
      layers[type].level = Math.max(0, Math.min(.5, value));
      background();
      balance();
    },
    unlock, play, stopVoice, stopCharge,
    // 保留按住跳臺時即時跟手的原版蓄力回饋。
    startCharge() {
      const c = unlock();
      if (!c || solo) return;
      stopCharge();
      const osc = c.createOscillator(), mix = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = 180;
      mix.gain.value = .045;
      osc.connect(mix).connect(bus);
      osc.onended = () => { osc.disconnect(); mix.disconnect(); };
      osc.start();
      charge = { node: osc, gain: mix.gain };
    },
    updateCharge(level) {
      if (charge) charge.node.frequency.setTargetAtTime(180 + level * 520, ctx.currentTime, .03);
    },
  };
}
