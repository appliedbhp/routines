(function(root){
 const trails=[
  {name:'Snowy Path',target:15,duration:2600},
  {name:'Pine Ridge',target:30,duration:2100},
  {name:'Moonlit Pass',target:45,duration:1650},
  {name:'Glacier Bend',target:60,duration:1450,freeze:1200,chance:.6},
  {name:'Aurora Lake',target:75,duration:1250,freeze:1050,chance:.25,limit:3},
  {name:'Summit Sprint',target:90,duration:1000,freeze:950,chance:.5,limit:4,jitter:450}
 ];
 function start(index){
  return {trail:trails[index],action:'idle',phase:'walk',matched:0,score:0,
   switches:0,reaction:0,award:null,mistakes:0,loss:0,moves:1,extra:0};
 }
 function choose(s,action){
  if(s.phase==='home'||!['walk','run','freeze'].includes(action))return;
  // The previous action carries over without penalty until the player responds.
  if(action===s.action&&(s.mistakes||s.award!==null))return;
  s.action=action;
  if(action!==s.phase){
   s.matched=0;
   s.mistakes++;
   s.loss=Math.min(s.score,s.mistakes,3);
   s.score-=s.loss;
   return;
  }
  const corrected=s.mistakes>0;
  s.mistakes=s.loss=0;
  if(corrected){s.award=0;return;}
  // Only the first match for this sign scores, even after switching away and back.
  if(s.award!==null)return;
  s.award=!s.switches?0:s.reaction<=1000?3:s.reaction<=2000?2:1;
  s.score+=s.award;
  if(s.score>=s.trail.target)s.phase='home';
 }
 function atCave(s){
  if(s.phase==='home')return true;
  // Wait for a fresh, potentially winning cue, not the preceding hold.
  return s.trail.target-s.score<=3 && s.award===null && !s.mistakes;
 }
 function tick(s,ms,random=Math.random){
  if(s.phase==='home')return;
  if(s.award===null)s.reaction+=ms;
  if(s.phase!==s.action)return;
  s.matched+=ms;
  if(s.matched<(s.phase==='freeze'?(s.trail.freeze??1400):s.trail.duration+s.extra))return;
  if(s.phase==='freeze'){
   s.phase=random()<.5?'walk':'run';
   s.moves=1;
  }else if(s.moves>=(s.trail.limit??2)||(s.switches>0&&random()<(s.trail.chance??.35))){
   s.phase='freeze';s.moves=0;
  }else{
   s.phase=s.phase==='walk'?'run':'walk';s.moves++;
  }
  if(s.trail.jitter)s.extra=Math.floor(random()*s.trail.jitter);
  s.switches++;
  s.matched=s.reaction=0;
  s.award=null;

 }
 const api={start,choose,tick,trails,atCave};
 if(typeof module!=='undefined')module.exports=api;else root.Forest=api;
})(globalThis);
