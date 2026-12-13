const {test}=require('node:test'),assert=require('node:assert/strict');
const {start,trails,tick,choose}=require('../freeze-forest/model.js');
function begin(i=0){
 const s=start(i);
 choose(s,'walk');assert.equal(s.score,0);
 tick(s,3000);assert.equal(s.phase,'run');assert.equal(s.action,'walk');
 return s;
}
test('elapsed time to the first correct switch controls points',()=>{
 for(const [ms,points] of [[0,3],[1000,3],[1001,2],[2000,2],[2001,1],[9000,1]]){
  const s=begin();tick(s,ms);choose(s,'run');assert.equal(s.score,points);
  choose(s,'run');choose(s,'freeze');choose(s,'run');assert.equal(s.score,points);
 }
});
test('correcting a wrong choice earns one point',()=>{
 const s=begin();choose(s,'freeze');choose(s,'run');assert.equal(s.score,1);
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
