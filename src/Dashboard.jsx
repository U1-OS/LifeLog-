import CareWeek from './CareWeek.jsx';
import CareHandoff from './CareHandoff.jsx';
import CareNow from './CareNow.jsx';
import React,{useState} from 'react';
import {ArrowRight,ChevronRight,Plus} from 'lucide-react';
import {CareHeroArt,GrowthRings} from './Identity.jsx';
import {Tile,DatePick,Empty} from './ui.jsx';
import {kinds,profileInfo,localDay,dateLabel,clock,duration,stamp,sleepMinutesOnDay} from './domain.js';
import {TimelineRows} from './Timeline.jsx';
import {loadLocalePrefs} from './regionConfig.js';
import {WidgetDrawer} from './LiveWidgets.jsx';

function Hero({p,entries,go,tick}) {
  const info=profileInfo(p);
  const prenatal=p.kind==='pregnancy';
  const weight=entries.find(e=>e.type==='weight')?.value;
  const height=entries.find(e=>e.type==='height')?.value;
  const hour=new Date(tick).getHours();
  const greeting=hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
  return <section className={'hero care-hero'+(prenatal?' care-hero-pregnancy':'')}>
    {!prenatal&&<div className="hero-media-frame" aria-hidden="true"><CareHeroArt/></div>}
    <GrowthRings/>
    <div className="care-hero-copy">
      <p className="hero-greeting">{greeting}</p>
      <span className="care-stage"><span/>{info.stage}</span>
      <h2>{p.name}</h2>
      <div className="herostats"><span className="hero-chip">{info.age}</span>{prenatal
        ?<><i/><span className="hero-chip">Due {dateLabel(p.date)}</span></>
        :<>{weight&&<><i/><span className="hero-chip">{weight} kg</span></>}{height&&<><i/><span className="hero-chip">{height} cm</span></>}</>}
      </div>
      <button className="hero-profile" onClick={()=>go(prenatal?'Pregnancy studio':'Growth & profile')}>{prenatal?'Open pregnancy studio':'View growth profile'} <ArrowRight size={16}/></button>
    </div>
  </section>;
}

function Stats({entries,allEntries,day,open}) {
  const types=[['feed','Bottle feeds','mL'],['sleep','Sleep',''],['nappy','Nappies','changes']];
  const nursing=entries.filter(e=>e.type==='breastfeed'||e.type==='pump');
  return <div className="care-metrics">{types.map(([type,label,unit])=>{
    const rows=type==='sleep'?allEntries.filter(row=>sleepMinutesOnDay(row,day)>0):entries.filter(e=>e.type===type);
    const sum=type==='sleep'
      ? rows.reduce((total,row)=>total+sleepMinutesOnDay(row,day),0)
      : rows.reduce((total,row)=>total+(row.value||0),0);
    const values=Array(8).fill(0);
    for(const row of rows)values[Math.floor(Number(stamp(row.at,{hour:'2-digit',hourCycle:'h23'}))/3)]+=row.value||1;
    const max=Math.max(1,...values);
    const value=type==='feed'?Number(sum.toFixed(2)):type==='sleep'?duration(sum):rows.length;
    const wetCount=type==='nappy'?rows.filter(r=>/\bwet\b/i.test(r.detail||'')).length:0;
    const dirtyCount=type==='nappy'?rows.filter(r=>/\bdirty|soiled|poo\b/i.test(r.detail||'')).length:0;
    const mixedCount=type==='nappy'?rows.filter(r=>/\bmixed|both\b/i.test(r.detail||'')).length:0;
    const nappyParts=[wetCount&&`${wetCount} wet`,dirtyCount&&`${dirtyCount} dirty`,mixedCount&&`${mixedCount} mixed`].filter(Boolean);
    const sub=type==='nappy'
      ?(nappyParts.length?nappyParts.join(' · '):(rows.length?`${rows.length} logged`:'No changes yet'))
      :type==='feed'
      ?rows.length+' feeds'+(nursing.length?' · '+nursing.length+' nursing/pump':'')
      :rows.length+' sessions';
    return <button className={'metric metric-'+type} key={type} onClick={()=>open(type,day)}>
      <div className="metricHead"><Tile type={type}/><b>{label}</b></div>
      <div className="metricValue">{value} <small>{unit}</small></div>
      <small>{sub}</small>
      <span className="care-spark" aria-hidden="true">{values.map((v,i)=><i key={i} style={{height:Math.round(3+20*v/max)}}/>)}</span>
    </button>;
  })}</div>;
}

