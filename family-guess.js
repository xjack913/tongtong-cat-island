// 親子共用一台裝置。貓、題序、位置和分數都只留在這一次遊戲中。
const icons = {
  back: '<path d="M19 12H4m7-7-7 7 7 7"/>',
  next: '<path d="M5 12h15m-7-7 7 7-7 7"/>',
  play: '<path d="M8 4 20 12 8 20Z" fill="currentColor"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14"/>',
  yes: '<path d="m4 12 5 5L20 6"/>',
  heart: '<path d="M12 21C-7 8 6-1 12 7 18-1 31 8 12 21Z" fill="currentColor"/>',
  note: '<path d="M8 17V6l12-3v11M8 9l12-3"/><ellipse cx="5" cy="17.5" rx="3" ry="2.4" fill="currentColor"/><ellipse cx="17" cy="14.5" rx="3" ry="2.4" fill="currentColor"/>',
  ears: '<path d="M2 14v-2a10 10 0 1 1 20 0v2"/><rect x="2" y="12" width="5" height="9" rx="2"/><rect x="17" y="12" width="5" height="9" rx="2"/><path d="M10 15q2 3 4 0"/>',
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${icons[key]}</svg>`;

// 換手後三隻都換位置。新局則從其餘五種題序任選一種。
function shuffle(cats, mode) {
  const [a, b, c] = cats;
  const orders = [[b, c, a], [c, a, b], [a, c, b], [b, a, c], [c, b, a]];
  if (mode === 'first') orders.push(cats);
  return orders[Math.floor(Math.random() * (mode === 'pass' ? 2 : orders.length))];
}

export function openGuess({ team, guide, onExit, onTeach }) {
  const game = document.createElement('section');
  game.className = 'fg-game';
  game.setAttribute('aria-label', '猜猜誰在喵');
  game.innerHTML = `
    <div class="fg-wrap">
      <div class="fg-bar">
        <button class="fg-exit" type="button">${icon('back')}返回</button>
        <div class="fg-step"></div>
      </div>
      <div class="fg-board">
        <div class="fg-caption">
          <h2 tabindex="-1">猜猜誰在喵？</h2>
          <p role="status" aria-live="polite"></p>
        </div>
        <div class="fg-cats"></div>
        <div class="fg-actions"></div>
      </div>
    </div>`;
  document.getElementById('family-root').append(game);
  const get = selector => game.querySelector(selector);
  const title = get('h2');
  const status = get('[role=status]');
  const step = get('.fg-step');
  const cats = get('.fg-cats');
  const actions = get('.fg-actions');
  // 入口、換手與再聽一輪都在點擊手勢內啟動同一個播放器。
  // Safari 的播放許可跟著元素走，後面兩隻只換來源，不另開播放器。
  const audio = new Audio();
  let timer, ticket = 0, closed = false;
  let phase, questions, positions, answers, firstScore, heard;
  const practiced = new Set();

  function stop() {
    ticket++;
    clearTimeout(timer);
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    delete game.dataset.tour;
    get('.fg-singing')?.classList.remove('fg-singing');
  }

  function suspend() {
    stop();
    if (phase === 'question') status.textContent = '點「再聽一次」，聽聽是誰。';
    if (phase === 'practice') status.textContent = '點貓咪，或再聽一輪。';
  }
  function visibility() { if (document.hidden) suspend(); }
  function escape(event) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      leave(onExit);
    }
  }
  function leave(callback) {
    if (closed) return;
    closed = true;
    stop();
    document.removeEventListener('visibilitychange', visibility);
    document.removeEventListener('keydown', escape, true);
    window.removeEventListener('pagehide', suspend);
    audio.removeAttribute('src');
    audio.load();
    game.remove();
    callback();
  }
  document.addEventListener('visibilitychange', visibility);
  document.addEventListener('keydown', escape, true);
  window.addEventListener('pagehide', suspend);
  get('.fg-exit').onclick = () => leave(onExit);

  // 依畫面由左至右介紹。換手後位置不同，題序仍然保密。
  function tour(index = 0) {
    listen(positions[index], cats.children[index], index);
  }

  function listen(cat, target, index = null) {
    stop();
    if (closed || document.hidden) return;
    const current = ticket;
    const preview = phase === 'practice';
    if (index !== null) game.dataset.tour = String(index);
    function failed() {
      if (ticket !== current) return;
      stop();
      status.textContent = preview ? `點${cat.name}，再聽一次。` : '聲音沒傳來，請點「再聽一次」。';
    }
    timer = setTimeout(failed, 8000);
    status.textContent = preview ? `輪到${cat.name}囉！` : '耳朵豎起來，仔細聽⋯⋯';
    try {
      const src = `audio/cats/${cat.id}.mp3`;
      if (audio.getAttribute('src') !== src || audio.error) audio.src = src;
      else audio.currentTime = 0;
      audio.onerror = () => { if (audio.error) failed(); };
      audio.onended = () => {
        if (ticket !== current || !audio.ended) return;
        clearTimeout(timer);
        target.classList.remove('fg-singing');
        if (!preview) return;
        practiced.add(cat.id);
        target.classList.add('fg-heard');
        // 貓叫長短不同，從每段真正播完再留一拍，避免前後搶聲。
        if (index !== null && index + 1 < positions.length) {
          timer = setTimeout(() => {
            if (ticket === current) tour(index + 1);
          }, 420);
        } else {
          delete game.dataset.tour;
          status.textContent = practiced.size === 3 ? '記住了嗎？來猜猜看！' : '點貓咪，或再聽一輪。';
        }
      };
      audio.play().then(() => {
        if (ticket !== current || audio.ended) return;
        target.classList.add('fg-singing');
        if (preview) {
          status.textContent = `我是${cat.name}！`;
        } else {
          heard = true;
          status.textContent = '剛剛是誰在喵？點一下牠。';
          for (const button of cats.children) button.disabled = false;
        }
      }, failed);
    } catch { failed(); }
  }

  function action(text, symbol, handler, style = 'main') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fg-' + style;
    button.append(text);
    if (symbol) button.insertAdjacentHTML('beforeend', icon(symbol));
    button.onclick = handler;
    actions.append(button);
    return button;
  }

  function screen(next, heading, message) {
    stop();
    game.dataset.phase = phase = next;
    title.textContent = heading;
    status.textContent = message;
    actions.replaceChildren();
    step.replaceChildren();
    title.focus({ preventScroll: true });
  }

  function drawCats(order) {
    cats.replaceChildren();
    for (const [index, cat] of order.entries()) {
      const card = document.createElement(phase === 'result' ? 'div' : 'button');
      card.className = 'fg-cat';
      card.innerHTML = `<span class="fg-hill"><img alt="" draggable="false">
        <span class="fg-bubble"></span></span><span class="fg-name"></span>`;
      card.querySelector('img').src = `portraits/${cat.id}.webp`;
      card.querySelector('.fg-name').textContent = cat.name;
      const bubble = card.querySelector('.fg-bubble');
      if (phase === 'result') {
        card.classList.add(answers[index] ? 'fg-right' : 'fg-missed');
        bubble.innerHTML = icon(answers[index] ? 'yes' : 'heart');
        bubble.setAttribute('aria-label', answers[index] ? '答對' : '下次再試');
      } else {
        card.type = 'button';
        card.disabled = phase === 'question';
        if (phase === 'practice') {
          bubble.innerHTML = icon('sound');
          card.setAttribute('aria-label', '聽聽' + cat.name);
          card.onclick = () => listen(cat, card);
        } else {
          card.onclick = () => {
            if (phase !== 'question' || !heard) return;
            reveal(cat);
          };
        }
      }
      cats.append(card);
    }
  }

  function practice(pass = false) {
    positions = pass ? shuffle(positions, 'pass') : team.slice();
    if (!pass) {
      questions = questions ? shuffle(questions, 'again') : shuffle(team, 'first');
      firstScore = null;
    }
    answers = [];
    practiced.clear();
    screen('practice', '猜猜誰在喵？', '');
    step.innerHTML = icon('ears') + (guide ? '第 2 關 · ' : '') + (pass ? '第二棒練習' : '先聽聽看');
    drawCats(positions);
    action('再聽一輪', 'sound', () => tour(), 'tour');
    action('開始猜', 'play', question);
    tour();
  }

  function progress() {
    const number = phase === 'question' ? answers.length + 1 : answers.length;
    step.textContent = (firstScore === null ? '' : '第二棒・') + `第 ${number} 題`;
    for (let i = 0; i < 3; i++) {
      const mark = document.createElement('span');
      mark.className = i < answers.length ? (answers[i] ? 'fg-hit' : 'fg-miss') : (i === answers.length ? 'fg-now' : '');
      mark.innerHTML = i < answers.length ? icon(answers[i] ? 'yes' : 'heart') : String(i + 1);
      step.append(mark);
    }
  }

  function question() {
    heard = false;
    screen('question', '猜猜誰在喵？', '');
    progress();
    drawCats(positions);
    const play = () => listen(questions[answers.length], replay);
    const replay = action('再聽一次', 'sound', play);
    play();
  }

  function reveal(pick) {
    const cat = questions[answers.length];
    const correct = pick === cat;
    answers.push(correct);
    screen('answer', correct ? '猜對了！' : `是${cat.name}在喵！`, correct ? `${cat.name}認得你了！` : '沒關係，下次就認得牠了。');
    progress();
    for (const [i, card] of Array.from(cats.children).entries()) {
      card.disabled = true;
      if (positions[i] === cat) {
        card.classList.add('fg-right');
        card.querySelector('.fg-bubble').innerHTML = icon(correct ? 'yes' : 'note');
      } else if (positions[i] === pick) {
        card.classList.add('fg-missed');
        card.querySelector('.fg-bubble').innerHTML = icon('heart');
      }
    }
    action(answers.length === 3 ? '看成績' : '下一題', 'next', answers.length === 3 ? result : question);
  }

  function result() {
    const score = answers.filter(Boolean).length;
    const pair = firstScore !== null;
    const message = pair ? `第一棒答對 ${firstScore} 題，第二棒答對 ${score} 題` : `三題裡，你聽出了 ${score} 隻貓的聲音！`;
    screen('result', pair ? '兩棒都完成了！' : (score === 3 ? '貓語小天才！' : '三隻貓都來報到啦！'), message);
    step.innerHTML = icon('ears') + (pair ? '第二棒成績' : '猜猜誰在喵');
    drawCats(questions);
    action(guide ? '第 3 關 · 改作業' : '改作業', 'next', () => leave(onTeach));
    if (!pair) action('換人挑戰', null, () => { firstScore = score; practice(true); }, 'other');
    action('再玩一次', null, () => practice(), 'other');
  }

  practice();
}
