import {readFile,access} from 'node:fs/promises';
import assert from 'node:assert/strict';
const root=new URL('../dist/',import.meta.url);
const html=await readFile(new URL('index.html',root),'utf8');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,'DOM IDs are unique');
assert.match(html,/<title>Prism Strike<\/title>/);
assert.match(html,/<script type="module" src="\.\/strike\.mjs"/);
const required=['stage','game','score','hull','wave','fill','start','overlay','title','blurb','eyebrow','result','record','sound','pause','special','specialLabel','bossHud','bossFill','controls','say'];
assert(required.every(id=>ids.includes(id)), 'all gameplay hooks exist');
const scan=['index.html','strike.mjs','strike-view.mjs','strike.css'];
for(const path of scan) {
 const body=await readFile(new URL(path,root),'utf8');
 for(const m of body.matchAll(/(?:\b(?:src|href)\s*=\s*["']|\bfrom\s*["']|\burl\(\s*["']?)(\.\/[a-zA-Z0-9_./-]+)/g)){
   await access(new URL(m[1],root));
 }
}
const key=await readFile(new URL('strike-key.webp',root));
assert.equal(key.toString('ascii',8,12),'WEBP','key art is a valid WebP container');
assert(key.byteLength<180000,'key art loads quickly on a phone');
console.log('Launch markup, game hooks, bundled entry assets, and cover size passed.');
