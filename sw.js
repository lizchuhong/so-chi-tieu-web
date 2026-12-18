// Replaced with the exact public file list in the static build. Never cache ledger files or arbitrary requests.
const prefix='sct-web:'+self.registration.scope+':';
const name=prefix+'31595cd3f1653949c962';
const files=["index.html","style.css?r=31595cd3f1653949c962","appearance.css?r=31595cd3f1653949c962","admin.css?r=31595cd3f1653949c962","community.css?r=31595cd3f1653949c962","credit.css?r=31595cd3f1653949c962","wealth-plan.css?r=31595cd3f1653949c962","manifest.webmanifest","icon.svg","app.mjs?r=31595cd3f1653949c962","money-input.mjs?r=31595cd3f1653949c962","view.mjs?r=31595cd3f1653949c962","dates.mjs?r=31595cd3f1653949c962","credit-view.mjs?r=31595cd3f1653949c962","wealth-screen.mjs?r=31595cd3f1653949c962","wealth-view.mjs?r=31595cd3f1653949c962","investment-view.mjs?r=31595cd3f1653949c962","advisor.mjs?r=31595cd3f1653949c962","demo.mjs?r=31595cd3f1653949c962","install.mjs?r=31595cd3f1653949c962","community.mjs?r=31595cd3f1653949c962","community-view.mjs?r=31595cd3f1653949c962","finance.mjs?r=31595cd3f1653949c962","credit-finance.mjs?r=31595cd3f1653949c962","shared-finance.mjs?r=31595cd3f1653949c962","appearance.mjs?r=31595cd3f1653949c962","wealth-plan.mjs?r=31595cd3f1653949c962","investment.mjs?r=31595cd3f1653949c962","start.mjs?r=31595cd3f1653949c962","device.mjs?r=31595cd3f1653949c962","device.css?r=31595cd3f1653949c962","vault.mjs?r=31595cd3f1653949c962","ledger.mjs?r=31595cd3f1653949c962","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/apple-touch-icon.png","art/manifest-peach.png","art/wealth-god.png","art/lucky-rain.png","art/three-blessings.png","connection.mjs?r=31595cd3f1653949c962","snapshots.mjs?r=31595cd3f1653949c962","period.mjs?r=31595cd3f1653949c962","reconcile.mjs?r=31595cd3f1653949c962","history.mjs?r=31595cd3f1653949c962","history-dialog.mjs?r=31595cd3f1653949c962","import.mjs?r=31595cd3f1653949c962","open-book.mjs?r=31595cd3f1653949c962"];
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
// Expose only the public build revision. The waiting worker has installed all assets.
self.addEventListener('message',ev=>{
  if(ev.data==='sct:release')ev.ports[0]?.postMessage(name.slice(prefix.length));
});
