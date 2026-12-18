import {start} from './device.mjs?r=31595cd3f1653949c962';

// A worker may fetch the new build during a session. Let the browser activate it
// after all the old tabs close so that a form or the unlocked book stays intact.
async function followReleases(){
  const sw=navigator.serviceWorker;
  const current=new URL(import.meta.url).searchParams.get('r');
  const registration=await sw.register('./sw.js',{scope:'./',updateViaCache:'none'});
  function inspect(worker){
    if(!worker)return;
    const check=()=>{
      if(worker.state!=='installed' || !registration.active)return;
      const channel=new MessageChannel();
      channel.port1.onmessage=({data})=>{
        channel.port1.close();
        if(data===current || !/^[a-f0-9]{20}$/.test(data) || document.getElementById('new-release'))return;
        const notice=document.createElement('div');
        notice.id='new-release';
        notice.setAttribute('role','status');
        notice.textContent='Đã tải bản mới. Hãy lưu phần đang nhập. Bản mới sẽ dùng khi bạn đóng các tab Sổ Chi Tiêu và mở lại.';
        document.body.prepend(notice);
      };
      worker.postMessage('sct:release',[channel.port2]);
    };
    worker.addEventListener('statechange',check);
    check();
  }
  inspect(registration.waiting);
  inspect(registration.installing);
  registration.addEventListener('updatefound',()=>inspect(registration.installing));
  let last=Date.now(),pending=false;
  async function refresh(force=false){
    if(pending || document.hidden || !navigator.onLine || registration.installing)return;
    if(!force && Date.now()-last<60000)return;
    last=Date.now();
    pending=true;
    try{await registration.update();}catch{ /* Keep the last working offline bundle. */ }
    finally{pending=false;}
  }
  window.addEventListener('online',()=>refresh(true));
  document.addEventListener('visibilitychange',()=>refresh());
  setInterval(()=>refresh(),30*60*1000);
}
if('serviceWorker' in navigator)void followReleases().catch(()=>{});
void start();
