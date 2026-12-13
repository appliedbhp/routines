const {test}=require('node:test'),assert=require('node:assert/strict');
const {route,sort,result,shuffle}=require('../js/arcade-model.js');
for(const mode of ['color','shape','switch'])test(mode+' parcels require the active rule',()=>{
 const cards=route(mode),s={cards,index:0,first:0};
 assert.equal(new Set(cards.map(c=>c.rule)).size,mode==='switch'?2:1);
 for(const c of cards){
  assert.notEqual(c.color,c.shape);
  assert.equal(sort(s,c[c.rule==='shape'?'color':'shape']),false);
  assert.ok(sort(s,c[c.rule]));
 }
 assert.equal(s.index,12);assert.equal(s.first,0);assert.equal(sort(s,0),false);
});
test('time estimates compare in seconds and preserve sign',()=>{
 assert.deepEqual(result(10,9500),{actual:9.5,delta:-.5,stars:3});
 assert.equal(result(10,13000).stars,2);assert.equal(result(10,25000).stars,1);
 assert.deepEqual(shuffle([1,2,3]).sort(),[1,2,3]);
});
