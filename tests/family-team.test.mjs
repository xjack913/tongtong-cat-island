import {test} from 'node:test';
import assert from 'node:assert/strict';
import {familyTeam,familyStarter,rerollFamily,rankedRecords,scoreLanding,canReplay,roundCost,readTrialHomework} from '../family-team.js';
import {makeCats,leaderboard} from '../logic.js';
import {newStarter,rerollStarter} from '../adopt.js';
import {sanitizeProfile,power,usePower,jumpTop,jumpReward} from '../profile.js';
import {takeBatch} from '../math.js';

test('兩入口共用隨機首批，每一格可換一次，小橘可以出現也能換掉',()=>{
  const count=makeCats().length;
  for(const seed of [0,.36,.999999]){
    const random=()=>seed;
    let s=familyStarter(null,count,random);
    assert.deepEqual(s,newStarter(count,random));
    assert.equal(s.cats.includes(0),seed===0);
    for(const i of [0,1,2]){
      const prev=s;
      s=rerollFamily(s,i,count,random);
      assert.deepEqual(s,rerollStarter(prev,i,count,random));
      assert.equal(new Set(s.cats).size,3);
      assert.ok(!prev.cats.includes(s.cats[i]));
      assert.equal(rerollFamily(s,i,count,random),s);
      assert.deepEqual(familyStarter(s,count),s);
    }
  }
});
test('既有隊伍不重排，邀請小橘只切換出場名單，已領養不重複',()=>{
  const s={cats:[7,0,23],rolled:[true,true,false]};
  assert.deepEqual(familyStarter(s,100),s);
  const owned=Object.freeze([11,13,19]);
  assert.deepEqual(familyTeam(owned),owned);
  assert.deepEqual(familyTeam(owned,true),[0,11,13]);
  assert.deepEqual(familyTeam(owned),owned);
  assert.deepEqual(familyTeam([3,0,6],true),[3,0,6]);
});
test('客串小橘不入榜、不發破紀錄公告或獎勵，真的領養後可以破紀錄',()=>{
  const profile=sanitizeProfile({adopted:[8,19,33]},100);
  const progress={profile,records:[],news:[]};
  const cat={name:'小橘',id:0};
  assert.equal(scoreLanding(progress,cat,170,true),jumpReward('low','perfect'));
  assert.deepEqual(progress.records,[]);
  assert.deepEqual(progress.news,[]);
  assert.equal(profile.counts.records,0);
  assert.equal(profile.bestCm,0);
  assert.equal(jumpTop(profile,'cat','low'),0);
  scoreLanding(progress,{id:8,name:'仙草'},120,false);
  assert.deepEqual(leaderboard(progress.records).map(r=>r.cat),[8]);
  profile.adopted.push(0);
  assert.equal(scoreLanding(progress,cat,140,true),jumpReward('low','record'));
  assert.equal(jumpTop(profile,'cat','low'),140);
  assert.equal(profile.bestCm,140);
  assert.deepEqual(leaderboard(progress.records).map(r=>r.cat),[0,8]);
});
test('舊的訪客跳躍分開保留，已領養紀錄不動',()=>{
  const rows=[0,1].map(cat=>({cat,level:'low',cm:120,tong:true,at:cat+1}));
  const save={},p=sanitizeProfile({adopted:[1,2,3]},100);
  const filtered=rankedRecords(save,p,rows);
  assert.deepEqual(filtered,[rows[1]]);
  assert.deepEqual(save.guestRecords,[rows[0]]);
  assert.deepEqual(rankedRecords(save,p,filtered),filtered);
  assert.equal(save.guestRecords.length,1);
  p.adopted.push(0);
  assert.deepEqual(rankedRecords(save,p,rows),rows);
});
test('三跳後剩 8 格補電，9 格可以再跳，判斷不扣電',()=>{
  assert.equal(roundCost,9);
  for(const n of [9,17,18,30]){
    const p=sanitizeProfile({counts:{powerOut:30-n}},100);
    for(let i=0;i<3;i++)assert.ok(usePower(p,3));
    assert.equal(canReplay(p),n>=18);
    assert.equal(power(p),n-9);
  }
});
test('提示只屬於這一疊第一張未改的作業，兼容舊存檔',()=>{
  const batch={cats:[5,3],start:0,results:['good',null],units:[1,3]};
  for(const hinted of [undefined,0,1,2,'1',null]){
    const hw=readTrialHomework({batch:{...batch,hinted},seq:2,pile:1,queue:[7]},0,100);
    assert.equal(hw.batch.hinted,hinted===1?1:undefined);
    hw.batch.results[1]='help';
    assert.equal(takeBatch(hw,[5,3]).batch.hinted,undefined);
  }
});
