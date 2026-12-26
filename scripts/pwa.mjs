import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,sep} from 'node:path';
const root='dist';
async function walk(dir){const all=await readdir(dir,{withFileTypes:true});return (await Promise.all(all.map(f=>f.isDirectory()?walk(join(dir,f.name)):[join(dir,f.name)]))).flat();}
const files=(await walk(root)).filter(p=>!p.endsWith('sw.js')).sort();
const hash=createHash('sha256');for(const f of files)hash.update(await readFile(f));
const urls=['/',...files.map(f=>'/'+f.slice(root.length+1).split(sep).join('/'))];
await writeFile(join(root,'sw.js'),`const CACHE='opentore-${hash.digest('hex').slice(0,16)}';
const ASSETS=${JSON.stringify(urls)};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>(k.startsWith('opentore-')||k.startsWith('repbase-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==self.location.origin)return;if(r.mode==='navigate'){e.respondWith(fetch(r).catch(()=>caches.match('/')));return;}e.respondWith(caches.match(r).then(c=>c||fetch(r)));});
`);
console.log('PWA: precached',urls.length,'URLs');
