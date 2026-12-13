const {test}=require('node:test'),assert=require('node:assert/strict');
const {start,trails,tick,choose}=require('../freeze-forest/model.js');
trails.forEach((t,i)=>test(t.name+' requires a player choice for every cue',()=>{
 for(const rng of [0,.6,.99]){
  const s=start(i,()=>rng);
  assert.deepEqual(s.cues.slice(0,2),['walk','run']);
  for(const cue of s.cues){
   const previous=s.action;
   tick(s,10000);
   assert.equal(s.phase,cue);
   assert.equal(s.action,previous);
   choose(s,cue);
   tick(s,3000);
   assert.equal(s.action,cue);
  }
  assert.equal(s.phase,'home');assert.equal(s.round,t.rounds);
 }
}));
test('a wrong action changes movement without matching the sign',()=>{
 const s=start(0);
 choose(s,'run');tick(s,5000);
 assert.equal(s.action,'run');assert.equal(s.phase,'walk');
 choose(s,'walk');tick(s,2600);tick(s,5000);
 assert.equal(s.action,'walk');assert.equal(s.phase,'run');
});
test('staying still requires a continuous freeze',()=>{
 const s=start(0,()=>.99);
 for(const a of ['walk','run']){choose(s,a);tick(s,3000)}
 choose(s,'freeze');tick(s,1300);choose(s,'walk');tick(s,300);
 choose(s,'freeze');tick(s,200);assert.equal(s.round,0);
 tick(s,1200);assert.equal(s.round,1);
});
