const {test}=require('node:test'),assert=require('node:assert/strict');
const {start,trails,tick}=require('../freeze-forest/model.js');
function play(index,held){
 const s=start(index);
 for(let i=0;i<2000&&s.phase!=='home';i++)tick(s,50,held(s),()=>0);
 return s;
}
trails.forEach((t,i)=>test(t.name+' requires every stop',()=>{
 const s=play(i,x=>x.phase==='go');
 assert.equal(s.phase,'home');assert.equal(s.stops,t.rounds);
}));
test('neither holding forever nor doing nothing earns a stop',()=>{
 for(const input of [true,false])assert.equal(play(0,()=>input).round,0);
});
test('releasing after a missed cue lets the player recover',()=>{
 const s=play(0,x=>x.phase==='go'||(x.phase==='freeze'&&!x.retry));
 assert.equal(s.round,3);assert.equal(s.stops,0);
});
test('an early hold requires a fresh press on Go',()=>{
 const s=start(0);
 tick(s,1400,true);tick(s,500,true);
 assert.equal(s.steps,0);
 tick(s,50,false);tick(s,500,true);
 assert.equal(s.steps,500);
});
