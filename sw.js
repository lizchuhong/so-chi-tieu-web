// Replaced with the exact public file list in the static build. Never cache ledger files or arbitrary requests.
const prefix='sct-web:'+self.registration.scope+':';
const name=prefix+'250580d1b3d68ace0363';
const files=["index.html","style.css?r=250580d1b3d68ace0363","appearance.css?r=250580d1b3d68ace0363","admin.css?r=250580d1b3d68ace0363","community.css?r=250580d1b3d68ace0363","credit.css?r=250580d1b3d68ace0363","wealth-plan.css?r=250580d1b3d68ace0363","manifest.webmanifest","icon.svg","app.mjs?r=250580d1b3d68ace0363","money-input.mjs?r=250580d1b3d68ace0363","view.mjs?r=250580d1b3d68ace0363","dates.mjs?r=250580d1b3d68ace0363","credit-view.mjs?r=250580d1b3d68ace0363","wealth-screen.mjs?r=250580d1b3d68ace0363","wealth-view.mjs?r=250580d1b3d68ace0363","investment-view.mjs?r=250580d1b3d68ace0363","advisor.mjs?r=250580d1b3d68ace0363","demo.mjs?r=250580d1b3d68ace0363","install.mjs?r=250580d1b3d68ace0363","community.mjs?r=250580d1b3d68ace0363","community-view.mjs?r=250580d1b3d68ace0363","finance.mjs?r=250580d1b3d68ace0363","credit-finance.mjs?r=250580d1b3d68ace0363","shared-finance.mjs?r=250580d1b3d68ace0363","appearance.mjs?r=250580d1b3d68ace0363","wealth-plan.mjs?r=250580d1b3d68ace0363","investment.mjs?r=250580d1b3d68ace0363","start.mjs?r=250580d1b3d68ace0363","device.mjs?r=250580d1b3d68ace0363","device.css?r=250580d1b3d68ace0363","vault.mjs?r=250580d1b3d68ace0363","ledger.mjs?r=250580d1b3d68ace0363","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/apple-touch-icon.png","art/manifest-peach.png","art/wealth-god.png","art/lucky-rain.png","art/three-blessings.png","connection.mjs?r=250580d1b3d68ace0363","snapshots.mjs?r=250580d1b3d68ace0363","period.mjs?r=250580d1b3d68ace0363","reconcile.mjs?r=250580d1b3d68ace0363","history.mjs?r=250580d1b3d68ace0363","history-dialog.mjs?r=250580d1b3d68ace0363","import.mjs?r=250580d1b3d68ace0363","open-book.mjs?r=250580d1b3d68ace0363"];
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
