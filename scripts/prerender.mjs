import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {App,routeFor} from '../src/app.mjs';
import {site,papers} from '../src/data.mjs';
const out=new URL('../dist/',import.meta.url), root=out.pathname;
const template=readFileSync(new URL('index.html',out),'utf8');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=o=>JSON.stringify(o).replace(/</g,'\\u003c');
const person={'@type':'Person','@id':`${site.url}/#person`,name:site.name,url:`${site.url}/`,email:`mailto:${site.email}`,jobTitle:'AI researcher',alumniOf:{'@type':'CollegeOrUniversity',name:site.institution},sameAs:[site.scholar,site.github,site.linkedin],knowsAbout:['Adversarial robustness','Representational geometry','Trustworthy artificial intelligence','Multimodal representation learning','Self-supervised learning','Explainable deep learning','Video understanding','NeuroAI','Computational neuroscience']};
// Do not assert graduation or current institutional employment from a dated CV.
delete person.alumniOf;
const scholarly=p=>({'@type':'ScholarlyArticle','@id':`${site.url}/publications/${p.id}/#article`,headline:p.title,name:p.title,author:p.authors.map(n=>n===site.name?{'@id':person['@id']}:{'@type':'Person',name:n}),description:p.summary,url:p.url,sameAs:p.url,...(p.date?{datePublished:p.date}:{}),inLanguage:'en'});
const paths=['/','/publications/',...papers.map(p=>`/publications/${p.id}/`)];
for(const path of [...paths,'/404.html']){
 const route=routeFor(path),p=route.paper,missing=route.kind==='missing';
 const title=p?`${p.title} | Kianoosh Vadaei`:route.kind==='archive'?'Publications | Kianoosh Vadaei':missing?'Page not found | Kianoosh Vadaei':'Kianoosh Vadaei | AI Researcher — Robustness, Representation & Reasoning';
 const description=p?p.summary:route.kind==='archive'?'Research publications and preprints by Kianoosh Vadaei in adversarial robustness, multimodal representation learning, self-supervised learning and AI reasoning.':site.description;
 const canonical=site.url+path;
 const graph=[person,{'@type':'WebSite','@id':site.url+'/#website',url:site.url+'/',name:'Kianoosh Vadaei',publisher:{'@id':person['@id']}},p?{'@type':'WebPage','@id':canonical+'#page',url:canonical,name:title,description,mainEntity:{'@id':scholarly(p)['@id']}}:route.kind==='home'?{'@type':'ProfilePage','@id':canonical+'#page',url:canonical,name:title,description,mainEntity:{'@id':person['@id']}}:{'@type':'CollectionPage','@id':canonical+'#page',url:canonical,name:title,description},...(p?[scholarly(p)]:papers.map(scholarly))];
 const tags=`<meta name="description" content="${esc(description)}"><meta name="author" content="Kianoosh Vadaei"><meta name="robots" content="${missing?'noindex,follow':'index,follow,max-image-preview:large'}">${missing?'':`<link rel="canonical" href="${esc(canonical)}">`}<meta property="og:type" content="${p?'article':'website'}"><meta property="og:site_name" content="Kianoosh Vadaei"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${site.url}/assets/social-card.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Kianoosh Vadaei, AI researcher"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${site.url}/assets/social-card.png">${missing?'':`<script type="application/ld+json">${json({'@context':'https://schema.org','@graph':graph})}</script>`}`;
 const html=template.replace(/<title>.*?<\/title>/s,`<title>${esc(title)}</title>`).replace('</head>',()=>tags+'</head>').replace(/<div id="root"><\/div>/,()=>`<div id="root">${renderToString(React.createElement(App,{route}))}</div>`);
 if(!html.includes('site-shell'))throw Error(`Pre-render failed for ${path}`);
 const file=missing?join(root,'404.html'):join(root,path.slice(1),'index.html');mkdirSync(join(file,'..'),{recursive:true});writeFileSync(file,html);console.log('Prerendered',path);
}
writeFileSync(join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p=>`  <url><loc>${esc(site.url+p)}</loc></url>`).join('\n')}\n</urlset>\n`);
writeFileSync(join(root,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
