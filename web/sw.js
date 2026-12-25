const cacheName='purana-v5'
const files=['./','index.html','app.js','questions.js','library.js','plus.js','style.css','manifest.webmanifest',...['lotus.svg','flourish.svg','mandala.svg','more.webp','stories.webp','dm-sans.woff2','lora.woff2','icon192.png','icon512.png'].map(x=>'assets/'+x)]
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!files.some(f=>new URL(f,self.location).href===e.request.url))return
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))
})
