// 試玩版的點唱簿只試聽，沒有領養、付費、存檔或更動遊戲進度。
export function soundRoom({ cats, sound, picker, stopSpeaking, toggle }) {
  const button = document.createElement('button');
  button.id = 'sound-room-open';
  button.type = 'button';
  button.className = 'sticker';
  button.setAttribute('aria-label', '聽貓叫');
  button.setAttribute('aria-haspopup', 'dialog');
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
    <path d="M4 19V16a12 12 0 0 1 24 0v3"/><rect x="3" y="16" width="6" height="10" rx="3" fill="currentColor"/><rect x="23" y="16" width="6" height="10" rx="3" fill="currentColor"/>
    <path d="M11 14l1-4 3 3h2l3-3 1 4M12 18v1m8-1v1m-6 4q2 2 4 0"/></svg><span>聽貓叫</span>`;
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
    <div class="room-voices"></div>
    <footer><span>試玩島</span><span class="room-reset">換數量會重新開始</span><label>島上貓咪 </label></footer>`;
  document.body.append(panel);
  panel.querySelector('footer label').append(picker);
  const power = panel.querySelector('.room-power');
  const status = panel.querySelector('#room-status');
  const grid = panel.querySelector('.room-voices');
  let active, ticket = 0;
  function refresh() {
    power.textContent = sound.on ? '聲音開' : '聲音關';
    power.setAttribute('aria-pressed', String(sound.on));
    if (!sound.on) status.textContent = '聲音關了，按「聲音關」就能打開。';
    else status.textContent = '點一隻貓，聽牠跟你打招呼！';
  }
  function cancel() {
    ticket++;
    sound.stopVoice();
    active?.removeAttribute('data-singing');
  }
  function populate() {
    for (const cat of cats) {
      const b = document.createElement('button');
      const img = new Image();
      img.loading = 'lazy';
      img.alt = '';
      img.src = 'portraits/' + cat.index + '.webp';
      b.dataset.voice = String(cat.index);
      b.append(img, cat.name);
      b.onclick = async () => {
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
  }
  power.onclick = () => { cancel(); toggle(); refresh(); };
  for (const input of panel.querySelectorAll('[data-layer]')) {
    input.oninput = () => sound.level(input.dataset.layer, input.valueAsNumber / 200);
  }
  button.onclick = () => {
    stopSpeaking();
    if (!grid.children.length) populate();
    sound.unlock();
    sound.listening(true);
    refresh();
    panel.showModal();
  };
  panel.querySelector('.room-close').onclick = () => panel.close();
  panel.onclick = event => {
    if (event.target !== panel) return;
    const r = panel.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) panel.close();
  };
  panel.onclose = () => { cancel(); sound.listening(false); };
}
