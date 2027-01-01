import {newStarter, rerollStarter, sanitizeStarter} from './adopt.js';
import {sanitizeHomework,dayKey} from './math.js';
import {ownedCats,bump,noteJumpTop,jumpGrade,jumpTop,jumpReward,earnCoins,markDay,award,POWER_COST,power} from './profile.js';
import {judgeJump} from './logic.js';
import {recordNews,recordJumpNews} from './talk.js';

export const ORANGE = 0;
export const roundCost = POWER_COST.low * 3;
export const canReplay = profile => power(profile) >= roundCost;

export function familyTeam(ids,invite=false){
  if(invite && !ids.includes(ORANGE))return [ORANGE,...ids.slice(0,2)];
  return ids.slice(0,3);
}

export function familyStarter(value,count,random=Math.random){
  return sanitizeStarter(value,count) || newStarter(count,random);
}
export {rerollStarter as rerollFamily};

// Only the first unfinished sheet can have a pending hint. A new batch starts clean.
export function readTrialHomework(raw,now,count){
  const hw=sanitizeHomework(raw,now,count);
  const next=hw.batch?.results.indexOf(null);
  if(next>=0 && raw.batch.hinted===next)hw.batch.hinted=next;
  return hw;
}

// Before v8, borrowed Orange could receive a low-platform score. Preserve
// those old rows outside the leaderboard only when ownership rules prove it.
export function rankedRecords(save,profile,records){
  if(ownedCats(profile).includes(ORANGE))return records;
  return records.filter(r=>{
    if(r.cat!==ORANGE || r.level!=='low' || !r.tong)return true;
    if(!Array.isArray(save.guestRecords))save.guestRecords=[];
    save.guestRecords.push(r);
    return false;
  });
}

export function scoreLanding(progress,cat,cm,perfect){
  const {profile,records}=progress;
  const ranked=ownedCats(profile).includes(cat.id);
  let grade=perfect?'perfect':'other';
  if(ranked){
    const record={cat:cat.id,level:'low',cm,tong:true,at:records.reduce((n,r)=>Math.max(n,r.at),0)+1};
    if(judgeJump(records,record).island){
      bump(profile,'records');
      progress.news=recordNews(progress.news,dayKey(),recordJumpNews(cat.name,'低階跳臺',cm));
    }
    records.push(record);
    grade=jumpGrade(jumpTop(profile,'cat','low'),cm,perfect);
    noteJumpTop(profile,'cat','low',cm);
    profile.bestCm=Math.max(profile.bestCm,cm);
  }
  const won=earnCoins(profile,jumpReward('low',grade));
  bump(profile,'jumps');
  if(perfect)bump(profile,'perfect');
  markDay(profile,dayKey());
  award(profile,dayKey());
  return won;
}
