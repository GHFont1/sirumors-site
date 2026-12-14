const version="si-mobile-a56f20c55cf5";
const files=["/mobile/app/app.webmanifest","/mobile/app/icon.svg","/mobile/app/index.html","/mobile/app/install.js","/mobile/app/orbit.webp","/mobile/app/assets/dm-sans-latin-ext-wght-normal-BOFOeGcA.woff2","/mobile/app/assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2","/mobile/app/assets/index-DEQ-uTsy.js","/mobile/app/assets/index-DMqeBEiF.css","/mobile/app/assets/web-CR55gwSI.js","/mobile/app/assets/web-CfENJzWX.js","/mobile/app/assets/web-DkLNPn-w.js","/mobile/app/assets/web-SVpRwRva.js","/mobile/app/"];
self.addEventListener("install",e=>e.waitUntil(caches.open(version).then(c=>c.addAll(files)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('si-mobile-')&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET"||u.origin!==self.location.origin||!files.includes(u.pathname))return;
 e.respondWith(caches.open(version).then(c=>c.match(u.pathname)).then(r=>r||fetch(e.request)));
});