const MonitorPaidAccess=(()=>{
 function allowed(access){return access?.isAdministrator===true||access?.twoDevice===true||['family','classroom'].includes(access?.plan);}
 function prompt(){
  let dialog=document.getElementById('twoDeviceUpgrade');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='twoDeviceUpgrade';dialog.className='two-device-upgrade';dialog.setAttribute('aria-labelledby','twoDeviceUpgradeTitle');
   dialog.innerHTML=`
    <h2 id="twoDeviceUpgradeTitle">How two-device self-monitoring works</h2>
    <video class="two-device-demo" controls playsinline preload="none" poster="two-device-demo.png" aria-label="32-second two-device self-monitoring demo with on-screen captions">
     <source src="two-device-demo.webm" type="video/webm">
    </video>
    <details><summary>Read how it works</summary><p>Set the work time, check-in interval, and question together. Invite the adult to join by scanning the private QR code. At each check-in, the student answers on their screen and the adult answers on their phone. The adult can send quiet encouragement. If match points are enabled, both Yes and both No can earn points. Review the session together at the end.</p></details>
    <h3>Upgrade to use two devices</h3>
    <p>Host a two-device session with a Family or Classroom plan. The adult joining your session can connect without a paid account.</p>
    <div class="upgrade-actions"><a href="../beta/">View paid plans</a><a href="../account/">Sign in to your paid account</a><button type="button">Keep using one device</button></div>`;
   const video=dialog.querySelector('video');
   dialog.querySelector('button').onclick=()=>dialog.close();
   dialog.addEventListener('close',()=>video.pause());
   dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
   document.body.append(dialog);
  }
  if(!dialog.open)dialog.showModal();
 }
 return {allowed,prompt};
})();
if(typeof module!=='undefined')module.exports=MonitorPaidAccess;

if(typeof document!=='undefined'){
 const guide=document.getElementById('twoDeviceHowItWorks');
 if(guide){
  guide.onclick=MonitorPaidAccess.prompt;
  let revision=0;
  function render(access){guide.hidden=MonitorPaidAccess.allowed(access);}
  addEventListener('routines-plan-change',event=>{++revision;render(event.detail);});
  addEventListener('board-cloud-signedout',()=>{++revision;render();});
  async function refresh(){
   const current=++revision;
   try{
    const {accountClient}=await import('../cloud/client.js');
    const client=await accountClient();
    const {data,error}=await client.auth.getSession();
    if(current!==revision||error)return;
    if(data.session){
     const {plan}=await import('../beta/api.js');
     if(current===revision)await plan();
    }else render();
   }catch{}
  }
  import('../cloud/client.js').then(async ({accountClient})=>{
   const client=await accountClient();
   client.auth.onAuthStateChange((_event,session)=>{
    if(!session){++revision;render();return;}
    guide.hidden=true;
    setTimeout(refresh,0);
   });
  }).catch(()=>{});
  addEventListener('online',refresh);
  addEventListener('focus',refresh);
 }
}
