const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('notebook-studio/app.js','utf8');

function render(show,cover=false){
 const images=[],texts=[],tracing=[],textPositions=[],lineEnds=[],fills=[];
 const context=new Proxy({
  measureText:text=>({width:text.length*10}),
  drawImage:image=>images.push(image),
  fillText:(text,x,y)=>{texts.push(text);textPositions.push({text,x,y,align:context.textAlign});},
  lineTo:(x,y)=>lineEnds.push([x,y]),
  fillRect:(...args)=>fills.push(args),
  strokeText:text=>tracing.push(text)
 },{get:(target,key)=>key in target?target[key]:()=>{}});
 const logo={},qr={moduleCount:29};
 const scope={RoutinesPrintQR:{show},logo,qrCanvas:()=>qr,urlFor:()=>'/notebook-studio/?np=example',readable:value=>value,dims:()=>[816,1056],patterns:['lines'],document:{createElement:()=>({getContext:()=>context})}};
 vm.createContext(scope);
 vm.runInContext(source.slice(source.indexOf('function draw('),source.indexOf('function items(')),scope);
 scope.draw({size:'letter',pattern:'lines',spacing:25,thickness:1,opacity:.3,color:'#64748b',ink:'#152d47',accent:'#087dab',margin:'none',headerEnabled:true,headerText:'Alex',headerOpacity:.25,headerStyle:'outline',headerOutline:.5,title:'My notebook'},cover,true);
 return {images,texts,tracing,logo,qr,textPositions,lineEnds,fills};
}

for(const cover of [false,true]){
 test('paid '+(cover?'cover':'sheet')+' keeps recreation QR and tracing without branding',()=>{
  const r=render(false,cover);
  assert.ok(r.images.includes(r.qr));
  assert.ok(!r.images.includes(r.logo));
  assert.ok(!r.texts.some(text=>/ABHP|routines.getadhd.care/.test(text)));
  assert.ok(r.texts.includes('Scan to recreate (25px spacing · 1px rule · 30%)'));
  assert.ok(r.tracing.includes('Alex'));
 });
 test('free '+(cover?'cover':'sheet')+' retains logo and recreation QR',()=>{
  const r=render(true,cover);
  assert.ok(r.images.includes(r.qr));
  assert.ok(r.images.includes(r.logo));
  assert.ok(!r.texts.includes('NOTE PAPER / ABHP'));
 });
}

test('paper uses the lower writing area with a right-aligned caption beside a clear QR',()=>{
 const r=render(false);
 const caption=r.textPositions.find(item=>item.text.startsWith('Scan to recreate'));
 assert.equal(caption.align,'right');
 assert.equal(caption.y,1012);
 assert.ok(r.lineEnds.some(([,y])=>y>900));
 const qrSize=(29+8)*4*96/300;
 assert.ok(r.fills.some(([x,y,w,h])=>x===816-40-qrSize-6&&y===1056-40-qrSize-6&&w===qrSize+6&&h===qrSize+6));
 assert.equal(r.texts.filter(text=>text.startsWith('Scan to recreate')).length,1);
 assert.ok(!r.texts.some(text=>text.startsWith('Print at actual size')));
});
