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
const home=readFileSync(join(root,'index.html'),'utf8');
const selected=home.split('class="paper-list"')[1].split('equal-note')[0];
const whenAt=selected.indexOf('/publications/civil-time-reasoning/');
const semanticAt=selected.indexOf('/publications/semantic-apertures/');
const eegAt=selected.indexOf('/publications/eeg-alignment/');
if(whenAt<0||semanticAt<0||eegAt<0||!(whenAt<semanticAt&&semanticAt<eegAt))throw Error('Selected publications should list the EACL paper, then Semantic Apertures, then the EEG preprint');
if(!home.includes('https://x.com/kia_hastam'))throw Error('Homepage missing X profile');
if(!home.includes('target="_blank"'))throw Error('Homepage links should open in a new tab');
const archive=readFileSync(join(root,'publications/index.html'),'utf8');
const order=['civil-time-reasoning','semantic-apertures','eeg-alignment'].map(id=>archive.indexOf(`/publications/${id}/`));
if(order.some(i=>i<0)||order[0]>order[1]||order[1]>order[2])throw Error('Bibliography order should be EACL, then Semantic Apertures, then the EEG preprint');
for(const paper of papers){
 const page=readFileSync(join(root,'publications',paper.id,'index.html'),'utf8');
 for(const required of ['citation_title','citation_author','citation_abstract','citation_public_url','ScholarlyArticle'])if(!page.includes(required))throw Error(`${paper.id} missing ${required}`);
 if(!page.includes(`content="${paper.title}"`))throw Error(`${paper.id} citation title mismatch`);
 if(paper.doi&&!page.includes(`citation_doi" content="${paper.doi}"`))throw Error(`${paper.id} missing DOI`);
 if(!page.includes('target="_blank"'))throw Error(`${paper.id} links should open in a new tab`);
}
if(!sitemap.includes('<priority>0.9</priority>'))throw Error('Sitemap priorities missing');
const eegPage=readFileSync(join(root,'publications/eeg-alignment/index.html'),'utf8');
for(const required of ['youtube-nocookie.com/embed/rD0CLDKtR2Q','"@type":"VideoObject"','Does Making AI More Robust Make It More Human-Like?','2026-12-12','PT3M30S','Transcript','property="og:video"','max-video-preview:-1','i.ytimg.com/vi/rD0CLDKtR2Q/maxresdefault.jpg'])if(!eegPage.includes(required))throw Error('EEG page missing '+required);
if(!eegPage.includes('mainEntity'))throw Error('EEG page should keep the paper as the main entity');
if(!sitemap.includes('xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"'))throw Error('Sitemap missing video namespace');
if(!sitemap.includes('<video:player_loc>https://www.youtube-nocookie.com/embed/rD0CLDKtR2Q</video:player_loc>'))throw Error('Sitemap missing EEG video player');
if(!sitemap.includes('<video:duration>210</video:duration>'))throw Error('Sitemap missing EEG video duration');
const eegSitemap=sitemap.split('\n').find(line=>line.includes('/publications/eeg-alignment/'))||'';
if(!eegSitemap||eegSitemap.includes('<priority>0.9</priority>')||eegSitemap.includes('<priority>1.0</priority>'))throw Error('EEG preprint sitemap priority should stay below the EACL and Semantic Apertures pages');
console.log(`Validated ${paths.length} static pages and their local asset links.`);
