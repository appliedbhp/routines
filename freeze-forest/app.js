(()=>{
 const $=id=>document.getElementById(id);
 const {start,tick,trails}=Forest, move=$('move'),trail=$('trail'),fox=$('fox');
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
 panorama($('cabin'),3);
 function arrange(){
  const order=[0,1,2,4];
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
 trails.forEach((t,i)=>trail.add(new Option(t.name+' · '+t.rounds+' stops',i)));
 let state,playing=false,paused=false,held=false,audio,sound=false;
 let last=0,elapsed=0,pose='',poseTime=0,phaseTime=0;
 const labels={idle:'Watch for Go',ready:'Get ready',go:'▶ Go',slow:'Ⅱ Slow down',freeze:'■ Freeze',home:'★ Home!',paused:'Paused'};
 function chime(phase){
  if(!sound||!audio)return;
  const tones={go:[523,784],slow:[440],freeze:[330,262],home:[523,659,784,1047]};
  (tones[phase]||[]).forEach((f,i)=>{
   const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.13;
   o.frequency.value=f;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.07,t+.018);
   g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.25);
  });
 }
 function text(id,value){if($(id).textContent!==value)$(id).textContent=value}
 function render(){
  const {round,steps,trail:t}=state;
  const phase=paused?'paused':playing?state.phase:'idle';
  const notes={
   idle:'Move on Go. Stay still on Freeze.',
   ready:held?'Let go first. Wait for Go.':round?'Nice pause! Wait for Go.':'Watch for Go.',
   go:state.early?'Let go, then hold Move again.':'Go! Hold Move to help Fargo along the trail.',
   slow:'Slow down. Let go now.',
   freeze:held?'Freeze! Let go to pause.':steps<250?'Stay still. Hold Move a little longer on the next Go.':'Freeze! Stay still until Go.',
   home:'Fargo made it! You completed '+round+' stops. What helped you pause?',
   paused:'Take a break. Your trail is waiting.'
  };
  text('cue',labels[phase]);text('note',notes[phase]);
  text('move',phase==='idle'?'Start trail':phase==='home'?'Play again':paused?'Resume':'Hold to move');
  text('pause',paused?'Resume':'Pause');
  $('pause').disabled=!playing||state.phase==='home';
  $('scene').dataset.phase=phase;
  $('progress').max=t.rounds;$('progress').value=round;
  text('count',round+' of '+t.rounds+' stops');
 }
 function draw(){
  const {phase,round,steps,trail:t}=state;
  const moving=playing&&!paused&&held&&!state.early&&phase==='go';
  const next=phase==='home'&&elapsed-phaseTime<1150?'jump':phase==='freeze'?'crouch':moving?(steps<550?'walk':'run'):'idle';
  if(next!==pose){
   pose=next;poseTime=elapsed;fox.style.backgroundImage='url("'+poses[pose].src+'")';
  }
  const age=elapsed-poseTime;
  let frame=Math.floor(age/({idle:115,walk:58,run:85,crouch:42,jump:46}[pose]));
  frame=pose==='jump'||pose==='crouch'?Math.min(24,frame):frame%25;
  if(reduced.matches)frame=pose==='crouch'?12:0;
  fox.style.backgroundPosition=(frame%5)*25+'% '+Math.floor(frame/5)*25+'%';
  const offset=reduced.matches?0:distance;
  landscape.style.transform='translate3d('+(-100*offset)+'%,0,0)';
  fox.style.left=(phase==='home'?43:26+26*round/t.rounds)+'%';
 }
 function loop(now){
  const ms=Math.max(0,Math.min(now-last,100));last=now;
  if(!paused){
   elapsed+=ms;
   if(playing&&state.phase!=='home'){
    const old=state.phase;
    if(old==='go'&&held&&!state.early&&!reduced.matches){
     distance=(distance+ms*(state.steps < 550 ? .000085 : .00019))%4;
    }
    tick(state,ms,held);
    if(old!==state.phase){phaseTime=elapsed;chime(state.phase);render()}
   }
   draw();
  }
  requestAnimationFrame(loop);
 }
 function reset(begin=false){
  if(!begin||state?.phase==='home')arrange();
  state=start(+trail.value);playing=begin;held=paused=false;pose='';
  $('scene').dataset.trail=trail.value;
  render();draw();
 }
 function pause(value){
  if(!playing||state.phase==='home')return;
  paused=value;state.early=false;held=false;render();
  if(!paused)move.focus({preventScroll:true});
 }
 function press(){
  if(!playing||state.phase==='home')reset(true);
  else if(paused)pause(false);
  else {held=true;render()}
 }
 function release(){if(held){held=false;state.early=false;render()}}
 move.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  move.focus({preventScroll:true});move.setPointerCapture(e.pointerId);press();
 };
 move.onpointerup=move.onpointercancel=move.onlostpointercapture=release;
 move.oncontextmenu=e=>e.preventDefault();
 move.onclick=e=>{if(e.detail===0&&!held){press();setTimeout(release,400)}};
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('game').classList.contains('expanded'))expand(false);
  if(!['Space','Enter'].includes(e.code)||$('guide').open)return;
  if(e.target!==move&&(e.code!=='Space'||e.target!==document.body))return;
  e.preventDefault();if(!e.repeat)press();
 });
 document.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code))release()});
 window.addEventListener('blur',()=>pause(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
 $('pause').onclick=()=>pause(!paused);
 $('reset').onclick=trail.onchange=()=>reset();
 $('how').onclick=()=>{pause(true);$('guide').showModal()};
 $('sound').onclick=()=>{
  sound=!sound;
  if(sound){audio??=new AudioContext();audio.resume();chime('go')}
  $('sound').setAttribute('aria-pressed',String(sound));text('sound',sound?'Sound on':'Sound off');
  move.focus({preventScroll:true});
 };
 function expand(on){
  const game=$('game');
  game.classList.toggle('expanded',on);text('full',on?'Exit full screen':'Full screen');
  if(on)game.requestFullscreen?.().catch(()=>{});
  else if(document.fullscreenElement===game)document.exitFullscreen();
  move.focus({preventScroll:true});
 }
 $('full').onclick=()=>expand(!$('game').classList.contains('expanded'));
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)expand(false)});
 reset();requestAnimationFrame(loop);
})();
