const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=JSON.parse(fs.readFileSync('cloud/side-quest/game.ts','utf8').replace(/^export default /,'').trim().replace(/;$/,''));
const fn=html.slice(html.indexOf('function showLesson('),html.indexOf('function resumePlay('));
function scene(state){let cleared=0,focused=0;const elements={};const element=()=>({dataset:{},replaceChildren(){},append(){},focus(){focused++;}});const context={state,clearControls(){cleared++;},resumePlay(){},assets:{},lesson:element(),nextButton:element(),skipButton:element(),canvas:element(),document:{getElementById:id=>elements[id]??=element(),createElement:element}};vm.createContext(context);vm.runInContext(fn,context);return {context,counts:()=>({cleared,focused})};}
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
 const c={player:{power:50,steady:500,quick:0,crash:0,ice:0},rocket:{pullScale:1,ride:0},supplies:{treat:{boost:24},fruit:{boost:28},task:{boost:28}},score:0,sound(){},say(){},endRide(){c.rocket.ride=0},currentLevel:()=>({drain:.02})};vm.createContext(c);
 vm.runInContext(html.slice(html.indexOf('function collect(item)'),html.indexOf('function updatePowerMeter')),c);
 c.collect({type:'treat',variant:0});assert.equal(c.player.steady,0);assert.equal(c.player.popTime,30);assert.equal(c.player.power,74);assert.equal(c.player.slipTime,420);
 for(let i=0;i<60;i++)c.updatePowerEffects();assert.equal(c.player.quick,24);assert.ok(c.player.power>72);
 for(let i=0;i<180;i++)c.updatePowerEffects();assert.ok(c.player.quick<24);assert.ok(c.player.power<65);
 c.rocket.ride=10;c.collect({type:'fruit'});assert.equal(c.player.steady,720);assert.equal(c.player.ice,0);assert.equal(c.player.crash,0);assert.equal(c.rocket.ride,0);
 const before=c.player.power;for(let i=0;i<60;i++)c.updatePowerEffects();assert.ok(before-c.player.power<.5);
});
test('rotating platforms complete a half turn and drop riders without horizontal throw',()=>{
 const p={x:100,y:200,w:120,rotating:true,angle:0};const c={player:{support:p,x:140,vx:4,vy:0},platforms:[p],tick:0,say(){}};vm.createContext(c);
 vm.runInContext(html.slice(html.indexOf('function updatePlatforms()'),html.indexOf('function dumpRider(')),c);
 c.updatePlatforms();for(c.tick=1;c.tick<=42;c.tick++)c.updatePlatforms();assert.equal(p.angle,Math.PI);assert.equal(c.player.x,140);assert.equal(c.player.vx,0);assert.equal(c.player.support,null);assert.equal(p.disabled,true);
 c.tick=90;c.updatePlatforms();assert.equal(p.disabled,false);assert.equal(p.flipStart,undefined);
});
test('embedded game script parses',()=>{const script=html.split('<script>').at(-1).split('</script>')[0].replace('__SIDEQUEST_PAID__','true');assert.doesNotThrow(()=>new vm.Script(script));});
test('bubble blocks side-quest capture',()=>{
 const c={player:{steady:120},rocket:{active:true,ride:0},px:()=>200,say(){}};vm.createContext(c);
 vm.runInContext(html.slice(html.indexOf('function beginRide(){'),html.indexOf('function updatePlatforms(){')),c);c.beginRide();assert.equal(c.rocket.ride,0);assert.equal(c.rocket.active,false);assert.equal(c.rocket.rest,90);
});
