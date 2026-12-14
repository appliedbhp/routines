(()=>{
 const $=id=>document.getElementById(id),stage=$('stage'),choices=$('choices'),note=$('feedback');
 const names=['Touch stars 1 to 6 in order','Touch stars 1 to 12 in order','Pack your school bag','Tidy your desk'];
 let mission,estimate,began,next;
 // DiceBear Planets (CC0), paired by mission.
 const worlds=[['Ina','Doria'],['Carmen','Elin'],['Enid','Basil'],['Reza','Ayla']];
 const previous=[];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function showPlanets(){
  const prefix=reduced.matches?'still-':'';
  const [large,small]=worlds[mission];
  stage.style.setProperty('--large','url("../time-travelers/planets/'+prefix+large+'.svg")');
  stage.style.setProperty('--small','url("../time-travelers/planets/'+prefix+small+'.svg")');
 }
 reduced.addEventListener('change',showPlanets);
 function setup(){
  $('afterGame').hidden=true;
  mission=$('mode').selectedIndex;
  showPlanets();
  $('mode').disabled=false;
  const seconds=previous[mission]?.estimate??[10,20,60,120][mission];
  stage.innerHTML='<h2>'+names[mission]+'</h2><label for="estimate">How many seconds will it take?</label><div class="estimate"><button id="minus" aria-label="Decrease estimate">−</button><input id="estimate" type="number" min="1" max="3600" value="'+seconds+'"><button id="plus" aria-label="Increase estimate">+</button></div>';
  for(const id of ['minus','plus'])$(id).onclick=()=>{
   const n=$('estimate').valueAsNumber||0;
   $('estimate').value=Math.max(1,Math.min(3600,n+(id==='minus'?-1:1)*(mission<2?1:10)));
  };
  note.textContent=previous[mission]?'Last trip took '+previous[mission].actual+' seconds. Try a new estimate.':mission<2?'The clock stays hidden. Take your time.':'Get ready first. Come back and tap Done when you finish.';
  choices.innerHTML='<button id="launch">Launch mission</button>';
  $('launch').onclick=launch;
  $('estimate').onkeydown=e=>{if(e.key==='Enter')launch()};
 }
 function launch(){
  if(!$('estimate').value||!$('estimate').checkValidity()){note.textContent='Enter a whole number from 1 to 3,600.';return}
  estimate=$('estimate').valueAsNumber;
  $('mode').disabled=true;next=1;
  const total=mission===0?6:12;
  choices.replaceChildren();
  if(mission<2){
   stage.innerHTML='<div class="stars">'+Arcade.shuffle(Array.from({length:total},(_,i)=>i+1)).map(n=>'<button>'+n+'</button>').join('')+'</div>';
   note.textContent='Find star 1.';
   for(const button of stage.querySelectorAll('button'))button.onclick=()=>{
    if(+button.textContent!==next){note.textContent='Look for '+next+' next.';return}
    button.disabled=true;
    if(next===total)finish();
    else note.textContent='Find star '+(++next)+'.';
   };
  }else{
   stage.innerHTML='<h2>'+names[mission]+'</h2>';
   note.textContent='The clock is running. Tap Done when you return.';
   choices.innerHTML='<button id="done">Done</button>';$('done').onclick=finish;
  }
  began=performance.now();
 }
 function finish(){
  $('afterGame').hidden=false;
  const {actual,delta,stars}=Arcade.result(estimate,performance.now()-began);
  previous[mission]={estimate,actual};
  stage.innerHTML='<div class="rating" aria-label="'+stars+' of 3 stars">'+'★'.repeat(stars)+'☆'.repeat(3-stars)+'</div><h2>'+actual+' seconds</h2><div>Your estimate was '+estimate+' seconds.</div>';
  note.textContent=delta?Math.abs(delta)+' seconds '+(delta>0?'longer':'shorter')+' than you guessed. What would you change next time?':'Right on time!';
  $('mode').disabled=false;
  choices.innerHTML='<button id="again">Try again</button><button id="next">Next mission</button>';
  $('again').onclick=setup;
  $('next').onclick=()=>{$('mode').selectedIndex=(mission+1)%names.length;setup()};
  $('again').focus({preventScroll:true});
 }
 $('reset').onclick=$('mode').onchange=setup;setup();
})();
