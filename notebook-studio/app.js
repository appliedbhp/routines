(()=>{'use strict';
const root=document.getElementById('abhp-notes'),$=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
const patterns=['lines','dots','squares','shaded-lines','shaded-boxes','dots-lines','squares-dots','handwriting'];
const defaults={size:'letter',pattern:'lines',color:'#64748b',spacing:25,thickness:1,opacity:.3,margin:'none',offset:60,marginThickness:1,marginColor:'#ec4899',ink:'#152d47',accent:'#087dab',lowInk:false,mode:'uniform',count:1,cover:false,title:'My notebook',start:80,end:20,headerEnabled:false,headerText:'',headerOpacity:.25,headerFont:'sa',headerStyle:'outline',headerOutline:.5};
let state={...defaults},selected=0,restored=false,busy=false,cancel=false,sound=false,revision=0;
const limits={headerOutline:[.2,1.5],headerOpacity:[.1,1],spacing:[10,100],thickness:[.5,5],opacity:[.1,1],offset:[20,120],marginThickness:[.5,4],count:[1,100],start:[10,100],end:[10,100]};
const keys=['size','pattern','color','spacing','thickness','opacity','margin','offset','marginThickness','marginColor','ink','accent','lowInk'];
const dims=s=>s.size==='a5'?[148/25.4*96,210/25.4*96]:[816,1056];
function validate(obj){const out={...defaults};for(const k of Object.keys(defaults)){let v=obj[k];if(v===undefined)continue;if(limits[k]){if(typeof v==='number'&&Number.isFinite(v))out[k]=Math.max(limits[k][0],Math.min(limits[k][1],v));}else if(['color','marginColor','ink','accent'].includes(k)){if(/^#[0-9a-f]{6}$/i.test(v))out[k]=v.toLowerCase();}else if(typeof defaults[k]==='boolean'){if(typeof v==='boolean')out[k]=v;}else if(k==='title'||k==='headerText'){if(typeof v==='string')out[k]=v.replace(/[\x00-\x1f\x7f]/g,'').slice(0,k==='title'?45:32);}else {const allowed={headerFont:['sa','guides'],headerStyle:['solid','outline'],size:['letter','a5'],pattern:patterns,margin:['none','left','right','both'],mode:['uniform','progressive']}[k];if(allowed?.includes(v))out[k]=v;}}out.count=Math.round(out.count);return out;}
function encode(s,version=s.headerEnabled?(s.headerFont==='guides'?3:4):1){const base=[version,...keys.map(k=>k==='size'?+(s[k]==='a5'):k==='pattern'?patterns.indexOf(s[k]):k==='margin'?['none','left','right','both'].indexOf(s[k]):k==='lowInk'?+s[k]:typeof s[k]==='string'?s[k].replace('#',''):s[k])];if(s.headerEnabled)base.push(btoa(unescape(encodeURIComponent(s.headerText))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,''));if(version>=3)base.push(s.headerOpacity);if(version===4)base.push(s.headerStyle,s.headerOutline);return base.join(',');}
function decode(raw){if(raw.length>700)throw Error('length');const a=raw.split(','),version=a.shift();if(!['1','2','3','4'].includes(version)||a.length!==keys.length+({'1':0,'2':1,'3':2,'4':4}[version]))throw Error('version');const obj={};if(Number(version)>=2){obj.headerFont=version==='4'?'sa':'guides';obj.headerStyle=version==='4'?a[keys.length+2]:'solid';obj.headerOutline=version==='4'?Number(a[keys.length+3]):.5;obj.headerOpacity=Number(version)>=3?Number(a[keys.length+1]):1;obj.headerEnabled=true;obj.headerText=decodeURIComponent(escape(atob(a[keys.length].replaceAll('-','+').replaceAll('_','/'))));}keys.forEach((k,i)=>{let v=a[i];if(k==='size')v=['letter','a5'][Number(v)];else if(k==='pattern')v=patterns[Number(v)];else if(k==='margin')v=['none','left','right','both'][Number(v)];else if(k==='lowInk')v=v==='1';else if(['color','marginColor','ink','accent'].includes(k))v='#'+v;else v=Number(v);obj[k]=v;});const result=validate(obj);if(encode(result,Number(version))!==[version,...a].join(','))throw Error('invalid');return result;}
try{const url=new URL(location.href),raw=url.searchParams.get('np'),code=new URLSearchParams(url.hash.slice(1)).get('p');if(code||raw){state=code?validate(NotebookLinkCode.decode(code)):decode(raw);restored=true;$('.restore').hidden=false;}}catch(e){$('.status').textContent='This settings link is invalid or uses an unsupported version. Default paper is shown.';}
function settings(index){return {...state,spacing:state.mode==='progressive'&&state.count>1?Math.round(state.start+(state.end-state.start)*index/(state.count-1)):state.spacing};}
function urlFor(s){return new URL('../p/',location.href).href+'#'+NotebookLinkCode.encode(s);}
function sync(){for(const b of $$('[data-preset]'))b.setAttribute('aria-pressed',String(state.pattern===presets[b.dataset.preset].pattern));$('#handwriting-help').hidden=state.pattern!=='handwriting';$('[data-handwriting]').checked=state.pattern==='handwriting';$('[data-key=color]').disabled=state.pattern==='handwriting';const themes={ocean:['#152d47','#087dab'],sage:['#263e35','#39735c'],plum:['#3f294d','#80508d'],terracotta:['#553529','#ad593c']};$('[data-theme]').value=Object.keys(themes).find(k=>themes[k][0]===state.ink&&themes[k][1]===state.accent)||'custom';for(const c of $$('[data-key]')){const v=state[c.dataset.key];if(c.type==='checkbox')c.checked=v;else c.value=v;}for(const c of $$('.progressive'))c.hidden=state.mode!=='progressive';$('[data-key=spacing]').disabled=state.mode==='progressive'&&state.count>1;for(const k of ['spacing','thickness','opacity','headerOpacity','headerOutline'])$(`[data-value=${k}]`).textContent=(k==='opacity'||k==='headerOpacity')?Math.round(state[k]*100)+'%':state[k]+' px';root.style.setProperty('--ink',readable(state.ink));root.style.setProperty('--accent',readable(state.accent));}
function readable(hex){let a=hex.match(/[a-f\d]{2}/gi).map(x=>parseInt(x,16));const lum=()=>a.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((v,x,i)=>v+x*[.2126,.7152,.0722][i],0);while(lum()>.183)a=a.map(x=>Math.floor(x*.9));return '#'+a.map(x=>x.toString(16).padStart(2,'0')).join('');}
const logo=new Image(),notebookQR=new Image();logo.src='embedded-3.png';notebookQR.src='embedded-4.png';
const printPolicyReady=import('../js/print-qr.js').then(()=>globalThis.RoutinesPrintQR.ready);
const ready=Promise.all([printPolicyReady,logo.decode(),notebookQR.decode(),document.fonts.load('700 20px ABHPNotesLora'),document.fonts.load('400 30px ABHPNotesGuides'),document.fonts.load('700 30px ABHPNotesSA')]);
function qrCanvas(url){const q=qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount(),cell=6,c=document.createElement('canvas');c.width=c.height=(n+8)*cell;c.moduleCount=n;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#000';for(let r=0;r<n;r++)for(let col=0;col<n;col++)if(q.isDark(r,col))ctx.fillRect((col+4)*cell,(r+4)*cell,cell,cell);return c;}
function draw(s,isCover,useSettings,showBranding=globalThis.RoutinesPrintQR?.show!==false){const [w,h]=dims(s),c=document.createElement('canvas');c.width=Math.round(w*300/96);c.height=Math.round(h*300/96);const x=c.getContext('2d');x.scale(c.width/w,c.height/h);x.fillStyle='#fff';x.fillRect(0,0,w,h);const pad=w<600?28:40,ink=s.lowInk?'#111111':readable(s.ink),accent=s.lowInk?'#444444':readable(s.accent);
function text(t,xx,yy,size=10,color=ink,font='sans-serif'){x.fillStyle=color;x.font=`${size}px ${font}`;x.fillText(t,xx,yy);}
function line(x1,y1,x2,y2,color,width=1){x.strokeStyle=color;x.lineWidth=width;x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.stroke();}
function brand(y){if(showBranding)x.drawImage(logo,pad,y-22,30,30);if(s.headerEnabled&&s.headerText.trim()){x.save();x.globalAlpha=s.headerOpacity;x.fillStyle='#000000';x.textAlign='right';let size=w<600?28:36;const family=s.headerFont==='guides'?'ABHPNotesGuides':'ABHPNotesSA',weight=s.headerFont==='guides'?400:700;if(s.headerFont==='guides')size=w<600?22:28;x.font=`${weight} ${size}px ${family}`;while(x.measureText(s.headerText).width>w-pad*2-50&&size>12){size--;x.font=`${weight} ${size}px ${family}`;}if(s.headerStyle==='outline'){x.strokeStyle='#000000';x.lineWidth=s.headerOutline;x.lineJoin='round';x.strokeText(s.headerText,w-pad,y+3);}else x.fillText(s.headerText,w-pad,y+3);x.restore();}}
if(isCover){brand(pad+24);line(pad,pad+56,w-pad,pad+56,ink,2);if(!s.lowInk){x.fillStyle=s.accent+'12';x.fillRect(pad,h*.26,w-pad*2,h*.42);}text('A PLACE TO THINK, PLAN & REFLECT',pad+22,h*.34,w<600?10:12,accent);x.font=`700 ${w<600?34:48}px ABHPNotesLora`;x.fillStyle=ink;const words=s.title.split(/\s+/).flatMap(word=>{const chunks=[];let chunk='';for(const letter of word){if(x.measureText(chunk+letter).width>w-pad*2-44&&chunk){chunks.push(chunk);chunk='';}chunk+=letter;}if(chunk)chunks.push(chunk);return chunks;});let row='',y=h*.43;for(const word of words){const next=row?row+' '+word:word;if(x.measureText(next).width>w-pad*2-44&&row){x.fillText(row,pad+22,y);y+=55;row=word;}else row=next;}x.fillText(row||'My notebook',pad+22,y);line(pad+22,h*.61,w-pad-22,h*.61,accent,1);text('NAME / SUBJECT',pad+22,h*.61+20,10,accent);text('Small thoughts. Useful ideas. Room to begin.',pad,h*.78,w<600?12:15,ink,'ABHPNotesLora');}
else{brand(pad+19);line(pad,pad+41,w-pad,pad+41,ink,1.5);const left=pad,right=w-pad,top=pad+57,bottom=h-pad-20;const color=s.lowInk?'#555555':s.color,opacity=s.opacity,step=s.spacing,t=s.thickness; x.save();x.beginPath();x.rect(left,top,right-left,bottom-top);x.clip();x.globalAlpha=opacity;x.strokeStyle=color;x.fillStyle=color;x.lineWidth=t;
const horizontal=()=>{x.beginPath();for(let y=top+step;y<=bottom;y+=step){x.moveTo(left,y);x.lineTo(right,y);}x.stroke();};
const vertical=()=>{x.beginPath();for(let xx=left;xx<=right;xx+=step){x.moveTo(xx,top);x.lineTo(xx,bottom);}x.stroke();};
if(s.pattern==='handwriting'){
// One writing band has a top, dotted midpoint and baseline; leave a gap below.
const guide=(y,col,dotted=false)=>{x.save();x.strokeStyle=s.lowInk?'#555555':col;x.lineWidth=t;x.lineCap=dotted?'round':'butt';x.setLineDash(dotted?[.1,Math.max(4,t*3)]:[]);x.beginPath();x.moveTo(left,y);x.lineTo(right,y);x.stroke();x.restore();};
for(let y=top+Math.max(2,t);y+step*2<=bottom-t;y+=step*3){guide(y,'#2878c7');guide(y+step,'#2878c7',true);guide(y+step*2,'#d94343');}
}
if(['lines','dots-lines','squares','squares-dots'].includes(s.pattern))horizontal();if(['squares','squares-dots'].includes(s.pattern))vertical();
if(['dots','dots-lines','squares-dots'].includes(s.pattern))for(let y=top+step;y<=bottom;y+=step)for(let xx=left+step;xx<=right;xx+=step){x.beginPath();x.arc(xx,y,s.pattern==='dots'?t:t*1.5,0,Math.PI*2);x.fill();}
if(s.pattern==='shaded-lines')for(let y=top;y<bottom;y+=step){const gap=Math.min(t*2,step/3),height=Math.max(1,step-gap*2);if(s.lowInk)x.strokeRect(left+gap,y+gap,right-left-gap*2,height);else x.fillRect(left+gap,y+gap,right-left-gap*2,height);}
if(s.pattern==='shaded-boxes')for(let y=top;y<bottom;y+=step)for(let xx=left;xx<right;xx+=step){const gap=Math.min(t*2,step/3),sz=Math.max(1,step-gap*2);if(s.lowInk)x.strokeRect(xx+gap,y+gap,sz,sz);else x.fillRect(xx+gap,y+gap,sz,sz);}
x.restore();if(s.margin!=='none'){const col=s.lowInk?'#555555':s.marginColor;if(['left','both'].includes(s.margin))line(Math.max(left,s.offset),top,Math.max(left,s.offset),bottom,col,s.marginThickness);if(['right','both'].includes(s.margin))line(Math.min(right,w-s.offset),top,Math.min(right,w-s.offset),bottom,col,s.marginThickness);}
}
const qr=qrCanvas(urlFor(s)),qrSize=(qr.moduleCount+8)*4*96/300;
const qrLeft=w-pad-qrSize,qrTop=h-pad-qrSize;
x.fillStyle='#ffffff';x.fillRect(qrLeft-6,qrTop-6,qrSize+6,qrSize+6);
x.imageSmoothingEnabled=false;x.drawImage(qr,qrLeft,qrTop,qrSize,qrSize);x.imageSmoothingEnabled=true;
x.save();x.textAlign='right';
text(`Scan to recreate (${s.spacing}px spacing · ${s.thickness}px rule · ${Math.round(s.opacity*100)}%)`,qrLeft-10,h-pad-4,w<600?8:9,'#526779');
x.restore();return c;}
function items(){state.count=Math.round(state.count);return [...(state.cover?[{cover:true,index:0}]:[]),...Array.from({length:state.count},(_,index)=>({cover:false,index}))];}
async function preview(rebuild=true){const rev=++revision;sync();const pages=items();selected=Math.min(selected,pages.length-1);if(rebuild){const nav=$('[data-preview]');nav.replaceChildren(...pages.map((p,i)=>{const o=document.createElement('option');o.value=i;o.textContent=p.cover?'Cover':`Sheet ${p.index+1} of ${state.count}${state.mode==='progressive'?' · '+settings(p.index).spacing+'px':''}`;return o;}));} $('[data-preview]').value=selected;$('[data-action=prev]').disabled=selected===0;$('[data-action=next]').disabled=selected===pages.length-1;await ready;if(rev!==revision)return;const p=pages[selected],s=settings(p.index),c=draw(s,p.cover,state.count>1||restored);const old=$('.sheet canvas');c.setAttribute('role','img');c.setAttribute('aria-label',p.cover?'Notebook cover':`${s.pattern} paper, ${s.spacing}px spacing`);old.replaceWith(c);$('.sheet').style.width=dims(s)[0]+'px';}
let previousPattern=state.pattern==='handwriting'?'lines':state.pattern;
$('[data-handwriting]').addEventListener('change',e=>{if(e.target.checked){previousPattern=state.pattern;state.pattern='handwriting';}else state.pattern=previousPattern==='handwriting'?'lines':previousPattern;preview();});
for(const input of $$('[data-key]'))input.addEventListener(['range','color','text','number'].includes(input.type)?'input':'change',()=>{let v=input.type==='checkbox'?input.checked:limits[input.dataset.key]?Number(input.value):input.value;state=validate({...state,[input.dataset.key]:v});if(['ink','accent'].includes(input.dataset.key))$('[data-theme]').value='custom';preview();});
$('[data-theme]').onchange=e=>{const colors={ocean:['#152d47','#087dab'],sage:['#263e35','#39735c'],plum:['#3f294d','#80508d'],terracotta:['#553529','#ad593c']}[e.target.value];if(colors){[state.ink,state.accent]=colors;preview();}};
$('[data-preview]').onchange=e=>{selected=Number(e.target.value);preview(false);};
function chime(){if(!sound)return;try{const a=new(window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=660;g.gain.setValueAtTime(.04,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.2);o.start();o.stop(a.currentTime+.22);o.onended=()=>a.close();}catch(e){}}
function lock(value){busy=value;for(const c of $$('input,select,button,summary')){if(c.dataset.action!=='cancel'&&'disabled'in c)c.disabled=value;} $('[data-action=cancel]').hidden=!value;if(!value)sync();}
async function download(){if(busy)return;lock(true);cancel=false;try{await ready;const showBranding=globalThis.RoutinesPrintQR?.show!==false;const s={...state},[w,h]=dims(s),pdf=new window.jspdf.jsPDF({unit:'in',format:[w/96,h/96],compress:true});const pages=items(),cache=new Map();for(let i=0;i<pages.length;i++){if(cancel)break;const p=pages[i],config=settings(p.index),key=p.cover?'cover':encode(config);$('.status').textContent=`Preparing page ${i+1} of ${pages.length}…`;await new Promise(r=>setTimeout(r,0));if(i)pdf.addPage();if(cache.has(key))pdf.addImage(cache.get(key),'PNG',0,0,w/96,h/96,key,'FAST');else{const c=draw(config,p.cover,state.count>1||restored,showBranding),data=c.toDataURL('image/png');pdf.addImage(data,'PNG',0,0,w/96,h/96,key,'FAST');if(s.mode==='uniform')cache.set(key,data);c.width=c.height=1;}}if(cancel){$('.status').textContent='Export cancelled. Your settings are unchanged.';}else{pdf.save(`ABHP-Notebook-${s.size}-${s.count}-sheets.pdf`);$('.status').textContent=`Downloaded ${pages.length} pages at 300 DPI. Print at actual size (100%).`;chime();}}catch(e){console.error(e);$('.status').textContent='Could not export the PDF. Please try again.';}finally{lock(false);preview(false);}}
function removePrint(){document.getElementById('abhp-notes-print')?.remove();document.getElementById('abhp-notes-print-style')?.remove();}
root.addEventListener('click',async e=>{const action=e.target.closest('[data-action]')?.dataset.action;if(!action)return;if(action==='download')download();if(action==='cancel')cancel=true;if(action==='prev'||action==='next'){selected+=action==='prev'?-1:1;preview(false);}if(action==='sound'){sound=!sound;e.target.textContent='Sound: '+(sound?'on':'off');e.target.setAttribute('aria-pressed',sound);chime();}if(action==='link'){const p=items()[selected],url=urlFor(settings(p.index));$('.linkbox').hidden=false;$('.linkbox input').value=url;try{await navigator.clipboard.writeText(url);$('.status').textContent='Settings link copied. It opens this sheet in Notebook Studio.';}catch(err){$('.linkbox input').select();$('.status').textContent='Select and copy the settings link below.';}}if(action==='print'){await ready;removePrint();const p=items()[selected],s=settings(p.index),c=draw(s,p.cover,state.count>1||restored),box=document.createElement('div'),img=new Image();box.id='abhp-notes-print';box.style.display='none';img.src=c.toDataURL('image/png');box.append(img);document.body.append(box);const style=document.createElement('style');style.id='abhp-notes-print-style';const [w,h]=dims(s);style.textContent=`@page{size:${w/96}in ${h/96}in;margin:0}@media print{#abhp-notes-print{width:${w/96}in;height:${h/96}in}}`;document.head.append(style);await img.decode();window.print();}});

let documentTitle='My notebook';
const payload=()=>({format:'notebook-studio',version:1,board:{type:'notebook-studio',title:documentTitle,settings:{...state}}});
function openNotebook(p){
 if(p?.format!=='notebook-studio'||p.version!==1||!p.board?.settings||typeof p.board.settings!=='object')throw Error('Choose a Notebook Studio file.');
 documentTitle=String(p.board.title||'My notebook').slice(0,100);
 state=validate(p.board.settings);state.count=Math.round(state.count);selected=0;
 document.getElementById('title').value=documentTitle;
 return preview();
}
globalThis.PlanningAdapter={
 current:async()=>payload(),
 open:openNotebook,
 blank(){documentTitle='My notebook';state={...defaults};selected=0;document.getElementById('title').value=documentTitle;preview();return payload();}
};
document.getElementById('title').addEventListener('input',e=>{documentTitle=e.target.value.slice(0,100);});
document.getElementById('exportBoard').onclick=()=>{
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(payload(),null,2)],{type:'application/json'}));
 link.href=url;link.download=(documentTitle.replace(/[^a-z0-9_-]/gi,'-')||'notebook')+'.abhp';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
document.getElementById('importBoard').onclick=()=>document.getElementById('importFile').click();
document.getElementById('importFile').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return;
 try{if(file.size>100000)throw Error('Choose a notebook settings file smaller than 100 KB.');await openNotebook(JSON.parse(await file.text()));$('.status').textContent='Notebook opened. Use Save to keep a copy.';}
 catch(error){$('.status').textContent=error.message;}finally{e.target.value='';}
});
document.getElementById('printBoard').onclick=()=>$('[data-action=print]').click();
const presets={
 lined:{pattern:'lines',spacing:25,opacity:.3,margin:'left',count:1},
 dots:{pattern:'dots',spacing:20,opacity:.35,margin:'none',count:1},
 graph:{pattern:'squares',spacing:20,opacity:.25,margin:'none',count:1},
 handwriting:{pattern:'handwriting',spacing:25,opacity:.7,margin:'none',count:1}
};
for(const button of $$('[data-preset]'))button.onclick=()=>{
 state=validate({...state,...presets[button.dataset.preset]});selected=0;preview();
 document.dispatchEvent(new Event('change'));
};

window.addEventListener('routines-print-qr-change',()=>{preview(false).catch(e=>{$('.status').textContent='Could not refresh the preview. Please reload.';console.error(e);});});
window.addEventListener('afterprint',removePrint);
preview().catch(e=>{$('.status').textContent='A required image or font could not load. Reload this page.';console.error(e);});
})();
