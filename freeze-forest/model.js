(function(root){
 const trails=[
  {name:'Snowy Path',target:15,duration:2600},
  {name:'Pine Ridge',target:30,duration:2100},
  {name:'Moonlit Pass',target:45,duration:1650}
 ];
 function start(index){
  return {trail:trails[index],action:'idle',phase:'walk',matched:0,score:0,
   switches:0,reaction:0,award:null,miss:false,moves:1};
 }
 function choose(s,action){
  if(s.phase==='home'||!['walk','run','freeze'].includes(action))return;
  s.action=action;
  if(action!==s.phase){
   s.matched=0;
   s.miss=true;
   return;
  }
  // Only the first match for this sign scores, even after switching away and back.
  if(s.award!==null)return;
  s.award=!s.switches?0:s.miss?1:s.reaction<=1000?3:s.reaction<=2000?2:1;
  s.score+=s.award;
  if(s.score>=s.trail.target)s.phase='home';
 }
 function tick(s,ms,random=Math.random){
  if(s.phase==='home')return;
  if(s.award===null)s.reaction+=ms;
  if(s.phase!==s.action)return;
  s.matched+=ms;
  if(s.matched<(s.phase==='freeze'?1400:s.trail.duration))return;
  if(s.phase==='freeze'){
   s.phase=random()<.5?'walk':'run';
   s.moves=1;
  }else if(s.moves>=2||(s.switches>0&&random()<.35)){
   s.phase='freeze';s.moves=0;
  }else{
   s.phase=s.phase==='walk'?'run':'walk';s.moves++;
  }
  s.switches++;
  s.matched=s.reaction=0;
  s.award=null;
  s.miss=false;
 }
 const api={start,choose,tick,trails};
 if(typeof module!=='undefined')module.exports=api;else root.Forest=api;
})(globalThis);
