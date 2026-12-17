// Replaced with the exact public file list in the static build. Never cache ledger files or arbitrary requests.
const prefix='sct-web:'+self.registration.scope+':';
const name=prefix+'b69d5c1f52609bc6e5c3';
const files=["index.html","style.css","appearance.css","admin.css","community.css","credit.css","wealth-plan.css","manifest.webmanifest","icon.svg","app.mjs","money-input.mjs","view.mjs","dates.mjs","credit-view.mjs","wealth-screen.mjs","wealth-view.mjs","investment-view.mjs","advisor.mjs","demo.mjs","install.mjs","community.mjs","community-view.mjs","finance.mjs","credit-finance.mjs","shared-finance.mjs","appearance.mjs","wealth-plan.mjs","investment.mjs","start.mjs","device.mjs","device.css","vault.mjs","ledger.mjs","mode.mjs","icons/icon-192.png","icons/icon-512.png","icons/maskable-512.png","icons/apple-touch-icon.png","art/manifest-peach.png","art/wealth-god.png","art/lucky-rain.png","art/three-blessings.png"];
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
  const url=requestURL.href===self.registration.scope?new URL('index.html',self.registration.scope).href:requestURL.href;
  if(ev.request.method!=='GET' || !urls.includes(url)) return;
  ev.respondWith(caches.open(name).then(async cache=>(await cache.match(url))||fetch(ev.request)));
});
