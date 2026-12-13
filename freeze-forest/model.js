(function(root){
 const trails=[
  {name:'Snowy Path',rounds:3,go:3400,warning:1500,grace:900},
  {name:'Pine Ridge',rounds:5,go:3000,warning:1100,grace:650},
  {name:'Moonlit Pass',rounds:7,go:2600,warning:850,grace:500}
 ];
 function start(index){
  return {trail:trails[index],phase:'ready',left:1400,round:0,steps:0,stops:0};
 }
 // A round advances only after movement followed by a full pause.
 function tick(s,ms,held,random=Math.random){
  if(s.phase==='home')return;
  s.left-=ms;
  if(!held)s.early=false;
  if(s.phase==='go'&&held&&!s.early)s.steps+=ms;
  if(s.phase==='freeze'&&held&&s.left<1500){
   s.retry=true;
   s.left=1500;
  }
  if(s.left>0)return;
  switch(s.phase){
   case 'ready':
    s.early=held;s.phase='go';s.left=s.trail.go+Math.floor(random()*1400);break;
   case 'go':
    s.phase='slow';s.left=s.trail.warning;break;
   case 'slow':
    s.phase='freeze';s.left=1500+s.trail.grace;s.retry=false;break;
   case 'freeze':
    if(s.steps>=250){s.round++;if(!s.retry)s.stops++;}
    s.steps=0;
    s.phase=s.round===s.trail.rounds?'home':'ready';s.left=1100;break;
  }
 }
 const api={start,tick,trails};
 if(typeof module!=='undefined')module.exports=api;else root.Forest=api;
})(globalThis);