const bubbleTypes=['feed','breastfeed','pump','solids','sleep','nappy','medication','symptom','milestone','note'];
function CareRhythmStrip({p,entries,day,tick,openEntry,add,canEdit}){
  const [selectedId,setSelectedId]=useState(null);
  const toHourFrac=iso=>{
    const hh=Number(stamp(iso,{hour:'2-digit',hourCycle:'h23'}));
    const mm=Number(stamp(iso,{minute:'2-digit'}));
    return Math.min(23.85,Math.max(0.15,hh+mm/60));
  };
  const plotted=entries.filter(row=>bubbleTypes.includes(row.type));
  const isToday=day===localDay(tick);
  const nowPct=isToday?(toHourFrac(new Date(tick).toISOString())/24)*100:null;
  const active=plotted.find(r=>r.id===selectedId)||plotted[0];
  return <section className="card rhythm-strip" aria-label="Daily care rhythm">
    <div className="spread">
      <div className="rhythm-head">
        {isToday&&<span className="live-pill"><i className="live-dot" aria-hidden="true"/>Live</span>}
        <h2>24-hour care rhythm</h2>
      </div>
      <span className="contextline">{plotted.length} {plotted.length===1?'moment':'moments'} plotted</span>
    </div>
    <div className="rhythm-track" aria-hidden="true">
      <div className="rhythm-axis"><span>12am</span><span>6am</span><span>12pm</span><span>6pm</span><span>12am</span></div>
      <div className="rhythm-lane">
        {nowPct!==null&&<span className="rhythm-now" style={{left:nowPct+'%'}}><b>Now</b></span>}
        {plotted.map((row,idx)=>{
          const leftPct=(toHourFrac(row.at)/24)*100;
          return <span key={row.id}
            className={'rhythm-bubble tile-'+row.type+(active?.id===row.id?' is-active':'')}
            style={{left:Math.min(95,Math.max(4,leftPct))+'%',animationDelay:(idx*35)+'ms'}}>
            <Tile type={row.type} size={13}/>
          </span>;
        })}
      </div>
    </div>
    {plotted.length>0&&<div className="rhythm-chips" role="group" aria-label="Logged care bubbles across the day">
      {plotted.slice(0,8).map(row=><button key={row.id} type="button"
        className={'rhythm-chip'+(active?.id===row.id?' is-active':'')}
        aria-label={kinds[row.type].title+' at '+clock(row.at)}
        onMouseEnter={()=>setSelectedId(row.id)}
        onFocus={()=>setSelectedId(row.id)}
        onClick={()=>openEntry(row)}>
        <Tile type={row.type} size={13}/><span>{clock(row.at)}</span>
      </button>)}
    </div>}
    {active?<button type="button" className="rhythm-inspector" onClick={()=>openEntry(active)}>
      <Tile type={active.type} size={16}/>
      <span><strong>{kinds[active.type].title}</strong> · {clock(active.at)}{active.value!=null?' · '+(active.type==='sleep'||active.type==='breastfeed'?duration(active.value):active.value+' '+kinds[active.type].unit):''}{active.detail?' · '+active.detail:''}</span>
      <ChevronRight size={15}/>
    </button>:canEdit&&<button type="button" className="rhythm-inspector" onClick={()=>add(p.kind==='pregnancy'?'note':'feed')}>
      <span>No care moments logged for this day yet. Tap to record the first one.</span>
      <Plus size={15}/>
    </button>}
  </section>;
}

function ParentBabyCheckin({p,canEdit,setModal,go}){
  const first=p.name.split(' ')[0];
  const chips=p.kind==='pregnancy'
    ?[['Resting well','note','Feeling settled and resting today.'],['Mild nausea or fatigue','symptom','Mild tiredness or nausea noted today.'],['Questions for midwife','note','Question to bring to next antenatal visit: ']]
    :[['Baby settled & calm','note',first+' looks settled, comfortable and calm.'],['Cluster feeding rhythm','note',first+' is having close, frequent comfort feeds.'],['Fussy or settling help','symptom',first+' needed extra settling and comfort today.']];
  return <section className="card checkin-card">
    <div className="spread"><h2>Baby &amp; parent pulse</h2></div>
    <p className="contextline">Capture a quick observation for your shared record, or take a calm breath reset anytime.</p>
    <div className="checkin-bubbles">
      {canEdit&&chips.map(([label,type,prefill])=><button key={label} type="button" className="bubble-chip"
        onClick={()=>setModal({kind:'entry',type,detail:prefill})}>{label}</button>)}
      <button type="button" className="bubble-chip is-calm" onClick={()=>go('LifeLog assistant')}>Take a calming breath</button>
    </div>
  </section>;
}

