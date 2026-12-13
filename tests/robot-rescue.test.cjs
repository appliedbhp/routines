const test=require('node:test'),assert=require('node:assert/strict'),game=require('../robot-rescue/model.js');
test('every mission can be completed in checklist order with reminders',()=>{for(const mission of game.missions){let state=game.initial(mission),plan=[];while(state.done<mission.goals.length){const path=game.route(mission,state);assert.ok(path.length,mission.name+' has a reachable next job');for(const d of path){const result=game.move(mission,state,d);assert.equal(result.blocked,false);state=result.state;plan.push(d);}assert.ok(plan.length<=48);}assert.equal(state.done,mission.goals.length);assert.deepEqual(game.simulate(mission,plan).state,state);}});
test('walls and map edges stop without resetting completed goals',()=>{const m=game.missions[0],s={at:[1,1],done:1};const blocked=game.move(m,s,'right');assert.equal(blocked.blocked,true);assert.equal(blocked.state,s);assert.equal(game.move(m,{at:[0,0],done:0},'left').blocked,true);});
test('a later goal does not count until the previous job is finished',()=>{const m=game.missions[1],r=game.move(m,{at:[2,1],done:0},'right');assert.equal(r.state.done,0);assert.match(r.message,/checklist order/);});
test('extra moves after completion cannot invalidate a rescue or throw',()=>{const m=game.missions[0],s={at:[4,3],done:2};assert.deepEqual(game.move(m,s,'right').state,s);assert.deepEqual(game.route(m,s),[]);});
test('each mission has a distinct obstacle and names it on collision',()=>{
 assert.equal(new Set(game.missions.map(m=>m.obstacle)).size,game.missions.length);
 for(const m of game.missions){
  assert.ok(m.obstacle);
  const [x,y]=m.walls[0];
  const result=game.move(m,{at:[x-1,y],done:0},'right');
  assert.ok(result.blocked && result.message.includes(m.obstacle));
 }
});
