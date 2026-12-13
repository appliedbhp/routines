(()=>{
 const $=id=>document.getElementById(id);
 const {start,tick,trails}=Forest, trail=$('trail'),fox=$('fox');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 // Sprite windows in the supplied 2048px winter pine sheet.
 // Only key out white connected to the sheet edge. Interior snow stays opaque.
 const trees=new Image();
 const windows=[];
 trees.onload=()=>{
  const sheet=document.createElement('canvas');
  const size=sheet.width=sheet.height=2048;
  const ctx=sheet.getContext('2d');
  ctx.drawImage(trees,0,0);
  const pixels=ctx.getImageData(0,0,size,size),data=pixels.data;
  const queue=new Uint32Array(size*size);
  let head=0,end=0;
  function visit(i){
   const p=i*4;
   if(data[p+3]&&data[p]>=242&&data[p+1]>=242&&data[p+2]>=242){
    data[p+3]=0;
    queue[end++]=i;
   }
  }
  visit(0);
  while(head<end){
   const i=queue[head++];
   if(i%size)visit(i-1);
   if(i%size!==size-1)visit(i+1);
   if(i>=size)visit(i-size);
   if(i<size*(size-1))visit(i+size);
  }
  ctx.putImageData(pixels,0,0);
  for(const [el,x,y,w,h] of windows){
   el.width=w;el.height=h;
   el.getContext('2d').drawImage(sheet,x,y,w,h,0,0,w,h);
  }
 };
 trees.src='pines.jpeg';
 function pine([x,y,w,h],left,height,bottom,front=false){
  const el=document.createElement('canvas');
  windows.push([el,x,y,w,h]);
  el.className='pine';
  Object.assign(el.style,{
   left:left+'%',bottom:bottom+'%',height:height+'%',aspectRatio:w+'/'+h
  });
  $(front?'cue':'fox').before(el);
 }
 pine([1528,884,344,456],97,49,17);
 pine([60,60,556,728],-5,94,-4,true);
 pine([1452,72,500,708],105,85,-3,true);

 // Each row has a white gutter. Keep the crop inside the art on every edge.
 const tops=[32,493,954,1416,1877];
 const landscape=$('landscape');
 let distance=0;
 function panorama(el,row){
  el.style.backgroundPosition='50% '+100*tops[row]/(2336-426)+'%';
 }

 function arrange(){
  const order=[0,1,2,3,4];
  for(let i=order.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [order[i],order[j]]=[order[j],order[i]];
  }
  // Repeat the same sequence beyond the wrap point for wide displays.
  landscape.replaceChildren();
  for(const row of [...order,...order]){
   const panel=document.createElement('div');
   panorama(panel,row);
   landscape.append(panel);
  }
  distance=0;
 }
 const poses={};
 for(const name of ['idle','walk','run','jump','crouch']){
  poses[name]=new Image();
  poses[name].src=name+'.png';
 }
 trails.forEach((t,i)=>trail.add(new Option(t.name+' · '+t.target+' points',i)));
 let state,playing=false,paused=false,audio,sound=false;
 let last=0,elapsed=0,pose='',poseTime=0,phaseTime=0;
 const labels={walk:'▶ Walk',run:'▶▶ Run',freeze:'■ Freeze',home:'★ Cave reached!',paused:'Paused'};
 const actions=['walk','run','freeze'];
 function chime(phase){
  if(!sound||!audio)return;
  const tones={run:[523,784],walk:[440],freeze:[330,262],home:[523,659,784,1047]};
  (tones[phase]||[]).forEach((f,i)=>{
   const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.13;
   o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.07,t+.018);
   g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.25);
  });
 }
 function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
 function render(){
  const {score,award,phase,action,trail:t}=state;
  const done=phase==='home';
  const target=labels[phase].split(' ').at(-1);
  text('cue',paused?'Paused':labels[phase]);
  text('note',paused?'Your trail is waiting.':done?'+'+award+' · Fargo reached the ice cave!':
   !playing?'Choose Walk to start. Quick switches earn up to 3 points.':action===phase?(award?'+'+award+' · ':'')+target+' matched! Watch for the next sign.':
   'Choose '+target+' now. Fargo is '+({walk:'walking',run:'running',freeze:'still'})[action]+'.');
  text('pause',paused?'Resume':'Pause');
  $('pause').disabled=!playing||done;
  $('scene').dataset.phase=paused?'paused':phase;
  $('scene').classList.toggle('finish',score>=t.target*.8);
  $('actions').hidden=done;
  $('replay').hidden=!done;
  $('keys').hidden=done;
  for(const id of actions){
   $(id).setAttribute('aria-pressed',String(action===id));
   $(id).disabled=paused;
  }
  $('progress').max=t.target;$('progress').value=Math.min(score,t.target);
  text('count',score+' / '+t.target+' points');
 }
 function draw(){
  const {phase,action}=state;
  const next=phase==='home'?(elapsed-phaseTime<1150?'jump':'idle'):action==='freeze'?'crouch':action;
  if(next!==pose){
   pose=next;poseTime=elapsed;fox.style.backgroundImage='url("'+poses[pose].src+'")';
  }
  const age=elapsed-poseTime;
  let frame=Math.floor(age/({idle:115,walk:58,run:85,crouch:42,jump:46}[pose]));
  frame=pose==='jump'||pose==='crouch'?Math.min(24,frame):frame%25;
  if(reduced.matches)frame=pose==='crouch'?12:0;
  fox.style.backgroundPosition=(frame%5)*25+'% '+Math.floor(frame/5)*25+'%';
  landscape.style.transform='translate3d('+(-100*distance)+'%,0,0)';
  const progress=Math.min(1,state.score/state.trail.target);
  fox.style.left='calc('+(22+78*progress)+'% - min('+(48*progress)+'cqh,'+(28*progress)+'cqw))';
 }
 function advance(now){
  const ms=Math.max(0,now-last);last=Math.max(now,last);
  if(!paused){
   elapsed+=ms;
   if(playing&&state.phase!=='home'){
    const old=state.phase;
    if(!reduced.matches&&state.score<state.trail.target*.8){
     distance=(distance+ms*({walk:.000085,run:.00019,freeze:0,idle:0})[state.action])%5;
    }
    tick(state,ms);
    if(old!==state.phase){phaseTime=elapsed;chime(state.phase);render()}
   }
   draw();
  }
 }
 function loop(){
  advance(performance.now());
  requestAnimationFrame(loop);
 }
 function reset(){
  arrange();
  state=start(+trail.value);playing=paused=false;pose='';
  render();draw();
 }
 function pause(value){
  if(!playing||state.phase==='home')return;
  if(value)advance(performance.now());
  paused=value;last=performance.now();render();
  if(!paused)$(state.action).focus({preventScroll:true});
 }
 function select(action){
  if(paused||state.phase==='home')return;
  advance(performance.now());
  playing=true;Forest.choose(state,action);
  if(state.phase==='home'){phaseTime=elapsed;chime('home')}
  render();draw();
 }
 for(const id of actions)$(id).onclick=()=>select(id);
 $('replay').onclick=()=>{reset();$('walk').focus()};
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('game').classList.contains('expanded'))expand(false);
  if($('guide').open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select,textarea,[contenteditable]'))return;
  const action={w:'walk',r:'run',f:'freeze',' ':'freeze'}[e.key.toLowerCase()];
  if(!action||paused||state.phase==='home')return;
  if(e.code==='Space'&&e.target.matches('button')&&!$('actions').contains(e.target))return;
  e.preventDefault();if(!e.repeat)select(action);
 });
 window.addEventListener('blur',()=>pause(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
 $('pause').onclick=()=>pause(!paused);
 $('reset').onclick=trail.onchange=()=>{reset();$('walk').focus({preventScroll:true})};
 $('how').onclick=()=>{pause(true);$('guide').showModal()};
 $('sound').onclick=()=>{
  sound=!sound;
  if(sound){audio??=new AudioContext();audio.resume();chime('run')}
  $('sound').setAttribute('aria-pressed',String(sound));text('sound',sound?'Sound on':'Sound off');
  $('game').focus({preventScroll:true});
 };
 function expand(on){
  const game=$('game');
  game.classList.toggle('expanded',on);text('full',on?'Exit full screen':'Full screen');
  if(on)game.requestFullscreen?.().catch(()=>{});
  else if(document.fullscreenElement===game)document.exitFullscreen();
  $('game').focus({preventScroll:true});
 }
 $('full').onclick=()=>expand(!$('game').classList.contains('expanded'));
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)expand(false)});
 reset();requestAnimationFrame(loop);
})();
