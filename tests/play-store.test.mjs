import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ISLAND_KEY, islandStore} from '../island-store.js';
import {gameSession} from '../game-session.js';
import {familyTeam, scoreLanding} from '../family-team.js';
import {power,coins,usePower,ownedCats} from '../profile.js';
import {takeBatch,writeHomework} from '../math.js';

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8').replaceAll('\r\n','\n');
const v1 = 'tong-cat-island-v1', retired = 'tong-mini-island-v1';
const main = {
  adoptV:1, storySeen:true, bridgeSeen:true,
  profile:{name:'豆豆',adopted:[8,9,11,14],counts:{coinsIn:42,powerOut:6,custom:1},
    cloud:{code:'K7MP3XQ2',deviceId:'local-test-device'},remote:{adopted:[17],counts:{coinsIn:5}},
    tops:{cat:{low:55,high:235},own:{high:91}},earned:{original:'kept'},future:42},
  hw:{seq:4,pile:2,progress:101,queue:[4,6],batch:{start:2,results:['good',null],hinted:1,cats:[8,9],units:[1,3]}},
  records:[{cat:0,level:'low',tong:true,at:1,cm:130,other:'keep'}],
  goMatch:{id:'match',cat:8,moves:[0,2]},goParked:{older:{moves:[3,5]}},diaries:[{text:'日記'}],
  offer:{cats:[5,6,7]},pending:{cat:4,at:123},introduced:['go'],race:{wins:2},
  before:{records:[1]},stayHome:true,sound:false,extra:'keep'
};
function fixture() {
  const data=new Map([[ISLAND_KEY, JSON.stringify(main)],[v1,'{"storySeen":true}'],
    [retired,'{"profile":{"adopted":[0,1,2],"counts":{"coinsIn":999}}}'],
    ['tung-family-play-v1','unrelated'],[ISLAND_KEY+':weather-city','Taipei']]);
  const calls=[];
  const db={getItem(k){calls.push(k);return data.get(k)??null},setItem(k,v){calls.push(k);data.set(k,v)}};
  return {data,db,calls,open:()=>islandStore(()=>db)};
}

test('原島有存檔時只讀原島，保留其他島主的歷史成績和 3D 專屬內容',()=>{
  const {open,data,calls}=fixture(),original=new Map(data);
  const store=open(), session=gameSession(store.read(),100,0);
  const {profile}=session.progress;
  assert.equal(ISLAND_KEY,'tong-cat-island-v2');
  assert.deepEqual(session.snapshot(),main);
  assert.deepEqual(familyTeam(ownedCats(profile)),[8,9,11]);
  assert.equal(power(profile),24);
  assert.equal(coins(profile),47);
  assert.equal(usePower(profile,3),true);
  const won=scoreLanding(session.progress,{id:8,name:'仙草'},155,true);
  assert.ok(store.write(session.snapshot()));
  const saved=open().read();
  assert.equal(saved.profile.counts.coinsIn,42+won);
  assert.equal(saved.profile.counts.powerOut,9);
  assert.equal(saved.profile.counts.custom,1);
  assert.equal(saved.profile.future,42);
  for(const k of ['cloud','remote','name','adopted'])assert.deepEqual(saved.profile[k],main.profile[k]);
  assert.equal(saved.profile.tops.cat.high,235);
  assert.equal(saved.profile.tops.own.high,91);
  assert.equal(saved.records.length,2);
  assert.deepEqual(saved.records[0],main.records[0]);
  assert.equal(saved.records[1].cat,8);
  for(const k of Object.keys(main).filter(k=>!['profile','records'].includes(k)))assert.deepEqual(saved[k],main[k],k);
  assert.ok(calls.every(k=>k===ISLAND_KEY));
  for(const [k,v] of original)if(k!==ISLAND_KEY)assert.equal(data.get(k),v);
});
test('同一疊作業保留提示與後面的單元，不在原島補送教學題',()=>{
  const {open}=fixture(),store=open(),s=gameSession(store.read(),100,0);
  const hw=s.progress.hw;
  assert.equal(hw.batch.hinted,1);
  assert.equal(takeBatch(hw,[8,9,11]),hw);
  delete hw.batch.hinted;
  hw.batch.results[1]='help';
  const {written,...next}=writeHomework(hw,4,100);
  s.progress.hw=next;
  assert.equal(store.write(s.snapshot()),true);
  const saved=open().read();
  assert.deepEqual(saved.hw.queue,[4,6]);
  assert.equal(saved.hw.progress,501);
  assert.equal('at' in saved.hw,false);
  assert.deepEqual(saved.hw.batch.results,['good','help']);
  assert.equal('hinted' in saved.hw.batch,false);
  assert.deepEqual(saved.profile,main.profile);
});
test('舊版優先於獨立遊戲，沒有原島資料也不匯入獨立進度',()=>{
  const {data,open}=fixture();
  data.delete(ISLAND_KEY);
  const s=open();
  assert.equal(gameSession(s.read(),100,0),null);
  data.set(v1,JSON.stringify(main));
  assert.equal(s.write({}),false);
  assert.deepEqual(s.read(),main);
  assert.ok(s.write(main));
  assert.equal(data.get(v1),JSON.stringify(main));
  data.delete(ISLAND_KEY);
  data.delete(v1);
  assert.deepEqual(s.read(),{});
  assert.deepEqual(ownedCats(gameSession(s.read(),100,0).progress.profile),[]);
});
test('損毀、空間不足、其他分頁寫入或換卡都不覆蓋',()=>{
  const {open,data,db}=fixture(),a=open(),b=open();
  for(const raw of ['{','null','[]','0']){
    data.set(ISLAND_KEY,raw);
    assert.equal(a.read(),null);
    assert.equal(a.write({}),false);
    assert.equal(data.get(ISLAND_KEY),raw);
  }
  data.set(ISLAND_KEY,JSON.stringify(main));
  a.read();b.read();
  assert.ok(a.write({...main,profile:{adopted:[3,4,5]}}));
  assert.equal(b.write(main),false);
  assert.deepEqual(b.read().profile.adopted,[3,4,5]);
  db.setItem=()=>{throw Error('quota')};
  assert.equal(b.write(main),false);
  db.getItem=()=>{throw Error('denied')};
  assert.equal(b.read(),null);
  assert.equal(b.write({}),false);
  assert.deepEqual(JSON.parse(data.get(ISLAND_KEY)).profile.adopted,[3,4,5]);
});
test('小遊戲只回原島，舊書籤不再執行第二個 3D 遊戲',()=>{
  const original=read('index.html'),hub=read('play.html');
  assert.equal(original.match(/href="\.\/play\.html"/g)?.length,3);
  assert.doesNotMatch(original+hub+read('family.js')+read('family-welcome.js'),/兩座島|分開存檔|小遊戲島|play-island\.html/);
  assert.match(read('family.js'),/href="\.\/">回 3D 島/);
  assert.doesNotMatch(read('play-island.js')+read('play-store.js'),/localStorage|islandStore|fetch\(/);
  const map=hub.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1];
  const hash=createHash('sha256').update(map).digest('base64');
  assert.ok(hub.includes("script-src 'self' 'sha256-"+hash+"'"));
  assert.ok(hub.includes("connect-src 'self' blob: data:"));
  for(const name of ['family.js','app.js'])assert.match(read(name),/from '\.\/island-store.js'/);
  for(const name of ['game-session.js','family.js','island-store.js'])
    assert.doesNotMatch(read(name),/tong-mini-island|tung-family-play|tong-api\.|fetch\(|rankedRecords/);
});
