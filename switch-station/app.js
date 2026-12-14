(()=>{
 const $=id=>document.getElementById(id);
 const colors=['Red','Blue','Gold'],shapes=['Circle','Triangle','Square'];
 const label=(color,shape)=>colors[color]+' '+shapes[shape].toLowerCase();
 const stamp=(color,shape)=>'<i aria-hidden="true" class="stamp c'+color+' s'+shape+'"></i>';
 // Five by seven lettering keeps the station board self-contained offline.
 const letters={
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[15,16,16,16,16,16,15],
  D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],H:[17,17,17,31,17,17,17],
  L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],
  T:[31,4,4,4,4,4,4],'!':[4,4,4,4,4,0,4]
 };
 function sign(message){
  let path='';
  [...message.toUpperCase()].forEach((letter,i)=>{
   letters[letter]?.forEach((row,y)=>{
    for(let x=0;x<5;x++)if(row&(16>>x))path+='M'+(6*i+x)+' '+y+'h1v1h-1z';
   });
  });
  return '<div class="sign" role="img" aria-label="'+message+'"><svg aria-hidden="true" viewBox="0 0 '+(6*message.length-1)+' 7" shape-rendering="crispEdges"><path fill="currentColor" d="'+path+'"/></svg></div>';
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const center='translate(0,0)',left='translate(-90%,19.6%)',right='translate(90%,-19.6%)';
 function arrive(message,finished=false){
  const track=$('track'),old=track.lastElementChild;
  track.replaceChildren();
  const next=document.createElement('div');
  next.className='arrival'+(finished?' finished':'');
  next.innerHTML=sign(message)+(finished?'':'<img class="coach" src="coach.png" alt=""><div class="parcel"></div>');
  if(old&&!reduced.matches){
   old.querySelectorAll('.sign,.parcel').forEach(el=>el.remove());
   old.setAttribute('aria-hidden','true');
   track.append(old);
   old.animate([{transform:center},{transform:left}],{duration:640,easing:'ease-in',fill:'forwards'}).onfinish=()=>old.remove();
  }
  track.append(next);
  if(!reduced.matches){
   const delay=old?530:0;
   if(finished){
    next.animate([{opacity:0},{opacity:1}],{duration:250,delay,fill:'backwards'});
    return;
   }
   const duration=950;
   next.animate([{transform:right},{transform:center}],
    {duration,delay,easing:'cubic-bezier(.18,.64,.28,1)',fill:'backwards'});
   // Both prompts start on the exact frame the carriage reaches its stop.
   for(const el of next.querySelectorAll('.sign,.parcel')){
    el.animate([{opacity:0,scale:'.55'},{opacity:1,scale:'1.07',offset:.7},{opacity:1,scale:'1'}],
     {delay:delay+duration,duration:290,easing:'ease-out',fill:'backwards'});
   }
  }
 }
 let state;
 function reset(){
  $('track').replaceChildren();
  state={cards:Arcade.route($('mode').value),index:0,first:0,retry:false};
  $('choices').innerHTML=colors.map((c,i)=>'<button class="car c'+i+'">'+stamp(i,i)+'<b>'+(i+1)+' · '+label(i,i)+'</b></button>').join('');
  [...$('choices').children].forEach((b,i)=>b.onclick=()=>pick(i));
  show();
 }
 function show(){
  const {cards,index,first}=state;
  const card=cards[index];
  $('afterGame').hidden=!!card;
  if(!card){
   arrive('All aboard!',true);
   $('feedback').textContent='All parcels delivered! You matched '+first+' on your first try.';
   $('choices').innerHTML='<button id="again">Play again</button>';
   $('again').onclick=reset;$('again').focus({preventScroll:true});return;
  }
  const changed=index&&cards[index-1].rule!==card.rule;
  if(!index||changed)arrive('Match '+card.rule);
  $('track').lastElementChild.querySelector('.parcel').innerHTML=stamp(card.color,card.shape)+'<b>'+label(card.color,card.shape)+'</b>';
  $('feedback').textContent='Parcel '+(index+1)+' of 12 · '+(changed?'New rule! ':'')+'Choose the car with the same '+card.rule+'.';
 }
 function pick(i){
  const card=state.cards[state.index];
  if(!card||$('track').lastElementChild.getAnimations().some(a=>a.playState!=='finished'))return;
  if(!Arcade.sort(state,i)){
   $('feedback').textContent='Try again. Look for '+(card.rule==='shape'?'a '+shapes[card.shape].toLowerCase():colors[card.color].toLowerCase())+'.';
   return;
  }
  if(!reduced.matches){
   const car=$('choices').children[i];
   car.animate([{transform:'translateY(-9px)'},{transform:'none'}],280);
  }
  show();
 }
 document.addEventListener('keydown',e=>{
  if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!$('guide').open&&/^[123]$/.test(e.key)&&e.target!==$('mode'))pick(Number(e.key)-1);
 });
 $('mode').onchange=()=>{reset();$('choices').firstChild.focus()};
 $('reset').onclick=reset;reset();
})();
