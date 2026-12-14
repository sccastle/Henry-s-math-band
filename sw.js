const prefix='henry-math-band-'+self.registration.scope+'-',version=prefix+'4.1.0'
const urls=['index.html','band.mp3','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','maskable.png']
const absolute=s=>new URL(s,self.registration.scope).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(version)
 await c.addAll(urls.map(u=>new Request(absolute(u),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==version)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 let req=e.request,u=new URL(req.url);u.search=''
 const name=u.href===self.registration.scope?'index.html':urls.find(f=>absolute(f)===u.href)
 if(req.method!=='GET'||!name)return
 e.respondWith((async()=>{
 const c=await caches.open(version),cached=await c.match(absolute(name))
 if(!cached)return fetch(req)
 const range=req.headers.get('Range')
 if(!range||name!=='band.mp3')return cached
 let m=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(!m)return fetch(req)
 const buf=await cached.blob(),n=buf.size,lo=m[1]?+m[1]:Math.max(0,n-Number(m[2])),hi=m[1]&&m[2]?Math.min(n-1,+m[2]):n-1
 if(lo>hi||lo>=n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}})
 return new Response(buf.slice(lo,hi+1),{status:206,headers:{'Content-Range':'bytes '+lo+'-'+hi+'/'+n,'Accept-Ranges':'bytes','Content-Length':String(hi-lo+1),'Content-Type':'audio/mpeg'}})
 })())
})
