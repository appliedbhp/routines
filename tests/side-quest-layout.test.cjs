const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=JSON.parse(fs.readFileSync('cloud/side-quest/game.ts','utf8').replace(/^export default /,'').trim().replace(/;$/,''));
const fn=html.slice(html.indexOf('function showLesson('),html.indexOf('function resumePlay('));
function scene(state){let cleared=0,focused=0;const elements={};const element=()=>({dataset:{},classList:{add(){},remove(){}},replaceChildren(){},append(){},focus(){focused++;}});const context={state,clearControls(){cleared++;},resumePlay(){},assets:{},lesson:element(),nextButton:element(),skipButton:element(),canvas:element(),document:{getElementById:id=>elements[id]??=element(),createElement:element}};vm.createContext(context);vm.runInContext(fn,context);return {context,counts:()=>({cleared,focused})};}
test('encounter tips keep play active without clearing held controls or stealing focus',()=>{const {context:c,counts}=scene('lesson');c.showLesson('Encounter',['Tip','Keep playing',[]],'Keep going',()=>{});assert.equal(c.state,'play');assert.deepEqual(counts(),{cleared:0,focused:0});assert.equal(c.lesson.hidden,false);assert.equal(c.nextButton.textContent,'Got it');c.nextButton.onclick();assert.equal(c.lesson.hidden,true);assert.equal(c.state,'play');});
test('intro still waits for player confirmation',()=>{const {context:c,counts}=scene('intro');c.showLesson('Intro',['Tip','Read first',[]],'Next',()=>{},true);assert.equal(c.state,'intro');assert.equal(c.nextButton.textContent,'Next');assert.deepEqual(counts(),{cleared:1,focused:1});});
test('scorecard displays one question and preserves answers when navigating',()=>{
 const fields=Array.from({length:6},()=>({group:{hidden:false,focus(){}},inputs:[{checked:true}]}));
 const elements={questionProgress:{},questionBack:{},questionNext:{}};
 const cloudSave={};const c={fields,cloudSave,document:{getElementById:id=>elements[id]}};
 vm.createContext(c);vm.runInContext(html.slice(html.indexOf('let questionIndex=0;'),html.indexOf('function resetAnswers(')),c);
 c.showQuestion(0);assert.equal(fields.filter(f=>!f.group.hidden).length,1);assert.equal(elements.questionBack.disabled,true);assert.equal(cloudSave.hidden,true);
 c.showQuestion(5);assert.equal(elements.questionProgress.textContent,'Question 6 of 6');assert.equal(elements.questionNext.hidden,true);assert.equal(cloudSave.hidden,false);
 c.showQuestion(0);assert.equal(fields[0].inputs[0].checked,true);assert.equal(fields.filter(f=>!f.group.hidden).length,1);
});
test('quick pickups pop shields, delay depletion, and steady pickups restore control',()=>{
 const c={hasScenario:()=>false,player:{power:50,steady:500,quick:0,crash:0,ice:0},rocket:{pullScale:1,ride:0},supplies:{treat:{boost:24},fruit:{boost:28},task:{boost:28}},score:0,sound(){},say(){},endRide(){c.rocket.ride=0},currentLevel:()=>({drain:.02})};vm.createContext(c);
 vm.runInContext(html.slice(html.indexOf('function collect(item)'),html.indexOf('function updatePowerMeter')),c);
 c.collect({type:'treat',variant:0});assert.equal(c.player.steady,0);assert.equal(c.player.popTime,30);assert.equal(c.player.power,74);assert.equal(c.player.slipTime,420);
 for(let i=0;i<60;i++)c.updatePowerEffects();assert.equal(c.player.quick,24);assert.ok(c.player.power>72);
 for(let i=0;i<180;i++)c.updatePowerEffects();assert.ok(c.player.quick<24);assert.ok(c.player.power<65);
 c.rocket.ride=10;c.collect({type:'fruit'});assert.equal(c.player.steady,720);assert.equal(c.player.ice,0);assert.equal(c.player.crash,0);assert.equal(c.rocket.ride,0);
 const before=c.player.power;for(let i=0;i<60;i++)c.updatePowerEffects();assert.ok(before-c.player.power<.5);
});
test('rotating platforms complete a half turn and drop riders without horizontal throw',()=>{
 const p={x:100,y:200,w:120,rotating:true,angle:0};const c={player:{support:p,x:140,w:30,vx:4,vy:0},platforms:[p],tick:0,say(){}};vm.createContext(c);
 vm.runInContext(html.slice(html.indexOf('function updatePlatforms()'),html.indexOf('function dumpRider(')),c);
 c.updatePlatforms();for(c.tick=1;c.tick<=42;c.tick++)c.updatePlatforms();assert.equal(p.angle,-Math.PI);assert.equal(c.player.x,140);assert.equal(c.player.vx,0);assert.equal(c.player.support,null);assert.equal(p.disabled,true);
 c.tick=90;c.updatePlatforms();assert.equal(p.disabled,false);assert.equal(p.flipStart,undefined);
});
test('embedded game script parses',()=>{const script=html.split('<script>').at(-1).split('</script>')[0].replace('__SIDEQUEST_PAID__','true');assert.doesNotThrow(()=>new vm.Script(script));});
function rocketScene(power){
 const c={tick:100,hasScenario:()=>false,player:{steady:120,power,hitUntil:0},rocket:{x:140,y:100,active:true,ride:0,rest:0,pullScale:1},px:()=>100,py:()=>100,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),sound(){},say(){},currentLevel:()=>({pull:2})};vm.createContext(c);
 vm.runInContext(html.slice(html.indexOf('function bubbleRadius(){'),html.indexOf('function updatePlatforms(){')),c);return c;
}
test('higher power grows the bubble and increases rocket rebound strength',()=>{
 const low=rocketScene(20),high=rocketScene(100);assert.ok(high.bubbleRadius()>low.bubbleRadius());low.updateRocket();high.updateRocket();assert.ok(high.rocket.bounceVx>low.rocket.bounceVx);assert.equal(high.rocket.active,true);assert.equal(high.rocket.rest,0);assert.equal(high.rocket.ride,0);
 const start=high.rocket.x;high.updateRocket();assert.ok(high.rocket.x>start);
 for(let i=0;i<40;i++)high.updateRocket();const away=high.rocket.x;high.updateRocket();assert.ok(high.rocket.x<away);assert.equal(high.rocket.active,true);
});
test('bubble intercepts rocket outside player collision and handles overlapping centers',()=>{
 const c=rocketScene(100);c.rocket.x=180;c.updateRocket();assert.equal(c.rocket.bounceTicks,40);assert.equal(c.rocket.ride,0);
 c.rocket.x=100;c.rocket.y=100;c.beginRide();assert.ok(Number.isFinite(c.rocket.x));assert.ok(c.rocket.x>100);assert.equal(c.rocket.active,true);
});
test('scenarios begin at level two, persist on retry, and clear for demo or level one',()=>{
 const c={demoMode:null,level:0};vm.createContext(c);vm.runInContext(html.slice(html.indexOf('const scenarios=['),html.indexOf('function showScenario()')),c);
 c.selectScenario();assert.equal(vm.runInContext('activeScenario',c),null);c.level=1;c.selectScenario();const first=vm.runInContext('activeScenario',c);assert.ok(first.id);c.selectScenario();assert.equal(vm.runInContext('activeScenario',c),first);
 c.level=2;c.selectScenario();assert.notEqual(vm.runInContext('activeScenario',c),first);c.demoMode='tour';c.selectScenario();assert.equal(vm.runInContext('activeScenario',c),null);
});
test('help increases boosts and shrinks an existing bubble rather than popping it',()=>{
 const c={hasScenario:id=>id==='help',player:{power:10,steady:500,bubbleScale:1,quick:0,crash:0},rocket:{ride:0},supplies:{fruit:{boost:28},treat:{boost:24}},sound(){},say(){},score:0};vm.createContext(c);vm.runInContext(html.slice(html.indexOf('function collect(item)'),html.indexOf('function updatePowerEffects')),c);
 c.collect({type:'fruit'});assert.equal(c.player.power,52);c.collect({type:'treat',variant:1});assert.equal(c.player.steady,720);assert.equal(c.player.bubbleScale,.75);assert.notEqual(c.player.popTime,30);
});
test('larger collection areas apply only to the intended scenario pickups',()=>{
 const c={hasScenario:id=>id==='texts'};vm.createContext(c);vm.runInContext(html.slice(html.indexOf('function pickupRadius'),html.indexOf('function buildCourse()')),c);assert.equal(c.pickupRadius({type:'treat',variant:1}),48);assert.equal(c.pickupRadius({type:'treat',variant:0}),33);c.hasScenario=id=>id==='meds';assert.equal(c.pickupRadius({type:'treat',variant:0}),44);assert.equal(c.pickupRadius({type:'fruit'}),26);
});
test('additional rockets bounce independently without removing the primary rocket',()=>{
 const c=rocketScene(100),other={x:160,y:100,active:true,pullScale:1};const mainX=c.rocket.x;c.updateRocket(other);assert.equal(other.active,true);assert.equal(other.bounceTicks,40);assert.equal(c.rocket.x,mainX);
});
test('scenario deck conceals the card until clicked and starts only after confirmation',()=>{
 let callback,shown,starts=0;const c={level:1,activeScenario:{title:'Accept help',text:'Your {helper} helps.',helper:'friend'},lesson:{dataset:{},classList:{add(){},remove(){}}},resumePlay(){starts++;},showLesson(k,data,label,next){shown={k,data,label};callback=next;}};vm.createContext(c);vm.runInContext(html.slice(html.indexOf('function showScenario()'),html.indexOf('function pickupRadius')),c);
 c.showScenario();assert.equal(shown.label,'Draw a scenario');assert.equal(shown.data[0],'Draw your scenario');assert.equal(starts,0);callback();assert.equal(shown.data[0],'Accept help');assert.match(shown.data[1],/Your friend helps/);assert.equal(c.lesson.dataset.revealed,'true');assert.equal(starts,0);callback();assert.equal(starts,1);
});
test('body double scenario and model are removed',()=>{assert.doesNotMatch(html,/id:'buddy'|function updateBuddy|function drawBuddy|BODY DOUBLE/);});
test('platform locks clockwise or counterclockwise flip based on landing side',()=>{
 for(const [x,expected] of [[110,-1],[180,1],[145,1]]){
  const p={x:100,y:200,w:120,rotating:true,angle:0};const c={player:{support:p,x,w:30,vx:0,vy:0},platforms:[p],tick:0,say(){}};vm.createContext(c);vm.runInContext(html.slice(html.indexOf('function updatePlatforms()'),html.indexOf('function dumpRider(')),c);c.updatePlatforms();assert.equal(p.flipDirection,expected);
  c.player.x=expected===1?110:180;c.tick=42;c.updatePlatforms();assert.equal(p.angle,expected*Math.PI);
 }
});
function hitScene(shield){
 const c={tick:100,player:{x:900,y:200,power:65,steady:shield?200:0,hitUntil:0,vx:4,vy:-4},rocket:{ride:0},maze:null,checkpoint:546,finishX:2000,canvas:{width:800},camera:800,sound(){},say(){},clearControls(){},clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};vm.createContext(c);vm.runInContext(html.slice(html.indexOf('function returnToCheckpoint()'),html.indexOf('function updateFan(')),c);return c;
}
test('hazards pop a bubble once without teleporting or draining power',()=>{const c=hitScene(true);assert.equal(c.takeHazardHit('Saw'),'shield');assert.equal(c.player.steady,0);assert.equal(c.player.popTime,30);assert.equal(c.player.x,900);assert.equal(c.player.power,65);assert.equal(c.takeHazardHit('Saw'),false);assert.equal(c.player.x,900);});
test('unshielded hits restore checkpoint position and clear movement effects',()=>{const c=hitScene(false);assert.equal(c.takeHazardHit('Rock'),'checkpoint');assert.equal(c.player.x,546);assert.equal(c.player.vx,0);assert.equal(c.player.vy,0);assert.equal(c.player.support,null);assert.equal(c.player.quick,0);assert.equal(c.player.power,65);assert.equal(c.player.hitUntil,190);});
test('later levels can draw distinct combined scenarios while earlier levels stay single',()=>{
 const c={demoMode:null,level:3,Math:Object.create(Math)};c.Math.random=()=>0;vm.createContext(c);vm.runInContext(html.slice(html.indexOf('const scenarios=['),html.indexOf('function showScenario()')),c);
 c.selectScenario();assert.equal(vm.runInContext('activeScenario.additional.length',c),0);
 c.level=4;c.selectScenario();assert.equal(vm.runInContext('activeScenario.additional.length',c),1);assert.equal(vm.runInContext("hasScenario('meds')&&hasScenario('sleep')",c),true);assert.equal(vm.runInContext('activeScenario.id!==activeScenario.additional[0].id',c),true);
 const pair=vm.runInContext('activeScenario',c);c.selectScenario();assert.equal(vm.runInContext('activeScenario',c),pair);
 c.level=5;c.Math.random=()=>.9;c.selectScenario();assert.equal(vm.runInContext('activeScenario.additional.length',c),0);
});
test('combined medication and texting cards stack their pickup areas',()=>{
 const c={hasScenario:id=>id==='meds'||id==='texts'};vm.createContext(c);vm.runInContext(html.slice(html.indexOf('function pickupRadius'),html.indexOf('function buildCourse()')),c);assert.equal(c.pickupRadius({type:'treat',variant:1}),59);assert.equal(c.pickupRadius({type:'treat',variant:0}),44);
});
