const scope=self.registration.scope,prefix='henry-math-band-'+scope+'-',version=prefix+'4.4.1'
const urls=['cover-henry.webp','parallel.mp3','band.mp3','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png','maskable.png']
const absolute=s=>new URL(s,scope).href,home=absolute('index.html')
const stamp=s=>{const m=s.match(/<meta name="hmb-version" content="(\d+)\.(\d+)\.(\d+)">/);return m?+m[1]*1e6 + +m[2]*1e3 + +m[3]:0}
async function page(c,timeout){
 const previous=await c.match(home)
 try{
  const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),timeout)
  let r,html
  try{r=await fetch(home+'?hmb='+Date.now(),{cache:'no-store',signal:ac.signal});html=await r.clone().text()}finally{clearTimeout(timer)}
  const v=stamp(html)
  if(!r.ok||r.redirected||!v||!html.includes('</html>'))throw Error('invalid page')
  if(previous&&stamp(await previous.clone().text())>v)return previous
  await c.put(home,r.clone()).catch(()=>{})
  return r
 }catch(err){if(previous)return previous;throw err}
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(version)
 await page(c,12000)
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 await self.clients.claim()
 const c=await caches.open(version),old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version)
 await Promise.allSettled(urls.map(async f=>{
  let url=absolute(f)
  for(const k of old){
   const hit=await (await caches.open(k)).match(url)
   if(hit&&hit.status===200){await c.put(url,hit);return}
  }
  const r=await fetch(url,{cache:'no-cache'})
  if(r.status===200&&!r.redirected&&!r.headers.get('content-type')?.includes('text/html'))await c.put(url,r)
 }))
 for(const k of old)await caches.delete(k)
})()))
self.addEventListener('message',e=>{if(e.data==='hmb-ready')e.ports[0]?.postMessage('4.4.1')})
self.addEventListener('fetch',e=>{
 const req=e.request,u=new URL(req.url)
 if(req.method!=='GET'||req.headers.has('X-HMB-Check'))return
 u.search=''
 if(u.href===scope||u.href===home){
  e.respondWith(caches.open(version).then(c=>page(c,2500)).catch(()=>fetch(req)))
  return
 }
 const name=urls.find(f=>absolute(f)===u.href)
 if(!name)return
 e.respondWith((async()=>{
 const c=await caches.open(version),cached=await c.match(absolute(name))
 if(!cached){
  let r=await fetch(req)
  if(r.status===200&&!r.redirected&&!r.headers.get('content-type')?.includes('text/html'))await c.put(absolute(name),r.clone()).catch(()=>{})
  return r
 }
 const range=req.headers.get('Range')
 if(!range||!name.endsWith('.mp3'))return cached
 let m=/^bytes=(\d*)-(\d*)$/.exec(range)
 if(!m)return fetch(req)
 const buf=await cached.blob(),n=buf.size,lo=m[1]?+m[1]:Math.max(0,n-Number(m[2])),hi=m[1]&&m[2]?Math.min(n-1,+m[2]):n-1
 if(lo>hi||lo>=n)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}})
 return new Response(buf.slice(lo,hi+1),{status:206,headers:{'Content-Range':'bytes '+lo+'-'+hi+'/'+n,'Accept-Ranges':'bytes','Content-Length':String(hi-lo+1),'Content-Type':'audio/mpeg'}})
 })())
})
