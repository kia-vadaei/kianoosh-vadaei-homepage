import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {site,papers} from '../src/data.mjs';
const root=new URL('../dist/',import.meta.url).pathname;
const paths=['/','/publications/',...papers.map(p=>`/publications/${p.id}/`)];
for(const p of paths){
 const file=join(root,p.slice(1),'index.html');const html=readFileSync(file,'utf8');
 for(const required of ['<h1','site-shell','application/ld+json','name="description"',`href="${site.url+p}"`])if(!html.includes(required))throw Error(`${file}: missing ${required}`);
 if(/<div id="root"><\/div>/.test(html))throw Error('Empty app root: '+file);
 for(const m of html.matchAll(/\b(?:href|src)="(\/[^"#?]+)(?:[#?][^"]*)?"/g)){
  const path=m[1];if(path==='/')continue;
  if(!existsSync(join(root,path))&&!existsSync(join(root,path,'index.html')))throw Error(`Broken internal reference ${path} on ${p}`);
 }
}
const sitemap=readFileSync(join(root,'sitemap.xml'),'utf8');for(const p of paths)if(!sitemap.includes(site.url+p))throw Error('Sitemap missing '+p);
if(!readFileSync(join(root,'404.html'),'utf8').includes('noindex,follow'))throw Error('404 page missing noindex');
console.log(`Validated ${paths.length} static pages and their local asset links.`);
