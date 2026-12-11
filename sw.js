var C="grin-v2",F=["./","index.html","config.js","manifest.webmanifest","icon.svg"];
self.addEventListener("install",function(e){
  e.waitUntil(caches.open(C).then(function(c){return Promise.all(F.map(function(u){return c.add(u).catch(function(){})}))}));
  self.skipWaiting();
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C}).map(function(x){return caches.delete(x)}))}));
  self.clients.claim();
});
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:"no-cache"}).then(function(r){
    if(r&&r.ok){var c=r.clone();caches.open(C).then(function(x){x.put(e.request,c)})}
    return r;
  }).catch(function(){return caches.match(e.request)}));
});
