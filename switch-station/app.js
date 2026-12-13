(()=>{
 const $=id=>document.getElementById(id);
 const colors=['Red','Blue','Gold'],shapes=['Circle','Triangle','Square'];
 const label=(color,shape)=>colors[color]+' '+shapes[shape].toLowerCase();
 const stamp=(color,shape)=>'<i aria-hidden="true" class="stamp c'+color+' s'+shape+'"></i>';
 let state;
 function reset(){
  state={cards:Arcade.route($('mode').value),index:0,first:0,retry:false};
  $('choices').innerHTML=colors.map((c,i)=>'<button class="car c'+i+'">'+stamp(i,i)+'<b>'+(i+1)+' · '+label(i,i)+'</b></button>').join('');
  [...$('choices').children].forEach((b,i)=>b.onclick=()=>pick(i));
  show();
 }
 function show(){
  const {cards,index,first}=state;
  const card=cards[index];
  if(!card){
   $('stage').innerHTML='<div class="sign">All aboard!</div><div class="parcel">12 / 12</div>';
   $('feedback').textContent='All parcels delivered! You matched '+first+' on your first try.';
   $('choices').innerHTML='<button id="again">Play again</button>';
   $('again').onclick=reset;$('again').focus({preventScroll:true});return;
  }
  const changed=index&&cards[index-1].rule!==card.rule;
  $('stage').innerHTML='<div class="sign">'+(changed?'Switch! ':'')+'Match '+card.rule+'</div><div class="parcel">'+stamp(card.color,card.shape)+'<b>'+label(card.color,card.shape)+'</b></div>';
  $('feedback').textContent='Parcel '+(index+1)+' of 12 · '+(changed?'New rule! ':'')+'Choose the car with the same '+card.rule+'.';
 }
 function pick(i){
  const card=state.cards[state.index];
  if(!card)return;
  if(!Arcade.sort(state,i)){
   $('feedback').textContent='Try again. Look for '+(card.rule==='shape'?'a '+shapes[card.shape].toLowerCase():colors[card.color].toLowerCase())+'.';
   return;
  }
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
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
