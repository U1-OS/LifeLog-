import React,{useEffect,useState} from 'react';
import {ArrowRight,ArrowUpRight,MoonStar,Headphones,ChevronLeft,ChevronRight} from 'lucide-react';
import {ActivityRow,AsyncForm,Empty,Tile} from './ui.jsx';
import SleepStudioNav from './SleepStudioNav.jsx';
import {clock,duration,localDay,shiftDay,dateLabel,sleepFeedOptions,sleepHealthOptions,sleepMinutesOnDay,sleepOverlapOnDay,sleepSummaryParts} from './domain.js';
import {averageLoggedSleep,compareSleepWindows,latestCompletedSleep} from './sleepSummary.js';
import {computeSleepFeedSync,sleepGuide} from './sleepSync.js';
import {clockLength} from './labour.js';
import SleepRhythm from './SleepRhythm.jsx';
import SleepMoment,{sleepMomentIso} from './SleepMoment.jsx';
import './sleep-rhythm.css';

const RED_NOSE='https://rednose.org.au/safe-sleep-and-safer-pregnancy/pregnancy-to-birth/six-safe-sleep-recommendations/';
const syncStatus={asleep:'Asleep now',unknown:'Waiting for a recent sleep',before:'Recently awake',within:'Watch for tired signs',past:'Past the usual awake time'};

function settleTime(sync){
  if(sync.status==='asleep')return 'Asleep now';
  if(sync.status==='unknown')return 'No recent sleep logged';
  if(sync.status==='past')return 'Any time now';
  return clock(sync.windowStartMs)+' – '+clock(sync.windowEndMs);
}

