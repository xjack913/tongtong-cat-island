import {zhuyin,plainText} from './zhuyin.js';

// Bpmf Huninn IVS order follows ButTaiwan/bpmfvs, phonetic/phonic_table_Z.
// Use the spoken tone in the actual prompt. Leave ordinals and isolated 一 alone.
export function readAlong(value){
  const text = plainText(value);
  const marked = [...zhuyin(text)];
  let i=0, out='';
  const chars=[...text];
  for(let n=0; n<chars.length; n++){
    const c=chars[n], before=chars[n-1], after=chars[n+1] || '';
    i++;
    let variant = /[\u{e01e0}-\u{e01ef}]/u.test(marked[i]||'') ? marked[i++] : '';
    const pick=k=>variant=k?String.fromCodePoint(0xe01e0+k):'';
    if(c==='一' && before!=='第' && after){
      if('次座個共樣面半對定下段再遍位會件部頓'.includes(after))pick(1);
      if('起來圈隻張分鐘條題格天顆盤些點把組種人聲輪邊場疊根捆杯直堆模年'.includes(after))pick(2);
      if(before===after && '數聽看猜想玩讀點比試按跳'.includes(after))pick('跳試按看'.includes(after)?1:2);
    }
    if(c==='不' && after && '用是要夠會對太見到再去錯動必怕算扣'.includes(after)) pick(1);
    if(c==='重' && after && '新播聽玩來試複'.includes(after))pick(1);
    if(c==='長' && before==='隊')pick(1);
    if(c==='中' && before==='命')pick(1);
    if(c==='數' && ('次張分總人'.includes(before||' ') || /^(字|學|量|目|列)/.test(after)))pick(0);
    if(c==='得' && (before==='獲'||after==='到'))pick(0);
    if(c==='子' && before==='親')pick(0);
    if(c==='囉')pick(2);
    if(c==='相' && after && '同加減差反'.includes(after))pick(1);
    if(c==='係' && before==='關')pick(1);
    if(c==='朵' && before==='耳')pick(1);
    if(c==='哩' && before==='咖')pick(1);
    if(c==='挑' && after && '一選'.includes(after))pick(1);
    out+=c+variant;
  }
  return out;
}

// Only mutate text, never markup, spoken prompts, labels, or saved cat names.
export function watchReadings(root){
  function annotate(node){
    if(node.nodeType===3){
      if(!/[\u3400-\u9fff]/.test(node.data))return;
      const next=readAlong(node.data);
      if(next!==node.data)node.data=next;
    } else for(const child of node.childNodes)annotate(child);
  }
  annotate(root);
  const observer=new MutationObserver(changes=>{
    for(const change of changes){
      if(change.type==='characterData')annotate(change.target);
      else change.addedNodes.forEach(annotate);
    }
  });
  observer.observe(root,{characterData:true,childList:true,subtree:true});
}
