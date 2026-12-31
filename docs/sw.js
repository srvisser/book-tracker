// Newest version when online, the last one seen when offline. Covers are kept on the phone.
const C='mybooks-9',COVERS='covers-1',FILES=['./','app.js?v=9','starter-books.json','suggestions.json','manifest.webmanifest','icon-192.png'];
addEventListener('install',e=>{skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'no-cache'})))))});
addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const n of await caches.keys())if(n.startsWith('mybooks-')&&n!==C)await caches.delete(n);
  const c=await caches.open(COVERS),k=await c.keys();
  for(const r of k.slice(0,Math.max(0,k.length-800)))await c.delete(r);
  await clients.claim();
})()));
let plain=false;                          // true once a readable copy turns out not to be allowed
async function picture(e){
  const c=await caches.open(COVERS),u=e.request.url,had=await c.match(u,{ignoreVary:true});
  if(had)return had;
  let r=null;
  if(!plain)try{r=await fetch(u,{mode:'cors',credentials:'omit'})}catch{}
  if(!r){r=await fetch(u,{mode:'no-cors',credentials:'omit'});plain=true}
  if(r.ok||r.type==='opaque')e.waitUntil(c.put(u,r.clone()).catch(()=>{}));     // the page removes a picture that turns out broken
  return r;
}
addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  if(u.origin==='https://covers.openlibrary.org')return e.respondWith(picture(e));
  if(u.origin!==location.origin)return;
  e.respondWith(fetch(u.href,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())));
});
