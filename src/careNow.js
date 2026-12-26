import {duration} from './domain.js';

export const DOUBLE_ENTRY_MS=10*60000;
const RECENT_MS=2*3600000;
const HOUR=3600000;
const sides={left:'right',right:'left'};

const visible=entries=>(entries||[]).filter(row=>!row.archived);
const newest=(entries,test)=>visible(entries).filter(test)
  .reduce((best,row)=>!best||row.at>best.at?row:best,null);

export function agoLabel(at,now=Date.now()){
  const minutes=Math.max(0,Math.floor((now-Date.parse(at))/60000));
  if(minutes<1)return 'Just now';
  if(minutes>=48*60)return Math.floor(minutes/1440)+' days ago';
  return duration(minutes)+' ago';
}

export const lastOf=(entries,...types)=>newest(entries,row=>types.includes(row.type));

export const isWet=row=>row?.type==='nappy'&&/\b(?:wet|wee|mixed|both)\b/i.test(row.detail||'');
export const isDirty=row=>row?.type==='nappy'&&/\b(?:dirty|soiled|poo|poos|pooed|poop|mixed|both)\b/i.test(row.detail||'');
export const lastWet=entries=>newest(entries,isWet);
export const lastDirty=entries=>newest(entries,isDirty);

// The side to offer first is the one that did not finish the last nursing session.
export function nextSide(entries){
  const last=lastOf(entries,'breastfeed');
  return sides[last?.lastSide||last?.side]||null;
}

export function recentVolumes(entries,limit=3){
  const volumes=[];
  const bottles=visible(entries).filter(row=>row.type==='feed'&&row.value>0).toSorted((a,b)=>b.at.localeCompare(a.at));
  for(const {value} of bottles.slice(0,12))if(!volumes.includes(value)&&volumes.length<limit)volumes.push(value);
  return volumes.toSorted((a,b)=>a-b);
}

export function lastMedicine(entries,now=Date.now()){
  const row=lastOf(entries,'medication');
  return row&&now-Date.parse(row.at)<48*HOUR?row:null;
}

// Two caregivers logging the same feed is the common shared-care mistake.
export function likelyDouble(entries,now=Date.now()){
  for(const type of ['medication','feed','nappy']){
    const [latest,earlier]=visible(entries).filter(row=>row.type===type).toSorted((a,b)=>b.at.localeCompare(a.at));
    if(!earlier||latest.by===earlier.by)continue;
    const gap=Date.parse(latest.at)-Date.parse(earlier.at);
    if(gap<=DOUBLE_ENTRY_MS&&now-Date.parse(latest.at)<RECENT_MS)return {type,latest,earlier,minutes:Math.round(gap/60000)};
  }
  return null;
}

// Keeps a corrected sleep consistent when only its start, end or duration was changed.
export function reconcileSleep(existing,{at,startedAt,value}){
  if(!startedAt)return {at,startedAt,value};
  const minute=iso=>iso?Math.floor(Date.parse(iso)/60000):null;
  const moved=minute(at)!==minute(existing.at)||minute(startedAt)!==minute(existing.startedAt);
  if(value!==existing.value&&!moved)return {at,value,startedAt:new Date(Date.parse(at)-value*60000).toISOString()};
  if(moved&&value===existing.value){
    const minutes=Math.round((Date.parse(at)-Date.parse(startedAt))/60000);
    return {at,startedAt,value:minutes>0?minutes:value};
  }
  return {at,startedAt,value};
}
