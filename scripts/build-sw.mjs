import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
const root = path.resolve(process.argv[2] || 'dist');
const release = JSON.parse(await readFile(path.join(root, 'app-version.json'), 'utf8'));
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : path.join(dir, e.name))),
    )
  ).flat();
}
const files = (await walk(root)).filter((p) => !p.endsWith('sw.js'));
const hash = createHash('sha256');
const integrity = [];
for (const f of files) {
  const content = await readFile(f);
  hash.update(content);
  integrity.push('sha256-' + createHash('sha256').update(content).digest('base64'));
}
const assets = files.map((f) => './' + path.relative(root, f).replaceAll('\\', '/'));
const version = hash.digest('hex').slice(0, 12);
await writeFile(
  path.join(root, 'sw.js'),
  `const PREFIX='forja-'+self.registration.scope+'-';
const CACHE=PREFIX+'${version}';
const ASSETS=${JSON.stringify(assets)};
const INTEGRITY=${JSON.stringify(integrity)};
self.addEventListener('message',event=>{
 if(event.data?.type==='FORJA_ACTIVATE_UPDATE')event.waitUntil(self.skipWaiting());
 if(event.data?.type==='FORJA_GET_RELEASE')event.ports[0]?.postMessage(${JSON.stringify(release)});
});
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS.map((asset,i)=>new Request(new URL(asset,self.registration.scope),{cache:'reload',integrity:INTEGRITY[i]}))))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 const request=event.request; const url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin)return;
 // Los recursos son estáticos y del mismo origen. Vary: Origin de servidores
 // de preview no debe invalidar el precache al pedir JS/CSS con crossorigin.
 const match=(key)=>caches.open(CACHE).then(cache=>cache.match(key,{ignoreVary:true}));
 // Keep HTML and its assets on the same verified release, including after activation.
 if(request.mode==='navigate'){event.respondWith(match(new URL('./index.html',self.registration.scope)).then(cached=>cached||fetch(request,{cache:'no-store'})));return;}
 if(!ASSETS.some(asset=>new URL(asset,self.registration.scope).href===url.href))return;
 event.respondWith(match(request).then(cached=>cached||fetch(request)));
});` +
    '\n' +
    (await readFile(new URL('./push-sw.js', import.meta.url), 'utf8')),
);
console.log(`Service worker ${version}: ${assets.length} archivos locales precacheados.`);
