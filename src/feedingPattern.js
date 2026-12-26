import {ZONE,localDay,shiftDay} from './domain.js';

const time=new Intl.DateTimeFormat('en-AU',{timeZone:ZONE,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function hourOfDay(at){
  const [hours,minutes]=time.format(new Date(at)).split(':').map(Number);
  return hours+minutes/60;
}
const isFeed=row=>!row.archived&&(row.type==='feed'||row.type==='breastfeed');

export function feedingPattern(entries,today=localDay(),days=7){
  const feeds=(entries||[]).filter(isFeed);
  return Array.from({length:days},(_,index)=>{
    const day=shiftDay(today,-index);
    const rows=feeds.filter(row=>localDay(row.at)===day).toSorted((a,b)=>a.at.localeCompare(b.at));
    const bottles=rows.filter(row=>row.type==='feed');
    const nursing=rows.filter(row=>row.type==='breastfeed');
    return {
      day,
      feeds:rows.map(row=>({id:row.id,type:row.type,at:row.at,value:row.value,position:hourOfDay(row.at)/24*100,row})),
      bottles:bottles.length,
      volume:bottles.reduce((sum,row)=>sum+(row.value||0),0),
      nursing:nursing.length,
      nursingMinutes:nursing.reduce((sum,row)=>sum+(row.value||0),0),
    };
  });
}

// Gaps run from the start of one recorded feed to the start of the next.
export function feedGaps(entries,now=Date.now(),hours=24){
  const starts=(entries||[]).filter(isFeed).map(row=>Date.parse(row.startedAt||row.at))
    .filter(at=>at<=now&&now-at<=hours*3600000).toSorted((a,b)=>a-b);
  if(starts.length<2)return null;
  const gaps=starts.slice(1).map((at,index)=>Math.round((at-starts[index])/60000));
  return {feeds:starts.length,longest:Math.max(...gaps),average:Math.round(gaps.reduce((sum,gap)=>sum+gap,0)/gaps.length)};
}
