import { concert } from './concert.js';
import { Finale } from './finale.js';
import { mediaSong, loadSong, soundtrack, score, end, intro, cheer } from './score.js';
import { savePhoto } from './photo.js';

export function openChoir({ scene, sound, cats, owned, avatar, signal, finish, toggle }) {
  const overlay = document.createElement('div');
  overlay.id = 'choir';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-label', '全島貓貓生日合唱會');
  overlay.innerHTML = `
  <div class="actions"><button id="choir-exit">‹ 回到表演區</button><button id="choir-sound"></button></div>
  <div id="choir-panel">
    <img alt="" src="portraits/cat.webp" width="96" height="96">
    <h2 id="choir-title"></h2>
    <div id="languages"><button id="zh">中文版</button><button id="en" lang="en">English</button></div>
    <button id="choir-again" hidden></button>
  </div>
  <button id="cake" aria-label="吹熄蠟燭" hidden></button>
  <div id="lyrics" aria-live="polite" hidden></div>
  <div id="postcard" hidden>
    <img alt="全島貓貓生日大合照" id="portrait">
    <div id="photo-actions">
      <button id="download">儲存合照</button><button id="repeat">再唱一次</button>
      <button id="switch">換語言</button><button id="leave">回到表演區</button>
    </div>
    <p>也可以長按照片儲存到相簿</p>
  </div>`;
  document.body.append(overlay);
  const $ = (id) => overlay.querySelector('#' + id);
  let lang,
    ctx,
    music,
    cheers,
    release,
    request,
    file,
    url,
    phase,
    paused = false;
  let finale;
  const now = () => (ctx ? ctx.currentTime : performance.now() / 1000);
  function panel(title, action) {
    $('choir-panel').hidden = false;
    $('choir-title').textContent = title;
    $('languages').hidden = phase !== 'choose';
    $('choir-again').hidden = !action;
    $('choir-again').textContent = action || '';
  }
  function caption(text) {
    if ($('lyrics').textContent !== text) $('lyrics').textContent = text;
    $('lyrics').hidden = !text;
  }
  function reset() {
    request?.abort();
    request = null;
    music?.close();
    music = null;
    cheers?.close();
    cheers = null;
    release?.();
    release = null;
    if (ctx) ctx.removeEventListener('statechange', interrupted);
    if (url) URL.revokeObjectURL(url);
    $('portrait').removeAttribute('src');
    url = file = null;
    $('postcard').hidden = $('cake').hidden = true;
    $('choir-exit').parentElement.hidden = false;
    caption('');
    paused = false;
    finale = null;
  }
  function choose() {
    reset();
    phase = 'choose';
    panel('一起唱生日快樂歌');
    $('zh').focus();
  }
  function fail(error) {
    console.warn('生日合唱', error);
    reset();
    phase = 'error';
    panel(error.message?.startsWith('請重新整理') ? error.message : '貓貓沒準備好，再試試看！', '再試一次');
  }
  function soundLabel() {
    $('choir-sound').textContent = sound.on ? '🔊 聲音開' : '🔇 聲音關';
    $('choir-sound').setAttribute('aria-pressed', String(sound.on));
  }
  function pause() {
    if (paused || !['sing', 'wish', 'cheer'].includes(phase)) return;
    paused = true;
    music?.pause();
    finale?.pause(now());
    cheers?.close();
    cheers = null;
    $('cake').hidden = true;
    panel('等你一起唱', '繼續');
  }
  function interrupted() {
    if (document.hidden || (ctx && ctx.state !== 'running')) pause();
  }
  function resume() {
    if (!paused) return;
    if ((ctx && ctx.state !== 'running') || document.hidden) return;
    paused = false;
    $('choir-panel').hidden = true;
    music?.resume();
    finale?.resume(now());
    if (ctx && phase === 'cheer' && finale.offset < 1) cheers = cheer(ctx, sound.on, finale.offset);
    $('cake').hidden = phase !== 'wish';
  }
  async function start(language) {
    if (!['choose', 'error', 'photo'].includes(phase)) return;
    reset();
    phase = 'loading';
    lang = language;
    panel('貓貓正在暖嗓…');
    const current = (request = new AbortController());
    const timeout = setTimeout(() => {
      if (request === current) fail(Error('audio timeout'));
    }, 20000);
    current.signal.addEventListener('abort', () => clearTimeout(timeout), { once: true });
    try {
      ctx = sound.unlock(true);
      const song = ctx
        ? soundtrack(ctx, await loadSong(ctx, lang, current.signal), sound.on)
        : await mediaSong(lang, current.signal, sound.on, pause);
      if (current.signal.aborted) return song.close();
      music = song;
      release = scene.concert((options) =>
        concert(options, { ids: owned(), cats, avatar: avatar(), lang, tick, fail }),
      );
      phase = 'sing';
      ctx?.addEventListener('statechange', interrupted);
      $('choir-panel').hidden = true;
      if (document.hidden || (ctx && ctx.state !== 'running')) pause();
      else music.resume();
    } catch (error) {
      if (!current.signal.aborted) fail(error);
    } finally {
      clearTimeout(timeout);
    }
  }
  function tick(paint, photo) {
    if (paused || phase === 'photo' || phase === 'saving') return;
    const time = music?.read();
    if (phase === 'sing' && time >= end) {
      music.close();
      music = null;
      phase = 'wish';
      finale = new Finale(now());
      $('cake').hidden = false;
    }
    const frame = finale?.frame(now()) ?? {
      time,
      after: -1,
      wish: false,
      photo: false,
      caption: time < intro ? '貓貓集合！' : score(time, lang).lyric,
    };
    caption(frame.caption);
    const cake = paint(frame);
    if (phase === 'wish') {
      Object.assign($('cake').style, {
        left: cake.x + '%',
        top: cake.y + '%',
        width: Math.max(76, cake.width) + 'px',
      });
    }
    if (frame.photo) {
      sound.play('confetti', null, true);
      phase = 'saving';
      caption('');
      const current = request;
      photo()
        .then((image) => {
          if (current.signal.aborted) return;
          file = image;
          url = URL.createObjectURL(image);
          $('portrait').src = url;
          $('choir-exit').parentElement.hidden = true;
          $('postcard').hidden = false;
          $('download').focus({ preventScroll: true });
          phase = 'photo';
        })
        .catch((error) => {
          if (!current.signal.aborted) fail(error);
        });
    }
  }
  $('cake').onclick = () => {
    if (phase !== 'wish' || paused) return;
    sound.unlock(true);
    phase = 'cheer';
    finale.blow(now());
    sound.play('blow', null, true);
    $('cake').hidden = true;
    if (ctx) cheers = cheer(ctx, sound.on);
    else {
      const meow = new Audio(new URL('cheer.mp3', import.meta.url));
      meow.muted = !sound.on;
      meow.play().catch(() => {});
      cheers = {
        mute(off) {
          meow.muted = off;
        },
        close() {
          meow.pause();
        },
      };
    }
  };
  $('choir-exit').onclick = $('leave').onclick = finish;
  $('choir-sound').onclick = () => {
    toggle();
    soundLabel();
    music?.mute(!sound.on);
    cheers?.mute(!sound.on);
  };
  $('zh').onclick = () => start('zh');
  $('en').onclick = () => start('en');
  $('repeat').onclick = () => start(lang);
  $('switch').onclick = choose;
  $('download').onclick = () => {
    if (file) savePhoto(file, url);
  };
  $('choir-again').onclick = () => {
    if (!paused) return start(lang);
    const current = request;
    if (!ctx) return resume();
    ctx
      .resume()
      .then(() => {
        if (current === request) resume();
      })
      .catch(() => {});
  };
  document.addEventListener('visibilitychange', interrupted, { signal });
  window.addEventListener('pagehide', finish, { signal });
  signal.addEventListener(
    'abort',
    () => {
      reset();
      overlay.remove();
    },
    { once: true },
  );
  soundLabel();
  choose();
}
