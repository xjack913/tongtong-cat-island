import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {PLAY_KEY,readPlay,writePlay} from '../play-store.js';

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8').replaceAll('\r\n','\n');
const saves = new Map([
  ['tong-cat-island-v1','{"storySeen":true,"diaries":["舊日記"]}'],
  ['tong-cat-island-v2','{"profile":{"adopted":[9,12,21]},"goMatch":{"moves":[7]},"hw":{"seq":34}}'],
  ['tong-cat-island-v2:weather-city','Taipei'],
  ['tung-family-play-v1','{"starter":{"cats":[1,5,8]}}']
]);
function storage(t,data){
  const calls=[];
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem(k){calls.push(k);return data.get(k)??null},
    setItem(k,v){calls.push(k);data.set(k,v)}
  }});
  t.after(()=>delete globalThis.localStorage);
  return calls;
}
test('新遊戲只讀寫自己的位置，原島兩版、天氣和試玩資料保持原樣',t=>{
  const data=new Map(saves), calls=storage(t,data);
  assert.equal(PLAY_KEY,'tong-mini-island-v1');
  assert.deepEqual(readPlay(),{});
  assert.ok(writePlay({profile:{adopted:[3,4,5]}}));
  assert.deepEqual(readPlay(),{profile:{adopted:[3,4,5]}});
  assert.ok(calls.length && calls.every(k=>k===PLAY_KEY));
  data.delete(PLAY_KEY);
  assert.deepEqual(data,saves);
});
test('無法讀取、空間不足和其他分頁先寫入時不覆蓋',t=>{
  const data=new Map(saves);
  storage(t,data);
  for(const raw of ['{','null','[]','0']){
    data.set(PLAY_KEY,raw);
    assert.equal(readPlay(),null);
    assert.equal(writePlay({}),false);
    assert.equal(data.get(PLAY_KEY),raw);
  }
  data.set(PLAY_KEY,'{}');
  readPlay();
  data.set(PLAY_KEY,'{"newer":true}');
  assert.equal(writePlay({}),false);
  assert.deepEqual(readPlay(),{newer:true});
  localStorage.setItem=()=>{throw Error('quota')};
  assert.equal(writePlay({}),false);
  localStorage.getItem=()=>{throw Error('denied')};
  assert.equal(readPlay(),null);
  assert.equal(writePlay({}),false);
  assert.equal(data.get(PLAY_KEY),'{"newer":true}');
});
test('三個原島入口僅連結到小遊戲島，兩個新頁面都只載入站內遊戲',()=>{
  const original=read('index.html');
  assert.equal(original.match(/href="\.\/play\.html"/g)?.length,3);
  assert.doesNotMatch(original,/play-store\.js|family\.js|play-island\.js/);
  for(const file of ['play.html','play-island.html']){
    const html=read(file);
    const map=html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1];
    const hash=createHash('sha256').update(map).digest('base64');
    assert.ok(html.includes("script-src 'self' 'sha256-"+hash+"'"));
    assert.ok(html.includes("connect-src 'self' blob: data:"));
    assert.doesNotMatch(html,/https?:\/\/[^/]*xjack|src="(?:ga|app)\.js|試玩版|試玩島/);
  }
  for(const file of ['family.js','play-island.js']){
    const source=read(file);
    assert.match(source,/from '\.\/play-store\.js'/);
    assert.doesNotMatch(source,/localStorage|tong-cat-island-v|tung-family-play|tong-api\.|docs\.google/);
  }
  const island=read('play-island.html');
  assert.match(island,/進度只存在這個瀏覽器，換裝置無法找回/);
  assert.doesNotMatch(island,/島上的資料庫|島主暗號|id="report-open"/);
  assert.doesNotMatch(read('play-island.js'),/CLOUD_API|fetch\(|linkCloud|cloudPost|REPORT_FORM/);
  assert.ok(island.includes('id="play-warning"'));
});
