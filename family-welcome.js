const paw = `<svg aria-hidden="true" viewBox="0 0 40 40" fill="currentColor">
  <ellipse cx="6" cy="16" rx="4" ry="5.8" transform="rotate(-24 6 16)"/>
  <ellipse cx="15" cy="9" rx="4.2" ry="6"/><ellipse cx="25" cy="9" rx="4.2" ry="6"/>
  <ellipse cx="34" cy="16" rx="4" ry="5.8" transform="rotate(24 34 16)"/>
  <path d="M20 17C11 17 3 31 9 35S16 34 20 34 27 39 32 35 29 17 20 17"/>
</svg>`;
const die = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
  <rect x="2" y="2" width="20" height="20" rx="5" stroke="currentColor" fill="none" stroke-width="2"/>
  <circle cx="7" cy="7" r="1.8"/><circle cx="17" cy="7" r="1.8"/><circle cx="12" cy="12" r="1.8"/>
  <circle cx="7" cy="17" r="1.8"/><circle cx="17" cy="17" r="1.8"/>
</svg>`;
const bolt = `<svg aria-hidden="true" viewBox="0 0 40 40">
  <path d="M19 3H32L23 16H34L11 38L16 23H6Z" fill="#ffcd41"/>
</svg>`;
const coin = `<svg aria-hidden="true" viewBox="0 0 40 40">
  <circle cx="20" cy="20" r="17.5" fill="#ffce42"/>
  <circle cx="20" cy="20" r="14" fill="#ffe587" stroke="#da8d25"/>
  <path d="M9 20Q16 10 24 18L30 14V26L24 22Q16 30 9 20Z" fill="#ed9226"/>
  <circle cx="15" cy="19.5" r=".7"/>
</svg>`;
const apple = `<svg aria-hidden="true" viewBox="0 0 40 40">
  <path d="M20 14C7 7 1 18 8 31Q13 39 20 35Q27 39 32 31C39 18 33 7 20 14Z" fill="#ff8763"/>
  <path d="M20 16Q20 8 15 5" fill="none"/>
  <path d="M20 11Q20 2 31 3Q30 12 20 11Z" fill="#8cce80"/>
  <path d="M11 21Q11 18 14 18" stroke="white" fill="none"/>
</svg>`;

function portrait(cat) {
  const image = new Image();
  image.alt = '';
  image.draggable = false;
  image.src = `portraits/${cat.id}.webp`;
  return image;
}

export function openWelcome({ team, onRoll, onConfirm, review=false }) {
  const page = document.createElement('section');
  page.className = 'fw-page';
  page.setAttribute('aria-labelledby', 'fw-title');
  page.innerHTML = `
    <div class="fw-start">
      <div class="fw-art" aria-hidden="true">
        <div class="fw-map"><img src="sketch.jpg" alt="" draggable="false"><img class="fw-world" src="family-view.jpg" alt="" draggable="false"></div>
        <div class="fw-trio"></div>
      </div>
      <div class="fw-intro">
        <p class="fw-edition">${review?'連玩三關':'小遊戲島'}</p>
        <h1 id="fw-title">桐桐貓貓島</h1>
        <p>桐桐畫了一座島，<br>想給流浪貓一個家。</p>
        <button class="fw-go" type="button">${paw} ${review?'一起玩三關':'去接 3 隻貓'}</button>
        <p class="fw-note">進度只存在這個瀏覽器<br><a class="fb-original" href="./">回原島（分開存檔）</a></p>
      </div>
    </div>`;
  page.querySelector('.fw-trio').append(...team.map(portrait));
  document.getElementById('family-root').append(page);
  page.querySelector('.fw-go').addEventListener('click', () => {
    const map = page.querySelector('.fw-world');
    if (!map.naturalWidth || matchMedia('(prefers-reduced-motion: reduce)').matches) return choose();
    page.classList.add('fw-reveal');
    setTimeout(choose, 920);
  }, { once: true });

  function choose() {
    page.innerHTML = `
      <div class="fw-adopt">
        <div>
          <h2 id="fw-title" tabindex="-1">${review?'連玩三關':'一起回家吧！'}</h2>
          <p>${review?'練習不扣電，也不算金幣。':'每隻貓都能換一次，回家就不能換囉！'}</p>
        </div>
        <div class="fw-cats"></div>
        <div class="fw-ready">
          <div class="fw-tips">
            <p>${bolt}<span>跳一次用 3 格電，睡覺補電。</span></p>
            <p>${coin}<span>作業一次改對，賺小魚金幣。</span></p>
            <p>${apple}<span>養到 4 隻貓，用金幣買食物補電。</span></p>
          </div>
          <button class="fw-go" type="button">${paw} ${review?'開始練習':'接回家，玩三關'}</button>
        </div>
      </div>`;
    // 直向 iPad 的兩頁大按鈕可能同位。攔住切頁那一下的連點，避免誤骰或誤領。
    const picker = page.querySelector('.fw-adopt');
    picker.inert = true;
    setTimeout(() => {
      picker.inert = false;
      picker.querySelector('#fw-title').focus({ preventScroll: true });
    }, 320);
    const row = page.querySelector('.fw-cats');
    team.forEach((cat, slot) => {
      const card = document.createElement('div');
      card.className = 'fw-cat';
      const name = document.createElement('p');
      name.setAttribute('aria-live', 'polite');
      const roll = document.createElement('button');
      roll.type = 'button';
      roll.hidden = review;
      roll.className = 'fw-roll';
      function draw(current) {
        name.textContent = current.name;
        roll.disabled = current.rolled;
        roll.setAttribute('aria-label', current.rolled ? `${current.name}，換過了` : `${current.name}，換一隻`);
        roll.innerHTML = current.rolled ? '換過了' : `${die} 換一隻`;
        card.replaceChildren(portrait(current), name, roll);
      }
      draw(cat);
      roll.addEventListener('click', () => {
        team = onRoll(slot);
        draw(team[slot]);
      });
      row.append(card);
    });
    page.querySelector('.fw-go').addEventListener('click', () => {
      page.remove();
      onConfirm();
    }, { once: true });
  }
}