export function PlannerRows({rows,onOpen}) {
  const types={Feeding:'feed',Sleep:'sleep',Medication:'medication',Vaccination:'vaccine',Appointment:'appointment',Task:'milestone'};
  return rows.length?rows.map(r=><button key={r.id} className="plannerrow" onClick={()=>onOpen(r)}>
    <Tile type={types[r.category]||'note'}/><span><strong>{r.title}</strong><small>{localDay(r.due)===localDay()?'Today':dateLabel(r.due)} · {clock(r.due)}</small></span><ChevronRight size={14}/>
  </button>):<Empty>No upcoming reminders.</Empty>;
}

export default function Dashboard({p,entries,reminders,go,day,setDay,openEntry,filterLog,openRem,add,canEdit,state,setModal,tick,refresh,toast,mutate}) {
  const [locale,setLocale]=useState(()=>loadLocalePrefs());
  const today=entries.filter(e=>localDay(e.at)===day);
  const lastBottle=entries.find(e=>e.type==='feed');
  const prenatal=p.kind==='pregnancy';
  const repeat=()=>lastBottle?setModal({kind:'entry',type:'feed',repeat:true,value:lastBottle.value,
    product:lastBottle.bottle?.label||lastBottle.formula?.label,scoops:lastBottle.bottle?.scoops,
    formula:lastBottle.formula,detail:lastBottle.detail}):add('feed');
  return <>
  {!prenatal&&<CareNow key={p.id} {...{p,entries,reminders,state,tick,canEdit,mutate,toast,add,repeat,setModal,openEntry,openRem,go}} lang={locale.lang}/>}
  <div className={prenatal?'today-lead today-lead-single':'today-lead'}>
    <Hero p={p} entries={entries} go={go} tick={tick}/>
    {!prenatal&&<section className="card today-snapshot" aria-labelledby="today-snapshot-title">
      <div className="sectionhead"><h2 id="today-snapshot-title">Day at a glance</h2><DatePick value={day} onChange={setDay}/></div>
      <CareWeek {...{day,setDay,tick,entries}}/>
      {day!==localDay(tick)&&<button className="link" onClick={()=>setDay(localDay(tick))}>Return to today</button>}
      <Stats entries={today} allEntries={entries} day={day} open={filterLog}/>
    </section>}
  </div>
  <div className="today-layout">
    <div className="today-main">
    {canEdit&&prenatal&&<div className="today-quick" role="group" aria-label="Quick care actions">
      <button onClick={()=>add('note')}><Tile type="note"/><span className="qk-copy"><strong>Add a note</strong><small className="qk-hint" aria-hidden="true">Questions &amp; feelings</small></span></button>
      <button onClick={()=>go('Pregnancy studio')}><Tile type="kick"/><span className="qk-copy"><strong>Check movements</strong><small className="qk-hint" aria-hidden="true">Usual pattern &amp; 3D view</small></span></button>
    </div>}
    {!prenatal&&<CareRhythmStrip p={p} entries={today} day={day} tick={tick} openEntry={openEntry} add={add} canEdit={canEdit}/>}
    <section className="card today-activity">
      <div className="spread"><h2>{day===localDay(tick)?'Recent activity':dateLabel(day)}</h2><button className="link" onClick={()=>go('Daily log')}>Open timeline <ArrowRight size={14}/></button></div>
      <TimelineRows entries={today.slice(0,4)} openEntry={openEntry}/>
      {!today.length&&<Empty>No entries for this day.</Empty>}
      {canEdit&&<button className="btn today-add" onClick={()=>setModal({kind:'logpicker'})}><Plus size={16}/> Add a care entry</button>}
    </section>
    </div>
    <div className="today-followup">
    {!prenatal&&<WidgetDrawer {...{p,entries,reminders,state,add,repeat,go,canEdit,locale,setLocale}}/>}
    {!prenatal&&<CareHandoff key={p.id} {...{p,state,entries,reminders,openEntry,openRem,go,tick,refresh,toast,mutate,canEdit}}/>}
    {prenatal&&<section className="card"><h2>Care planner</h2><PlannerRows rows={reminders.filter(r=>!r.done).slice(0,3)} onOpen={openRem}/></section>}
    <ParentBabyCheckin p={p} canEdit={canEdit} setModal={setModal} go={go}/>
    </div>
  </div></>;
}
