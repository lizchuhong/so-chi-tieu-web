// Replaced with the exact public file list in the static build. Never cache ledger files or arbitrary requests.
const prefix='sct-web:'+self.registration.scope+':';
const name=prefix+'ebff569f1788cda3f157';
const files=["index.html","style.css?r=ebff569f1788cda3f157","appearance.css?r=ebff569f1788cda3f157","admin.css?r=ebff569f1788cda3f157","community.css?r=ebff569f1788cda3f157","credit.css?r=ebff569f1788cda3f157","wealth-plan.css?r=ebff569f1788cda3f157","manifest.webmanifest","icon.svg","app.mjs?r=ebff569f1788cda3f157","money-input.mjs?r=ebff569f1788cda3f157","view.mjs?r=ebff569f1788cda3f157","dates.mjs?r=ebff569f1788cda3f157","credit-view.mjs?r=ebff569f1788cda3f157","wealth-screen.mjs?r=ebff569f1788cda3f157","wealth-view.mjs?r=ebff569f1788cda3f157","investment-view.mjs?r=ebff569f1788cda3f157","advisor.mjs?r=ebff569f1788cda3f157","demo.mjs?r=ebff569f1788cda3f157","install.mjs?r=ebff569f1788cda3f157","community.mjs?r=ebff569f1788cda3f157","community-view.mjs?r=ebff569f1788cda3f157","finance.mjs?r=ebff569f1788cda3f157","credit-finance.mjs?r=ebff569f1788cda3f157","shared-finance.mjs?r=ebff569f1788cda3f157","appearance.mjs?r=ebff569f1788cda3f157","wealth-plan.mjs?r=ebff569f1788cda3f157","investment.mjs?r=ebff569f1788cda3f157","start.mjs?r=ebff569f1788cda3f157","device.mjs?r=ebff569f1788cda3f157","device.css?r=ebff569f1788cda3f157","vault.mjs?r=ebff569f1788cda3f157","ledger.mjs?r=ebff569f1788cda3f157","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/apple-touch-icon.png","art/manifest-peach.png","art/wealth-god.png","art/lucky-rain.png","art/three-blessings.png","firebase.mjs?r=ebff569f1788cda3f157","history.mjs?r=ebff569f1788cda3f157","history-dialog.mjs?r=ebff569f1788cda3f157","import.mjs?r=ebff569f1788cda3f157","open-book.mjs?r=ebff569f1788cda3f157"];
const urls=files.map(path=>new URL(path,self.registration.scope).href);
// A new offline bundle must not retain an older form from the browser's HTTP cache.
self.addEventListener('install',ev=>ev.waitUntil(caches.open(name).then(cache=>
  cache.addAll(urls.map(url=>new Request(url,{cache:'reload'}))))));
self.addEventListener('activate',ev=>ev.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==name).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',ev=>{
  const requestURL=new URL(ev.request.url);
  requestURL.hash='';
  if(/^\?v=[0-9]+$/.test(requestURL.search))requestURL.search='';
  const url=requestURL.href===self.registration.scope?new URL('index.html',self.registration.scope).href:requestURL.href;
  if(ev.request.method!=='GET' || !urls.includes(url)) return;
  ev.respondWith(caches.open(name).then(async cache=>{
    if(url.endsWith('/index.html') || url.endsWith('/start.mjs')) {
      try {
        const fresh=await fetch(new Request(url,{cache:'no-cache'}));
        if(fresh.ok && !fresh.redirected) return fresh;
      } catch { /* Offline recovery stays available. */ }
    }
    return (await cache.match(url))||fetch(ev.request);
  }));
});
