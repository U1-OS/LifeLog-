import React,{useId,useState} from 'react';
import {Plus} from 'lucide-react';
import {dateLabel,dayDiff,duration,kinds,localDay,profileInfo,shiftDay} from './domain.js';
import {computeParentStats} from './careStats.js';
import {whoReferenceForMeasurement} from './whoGrowth.js';
import {Empty} from './ui.jsx';
import './visit-growth.css';

function percentileLabel(value){
  if(value<=1)return '1st or lower';
  if(value>=99)return '99th or higher';
  const suffix=value%100>=11&&value%100<=13?'th':({1:'st',2:'nd',3:'rd'})[value%10]||'th';
  return 'about the '+value+suffix;
}

export default function GrowthMeasurements({p,entries,canEdit,add,mutate,toast}){
  const [metric,setMetric]=useState('weight');
  const [windowDays,setWindowDays]=useState('all');
  const [selected,setSelected]=useState(null);
  const [editName,setEditName]=useState(p.name);
  const [editDate,setEditDate]=useState(p.date);
  const [savingProfile,setSavingProfile]=useState(false);
  const [whoSex,setWhoSex]=useState('');
  const [gestWeeks,setGestWeeks]=useState(40);
  const fillId=useId();
  const cutoff=windowDays==='all'?null:shiftDay(localDay(),1-Number(windowDays));
  const rows=entries.filter(entry=>!entry.archived&&entry.type===metric&&(!cutoff||localDay(entry.at)>=cutoff))
    .toSorted((a,b)=>a.at.localeCompare(b.at));
  const current=rows.find(row=>row.id===selected)||rows.at(-1);
  const unit=kinds[metric].unit;
  const number=new Intl.NumberFormat('en-AU',{maximumFractionDigits:6});
  const axisNumber=new Intl.NumberFormat('en-AU',{maximumFractionDigits:metric==='weight'?2:1});
  const name=metric==='weight'?'Weight':'Height / length';
  const low=rows.reduce((min,row)=>Math.min(min,row.value),Infinity);
  const high=rows.reduce((max,row)=>Math.max(max,row.value),-Infinity);
  const padding=Math.max((high-low)*.15,metric==='weight'?.05:.5);
  const bottom=Math.max(0,low-padding),top=high+padding;
  const start=Date.parse(rows[0]?.at);
  const span=Date.parse(rows.at(-1)?.at)-start;
  const points=rows.map(row=>({row,x:span?62+510*(Date.parse(row.at)-start)/span:317,
    y:156-125*(row.value-bottom)/(top-bottom)}));
  const line=points.map(({x,y})=>x+','+y).join(' ');
  const difference=rows.length>1?rows.at(-1).value-rows[0].value:null;
  const age=row=>p.kind==='born'&&localDay(row.at)>=p.date?profileInfo(p,localDay(row.at)).age:null;
  const currentWho=current&&p.kind==='born'
    ? whoReferenceForMeasurement({
        metric,
        value:current.value,
        chronologicalDays:Math.max(0,dayDiff(localDay(current.at),p.date)),
        sex:whoSex,
        gestationalWeeks:gestWeeks,
      })
    : null;

  const stats=computeParentStats(entries);

  async function saveProfileEdit(e){
    e.preventDefault();
    if(!mutate)return;
    setSavingProfile(true);
    try{
      await mutate('profile-update',{profile:p.id,name:editName.trim(),date:editDate});
      toast?.('Child profile updated');
    }catch(err){
      toast?.(err.message||'Could not update profile');
    }finally{
      setSavingProfile(false);
    }
  }

  return <>
  <section className="card stack growth-panel">
    <div className="spread"><h2>Growth chart</h2>
      {canEdit&&<button type="button" className="btn" onClick={()=>add(metric)}><Plus size={15}/>Add measurement</button>}
      <div className="seg" role="group" aria-label="Growth measurement">
        {['weight','height'].map(key=><button type="button" key={key} className={key===metric?'sel':''}
          aria-pressed={key===metric} onClick={()=>{setMetric(key);setSelected(null);}}>{kinds[key].label}</button>)}
      </div>
    </div>
    <label>Growth chart period<select value={windowDays} onChange={event=>{setWindowDays(event.target.value);setSelected(null);}}>
      <option value="all">All measurements</option><option value="90">Last 90 days</option><option value="30">Last 30 days</option>
    </select></label>
    {current?<><div className="growth-reading">
      <div className="bigvalue">{number.format(current.value)} <small>{unit}</small></div>
      <p className="contextline">{dateLabel(current.at)}{age(current)&&' · '+age(current)} · Recorded by {current.by}</p>
      {currentWho&&<p className="contextline" role="status">WHO reference: {percentileLabel(currentWho.percentile)} percentile{currentWho.isCorrected ? ' for corrected age' : ''}. The middle value at this age is {currentWho.median} {unit}. One measurement can’t show how a child is growing, so talk it through with your clinician.</p>}
    </div>
    {p.kind==='born'&&<div className="formgrid">
      <label>WHO reference chart basis<select value={whoSex} onChange={e=>setWhoSex(e.target.value)}><option value="">Choose to compare…</option><option value="female">Girls, 0–24 months</option><option value="male">Boys, 0–24 months</option></select></label>
      <label>Gestational weeks at birth (corrected age if &lt; 37)<input type="number" min="22" max="42" step="1" value={gestWeeks} onChange={e=>setGestWeeks(Math.min(42,Math.max(22,Number(e.target.value)||40)))}/></label>
    </div>}
    <figure className="growth-figure">
      <figcaption className="growth-change contextline">Caregiver-recorded {name.toLowerCase()}
        {difference!==null&&<strong>{difference>0?'+':''}{number.format(difference)} {unit} across selected records</strong>}
      </figcaption>
      <svg className="growthchart" viewBox="0 0 600 176" role="img" aria-label={name+' measurement history'}>
        <defs><linearGradient id={fillId} x2="0%" y2="100%"><stop offset="0%" stopColor="currentColor" stopOpacity=".22"/><stop offset="100%" stopColor="currentColor" stopOpacity=".02"/></linearGradient></defs>
        {[0,1,2,3].map(index=><g key={index}><line x1="62" y1={31+index*125/3} x2="572" y2={31+index*125/3}/><text x="5" y={35+index*125/3}>{axisNumber.format(top-(top-bottom)*index/3)}</text></g>)}
        <polygon points={points[0].x+',156 '+line+' '+points.at(-1).x+',156'} fill={'url(#'+fillId+')'}/>
        <polyline points={line} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"/>
        {points.map(({x,y,row})=><circle key={row.id} cx={x} cy={y} fill="currentColor" r={row.id===current.id?7:5} aria-hidden="true" onClick={()=>setSelected(row.id)}><title>{dateLabel(row.at)} · {number.format(row.value)} {unit}</title></circle>)}
      </svg>
      <div className="spread contextline"><span>{dateLabel(rows[0].at)}</span>{rows.length>1&&<span>{dateLabel(rows.at(-1).at)}</span>}</div>
    </figure>
    <label>Inspect measurement<select value={current.id} onChange={event=>setSelected(event.target.value)}>
      {rows.map(row=><option key={row.id} value={row.id}>{dateLabel(row.at)} · {number.format(row.value)} {unit}</option>)}
    </select></label>
    <details className="growth-records"><summary>View measurement table</summary>
      <table className="growth-data-table"><thead><tr><th scope="col">Date / age</th><th scope="col">Recorded value</th><th scope="col">Recorded by</th></tr></thead><tbody>
        {rows.map(row=><tr key={row.id}><td>{dateLabel(row.at)}{age(row)&&' · '+age(row)}</td><td>{number.format(row.value)} {unit}</td><td>{row.by}</td></tr>)}
      </tbody></table>
    </details></>:<Empty>No measurements in this period.</Empty>}
    <p className="contextline">The chart shows recorded values. <a href="https://www.who.int/tools/child-growth-standards" target="_blank" rel="noreferrer">WHO growth references</a> are available for discussion with your clinician.</p>
    
  </section>
  <section className="card stack" aria-label="Daily and weekly parent statistics">
    <div className="spread">
      <h2>Daily &amp; weekly parent statistics</h2>
      <small className="contextline">Descriptive 7-day &amp; 14-day care totals</small>
    </div>
    <div className="live-widgets-grid">
      <div className="lw-tile lw-mint">
        <span className="lw-top">Average bottle day</span>
        <strong>{stats.avgMlPerDay} mL / day</strong>
        <small>{stats.averagedDays?`Over ${stats.averagedDays} ${stats.averagedDays===1?'day':'days'} with bottles logged`:'No bottles logged in 7 days'}</small>
      </div>
      <div className="lw-tile lw-peach">
        <span className="lw-top">Lowest-intake day</span>
        <strong>{stats.lowestFeedDay?`${stats.lowestFeedDay.feedMl} mL`:'No feeds logged'}</strong>
        <small>{stats.lowestFeedDay?dateLabel(stats.lowestFeedDay.day+'T12:00:00'):'Log bottles to compare days'}</small>
      </div>
      <div className="lw-tile lw-blue">
        <span className="lw-top">Highest-intake day</span>
        <strong>{stats.highestFeedDay?`${stats.highestFeedDay.feedMl} mL`:'No feeds logged'}</strong>
        <small>{stats.highestFeedDay?dateLabel(stats.highestFeedDay.day+'T12:00:00'):'—'}</small>
      </div>
      <div className="lw-tile lw-violet">
        <span className="lw-top">7-day sleep &amp; nappies</span>
        <strong>{duration(stats.totalSleep7)} · {stats.totalNappies7} nappies</strong>
        <small>Prior 7d sleep: {duration(stats.prevSleep7)}</small>
      </div>
    </div>
    <details className="growth-records">
      <summary>View 7-day daily breakdown</summary>
      <table className="growth-data-table">
        <thead><tr><th scope="col">Day</th><th scope="col">Intake</th><th scope="col">Feeds</th><th scope="col">Sleep</th><th scope="col">Nappies</th></tr></thead>
        <tbody>
          {stats.days7.map(d=><tr key={d.day}><td>{dateLabel(d.day+'T12:00:00')}</td><td>{Math.round(d.feedMl)} mL</td><td>{d.feedCount}</td><td>{duration(d.sleepMin)}</td><td>{d.nappies}</td></tr>)}
        </tbody>
      </table>
    </details>
  </section>
  {canEdit&&mutate&&<section className="card stack" aria-label="Edit child profile and weights">
    <div className="spread">
      <h2>Child profile</h2>
      <div className="wrap">
        <button type="button" className="btn" onClick={()=>add('weight')}><Plus size={14}/>Update weight</button>
        <button type="button" className="btn" onClick={()=>add('height')}><Plus size={14}/>Update height</button>
      </div>
    </div>
    <form className="formgrid" onSubmit={saveProfileEdit}>
      <label>Child name<input value={editName} onChange={e=>setEditName(e.target.value)} maxLength={48} required/></label>
      <label>{p.kind==='pregnancy'?'Estimated due date':'Date of birth'}<input type="date" value={editDate} onChange={e=>setEditDate(e.target.value)} required/></label>
      <div style={{display:'flex',alignItems:'flex-end'}}>
        <button type="submit" className="primary" disabled={savingProfile}>{savingProfile?'Saving…':'Save child details'}</button>
      </div>
    </form>
  </section>}
  </>;
}
