(()=>{'use strict';
const {missions,initial,move,route,simulate,same}=RobotRescue,$=id=>document.getElementById(id),arrows={up:'↑',right:'→',down:'↓',left:'←'},key='routines.robotRescue.v1';
const sheets={up:'n',down:'s',left:'w',right:'w'};
const images={};
for(const key of new Set(Object.values(sheets))){
 const image=new Image();
 image.src='Robo-lib__sprint_'+key+'-v1.png';
 images[key]=image;
}
let arrival=null;
function chick(passenger=false){
 const pip=document.createElement('span');
 pip.className=passenger?'pip passenger':'pip';
 pip.setAttribute('aria-hidden','true');
 // Keep the hop in phase when the route editor rebuilds the board.
 pip.style.animationDelay=-(performance.now()%(passenger?3000:2100))+'ms';
 return pip;
}
function sprite(){
 const direction=plan[cursor-1]||'down';
 const actor=document.createElement('span');
 actor.className='robot';
 actor.setAttribute('aria-hidden','true');
 const body=document.createElement('span');
 body.className='sprint '+direction;
 body.style.backgroundImage='url("'+images[sheets[direction]].src+'")';
 actor.append(body);
 return actor;
}
function sprint(from){
 const actor=$('board').querySelector('.robot');
 if(!actor.animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return 0;
 const origin=$('board').children[from[1]*missions[selected].size[0]+from[0]];
 const dx=origin.offsetLeft-actor.parentElement.offsetLeft;
 const dy=origin.offsetTop-actor.parentElement.offsetTop;
 const duration=520;
 actor.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'translate(0,0)'}],duration);
 // One stride per tile, reading the 8 by 8 sheets in row order.
 const frames=Array.from({length:13},(_,i)=>{
  const n=((cursor-1)*13+i)%64;
  return {backgroundPosition:(n%8)*100/7+'% '+Math.floor(n/8)*100/7+'%',easing:'steps(1,end)'};
 });
 actor.firstChild.animate(frames,duration);
 return duration;
}
let completed=[],selected=0;try{const saved=JSON.parse(localStorage.getItem(key));completed=Array.isArray(saved?.completed)?saved.completed.filter(n=>Number.isInteger(n)&&n>=0&&n<missions.length):[];selected=Number.isInteger(saved?.selected)?Math.max(0,Math.min(missions.length-1,saved.selected)):0;}catch{}
let plan=[],state=initial(missions[selected]),cursor=0,running=false,timer=null,showPlan=true,showChecklist=true,sound=false,audio=null,finishing=false;
function save(){try{localStorage.setItem(key,JSON.stringify({completed:[...new Set(completed)],selected}));}catch{$('storageNote').textContent='Saving on this device is unavailable. You can still play all missions.';}}
function message(text){$('status').textContent=text;}
function stop(){running=false;clearTimeout(timer);timer=null;$('run').textContent='▶ Run plan';}
function reset(messageText='Robot reset. Your route is still here to use or change.') {clearTimeout(arrival);stop();state=initial(missions[selected]);cursor=0;finishing=false;$('celebration').hidden=true;document.querySelector('.rescue-layout').inert=false;render();message(messageText);}
function load(index){stop();selected=index;plan=[];reset(missions[index].tip);$('mission').value=String(index);save();}
function render(){const m=missions[selected];$('missionName').textContent=m.name;$('missionTip').textContent=m.tip;$('progress').textContent=completed.length+' of '+missions.length+' missions rescued';
 const board=$('board');board.replaceChildren();board.style.gridTemplateColumns=`repeat(${m.size[0]},minmax(0,1fr))`;
 const obstacle=document.createElement('span');
 obstacle.className='obstacle';
 obstacle.dataset.type=m.obstacle;
 obstacle.setAttribute('aria-hidden','true');
 $('obstacleLegend').replaceChildren(obstacle,' '+m.obstacle[0].toUpperCase()+m.obstacle.slice(1));
 const positions=[];for(let y=0;y<m.size[1];y++)for(let x=0;x<m.size[0];x++){const at=[x,y],cell=document.createElement('div'),wall=m.walls.some(w=>same(w,at)),g=m.goals.findIndex(g=>same(g.at,at)),here=same(state.at,at);cell.className='tile'+(wall?' wall':'')+(g>=0?(g<state.done?' done':' goal'):'');
 if(wall){cell.append(obstacle.cloneNode());positions.push(`${m.obstacle} at column ${x+1}, row ${y+1}`);}if(g>=0){if(g>=state.done&&m.goals[g].icon==='🐣')cell.append(chick());else if(m.goals[g].icon==='🏠'){
 const barn=document.createElement('span');
 barn.className='barn'+(g===state.done?' open':g<state.done?' delivered':'');
 cell.append(barn);
}else cell.textContent=g<state.done?'✓':m.goals[g].icon;const number=document.createElement('span');number.className='goal-number';number.textContent=g+1;cell.append(number);positions.push(`${m.goals[g].name} at column ${x+1}, row ${y+1}`);}if(here){const actor=sprite();cell.append(actor);if(m.goals.slice(0,state.done).some(g=>g.icon==='🐣')){actor.append(chick(true));}}board.append(cell);}
 board.setAttribute('aria-label',`${m.size[0]} columns by ${m.size[1]} rows. Robot at column ${state.at[0]+1}, row ${state.at[1]+1}. ${positions.join('. ')}.`);
 $('checklist').replaceChildren();m.goals.forEach((goal,i)=>{const li=document.createElement('li');li.textContent=(i<state.done?'✓ ':i===state.done?'Next: ':'')+goal.name;li.className=i<state.done?'complete':i===state.done?'current':'';$('checklist').append(li);});
 $('plan').replaceChildren();plan.forEach((direction,i)=>{const li=document.createElement('li'),button=document.createElement('button');li.className=i<cursor?'executed':i===cursor?'active':'';button.type='button';button.textContent=arrows[direction];button.setAttribute('aria-label',`Remove move ${i+1}: ${direction}`);button.disabled=running;button.onclick=()=>{edit();plan.splice(i,1);render();message('Move removed. Try your revised plan.');};li.append(button);$('plan').append(li);});if(!plan.length){const empty=document.createElement('li');empty.textContent='Your arrows go here.';$('plan').append(empty);}
 $('checklist').hidden=!showChecklist;$('checklistHidden').hidden=showChecklist;$('plan').hidden=!showPlan;$('planHidden').hidden=showPlan;
 $('step').disabled=running||finishing||cursor>=plan.length;$('run').disabled=finishing||!plan.length||(!running&&cursor>=plan.length);$('hint').disabled=running||finishing||plan.length>=48;document.querySelectorAll('[data-move]').forEach(b=>b.disabled=running||finishing||plan.length>=48);$('clear').disabled=running||!plan.length;
}
function edit(){if(cursor>0||finishing)reset('Plan updated. The robot will try it from the start.');}
function add(direction){if(running||finishing||plan.length>=48)return;plan.push(direction);render();message(`${direction} added. ${plan.length} moves in your route.`);}
function tone(){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();[523,659,784].forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.13;o.frequency.value=f;g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.001,t+.25);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.25);});}catch{}}
function celebrate(){stop();finishing=true;if(!completed.includes(selected))completed.push(selected);save();render();$('next').textContent=selected===missions.length-1?'Back to first mission':'Next mission';$('celebration').hidden=false;document.querySelector('.rescue-layout').inert=true;message('Rescue complete! Every rescue counts.');$('celebration').focus();tone();}
function advance(){if(cursor>=plan.length)return false;const result=move(missions[selected],state,plan[cursor]);if(result.blocked){stop();render();message(`Move ${cursor+1}: ${result.message} Your progress is safe. Reset to revise your route.`);return false;}const from=state.at,priorDone=state.done;
 state=result.state;
 cursor++;
 finishing=state.done===missions[selected].goals.length;
 if(finishing||cursor===plan.length)stop();
 render();
 const delay=sprint(from);
 if(delay&&finishing)$('board').querySelector('.barn.delivered')?.classList.add('closing'); else if(delay&&result.state.done>priorDone)$('board').querySelector('.barn.open')?.classList.add('opening');
 if(finishing){arrival=setTimeout(celebrate,delay);return false;}
 message(result.message||`Move ${cursor} done. Next job: ${missions[selected].goals[state.done].name}.`);if(cursor===plan.length){message('Route finished. There is another job to do. Add more arrows or use Next move.');return false;}return true;}
