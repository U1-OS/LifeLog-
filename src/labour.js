const MINUTE=60_000;
// A longer break starts a new group of contractions.
const SESSION_GAP=2*60*MINUTE;
export const FULL_TERM_DAYS=37*7;
export const LONG_CONTRACTION_SECONDS=300;

function average(values){
  return values.length?Math.round(values.reduce((sum,value)=>sum+value,0)/values.length):null;
}

// A saved contraction holds its end time and its length in seconds.
export function contractionSession(entries,now=Date.now()){
  const rows=entries
    .filter(row=>row.type==='contraction'&&!row.archived&&row.value>0&&Date.parse(row.at)<=now+MINUTE)
    .map(entry=>({entry,seconds:entry.value,startMs:Date.parse(entry.at)-entry.value*1000}))
    .sort((a,b)=>b.startMs-a.startMs);
  const session=[];
  for(const row of rows){
    const later=session.at(-1)?.startMs??now;
    if(later-row.startMs>SESSION_GAP)break;
    session.push(row);
  }
  session.forEach((row,index)=>{
    const earlier=session[index+1];
    row.intervalSeconds=earlier?Math.round((row.startMs-earlier.startMs)/1000):null;
  });
  const lastHour=session.filter(row=>now-row.startMs<=60*MINUTE);
  return {
    rows:session,
    hourCount:lastHour.length,
    tenMinuteCount:session.filter(row=>now-row.startMs<=10*MINUTE).length,
    averageSeconds:average(lastHour.map(row=>row.seconds)),
    averageInterval:average(lastHour.slice(0,-1).map(row=>row.intervalSeconds)),
  };
}

export function clockLength(seconds){
  const whole=Math.max(0,Math.floor(seconds));
  const hours=Math.floor(whole/3600);
  const minutes=Math.floor(whole/60)%60;
  const rest=String(whole%60).padStart(2,'0');
  return hours?hours+':'+String(minutes).padStart(2,'0')+':'+rest:minutes+':'+rest;
}

export function spokenLength(seconds){
  if(seconds===null)return '—';
  const minutes=Math.floor(seconds/60);
  const rest=Math.round(seconds%60);
  return [minutes?minutes+' min':'',rest||!minutes?rest+' sec':''].filter(Boolean).join(' ');
}
