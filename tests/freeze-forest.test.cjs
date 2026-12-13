const {test}=require('node:test'),assert=require('node:assert/strict');
const {start,trails,tick,choose,atCave}=require('../freeze-forest/model.js');
function begin(i=0){
 const s=start(i);
 choose(s,'walk');assert.equal(s.score,0);
 tick(s,3000);assert.equal(s.phase,'run');assert.equal(s.action,'walk');
 return s;
}
test('elapsed time to the first correct switch controls points',()=>{
 for(const [ms,points] of [[0,3],[1000,3],[1001,2],[2000,2],[2001,1],[9000,1]]){
  const s=begin();tick(s,ms);choose(s,'run');assert.equal(s.score,points);
  choose(s,'run');assert.equal(s.score,points);
 }
});
test('penalties escalate, cap at three, and reset after a correction',()=>{
 const s=begin();s.score=12;
 tick(s,5000);assert.equal(s.score,12);
 choose(s,'walk');assert.equal(s.score,11);
 choose(s,'walk');assert.equal(s.score,11);
 choose(s,'freeze');assert.equal(s.score,9);
 choose(s,'walk');assert.equal(s.score,6);
 choose(s,'freeze');assert.equal(s.score,3);
 choose(s,'run');assert.equal(s.score,3);assert.equal(s.mistakes,0);
 tick(s,3000);choose(s,'walk');assert.equal(s.score,2);
 choose(s,'run');assert.equal(s.score,0);
 choose(s,'walk');assert.equal(s.score,0);assert.equal(s.loss,0);
 choose(s,'freeze');tick(s,1500);choose(s,s.phase);assert.equal(s.score,3);
});
test('switching away from a match costs points and returning cannot farm rewards',()=>{
 const s=begin();choose(s,'run');choose(s,'freeze');choose(s,'run');
 assert.equal(s.score,2);assert.equal(s.award,0);
});
trails.forEach((t,i)=>test(t.name+' requires the target even on slow runs',()=>{
 for(const delay of [500,1500,5000]){
  const s=begin(i);
  for(let n=0;n<t.target&&s.phase!=='home';n++){
   assert.ok(s.score<t.target);assert.notEqual(s.action,s.phase);
   tick(s,delay);choose(s,s.phase);tick(s,3000);
  }
  assert.equal(s.phase,'home');assert.ok(s.score>=t.target);
  const score=s.score;choose(s,'walk');assert.equal(s.score,score);
 }
}));
test('cave waits for the final possible scoring cue on every trail',()=>{
 trails.forEach((t,i)=>{
  const s=begin(i);
  s.score=t.target-6;
  assert.equal(atCave(s),false);
  choose(s,'run');
  assert.equal(atCave(s),false);
  tick(s,3000);
  assert.equal(atCave(s),true);
  choose(s,s.phase==='walk'?'freeze':'walk');
  assert.equal(atCave(s),false);
  choose(s,s.phase);tick(s,3000);
  assert.equal(atCave(s),false);
  choose(s,s.phase);tick(s,3000);
  assert.equal(atCave(s),true);
  choose(s,s.phase);
  assert.equal(s.phase,'home');
  assert.equal(atCave(s),true);
 });
});
