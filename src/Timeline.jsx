import React,{useState} from 'react';
import {Archive,ChevronLeft,ChevronRight,Search} from 'lucide-react';
import {Tile,DatePick,Empty} from './ui.jsx';
import {clock,dateLabel,duration,kinds,localDay,shiftDay,sleepFeedOptions,sleepHealthOptions,stamp} from './domain.js';

function entryValue(row) {
  if(row.value==null)return '';
  if(['sleep','breastfeed'].includes(row.type))return duration(row.value);
  return row.value+' '+kinds[row.type].unit;
}

const sideText={left:'Left side',right:'Right side',both:'Both sides'};
const reactionText={none:'No reaction noted',mild:'Mild · watch',watch:'Discuss with clinician'};

export function TimelineRows({entries,openEntry,showDate=false}) {
  if(!entries.length)return null;
  return <ol className="event-stream">{entries.map(row=>{
    const summary=[...new Set([
      entryValue(row),
      row.side&&sideText[row.side],
      row.wakes>0&&row.wakes+' wakes',
      row.feedBefore&&row.feedBefore!=='none'&&sleepFeedOptions[row.feedBefore],
      row.sleepHealth&&row.sleepHealth!=='none'&&sleepHealthOptions[row.sleepHealth],
      row.reaction&&row.reaction!=='none'&&reactionText[row.reaction],
      row.detail,
      row.bottle?.label,
    ].filter(Boolean))].join(' · ');
    return <li key={row.id}><button className={'activityrow event-row event-kind-'+row.type} onClick={()=>openEntry(row)}>
      <Tile type={row.type}/>
      <span className="event-detail"><strong>{kinds[row.type].title}</strong>{summary&&<small>{summary}</small>}<small className="event-author"><span className="author-pill">{row.by}</span>{row.revision?' · Updated':''}</small></span>
      <time className="event-time-badge" dateTime={row.at}>{showDate&&localDay(row.at)!==localDay()?stamp(row.at,{day:'numeric',month:'short'})+' · ':''}{clock(row.at)}</time><ChevronRight size={14}/>
    </button></li>;
  })}</ol>;
}

export default function Timeline({p,entries,removed,canEdit,filter,setFilter,day,setDay,openEntry}) {
  const [scope,setScope]=useState('day'),[query,setQuery]=useState(''),[limit,setLimit]=useState(40);
  const rows=entries.filter(row=>{
    const searchable=[kinds[row.type].label,row.detail,row.by,row.bottle?.label,row.side,row.reaction,row.feedBefore&&sleepFeedOptions[row.feedBefore],row.sleepHealth&&sleepHealthOptions[row.sleepHealth]].join(' ').toLowerCase();
    return (scope==='all'||localDay(row.at)===day)&&(filter==='all'||row.type===filter)&&searchable.includes(query.trim().toLowerCase());
  });
  const totalFeedMl=rows.reduce((sum,r)=>sum+(r.type==='feed'&&Number.isFinite(r.value)?r.value:0),0);
  const feedCount=rows.filter(r=>r.type==='feed'||r.type==='breastfeed'||r.type==='solids').length;
  const totalSleepMin=rows.reduce((sum,r)=>sum+(r.type==='sleep'&&Number.isFinite(r.value)?r.value:0),0);
  const nappyCount=rows.filter(r=>r.type==='nappy').length;
  const milestoneCount=rows.filter(r=>r.type==='milestone'||r.type==='note'||r.type==='appointment'||r.type==='vaccine').length;
  const groups=new Map();
  for(const row of rows.slice(0,limit)){
    const date=localDay(row.at);
    if(!groups.has(date))groups.set(date,[]);
    groups.get(date).push(row);
  }
  const quickFilters=[['all','All'],['feed','Bottle'],['breastfeed','Nursing'],['sleep','Sleep'],['nappy','Nappy'],['solids','Solids'],['medication','Medicine'],['symptom','Symptoms'],['milestone','Milestones'],['note','Notes']];
  return <div className="stack timeline-page">
    <section className="timeline-summary" aria-label="Filtered care highlights">
      <div className="timeline-stat stat-mint"><span>Feeds &amp; meals</span><strong>{totalFeedMl>0?`${totalFeedMl} mL`:feedCount}</strong><small>{feedCount} {feedCount===1?'entry':'entries'}</small></div>
      <div className="timeline-stat stat-violet"><span>Rest &amp; sleep</span><strong>{totalSleepMin>0?duration(totalSleepMin):'0m'}</strong><small>{rows.filter(r=>r.type==='sleep').length} sessions</small></div>
      <div className="timeline-stat stat-blue"><span>Nappies</span><strong>{nappyCount}</strong><small>Changes logged</small></div>
      <div className="timeline-stat stat-peach"><span>Moments &amp; visits</span><strong>{milestoneCount}</strong><small>{scope==='all'?'Across lifetime':dateLabel(day)}</small></div>
    </section>
    <div className="timeline-layout">
    <aside className="card timeline-controls" aria-label="Timeline filters">
      <div className="seg">{[['day','By day'],['all','Lifetime']].map(([value,label])=><button key={value} className={scope===value?'sel':''} aria-pressed={scope===value} onClick={()=>{setScope(value);setLimit(40);}}>{label}</button>)}</div>
      {scope==='day'&&<div className="timeline-day">
        <button className="iconbtn" aria-label="Previous day" onClick={()=>{setDay(shiftDay(day,-1));}}><ChevronLeft size={17}/></button>
        <DatePick value={day} onChange={v=>{setDay(v);}}/>
        <button className="iconbtn" aria-label="Next day" disabled={day>=localDay()} onClick={()=>{setDay(shiftDay(day,1));}}><ChevronRight size={17}/></button>
      </div>}
      <label>Filter by type<select value={filter} onChange={e=>{setFilter(e.target.value);setLimit(40);}}><option value="all">All entries</option>{Object.entries(kinds).map(([key,value])=><option key={key} value={key}>{value.label}</option>)}</select></label>
      <label>Search entries<span className="timeline-search"><Search size={16}/><input type="search" value={query} onChange={e=>{setQuery(e.target.value);setLimit(40);}} placeholder="Entry or caregiver"/></span></label>
      {canEdit&&removed.length>0&&<details className="removed-records"><summary><Archive size={15}/> Recently removed · {removed.length}</summary>
        {removed.map(row=><button className="btn" key={row.id} onClick={()=>openEntry(row)}>{kinds[row.type].title} · {dateLabel(row.at)}</button>)}
      </details>}
    </aside>
    <section className="card timeline-body" aria-label="Care timeline">
      <div className="spread"><h2>{scope==='all'?'Lifetime record':day===localDay()?'Today’s care':stamp(day,{weekday:'long',day:'numeric',month:'long'})}</h2><span className="pill">{rows.length} {rows.length===1?'entry':'entries'}</span></div>
      <div className="timeline-chips" role="group" aria-label="Quick category filter">
        {quickFilters.map(([key,label])=><button key={key} type="button" className={'btn chip-filter '+(filter===key?'is-active':'')} aria-pressed={filter===key} onClick={()=>{setFilter(key);setLimit(40);}}>{label}</button>)}
      </div>
      {[...groups].map(([date,list])=><div key={date} className="timeline-group">
        {scope==='all'&&<h3>{dateLabel(date)}</h3>}
        <TimelineRows entries={list} openEntry={openEntry}/>
      </div>)}
      {!rows.length&&<Empty>No entries match these filters.</Empty>}
      {rows.length>limit&&<button className="btn" onClick={()=>setLimit(limit+40)}>Show more entries</button>}
    </section>
  </div></div>;
}
