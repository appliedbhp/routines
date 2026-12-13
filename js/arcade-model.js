(function(root){
 function shuffle(list,rng=Math.random){
  const a=list.slice();
  for(let i=a.length-1;i>0;i--){
   const j=Math.floor(rng()*(i+1));
   [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
 }
 function route(mode,rng=Math.random){
  const cards=[];
  let rule=mode==='shape'?'shape':'color';
  for(let i=0;i<12;i++){
   if(mode==='switch'&&i>0&&(i%3===0||i%3===2&&rng()<.45))rule=rule==='shape'?'color':'shape';
   const [color,shape]=shuffle([0,1,2],rng);
   cards.push({color,shape,rule});
  }
  return cards;
 }
 function sort(state,car){
  const card=state.cards[state.index];
  if(!card)return false;
  if(card[card.rule]!==car){state.retry=true;return false}
  if(!state.retry)state.first++;
  state.retry=false;state.index++;
  return true;
 }
 function result(estimate,ms){
  const actual=Math.round(ms/100)/10;
  const delta=Math.round((actual-estimate)*10)/10;
  return {actual,delta,stars:Math.abs(delta)<=Math.max(1,estimate*.15)?3:Math.abs(delta)<=Math.max(3,estimate*.35)?2:1};
 }
 const api={shuffle,route,sort,result};
 if(typeof module!=='undefined')module.exports=api;else root.Arcade=api;
})(globalThis);
