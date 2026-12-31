const C='setpulse-v32';
const LOCAL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','capa.jpg','buddy-evolution.png?v=19'];
const guardar=async(req,res)=>{if(res&&(res.ok||res.type==='opaque'))(await caches.open(C)).put(req,res.clone());return res};
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const c=await caches.open(C);
  await Promise.allSettled(LOCAL.map(u=>c.add(new Request(u,{cache:'reload'}))));
  const page=await c.match('index.html');
  if(!page)throw new Error('index.html não foi guardado');
  const libs=[...(await page.text()).matchAll(/<script src="(https[^"]+)"/g)];
  await Promise.allSettled(libs.map(async m=>c.put(m[1],await fetch(m[1],{mode:'no-cors'}))));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys()
  .then(k=>Promise.all(k.filter(n=>n!==C&&/^(setpulse|carga)/.test(n)).map(n=>caches.delete(n))))
  .then(()=>self.clients.claim())));
/* Página: rede primeiro (com limite de 4 s) e cache como reserva. Restantes ficheiros: cache primeiro. */
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  if(r.mode==='navigate'||new URL(r.url).pathname.endsWith('/index.html')){
    const rede=fetch(r.url,{cache:'no-store'}).then(res=>res.ok?guardar('index.html',res):Promise.reject(res.status));
    e.waitUntil(rede.catch(()=>{}));
    e.respondWith(Promise.race([rede,new Promise((_,no)=>setTimeout(no,4000))])
      .catch(async()=>(await caches.match('index.html'))||rede));
    return;
  }
  e.respondWith(caches.match(r).then(h=>h||fetch(r).then(res=>guardar(r,res))));
});
