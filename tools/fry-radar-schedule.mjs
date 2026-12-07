import fs from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export function collectionDue(schedule,lastCompletedAt,now=Date.now()){
  if(schedule==='47 3 * * *'){
    const completed=Date.parse(lastCompletedAt||'');
    const day=new Date(now+9*3600000).toISOString().slice(0,10);
    const primary=Date.parse(day+'T09:17:00+09:00');
    return !Number.isFinite(completed)||completed<primary||completed>now;
  }
  if(schedule!=='47 * * * *')return true;
  const age=now-Date.parse(lastCompletedAt||'');
  return !Number.isFinite(age)||age<0||age>=75*60*1000;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let health={};try{health=JSON.parse(await fs.readFile(new URL('../data/fry-radar-health.json',import.meta.url),'utf8'));}catch{}
  console.log('run='+collectionDue(process.env.RADAR_SCHEDULE,health.lastCompletedAt));
}
