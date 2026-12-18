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
const meta=(name,content)=>`<meta name="${esc(name)}" content="${esc(content)}">`;
const prop=(property,content)=>`<meta property="${esc(property)}" content="${esc(content)}">`;
const venueName=p=>p.venue.split('·')[0].trim();
const siteUpdated=papers.flatMap(p=>[p.date,p.video?.uploadDate]).filter(Boolean).sort().at(-1)||'';
const durationSeconds=iso=>{const m=/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso||'');return m?(Number(m[1]||0)*3600)+(Number(m[2]||0)*60)+Number(m[3]||0):null;};
const priorityFor=path=>{
 if(path==='/')return '1.0';
 if(path==='/publications/')return '0.8';
 const id=path.split('/')[2];
 if(id==='civil-time-reasoning'||id==='semantic-apertures')return '0.9';
 const paper=papers.find(item=>item.id===id);
 return paper?.selected?'0.7':'0.5';
};
const lastmodFor=path=>{
 if(path==='/'||path==='/publications/')return siteUpdated;
 const paper=papers.find(item=>path===`/publications/${item.id}/`);
 return [paper?.date,paper?.video?.uploadDate].filter(Boolean).sort().at(-1)||'';
};
const person={'@type':'Person','@id':`${site.url}/#person`,name:site.name,url:`${site.url}/`,email:`mailto:${site.email}`,jobTitle:'AI researcher',sameAs:[site.scholar,site.orcid,site.github,site.linkedin,site.x,site.youtube,site.instagram].filter(Boolean),knowsAbout:['Adversarial robustness','Representational geometry','Trustworthy artificial intelligence','Multimodal representation learning','Self-supervised learning','Explainable deep learning','Video understanding','NeuroAI','Computational neuroscience']};
const scholarly=p=>{
 const doi=p.doi?`https://doi.org/${p.doi}`:null;
 const page=`${site.url}/publications/${p.id}/`;
 const article={'@type':'ScholarlyArticle','@id':`${page}#article`,headline:p.title,name:p.title,abstract:p.abstract||p.summary,description:p.summary,author:p.authors.map(n=>n===site.name?{'@id':person['@id']}:{'@type':'Person',name:n}),datePublished:p.date||String(p.year),inLanguage:'en',url:page,sameAs:[p.url,doi].filter(Boolean),isPartOf:{'@type':'Periodical',name:venueName(p)},publisher:{'@type':'Organization',name:venueName(p)},keywords:p.topic};
 if(p.pdf)article.encoding={'@type':'MediaObject',contentUrl:p.pdf,encodingFormat:'application/pdf'};
 if(p.doi)article.identifier={'@type':'PropertyValue',propertyID:'doi',value:p.doi};
 if(p.video)article.subjectOf={'@id':`${page}#video`};
 return article;
};
const videoObject=p=>{
 const page=`${site.url}/publications/${p.id}/`;
 const v=p.video;
 const thumb=name=>`https://i.ytimg.com/vi/${v.id}/${name}.jpg`;
 return {'@type':'VideoObject','@id':`${page}#video`,name:v.title,description:v.description,thumbnailUrl:[thumb('maxresdefault'),thumb('sddefault'),thumb('hqdefault')],uploadDate:v.uploadDate,duration:v.duration,embedUrl:`https://www.youtube-nocookie.com/embed/${v.id}`,url:`https://www.youtube.com/watch?v=${v.id}`,inLanguage:'en',isFamilyFriendly:true,transcript:v.transcript,about:{'@id':`${page}#article`},isBasedOn:p.url,creator:p.authors.map(n=>n===site.name?{'@id':person['@id']}:{'@type':'Person',name:n}),publisher:{'@id':person['@id']}};
};
const citationTags=p=>{
 const page=`${site.url}/publications/${p.id}/`;
 const tags=[
  meta('citation_title',p.title),
  ...p.authors.map(name=>meta('citation_author',name)),
  meta('citation_publication_date',(p.date||String(p.year)).replaceAll('-','/')),
  meta('citation_abstract',p.abstract||p.summary),
  meta('citation_abstract_html_url',page),
  meta('citation_language','en'),
  meta('citation_public_url',p.url)
 ];
 if(p.date)tags.push(meta('citation_online_date',p.date.replaceAll('-','/')));
 tags.push(meta(/arxiv|biorxiv/i.test(p.venue)?'citation_journal_title':'citation_conference_title',venueName(p)));
 if(p.pdf)tags.push(meta('citation_pdf_url',p.pdf));
 if(p.doi)tags.push(meta('citation_doi',p.doi));
 return tags.join('');
};
const paths=['/','/publications/',...papers.map(p=>`/publications/${p.id}/`)];
for(const path of [...paths,'/404.html']){
 const route=routeFor(path),p=route.paper,missing=route.kind==='missing';
 const title=p?`${p.title} | Kianoosh Vadaei`:route.kind==='archive'?'Publications | Kianoosh Vadaei':missing?'Page not found | Kianoosh Vadaei':'Kianoosh Vadaei | AI Researcher — Robustness, Representation & Reasoning';
 const description=p?p.summary:route.kind==='archive'?'Research publications and preprints by Kianoosh Vadaei in adversarial robustness, multimodal representation learning, self-supervised learning and AI reasoning.':site.description;
 const canonical=site.url+path;
 const crumbs={'@type':'BreadcrumbList','@id':canonical+'#breadcrumbs',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:`${site.url}/`},{'@type':'ListItem',position:2,name:'Publications',item:`${site.url}/publications/`},...(p?[{'@type':'ListItem',position:3,name:p.title,item:canonical}]:[])]};
 const pageLd=p?{'@type':'WebPage','@id':canonical+'#page',url:canonical,name:title,description,mainEntity:{'@id':scholarly(p)['@id']},breadcrumb:{'@id':crumbs['@id']},...(p.video?{video:{'@id':canonical+'#video'}}:{})}:route.kind==='home'?{'@type':'ProfilePage','@id':canonical+'#page',url:canonical,name:title,description,mainEntity:{'@id':person['@id']}}:{'@type':'CollectionPage','@id':canonical+'#page',url:canonical,name:title,description,...(missing?{}:{breadcrumb:{'@id':crumbs['@id']}})};
 const graph=[person,{'@type':'WebSite','@id':site.url+'/#website',url:site.url+'/',name:'Kianoosh Vadaei',publisher:{'@id':person['@id']}},pageLd,...(missing||route.kind==='home'?[]:[crumbs]),...(p?[scholarly(p),...(p.video?[videoObject(p)]: [])]:missing?[]:papers.map(scholarly))];
 const articleMeta=p?[prop('article:published_time',p.date||String(p.year)),...p.authors.map(name=>prop('article:author',name)),prop('article:section',p.topic)].join(''):'';
 const shareImage=p?.video?`https://i.ytimg.com/vi/${p.video.id}/maxresdefault.jpg`:`${site.url}/assets/social-card.png`;
 const shareWidth=p?.video?'1280':'1200';
 const shareHeight=p?.video?'720':'630';
 const shareAlt=p?.video?p.video.title:'Kianoosh Vadaei, AI researcher';
 const videoMeta=p?.video?[prop('og:video',`https://www.youtube-nocookie.com/embed/${p.video.id}`),prop('og:video:secure_url',`https://www.youtube-nocookie.com/embed/${p.video.id}`),prop('og:video:type','text/html'),prop('og:video:width','1280'),prop('og:video:height','720')].join(''):'';
 const robots=missing?'noindex,follow':p?.video?'index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1':'index,follow,max-image-preview:large';
 const tags=`${meta('description',description)}${meta('author','Kianoosh Vadaei')}${meta('robots',robots)}${missing?'':`<link rel="canonical" href="${esc(canonical)}">`}${p?citationTags(p):''}${prop('og:type',p?'article':'website')}${prop('og:site_name','Kianoosh Vadaei')}${prop('og:title',title)}${prop('og:description',description)}${prop('og:url',canonical)}${prop('og:image',shareImage)}${prop('og:image:width',shareWidth)}${prop('og:image:height',shareHeight)}${prop('og:image:alt',shareAlt)}${videoMeta}${articleMeta}${meta('twitter:card','summary_large_image')}${meta('twitter:title',title)}${meta('twitter:description',description)}${meta('twitter:image',shareImage)}${p?.video?meta('twitter:image:alt',p.video.title):''}${missing?'':`<script type="application/ld+json">${json({'@context':'https://schema.org','@graph':graph})}</script>`}`;
 const html=template.replace(/<title>.*?<\/title>/s,`<title>${esc(title)}</title>`).replace('</head>',()=>tags+'</head>').replace(/<div id="root"><\/div>/,()=>`<div id="root">${renderToString(React.createElement(App,{route}))}</div>`);
 if(!html.includes('site-shell'))throw Error(`Pre-render failed for ${path}`);
 const file=missing?join(root,'404.html'):join(root,path.slice(1),'index.html');mkdirSync(join(file,'..'),{recursive:true});writeFileSync(file,html);console.log('Prerendered',path);
}
const videoSitemap=paper=>{
 if(!paper?.video)return '';
 const v=paper.video,seconds=durationSeconds(v.duration);
 const thumb=`https://i.ytimg.com/vi/${v.id}/maxresdefault.jpg`;
 const player=`https://www.youtube-nocookie.com/embed/${v.id}`;
 return `<video:video><video:thumbnail_loc>${esc(thumb)}</video:thumbnail_loc><video:title>${esc(v.title)}</video:title><video:description>${esc(v.description)}</video:description><video:player_loc>${esc(player)}</video:player_loc>${seconds!=null?`<video:duration>${seconds}</video:duration>`:''}<video:publication_date>${esc(v.uploadDate)}</video:publication_date><video:family_friendly>yes</video:family_friendly><video:requires_subscription>no</video:requires_subscription><video:live>no</video:live></video:video>`;
};
const sitemapBody=paths.map(path=>{
 const mod=lastmodFor(path);
 const paper=papers.find(item=>path===`/publications/${item.id}/`);
 return `  <url><loc>${esc(site.url+path)}</loc>${mod?`<lastmod>${mod}</lastmod>`:''}<priority>${priorityFor(path)}</priority>${videoSitemap(paper)}</url>`;
}).join('\n');
const videoNs=papers.some(p=>p.video)?' xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"':'';
writeFileSync(join(root,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${videoNs}>\n${sitemapBody}\n</urlset>\n`);
writeFileSync(join(root,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${site.url}/sitemap.xml\n`);
