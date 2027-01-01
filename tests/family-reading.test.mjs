import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readAlong} from '../family-reading.js';
import {plainText} from '../zhuyin.js';
import {makeCats} from '../logic.js';
import {homeworkBatch} from '../math.js';

const alt=String.fromCodePoint(0xe01e1), third=String.fromCodePoint(0xe01e2);
test('注音粉圓依句意標示變調及輕聲',()=>{
  for (const [text,marked] of [
    ['親子試玩版','親子試玩版'],['小隊長','小隊長'+alt],
    ['一次','一'+alt+'次'],['第一','第一'],['一起','一'+third+'起'],
    ['一隻','一'+third+'隻'],['一座','一'+alt+'座'],['一輪','一'+third+'輪'],
    ['一個','一'+alt+'個'+alt],['不能','不能'],['不用','不'+alt+'用'],
    ['睡覺','睡覺'+alt],['補電','補電'],['命中','命中'+alt],['中間','中間'],
    ['得到','得到'],['認得','認得'+alt],['數一數','數'+alt+'一'+third+'數'+alt],
    ['數字','數字'],['重新','重'+alt+'新'],['親子','親子'],['盤子','盤子'+alt],
  ]) assert.equal(readAlong(text),marked,text);
});
test('加注音不會改掉貓名、題意、答案或重疊標記',()=>{
  const phrases=makeCats().map(c=>c.name);
  for(const p of homeworkBatch(0,90)) phrases.push(p.text,p.answer,p.hint,p.why);
  for(const t of phrases){
    assert.equal(plainText(readAlong(t)),t);
    assert.equal(readAlong(readAlong(t)),readAlong(t));
  }
});
