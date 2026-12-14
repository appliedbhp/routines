const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const read=file=>fs.readFileSync(require('node:path').join(__dirname,'..',file),'utf8');
for(const game of ['switch-station','time-travelers','freeze-forest','robot-rescue','side-quest','values-blaster']){
 test(game+' has a parent guide and three private discussion prompts',()=>{
  const page=read(game+'/index.html');
  const guide=page.match(/<details class="family-guide">([\s\S]*?)<\/details>/)?.[1];
  assert.match(guide,/For parents · ADHD/);
  assert.match(guide,/Try it together/);
  const results=game==='values-blaster'?read(game+'/game.html'):page;
  const prompts=results.match(/<div class="(?:game|quest)-reflection"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  assert.match(prompts,/ADHD/);
  assert.equal(prompts.match(/<li>[^<]+\?<\/li>/g)?.length,3);
  assert.doesNotMatch(prompts,/<input|<textarea/);
 });
}
test('Side Quest scorecard retains its reflection insertion point',()=>{
 const game=JSON.parse(read('cloud/side-quest/game.ts').replace(/^export default /,'').trim().replace(/;$/,''));
 assert.ok(game.includes('<p id="report-stats"></p>'));
});
