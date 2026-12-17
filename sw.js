// Replaced with the exact public file list in the static build. Never cache ledger files or arbitrary requests.
const prefix='sct-web:'+self.registration.scope+':';
const name=prefix+'f66340658be19b560e30';
const files=["index.html","style.css?r=f66340658be19b560e30","appearance.css?r=f66340658be19b560e30","admin.css?r=f66340658be19b560e30","community.css?r=f66340658be19b560e30","credit.css?r=f66340658be19b560e30","wealth-plan.css?r=f66340658be19b560e30","manifest.webmanifest","icon.svg","app.mjs?r=f66340658be19b560e30","money-input.mjs?r=f66340658be19b560e30","view.mjs?r=f66340658be19b560e30","dates.mjs?r=f66340658be19b560e30","credit-view.mjs?r=f66340658be19b560e30","wealth-screen.mjs?r=f66340658be19b560e30","wealth-view.mjs?r=f66340658be19b560e30","investment-view.mjs?r=f66340658be19b560e30","advisor.mjs?r=f66340658be19b560e30","demo.mjs?r=f66340658be19b560e30","install.mjs?r=f66340658be19b560e30","community.mjs?r=f66340658be19b560e30","community-view.mjs?r=f66340658be19b560e30","finance.mjs?r=f66340658be19b560e30","credit-finance.mjs?r=f66340658be19b560e30","shared-finance.mjs?r=f66340658be19b560e30","appearance.mjs?r=f66340658be19b560e30","wealth-plan.mjs?r=f66340658be19b560e30","investment.mjs?r=f66340658be19b560e30","start.mjs?r=f66340658be19b560e30","device.mjs?r=f66340658be19b560e30","device.css?r=f66340658be19b560e30","vault.mjs?r=f66340658be19b560e30","ledger.mjs?r=f66340658be19b560e30","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/apple-touch-icon.png","art/manifest-peach.png","art/wealth-god.png","art/lucky-rain.png","art/three-blessings.png","connection.mjs?r=f66340658be19b560e30","snapshots.mjs?r=f66340658be19b560e30","reconcile.mjs?r=f66340658be19b560e30","history.mjs?r=f66340658be19b560e30","history-dialog.mjs?r=f66340658be19b560e30","import.mjs?r=f66340658be19b560e30","open-book.mjs?r=f66340658be19b560e30"];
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
