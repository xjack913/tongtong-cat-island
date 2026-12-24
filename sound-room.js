// 名單只取自島上現有的貓，沿用每隻貓的固定編號，不能用清單位置代替。
export function soundRoom({ cats, owned, sound, stopSpeaking, toggle, adopt }) {
  const button = document.createElement('button');
  button.id = 'sound-room-open';
  button.type = 'button';
  button.className = 'sticker';
  button.setAttribute('aria-label', '聽貓叫');
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 19V16a12 12 0 0 1 24 0v3"/><rect x="3" y="16" width="6" height="10" rx="3" fill="currentColor"/><rect x="23" y="16" width="6" height="10" rx="3" fill="currentColor"/>
    <path d="M11 14l1-4 3 3h2l3-3 1 4M12 18v1m8-1v1m-6 4q2 2 4 0"/></svg><span class="tool__label">聽貓叫</span>`;
  const master = document.getElementById('sound-toggle');
  master.before(button);
  const panel = document.createElement('dialog');
  panel.id = 'sound-room';
  panel.setAttribute('aria-labelledby', 'room-title');
  panel.innerHTML = `<div class="room-head">
    <div><h2 id="room-title">聽聽誰在喵？</h2><p id="room-status" role="status">點一隻貓，聽牠跟你打招呼！</p></div>
    <button class="room-close" aria-label="回到島上" autofocus>×</button>
    </div>
    <div class="room-mix">
      <button class="room-power"></button>
      <label>音樂<input type="range" min="0" max="100" value="50" data-layer="music"></label>
      <label>自然聲<input type="range" min="0" max="100" value="42" data-layer="nature"></label>
    </div>
    <button id="room-carols-stop" type="button" hidden>🎄 停止耶誕合唱</button>
    <div class="room-voices"></div>
    <div class="room-empty" hidden>
      <p>快去領養第一隻貓貓吧！</p>
      <button type="button">去貓貓領養島</button>
    </div>`;
  document.body.append(panel);
  panel.querySelector('#room-carols-stop').onclick = () => sound.stopCarols();
  const empty = panel.querySelector('.room-empty');
  empty.querySelector('button').onclick = () => { panel.close(); adopt(); };
  const power = panel.querySelector('.room-power');
  const status = panel.querySelector('#room-status');
  const grid = panel.querySelector('.room-voices');
  let active, ticket = 0, roster = '';
  function refresh() {
    power.textContent = sound.on ? '聲音開' : '聲音關';
    power.setAttribute('aria-pressed', String(sound.on));
    if (!sound.on) status.textContent = '按「聲音關」就能打開聲音。';
    else if (grid.childElementCount === 0) status.textContent = '島上還沒有貓咪。';
    else status.textContent = '島上有 ' + grid.childElementCount + ' 隻貓，點頭像聽聽看！';
  }
  function cancel() {
    ticket++;
    sound.stopVoice();
    active?.removeAttribute('data-singing');
    active = null;
  }
  function populate() {
    const indices = owned();
    const key = indices.join(',');
    if (key === roster && panel.open) return;
    roster = key;
    cancel();
    grid.replaceChildren();
    empty.hidden = indices.length > 0;
    grid.hidden = !empty.hidden;
    for (const index of indices) {
      const cat = cats[index];
      const b = document.createElement('button');
      const img = new Image();
      img.loading = 'lazy';
      img.alt = '';
      img.src = 'portraits/' + cat.index + '.webp';
      b.dataset.voice = String(cat.index);
      b.append(img, cat.name);
      b.onclick = async () => {
        if (!panel.open || !owned().includes(index)) return;
        if (!sound.on) return refresh();
        cancel();
        const id = ticket;
        active = b;
        b.dataset.singing = 'true';
        status.textContent = cat.name + '在跟你打招呼！';
        sound.unlock();
        const ok = await sound.play('meow', cat.index);
        if (id !== ticket) return;
        if (!ok) status.textContent = '這聲喵沒傳過來，再點一下試試看。';
        setTimeout(() => { if (id === ticket) b.removeAttribute('data-singing'); }, ok ? 1100 : 0);
      };
      grid.append(b);
    }
    refresh();
  }
  power.onclick = () => { cancel(); toggle(); refresh(); };
  for (const input of panel.querySelectorAll('[data-layer]')) {
    input.oninput = () => sound.level(input.dataset.layer, input.valueAsNumber / 200);
  }
  button.onclick = () => {
    panel.querySelector('[data-layer="music"]').value = Math.round(sound.musicLevel * 200);
    stopSpeaking();
    populate();
    sound.unlock();
    sound.listening(true);
    panel.showModal();
  };
  panel.querySelector('.room-close').onclick = () => panel.close();
  panel.onclick = event => {
    if (event.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close();
  };
  panel.onclose = () => { cancel(); sound.listening(false); };
  return () => { if (panel.open) populate(); };
}
