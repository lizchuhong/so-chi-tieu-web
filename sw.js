// Replaced with the exact public file list in the static build. Never cache ledger files or arbitrary requests.
const prefix='sct-web:'+self.registration.scope+':';
const name=prefix+'bf996c779779f445f63e';
const files=["index.html","style.css?r=bf996c779779f445f63e","appearance.css?r=bf996c779779f445f63e","admin.css?r=bf996c779779f445f63e","community.css?r=bf996c779779f445f63e","credit.css?r=bf996c779779f445f63e","wealth-plan.css?r=bf996c779779f445f63e","manifest.webmanifest","icon.svg","app.mjs?r=bf996c779779f445f63e","money-input.mjs?r=bf996c779779f445f63e","view.mjs?r=bf996c779779f445f63e","dates.mjs?r=bf996c779779f445f63e","credit-view.mjs?r=bf996c779779f445f63e","wealth-screen.mjs?r=bf996c779779f445f63e","wealth-view.mjs?r=bf996c779779f445f63e","investment-view.mjs?r=bf996c779779f445f63e","advisor.mjs?r=bf996c779779f445f63e","demo.mjs?r=bf996c779779f445f63e","install.mjs?r=bf996c779779f445f63e","community.mjs?r=bf996c779779f445f63e","community-view.mjs?r=bf996c779779f445f63e","finance.mjs?r=bf996c779779f445f63e","credit-finance.mjs?r=bf996c779779f445f63e","shared-finance.mjs?r=bf996c779779f445f63e","appearance.mjs?r=bf996c779779f445f63e","wealth-plan.mjs?r=bf996c779779f445f63e","investment.mjs?r=bf996c779779f445f63e","start.mjs?r=bf996c779779f445f63e","device.mjs?r=bf996c779779f445f63e","device.css?r=bf996c779779f445f63e","vault.mjs?r=bf996c779779f445f63e","ledger.mjs?r=bf996c779779f445f63e","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/apple-touch-icon.png","art/manifest-peach.png","art/wealth-god.png","art/lucky-rain.png","art/three-blessings.png","firebase.mjs?r=bf996c779779f445f63e","history.mjs?r=bf996c779779f445f63e","history-dialog.mjs?r=bf996c779779f445f63e","open-book.mjs?r=bf996c779779f445f63e"];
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
