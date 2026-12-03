const {test}=require('node:test');
const assert=require('node:assert/strict');
const C=require('../notebook-studio/link-code.js');
test('default paper uses a four-character code',()=>{
 assert.equal(C.encode({}),'AQAA');
 const restored=C.decode('AQAA');
 assert.equal(restored.pattern,'lines');assert.equal(restored.spacing,25);
});
test('all paper settings and Unicode tracing text survive a compact-link round trip',()=>{
 const settings={size:'a5',pattern:'handwriting',color:'#123456',spacing:80,thickness:2.5,opacity:.7,margin:'both',offset:77,marginThickness:1.5,marginColor:'#abcdef',ink:'#234567',accent:'#987654',lowInk:true,headerEnabled:true,headerFont:'guides',headerStyle:'solid',headerText:'Zoë 李 🦊',headerOpacity:.35,headerOutline:.7};
 assert.deepEqual(C.decode(C.encode(settings)),settings);
});
test('imported fractional settings are stored losslessly',()=>{
 for(const value of [10.123456789,99.9999999]){
  const s=C.decode(C.encode({spacing:value}));
  assert.equal(s.spacing,value);
 }
});
test('each progressively spaced sheet carries its own spacing',()=>{
 const codes=[80,50,20].map(spacing=>C.encode({pattern:'handwriting',spacing}));
 assert.equal(new Set(codes).size,3);
 assert.deepEqual(codes.map(code=>C.decode(code).spacing),[80,50,20]);
});
test('truncated, malformed, noncanonical, and unsupported codes are rejected',()=>{
 for(const code of ['', '!!!', 'AgAA', 'AQ', 'AQAAx', 'AQAA=', 'AfAA', 'AQAAgA']){
  assert.throws(()=>C.decode(code),/invalid|unsupported/);
 }
});
