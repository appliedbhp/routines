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
