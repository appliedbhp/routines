(function(root){
 const trails=[
  {name:'Snowy Path',rounds:3,duration:2600},
  {name:'Pine Ridge',rounds:5,duration:2100},
  {name:'Moonlit Pass',rounds:7,duration:1650}
 ];
 function start(index,random=Math.random){
  const trail=trails[index], cues=[];
  for(let i=0;i<trail.rounds;i++){
   const first=i===0||random()<.5?'walk':'run';
   cues.push(first);
   if(i===0||random()<.75)cues.push(first==='walk'?'run':'walk');
   if(index===2&&random()<.45&&cues.at(-1)!==first)cues.push(first);
   cues.push('freeze');
  }
  return {trail,cues,index:0,action:'idle',phase:cues[0],matched:0,round:0};
 }
 function choose(s,action){
  if(s.phase==='home'||!['walk','run','freeze'].includes(action))return;
  if(action!==s.phase)s.matched=0;
  s.action=action;
 }
 function tick(s,ms){
  if(s.phase==='home'||s.phase!==s.action)return;
  s.matched+=ms;
  if(s.matched<(s.phase==='freeze'?1400:s.trail.duration))return;
  if(s.phase==='freeze')s.round++;
  s.matched=0;
  s.phase=s.cues[++s.index]||'home';
 }
 const api={start,choose,tick,trails};
 if(typeof module!=='undefined')module.exports=api;else root.Forest=api;
})(globalThis);
