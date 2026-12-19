export const beat = 0.6,
  intro = 6 * beat,
  end = 19.8;
const words = {
  zh: ['祝你生日快樂', '祝你生日快樂', '祝你生日快樂，喵！', '祝你生日快樂'],
  en: ['Happy birthday to you', 'Happy birthday to you', 'Happy birthday dear kitty', 'Happy birthday to you'],
};
// Seconds in the offline score (tools/sing.py). Negative x is stage left.
// Each group answers separately, including the intro and the last chord.
const calls = [
  [0.61, 0.43, -1],
  [1.18, 0.405, 1],
  [2.45, 0.38, -1],
  [2.73, 0.46, 1],
  [6.77, 0.405, 1],
  [10.33, 0.43, -1],
  [18.04, 0.46, -1],
  [18.34, 0.38, 1],
  [18.74, 0.405, -1],
  [18.78, 0.43, 1],
];
const starts = [0, 0.344, 0.6, 1.2, 1.8, 2.4];

export function response(time, side) {
  for (const [start, duration, wing] of calls) {
    if (side === wing && time > start && time < start + duration) {
      return Math.sin((Math.PI * (time - start)) / duration) ** 0.65;
    }
  }
  return 0;
}

export function score(time, language) {
  const phrase = (time - intro) / intro;
  const line = Math.floor(phrase + 1e-8);
  const lyric = words[language][line] || '';
  if (!lyric) return { lyric, line, mouth: 0 };
  const local = Math.max(0, (phrase - line) * intro);
  const notes = line === 2 ? [...starts, 2.98, 3.51] : [...starts, line === 3 ? 3.5 : 3.38];
  const i = notes.findIndex((n) => n > local) - 1;
  if (i < 0) return { lyric, line, mouth: 0 };
  const u = (local - notes[i]) / (notes[i + 1] - notes[i]);
  return { lyric, line, mouth: Math.sin(Math.PI * u) ** 0.46 };
}

// The AudioContext clock advances even when the gain is zero. No fallback timer can drift.
export function soundtrack(ctx, buffer, audible) {
  const volume = ctx.createGain();
  volume.connect(ctx.destination);
  volume.gain.value = +audible;
  let source,
    start,
    elapsed = 0;
  function read() {
    return source ? ctx.currentTime - start : elapsed;
  }
  function pause() {
    if (!source) return;
    elapsed = read();
    source.stop();
    source.disconnect();
    source = null;
  }
  function resume() {
    if (source || elapsed >= end) return;
    source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(volume);
    start = ctx.currentTime - elapsed;
    source.start(0, elapsed);
  }
  return {
    read,
    pause,
    resume,
    mute(off) {
      volume.gain.value = off ? 0 : 1;
    },
    close() {
      pause();
      volume.disconnect();
    },
  };
}
// Use a fresh URL for both playback paths when changing the mix.
const songURL = (lang) => new URL(lang + '.mp3?v=choir-c', import.meta.url);

export async function loadSong(ctx, lang, signal) {
  const response = await fetch(songURL(lang), { signal });
  if (!response.ok) throw Error('track');
  const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
  if (buffer.duration < end - 0.1) throw Error('incomplete');
  return buffer;
}

// A gliding meow and a rising three-note cheer. All nodes terminate on cancellation.
export function cheer(ctx, audible, offset = 0) {
  const bus = ctx.createGain();
  bus.gain.value = +audible;
  bus.connect(ctx.destination);
  const voices = [523, 659, 784, 1046, 1320].flatMap((f, i) => {
    if (i * 0.105 + 0.56 <= offset) return [];
    const osc = ctx.createOscillator(),
      gain = ctx.createGain(),
      t = ctx.currentTime + i * 0.105 - offset;
    osc.type = i < 3 ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(f * 0.68, t);
    osc.frequency.exponentialRampToValueAtTime(f * 1.14, t + 0.14);
    osc.frequency.exponentialRampToValueAtTime(f * 0.84, t + 0.52);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.104, t + 0.075);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    osc.connect(gain).connect(bus);
    osc.start(t);
    osc.stop(t + 0.56);
    return osc;
  });
  return {
    mute(off) {
      bus.gain.value = off ? 0 : 1;
    },
    close() {
      bus.disconnect();
      voices.forEach((o) => o.stop());
    },
  };
}

// Some WebKit ports provide media elements without a Web Audio implementation.
// Begin playback inside the language tap, and use the media playhead for sync.
export async function mediaSong(lang, signal, audible, interrupted) {
  const player = new Audio(songURL(lang));
  let stopped = false,
    paused = false;
  const close = () => {
    if (stopped) return;
    stopped = true;
    player.pause();
    player.removeAttribute('src');
    player.load();
  };
  signal.addEventListener('abort', close, { once: true });
  player.muted = !audible;
  player.onpause = () => {
    if (!paused && !stopped && !player.ended && player.paused) interrupted();
  };
  await player.play();
  return {
    read: () => (player.ended ? end : player.currentTime),
    mute(off) {
      player.muted = off;
    },
    pause() {
      paused = true;
      player.pause();
    },
    resume() {
      if (!paused) return;
      paused = false;
      player.play().catch(() => {
        if (!stopped) interrupted();
      });
    },
    close,
  };
}