function loop(){if(!running)return;if(advance())timer=setTimeout(loop,650);}
missions.forEach((m,i)=>{const o=document.createElement('option');o.value=i;o.textContent=`${i+1}. ${m.name}`;$('mission').append(o);});$('mission').value=selected;$('mission').onchange=e=>load(Number(e.target.value));
 document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>add(b.dataset.move));
 $('run').onclick=()=>{if(running){stop();render();message('Paused. Take your time, check the plan, or use one step.');return;}if(!plan.length)return;running=true;$('run').textContent='Pause';render();loop();};
 $('step').onclick=()=>advance();$('reset').onclick=()=>reset();$('clear').onclick=()=>{plan=[];reset('A fresh route. Use any supports you want.');};
 $('hint').onclick=()=>{const result=simulate(missions[selected],plan);if(result.blocked){message('Your route includes a blocked move. Reset the robot, then remove or change an arrow.');return;}const next=route(missions[selected],result.state)[0];if(next){add(next);message(`Reminder added: ${next}. Using a reminder is a useful strategy.`);}else message('Your route reaches every job. Ready to run it!');};
 $('planToggle').onclick=()=>{showPlan=!showPlan;$('planToggle').textContent=showPlan?'Hide route':'Show route';$('planToggle').setAttribute('aria-pressed',String(showPlan));render();};
 $('checklistToggle').onclick=()=>{showChecklist=!showChecklist;$('checklistToggle').textContent=showChecklist?'Hide checklist':'Show checklist';$('checklistToggle').setAttribute('aria-pressed',String(showChecklist));render();};
 $('readMission').onclick=()=>{if(!('speechSynthesis'in window)){message('Read the mission checklist aloud with someone, or keep it visible.');return;}speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(missions[selected].goals.map((g,i)=>`${i+1}. ${g.name}`).join('. '));utterance.rate=.85;speechSynthesis.speak(utterance);};
 $('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));};
 $('next').onclick=()=>{load((selected+1)%missions.length);$('mission').focus();};$('replay').onclick=()=>{reset('Same mission, fresh start. Choose the supports that work for you.');$('run').focus();};
 $('help').onclick=()=>{stop();render();$('instructions').showModal();};$('closeHelp').onclick=()=>$('instructions').close();
 const game=$('rescueGame');function leave(){stop();game.classList.remove('expanded');$('fullscreen').textContent='Full screen';if(document.fullscreenElement===game)document.exitFullscreen().catch(()=>{});render();}
 $('fullscreen').onclick=()=>{if(game.classList.contains('expanded')){leave();return;}game.classList.add('expanded');$('fullscreen').textContent='Exit full screen';game.requestFullscreen?.().catch(()=>{});};
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&game.classList.contains('expanded'))leave();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&game.classList.contains('expanded'))leave();});document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();render();}});window.addEventListener('pagehide',()=>{stop();window.speechSynthesis?.cancel();});
 render();message(missions[selected].tip);
})();
