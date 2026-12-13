(()=>{
 const game=document.querySelector('#play'),full=document.querySelector('#full');
 function expand(on){
  game.classList.toggle('wide',on);
  full.textContent=on?'Exit full screen':'Full screen';
  if(on)game.requestFullscreen?.().catch(()=>{});
  else if(document.fullscreenElement===game)document.exitFullscreen();
 }
 full.onclick=()=>expand(!game.classList.contains('wide'));
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)expand(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('#guide').open)expand(false)});
 document.querySelector('#how').onclick=()=>document.querySelector('#guide').showModal();
})();
