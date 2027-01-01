import { MATH_UNITS, BATCH_MAX, dayKey, homeworkBatch, takeBatch, batchWriters } from './math.js?v=shared1';
import { ownedCats, HOMEWORK_REWARD, award, bump, earnCoins, markDay, stampChar } from './profile.js';
import { drawFigure } from './figures.js';

// The real queue and its results belong to the same save as the 3D classroom. Practice is a separate
// three-sheet round in memory so replaying it never mints fish or consumes work.
export function openDesk({root,cats,progress,save,guide,team,onExit}){
  const {profile}=progress;
  const writers=ownedCats(profile);
  let batch, problems, index, practice, tried, delay, reading, stamp;
  root.innerHTML=`<section class="fd">
    <header><button class="fd-back">‹ 回選單</button><h1>${guide?'第 3 關 · 改作業':'貓貓改作業'}</h1><span class="fd-count"></span></header>
    <div class="fd-table">
      <aside><div class="fd-sun"><img alt=""></div><b class="fd-name"></b><div class="fd-dots"></div>
      <p class="fd-hint" role="status"></p></aside>
      <div class="fd-page">
        <div class="fd-label"><span id="sheet-unit"></span><button id="learn-read">聽題目</button></div>
        <h2 id="sheet-q"></h2><div id="sheet-fig"></div>
        <div class="fd-answer"><span id="sheet-author"></span><b id="sheet-ans"></b><span class="fd-stamp" hidden></span></div>
      </div>
      <div class="fd-end" hidden><h2>改完了！</h2><div class="fd-group"></div><p></p>
        <button class="fd-more"></button><button class="fd-return">回選單</button>
      </div>
    </div>
    <footer id="learn-dock"><button id="grade-ok">○ 寫對了</button><button id="grade-no">✕ 寫錯了</button><button id="learn-next" hidden>下一張</button></footer>
  </section>`;
  const el=s=>root.querySelector(s);
  const text=(s,v)=>el(s).textContent=v;
  const say=window.speechSynthesis;
  function silence(){
    if(reading){reading.onend=reading.onerror=null;reading=null;say.cancel();}
    text('#learn-read','聽題目');
    stamp?.pause();
  }
  function exit(){
    clearTimeout(delay); silence();
    document.removeEventListener('visibilitychange',silence);
    window.removeEventListener('pagehide',silence);
    onExit();
  }
  document.addEventListener('visibilitychange',silence);
  window.addEventListener('pagehide',silence);
  el('.fd-back').onclick=el('.fd-return').onclick=exit;
  el('#learn-read').hidden=!say || !window.SpeechSynthesisUtterance;
  el('#learn-read').onclick=()=>{
    if(reading)return silence();
    const p=problems[index];
    reading=new SpeechSynthesisUtterance(p.speak+'。'+cats[batch.cats[index]].name+'寫的是'+p.catAnswer+'。');
    reading.lang='zh-TW';reading.rate=.82;
    reading.onend=reading.onerror=()=>{reading=null;text('#learn-read','聽題目');};
    text('#learn-read','停止');say.speak(reading);
  };
  function start(){
    const hw=progress.hw;
    if(guide==='practice')batch=null;
    else if(hw.batch?.results.includes(null))batch=hw.batch;
    else if(hw.pile){
      // 就算前兩關玩得久，也只拿出前三張，保留後面交來的作業。
      if(guide && hw.pile>3){
        const queue=hw.queue.slice(3);
        progress.hw={...takeBatch({...hw,queue:hw.queue.slice(0,3),pile:3},writers),queue,pile:queue.length};
      }else progress.hw=takeBatch(hw,writers);
      batch=progress.hw.batch;save();
    } else batch=null;
    practice=!batch;
    if(practice){
      const start=Math.floor(Math.random()*900000)+100;
      batch={start,cats:guide?team.map(cat=>cat.id):batchWriters(start,3,writers),results:[null,null,null]};
      if(guide)batch.units=[1,3,7];
    }
    problems=homeworkBatch(batch.start,batch.results.length,batch.units);
    el('.fd-table').classList.remove('complete');
    el('#learn-dock').hidden=false;
    el('.fd-end').hidden=true;
    next();
  }
  function next(){
    silence();
    index=batch.results.indexOf(null);
    if(index<0)return finish();
    tried=batch.hinted===index;
    const p=problems[index],id=batch.cats[index],cat=cats[id];
    el('aside img').src='portraits/'+id+'.webp';
    text('.fd-name',cat.name+'的作業');
    text('.fd-count',(practice?'練習 ':'')+(index+1)+' / '+problems.length);
    el('.fd-dots').replaceChildren(...batch.results.map((r,i)=>{
      const dot=document.createElement('i');dot.className=r|| (i===index?'current':'');return dot;
    }));
    text('#sheet-unit',MATH_UNITS[p.unit-1].name);
    text('#sheet-q',p.text);
    el('#sheet-fig').replaceChildren(...(p.fig?[drawFigure(p.fig)]:[]));
    text('#sheet-author',cat.name+'寫了');
    text('#sheet-ans',p.catAnswer);
    el('#sheet-ans').className='';
    text('.fd-hint',tried?'再看一次！'+p.hint:practice?'練習不算金幣。牠寫對了嗎？':'牠寫對了嗎？第一次改對就能賺 1 枚小魚金幣。');
    el('.fd-stamp').hidden=el('#learn-next').hidden=true;
    el('#grade-ok').hidden=el('#grade-no').hidden=false;
    el('.fd-page').scrollTop=0;
  }
  function grade(right){
    if(batch.results[index]!==null)return;
    silence();
    const p=problems[index], correct=right===p.right;
    if(!correct&&!tried){
      tried=true;
      batch.hinted=index;
      if(!practice)save();
      text('.fd-hint','再看一次！'+p.hint);
      const buttons=[el('#grade-ok'),el('#grade-no')];
      buttons.forEach(b=>b.disabled=true);
      delay=setTimeout(()=>buttons.forEach(b=>b.disabled=false),350);
      return;
    }
    const first=correct&&!tried;
    delete batch.hinted;
    batch.results[index]=first?'good':'help';
    if(!practice){
      bump(profile,'graded');
      if(first){bump(profile,'right');earnCoins(profile,HOMEWORK_REWARD);}
      if(batch.results.length===BATCH_MAX&&!batch.results.includes(null)){
        bump(profile,'daysDone');
        if(batch.results.every(r=>r==='good'))bump(profile,'daysAllRight');
      }
      markDay(profile,dayKey());award(profile,dayKey());save();
    }
    if(progress.sound!==false){
      stamp ||= new Audio('./audio/stamp.mp3');
      stamp.currentTime=0;stamp.play().catch(()=>{});
    }
    el('#sheet-ans').className=p.right?'correct':'mistake';
    text('.fd-hint',(correct?'改對了！':'老師來幫忙。')+(p.right?'牠寫對了。':'正確答案是 '+p.answer+'。')+
      (first&&!practice?'小魚金幣 ＋1':!correct?p.why:''));
    text('.fd-stamp',stampChar(profile));
    el('.fd-stamp').hidden=el('#learn-next').hidden=false;
    el('#grade-ok').hidden=el('#grade-no').hidden=true;
    text('#learn-next',batch.results.includes(null)?'下一張':'看結果');
  }
  function finish(){
    const n=batch.results.filter(r=>r==='good').length;
    text('.fd-count','完成');
    if(guide){
      text('.fd-end h2','三關都完成了！');
      el('.fd-more').hidden=true;
      el('.fd-return').classList.add('fd-done');
      text('.fd-return','回選單');
    }
    el('.fd-table').classList.add('complete');
    el('.fd-end').hidden=false;el('#learn-dock').hidden=true;
    el('.fd-group').replaceChildren(...batch.cats.slice(0,3).map(id=>{
      const image=new Image();image.src='portraits/'+id+'.webp';image.alt=cats[id].name;return image;
    }));
    text('.fd-end p','共 '+problems.length+' 張，一次改對 '+n+' 張。'+(practice?'練習不計金幣。':'賺到 '+n+' 枚小魚金幣！'));
    text('.fd-more',progress.hw.pile?'再改一疊':'練習 3 張');
  }
  el('#grade-ok').onclick=()=>grade(true);
  el('#grade-no').onclick=()=>grade(false);
  el('#learn-next').onclick=next;
  el('.fd-more').onclick=start;
  start();
}