export default function SleepTracker({p,state,entries,canEdit,mutate,toast,openEntry,add,go}){
  const timer=state.sleepTimers?.[p.id];
  const [now,setNow]=useState(Date.now());
  const [category,setCategory]=useState('all');
  const [selectedDay,setSelectedDay]=useState(null);
  useEffect(()=>{
    setNow(Date.now());
    const tick=setInterval(()=>setNow(Date.now()),timer?1000:30000);
    return ()=>clearInterval(tick);
  },[timer?.id]);
  const elapsed=timer?Math.max(0,Math.floor((now-Date.parse(timer.at))/1000)):0;
  const naps=entries.filter(e=>e.type==='sleep'&&(category==='all'||e.sleepKind===category));
  const day=localDay();
  const lastSleep=latestCompletedSleep(entries,now);
  const sleepFeedSync=computeSleepFeedSync(p,entries,state,now);
  const windowComparison=compareSleepWindows(entries,day);
  const delta=windowComparison.deltaMinutes;
  const deltaLabel=!windowComparison.previousTotal?'Nothing logged the week before':delta===0?'Same as prior 7 days':`${delta>0?'+':'-'}${duration(Math.abs(delta))} vs prior 7 days`;
  const daily=Array.from({length:7},(_,i)=>{
    const date=shiftDay(day,i-6);
    const minutes=naps.reduce((sum,e)=>sum+sleepMinutesOnDay(e,date),0);
    return {date,minutes};
  });
  const week=daily.map(({date})=>({date,minutes:entries.reduce((sum,entry)=>sum+sleepMinutesOnDay(entry,date),0)}));
  const average=averageLoggedSleep(week,day);
  const guide=sleepGuide(p);
  const max=Math.max(1,...daily.map(d=>d.minutes));
  const selectedIndex=daily.findIndex(row=>row.date===selectedDay);
  const index=selectedIndex===-1?daily.length-1:selectedIndex;
  const selected=daily[index];
  const sessions=naps.map(entry=>({entry,overlap:sleepOverlapOnDay(entry,selected.date)}))
    .filter(({overlap})=>overlap>0);
  const dayTitle=selected.date===day?'Today':dateLabel(selected.date);
  async function endSleep(values){
    const endedAt=sleepMomentIso(values,'woke');
    if(endedAt&&Date.parse(endedAt)<=Date.parse(timer.at))throw Error('That is before this sleep started. Choose a later wake time.');
    const result=await mutate('sleep-end',{profile:p.id,id:timer.id,endedAt,feedBefore:values.feedBefore||undefined,sleepHealth:values.sleepHealth||undefined,detail:values.detail||undefined});
    if(result.entryId)toast('Sleep saved',()=>mutate('entry-hide',{profile:p.id,id:result.entryId,revision:0}));
  }
  const startSleep=values=>mutate('sleep-start',{profile:p.id,startedAt:sleepMomentIso(values,'asleep'),sleepKind:values.sleepKind,feedBefore:values.feedBefore||undefined,sleepHealth:values.sleepHealth||undefined,detail:values.detail||undefined});
  const hour=new Date().getHours();
  return <div className="studio-stack sleep-studio">
    <SleepStudioNav active="tracker" go={go}/>
    <div className={'sleep-console'+(canEdit&&p.kind==='born'?' has-recorder':'')}>
    <section className={'sleep-opening studio-reveal '+(timer?'sleep-running':'')}>
      <div className="sleep-opening-copy"><span className="studio-kicker"><MoonStar size={16}/> Sleep timer</span><h2>{timer?'Sleep in progress':'Time a sleep'}</h2>
        {timer?<>
          <p>Started by {timer.by} at {clock(timer.at)}.</p>
          {(timer.feedBefore&&timer.feedBefore!=='none'||timer.sleepHealth&&timer.sleepHealth!=='none'||timer.detail)&&<small className="sleep-timer-notes">{sleepSummaryParts(timer).join(' · ')}</small>}
        </>:<><p>Start a timer for a nap or night sleep.</p>
          {lastSleep&&<small className="sleep-timer-notes">Time since last logged sleep: {duration(lastSleep.awakeMinutes)} (ended {clock(lastSleep.entry.at)})</small>}</>}
        {timer&&<strong className="timer-readout" aria-label="Elapsed sleep">{clockLength(elapsed)}</strong>}
      </div>
      <div className="sleep-clock" style={{'--sweep':elapsed%60*6+'deg'}} aria-hidden="true"><span><MoonStar size={44} strokeWidth={1.2}/></span><i/><i/><i/></div>
    </section>
      {canEdit&&p.kind==='born'&&<section className="card sleep-recorder" aria-labelledby="sleep-recorder-title">
        <h2 id="sleep-recorder-title">Session details</h2>
        <AsyncForm key={timer?timer.id:'start'} button={timer?'End sleep and save':'Start sleep'} save={timer?endSleep:startSleep}
          secondary={timer&&<CancelSleep cancel={()=>mutate('sleep-cancel',{profile:p.id,id:timer.id})}/>}>
          <div className="sleep-form-fields">
            {timer?<SleepMoment name="woke" label="Woke up"/>:<SleepMoment name="asleep" label="Fell asleep"/>}
            {!timer&&<label>Sleep category<select name="sleepKind" defaultValue={hour>=18||hour<6?'night':'nap'}><option value="nap">Daytime nap</option><option value="night">Night sleep</option></select></label>}
            <label>Feed before sleep<select name="feedBefore" defaultValue={timer?.feedBefore||'none'}>{Object.entries(sleepFeedOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
            <label>Vomit / sickness check<select name="sleepHealth" defaultValue={timer?.sleepHealth||'none'}>{Object.entries(sleepHealthOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
            <label>Sleep notes (optional)<input name="detail" maxLength={180} defaultValue={timer?.detail||''} placeholder="Burped well, settled calmly"/></label>
          </div>
        </AsyncForm>
      </section>}
    </div>
    <section className="card stack sleep-patterns">
      <h2>Sleep patterns this week</h2>
      <p className="contextline">A view of saved sessions for {p.name.split(' ')[0]}, using Melbourne calendar days.</p>
      <SleepRhythm entries={entries} daily={week} timer={timer} now={now}/>
      <div className="sleep-pattern-grid">
        <div><small>Recorded sessions</small><strong>{entries.filter(row=>row.type==='sleep'&&daily.some(day=>sleepOverlapOnDay(row,day.date)>0)).length}</strong></div>
        <div><small>Average on logged days</small><strong>{average.minutes===null?'—':duration(average.minutes)}</strong><small className="contextline">{average.days?'From '+average.days+(average.days===1?' full day':' full days'):'Ready after your first full day'}</small></div>
        <div><small>Longest logged day</small><strong>{duration(Math.max(...week.map(row=>row.minutes)))}</strong></div>
        <div><small>This 7 days vs prior 7 days</small><strong>{duration(windowComparison.currentTotal)}{windowComparison.previousTotal>0&&' vs '+duration(windowComparison.previousTotal)}</strong><small className="contextline">{deltaLabel}</small></div>
        <div><small>Daytime / Night split</small><strong>{duration(windowComparison.napTotal)} naps · {duration(windowComparison.nightTotal)} night</strong></div>
      </div>
      {guide&&<p className="contextline sleep-guide-line">{guide.label}: usually {guide.sleepHours}. <a href={guide.sleepSource} target="_blank" rel="noreferrer">Raising Children Network</a></p>}
      <p className="contextline">Recorded sleep varies with what caregivers enter. Discuss concerns and your child’s cues with a health professional.</p>
    </section>
    {sleepFeedSync&&<section className="card stack" aria-labelledby="sleep-sync-title">
      <div className="spread">
        <h2 id="sleep-sync-title">Next sleep</h2>
        <span className="pill">{syncStatus[sleepFeedSync.status]}</span>
      </div>
      <div className="sleep-pattern-grid">
        <div><small>Tired signs often show</small><strong>{settleTime(sleepFeedSync)}</strong><small className="contextline">{sleepFeedSync.guide.label}: after about {duration(sleepFeedSync.guide.minAwakeMin)} to {duration(sleepFeedSync.guide.maxAwakeMin)} awake</small></div>
        <div><small>Awake for</small><strong>{sleepFeedSync.status==='asleep'||sleepFeedSync.status==='unknown'?'—':duration(sleepFeedSync.awakeMinutes)}</strong><small className="contextline">{sleepFeedSync.status==='unknown'?sleepFeedSync.lastSleep?'Last logged sleep ended '+clock(sleepFeedSync.lastSleep.at)+'. One may be missing.':'Log a sleep to see this':sleepFeedSync.lastSleep?'Last woke '+clock(sleepFeedSync.lastSleep.at):'Based on the timer'}</small></div>
        <div><small>Since last feed</small><strong>{sleepFeedSync.lastFeed?duration(sleepFeedSync.feedMinutes):'—'}</strong><small className="contextline">{sleepFeedSync.lastFeed?'Fed at '+clock(sleepFeedSync.lastFeed.at):'No feed logged yet'}</small></div>
      </div>
      <p className="contextline">Some babies are happy awake for longer. Follow your baby’s tired and hunger signs over the clock. <a href={sleepFeedSync.source} target="_blank" rel="noreferrer">Tired signs · Raising Children Network</a></p>
      <div className="wrap">
        <button type="button" className="btn" onClick={()=>go('Feeding lab')}>Open Feeding lab</button>
        <button type="button" className="btn" onClick={()=>go('Care planner')}>Open care planner</button>
      </div>
    </section>}
    <div className="sleep-reading-grid">
    <section className="card stack sleep-history">
      <div className="spread"><h2>Seven days of logged sleep</h2>{canEdit&&<button className="btn" onClick={()=>add('sleep')}>Log a sleep</button>}</div>
      <div className="seg">{[['all','All sleep'],['nap','Naps'],['night','Night']].map(([value,label])=><button key={value} aria-pressed={category===value} className={category===value?'sel':''} onClick={()=>setCategory(value)}>{label}</button>)}</div>
      <div className="sleep-selection" aria-live="polite"><strong>{duration(selected.minutes)}</strong><span>{dateLabel(selected.date)} · logged sleep</span></div>
      <div className="sleep-bars sleep-interactive-bars" role="group" aria-label="Sleep totals by date">{daily.map(({date,minutes})=>
        <button key={date} aria-pressed={date===selected.date} onClick={()=>setSelectedDay(date)}>
          <b>{duration(minutes)}</b>{' '}<span aria-hidden="true" style={{height:Math.max(3,86*minutes/max)}}/><small>{dateLabel(date).split(' ').slice(0,2).join(' ')}</small>
        </button>)}</div>
      <p className="contextline">Totals split overnight sessions at Melbourne midnight. Older uncategorised sessions appear in All sleep.</p>
    </section>
    <section className="card stack sleep-recent">
      <div className="spread">
        <div><h2>Day breakdown</h2>
          <p className="contextline">{dayTitle} · {sessions.length} {sessions.length===1?'session':'sessions'}</p></div>
        <div className="wrap sleep-day-arrows">
          <button type="button" className="iconbtn" aria-label="Previous sleep day" disabled={index===0} onClick={()=>setSelectedDay(daily[index-1].date)}><ChevronLeft size={20}/></button>
          <button type="button" className="iconbtn" aria-label="Next sleep day" disabled={index===daily.length-1} onClick={()=>setSelectedDay(daily[index+1].date)}><ChevronRight size={20}/></button>
        </div>
      </div>
      {sessions.map(({entry,overlap})=><div className="sleep-session-detail" key={entry.id}>
        <ActivityRow entry={entry} open={openEntry} showDate/>
        <span className="pill">{overlap<60000?'Under 1m':duration(Math.round(overlap/60000))} on this day</span>
      </div>)}
      {!sessions.length&&<Empty>No sleep sessions logged for this day and filter.</Empty>}
    </section>
    </div>
    {guide?.minAwakeMin&&<section className="card stack">
      <h2>Safe sleep, every sleep</h2>
      <ul className="safe-sleep-list"><li>Place baby on their back</li><li>Keep head and face uncovered</li><li>Keep baby smoke-free</li><li>Use a safe sleep space, night and day</li><li>Sleep baby in their own space in your room for at least the first 6 months</li><li>Breastfeed if you can</li></ul>
      <a className="link" href={RED_NOSE} target="_blank" rel="noreferrer">Red Nose Australia · Safe sleep <ArrowUpRight size={14}/></a>
    </section>}
    <button className="sleep-sounds-link" onClick={()=>go('Sleep sounds')}><Tile icon={Headphones} colour="blue"/><span><strong>Sleep sounds</strong><small>White noise, rain and a lullaby</small></span><ArrowRight size={18}/></button>
  </div>;
}

function CancelSleep({cancel}){
  const [asking,setAsking]=useState(false);
  const [error,setError]=useState('');
  if(!asking)return <button type="button" className="link" onClick={()=>setAsking(true)}>Started by mistake?</button>;
  return <div className="wrap">
    <button type="button" className="btn" onClick={()=>cancel().catch(problem=>setError(problem.message))}>Discard this timer</button>
    <button type="button" className="link" onClick={()=>setAsking(false)}>Keep timing</button>
    {error&&<p role="alert" className="error">{error}</p>}
  </div>;
}
