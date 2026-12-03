/* Versioned paper settings carried in the URL fragment, including tracing text. */
(function(root){
 const patterns=['lines','dots','squares','shaded-lines','shaded-boxes','dots-lines','squares-dots','handwriting'];
 const fields=[
  ['size','letter',['letter','a5']],['pattern','lines',patterns],
  ['color','#64748b','color'],['spacing',25,1],['thickness',1,10],
  ['opacity',.3,100],['margin','none',['none','left','right','both']],
  ['offset',60,1],['marginThickness',1,10],['marginColor','#ec4899','color'],
  ['ink','#152d47','color'],['accent','#087dab','color'],['lowInk',false,'boolean']
 ];
 function fail(){throw Error('This paper code is invalid or uses an unsupported version.');}
 function encode(settings){
  const bytes=[1,0,0];let mask=0;
  function number(value,scale){
   if(typeof value!=='number'||!Number.isFinite(value))fail();
   const scaled=Math.round(value*scale);
   if(scaled>=0&&scaled<255&&scaled/scale===value)bytes.push(scaled);
   else {bytes.push(255);const buffer=new ArrayBuffer(8);new DataView(buffer).setFloat64(0,value);bytes.push(...new Uint8Array(buffer));}
  }
  fields.forEach(([key,fallback,kind],index)=>{
   const value=settings[key]??fallback;
   if(value===fallback)return;
   mask|=1<<index;
   if(Array.isArray(kind)){const item=kind.indexOf(value);if(item<0)fail();bytes.push(item);}
   else if(kind==='color'){if(!/^#[a-f0-9]{6}$/i.test(value))fail();bytes.push(...value.slice(1).match(/../g).map(hex=>parseInt(hex,16)));}
   else if(kind==='boolean'){if(typeof value!=='boolean')fail();bytes.push(Number(value));}
   else number(value,kind);
  });
  if(settings.headerEnabled){
   mask|=1<<13;
   const text=new TextEncoder().encode(settings.headerText||'');
   if(text.length>128)fail();
   const font=['sa','guides'].indexOf(settings.headerFont||'sa');
   const style=['outline','solid'].indexOf(settings.headerStyle||'outline');
   if(font<0||style<0)fail();
   bytes.push(font,style,text.length,...text);
   number(settings.headerOpacity??.25,100);number(settings.headerOutline??.5,10);
  }
  bytes[1]=mask>>8;bytes[2]=mask&255;
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 }
 function decode(code){
  if(typeof code!=='string'||code.length>1024||!/^[A-Za-z0-9_-]+$/.test(code))fail();
  let bytes;try{bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),char=>char.charCodeAt(0));}catch{fail();}
  let cursor=0;
  function take(){if(cursor>=bytes.length)fail();return bytes[cursor++];}
  if(take()!==1)fail();
  const mask=take()*256+take();if(mask>>14)fail();
  function number(scale){
   const value=take();if(value!==255)return value/scale;
   if(cursor+8>bytes.length)fail();
   const result=new DataView(bytes.buffer,bytes.byteOffset+cursor,8).getFloat64(0);cursor+=8;
   if(!Number.isFinite(result))fail();return result;
  }
  const settings={};
  fields.forEach(([key,fallback,kind],index)=>{
   if(!(mask&(1<<index))){settings[key]=fallback;return;}
   if(Array.isArray(kind)){const value=kind[take()];if(value===undefined)fail();settings[key]=value;}
   else if(kind==='color')settings[key]='#'+[take(),take(),take()].map(value=>value.toString(16).padStart(2,'0')).join('');
   else if(kind==='boolean'){const value=take();if(value>1)fail();settings[key]=Boolean(value);}
   else settings[key]=number(kind);
  });
  settings.headerEnabled=Boolean(mask&(1<<13));
  if(settings.headerEnabled){
   settings.headerFont=['sa','guides'][take()];settings.headerStyle=['outline','solid'][take()];
   if(!settings.headerFont||!settings.headerStyle)fail();
   const length=take();if(length>128||cursor+length>bytes.length)fail();
   try{settings.headerText=new TextDecoder('utf-8',{fatal:true}).decode(bytes.slice(cursor,cursor+length));}catch{fail();}
   cursor+=length;settings.headerOpacity=number(100);settings.headerOutline=number(10);
  }
  if(cursor!==bytes.length||encode(settings)!==code)fail();
  return settings;
 }
 const api={encode,decode};
 if(typeof module!=='undefined')module.exports=api;else root.NotebookLinkCode=api;
})(globalThis);
