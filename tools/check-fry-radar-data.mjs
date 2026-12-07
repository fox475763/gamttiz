import fs from 'node:fs';
import {canonical,dateOnly} from './fry-radar-common.mjs';
const read=path=>JSON.parse(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const data=read('data/fry-radar.json'),health=read('data/fry-radar-health.json'),blocked=read('data/fry-radar-blocked.json');
const errors=[],ids=new Set(),urls=new Set();
const blockedIds=new Set((blocked.items||[]).map(x=>x.id));
const blockedUrls=new Set((blocked.items||[]).map(x=>canonical(x.url)).filter(Boolean));
if(!Array.isArray(data.items)||data.items.length>250)errors.push('Invalid radar item list');
if(!Number.isFinite(Date.parse(data.updatedAt)))errors.push('Invalid radar updatedAt');
for(const item of data.items||[]){
 const url=canonical(item.url);
 if(!item.id||!item.title||!item.source||!url||ids.has(item.id)||urls.has(url)||blockedIds.has(item.id)||blockedUrls.has(url))errors.push('Invalid/duplicate/blocked post: '+item.id);
 ids.add(item.id);urls.add(url);
 for(const field of ['publishedAt','collectedAt'])if((field==='collectedAt'||item[field]!=null)&&!Number.isFinite(Date.parse(item[field])))errors.push('Invalid '+field+': '+item.id);
 for(const field of ['eventStart','eventEnd'])if(item[field]!=null&&dateOnly(item[field])!==item[field])errors.push('Invalid '+field+': '+item.id);
 if(item.eventStart&&item.eventEnd&&item.eventStart>item.eventEnd)errors.push('Reversed event range: '+item.id);
 if(item.imageUrl)try{const u=new URL(item.imageUrl);if(u.protocol!=='https:'||/\\.(?:svg|ico)$/i.test(u.pathname))throw Error();}catch{errors.push('Invalid image URL: '+item.id);}
}
if(!Array.isArray(health.sources)||health.sources.length<8)errors.push('Missing official source diagnostics');
if(!Number.isInteger(health.news?.feedsSucceeded)||health.news.feedsSucceeded<0)errors.push('Missing RSS diagnostics');
if(!Number.isFinite(Date.parse(health.checkedAt)))errors.push('Invalid health checkedAt');
if(health.summary?.stored!==data.items?.length)errors.push('Stored count mismatch');
if(errors.length){console.error(errors.join('\\n'));process.exitCode=1;}else console.log('Radar data validation passed: '+data.items.length+' posts');
