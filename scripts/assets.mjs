import {readdirSync,writeFileSync} from 'node:fs';
const base=new URL('../public/assets/',import.meta.url);
const files=readdirSync(base,{recursive:true}).map(x=>x.replaceAll('\\','/'));
writeFileSync(new URL('../src/assets.mjs',import.meta.url),`export const assets = ${JSON.stringify(files)};\n`);
