import {makeCats, sanitizeRecords, UNLOCK} from './logic.js';
import {ORANGE, familyStarter, familyTeam, rerollFamily, scoreLanding, readTrialHomework, rankedRecords, canReplay, roundCost as cost} from './family-team.js?v=kit8';
import {adoptCat, ownedCats, sanitizeProfile, markDay, power, coins, POWER_COST, usePower, sleepGain} from './profile.js';
import {dayKey,writeHomework} from './math.js';
import {watchReadings} from './family-reading.js?v=kit4';
import {openDesk} from './family-desk.js?v=kit8';
import {recordNews, sanitizeNews} from './talk.js';
import {openWelcome} from './family-welcome.js?v=kit8';
import {openGuess} from './family-guess.js?v=kit4';

import {PLAY_KEY as KEY, readPlay, writePlay} from './play-store.js';
const root = document.getElementById('family-root');
watchReadings(document.body);
const cats = makeCats();
let visiting=false;
let progress, profile, team, saved=true;
function save(){
  if(!writePlay(progress)){
    saved=false;
    document.getElementById('fb-warn').hidden=false;
    root.querySelector('.fb-links a')?.remove();
  }
}
function trio(ids, rolled=[]){
  return ids.slice(0,3).map((id,i)=>({id,name:cats[id].name,rolled:!!rolled[i]}));
}
function boot(){
  progress=readPlay() ?? {};
  profile=progress.profile=sanitizeProfile(progress.profile,cats.length);
  progress.records=rankedRecords(progress,profile,sanitizeRecords(progress.records,cats.length));
  progress.news=sanitizeNews(progress.news);
  progress.hw=readTrialHomework(progress.hw,performance.now(),cats.length);
  root.replaceChildren();
  if(ownedCats(profile).length>=3){
    team=trio(familyTeam(ownedCats(profile)));
    startWriting();
    if(location.hash==='#desk-practice')teach('practice');
    else if(location.hash==='#desk-guide')teach('first');
    else if(location.hash==='#desk')teach();
    else hub();
    return;
  }
  const candidates=()=>trio(progress.starter.cats,progress.starter.rolled);
  progress.starter=familyStarter(progress.starter,cats.length);
  save();
  openWelcome({
    team:candidates(),
    onRoll(i){
      progress.starter=rerollFamily(progress.starter,i,cats.length);
      save();
      return candidates();
    },
    onConfirm(){
      team=candidates();
      team.forEach(({id})=>adoptCat(profile,id));
      profile.asked=true;
      markDay(profile,dayKey());
      Object.assign(progress,{starter:null,storySeen:true,bridgeSeen:true,adoptV:1,
        introduced:Object.keys(UNLOCK).filter(id=>UNLOCK[id]<=3),
        news:recordNews(progress.news,dayKey(),team.map(c=>c.name).join('、')+'搬來了！')});
      startWriting();
      save();
      jump('first');
    }
  });

}
// Measure only foreground play. Both views consume the same saved homework.
function startWriting(){
  const hw=progress.hw;
  if(!hw.seq&&!hw.batch&&hw.pile<3){
    hw.queue.push(...[1,3,7].slice(hw.pile));
    hw.pile=hw.queue.length;
  }
  hw.at=performance.now();
  let active=!document.hidden;
  function tick(flush=false){
    if(!active)return;
    const {written,...next}=writeHomework(progress.hw,ownedCats(profile).length,performance.now());
    progress.hw=next;
    if(written||flush)save();
  }
  const timer=setInterval(()=>tick(),1500);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){tick(true);active=false;}
    else {progress.hw.at=performance.now();active=true;}
  });
  window.addEventListener('pagehide',()=>{clearInterval(timer);tick(true);active=false;},{once:true});
}
function hub(message=''){
  clearInterval(sleepTick);
  root.innerHTML=`<div class="fb-hub">
    <div class="fb-wallet">
      <button class="fb-energy"><span aria-hidden="true">⚡</span> 電力 <b></b> <em>？</em></button>
      <button class="fb-money"><svg aria-hidden="true" viewBox="0 0 42 42"><circle cx="21" cy="21" r="19" fill="#ffcd45" stroke="#914818" stroke-width="2"/><path fill="#b75915" d="M7 21Q14 10 25 18L33 13V29L25 24Q14 32 7 21"/><circle cx="14" cy="20" r="1.5" fill="white"/></svg> 小魚金幣 <b></b> <em>？</em></button>
    </div>
    <h1>今天想玩什麼？</h1>
    <section>${team.map(c=>`<figure><img alt="" src="portraits/${c.id}.webp"><figcaption>${c.name}</figcaption></figure>`).join('')}</section>
    <p aria-live="polite"></p>
    <div class="fb-actions"><button>三貓照樣跳</button><button>猜猜誰在喵</button>
      <button class="fb-teach">改作業</button></div>
    <div class="fb-links"><button class="fb-guide">連玩三關</button>
      ${saved?'<a href="./play-island.html">去 3D 小遊戲島 ↗</a>':''}</div>
    <div class="fb-foot"><small>猜貓叫、改作業都不用電</small>
      ${ownedCats(profile).includes(ORANGE)?'':'<button class="fb-invite"></button>'}</div>
    <a class="fb-original" href="./">回原島（兩座島分開存檔）</a>
    <dialog class="fb-help">
      <h2>電跟金幣怎麼用？</h2>
      <h3>電力</h3>
      <p>跳一次用 3 格，三隻貓共用 9 格。<br>睡覺每分鐘補 1 格，最多 30 格。</p>
      <h3>小魚金幣</h3>
      <p>作業第一次改對，賺 1 枚。<br>跳高翻跟斗或破紀錄也能賺金幣。</p>
      <p>在島上用金幣領養下一隻貓。<br>養到 4 隻，就能到商店買食物補電。</p>
      <button>知道了</button>
    </dialog>
  </div>`;
  const [play,listen]=root.querySelectorAll('.fb-actions button');
  const invite=root.querySelector('.fb-invite');
  if(invite){
    invite.textContent=visiting?'換回我的貓':'邀小橘來玩';
    invite.onclick=()=>{
      visiting=!visiting;
      team=trio(familyTeam(ownedCats(profile),visiting));
      hub();
    };
  }
  const help=root.querySelector('.fb-help');
  root.querySelectorAll('.fb-wallet button').forEach(btn=>btn.onclick=()=>help.showModal());
  help.querySelector('button').onclick=()=>help.close();
  root.querySelector('.fb-guide').onclick=()=>{
    clearInterval(sleepTick);
    root.replaceChildren();
    openWelcome({team,review:true,onConfirm:()=>jump('practice')});
  };
  play.onclick=()=>{
    if(progress.sleepAt){rest();progress.sleepAt=0;save();hub();}
    else if(power(profile)<cost){progress.sleepAt=Date.now();save();hub();}
    else jump();
  };
  listen.onclick=()=>guess();
  root.querySelector('.fb-teach').onclick=()=>teach();
  function update(){
    if(progress.sleepAt)rest();
    const sleeping=!!progress.sleepAt;
    const low=power(profile)<cost;
    play.textContent=sleeping?'起床':low?'睡覺補電':'三貓照樣跳';
    root.querySelector('p').textContent=message || (sleeping?'貓貓休息中，每分鐘補 1 格電，還可以猜貓叫喔！':low?'跳三次需要 9 格電。先睡一下，或玩猜貓叫吧！':visiting?'小橘來作客，這一跳不上排行榜。':'陪貓貓跳、猜猜貓叫，還是當小老師？');
    root.querySelector('.fb-energy b').textContent=power(profile)+'/30';
    root.querySelector('.fb-money b').textContent=coins(profile);
  }
  update();
  if(progress.sleepAt)sleepTick=setInterval(update,5000);
}
let sleepTick;
function rest(){
  const status=sleepGain(profile,progress.sleepAt,Date.now());
  if(status.sleepAt!==progress.sleepAt){progress.sleepAt=status.sleepAt;save();}
}
function teach(guide=''){
  clearInterval(sleepTick);
  history.replaceState(null,'',guide==='practice'?'#desk-practice':guide?'#desk-guide':'#desk');
  openDesk({root,cats,progress,save,guide,team,onExit(){
    history.replaceState(null,'',location.pathname+location.search);
    hub();
  }});
}
function guess(guide=''){
  clearInterval(sleepTick);
  root.replaceChildren();
  openGuess({team,guide,onExit:()=>hub(),onTeach:()=>teach(guide)});
}
async function jump(guide=''){
  clearInterval(sleepTick);
  const practice=guide==='practice';
  if(!practice && (progress.sleepAt || power(profile)<cost))return hub();
  root.innerHTML='<div class="fb-wait">正在搭跳臺…</div>';
  try {
    const {openJump}=await import('./family-jump.js?v=kit8');
    root.replaceChildren();
    let turn=0;
    openJump({team,guide,onTeach:guide?null:teach,sound:progress.sound!==false,
      onExit:()=>hub(),onGuess:()=>guess(guide),onReplay:jump,
      canReplay:()=>canReplay(profile),
      onRest:()=>{progress.sleepAt=Date.now();save();hub();},
      onLand({id,cm,perfect}){
        if(practice)return 0;
        if(team[turn]?.id!==id || !Number.isInteger(cm) || !usePower(profile,POWER_COST.low))return 0;
        const won=scoreLanding(progress,team[turn++],cm,perfect);
        save();
        return won;
      }});
  }catch(error){console.error(error);hub('跳臺還沒準備好。請再試一次，或先玩猜貓叫。');}
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
if(navigator.locks){

  const end=new Promise(resolve=>window.addEventListener('pagehide',()=>{resolve();},{once:true}));
  navigator.locks.request(KEY,{ifAvailable:true},async lock=>{
    if(!lock){
      root.innerHTML='<div class="fb-wait">另一個分頁正在玩，關掉那一頁就能繼續。<br><button>繼續玩</button></div>';
      root.querySelector('button').onclick=()=>location.reload();
      return;
    }
    boot();
    await end;
  }).catch(e=>{
    console.error(e);
    root.innerHTML='<div class="fb-wait">暫時無法開啟小遊戲島。<button>再試一次</button></div>';
    root.querySelector('button').onclick=()=>location.reload();
  });
}else boot();
