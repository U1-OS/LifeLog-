import React,{useRef,useState} from 'react';
import {ChevronRight,Pill,TriangleAlert} from 'lucide-react';
import {Tile} from './ui.jsx';
import {agoLabel,lastDirty,lastMedicine,lastOf,lastWet,likelyDouble,nextSide,recentVolumes} from './careNow.js';
import {clock,dateLabel,duration,kinds,localDay,profileInfo} from './domain.js';
import {latestCompletedSleep} from './sleepSummary.js';
import {tr} from './i18n.js';
import './care-now.css';

const EARLIER=[[0,'Now'],[10,'10m ago'],[30,'30m ago'],[60,'1h ago']];
const sideName={left:'Left',right:'Right',both:'Both sides'};
const elapsed=(at,now)=>duration(Math.max(0,Math.floor((now-Date.parse(at))/60000)));
const when=row=>(localDay(row.at)===localDay()?clock(row.at):dateLabel(row.at)+', '+clock(row.at))+(row.by?' · '+row.by:'');

function Card({type,title,value,caption,onOpen,live,children}){
  const body=<><span className="care-now-title">{live&&<i className="live-dot" aria-hidden="true"/>}{title}</span><strong>{value}</strong>{caption&&<small>{caption}</small>}</>;
  return <article className={'care-now-card care-now-'+type+(live?' is-live':'')}>
    <div className="care-now-head"><Tile type={type}/>
      {onOpen?<button type="button" className="care-now-status" onClick={onOpen}>{body}<ChevronRight size={15} aria-hidden="true"/></button>:<div className="care-now-status">{body}</div>}
    </div>
    {children&&<div className="care-now-actions">{children}</div>}
  </article>;
}

export default function CareNow({p,entries,reminders,state,tick,canEdit,mutate,toast,add,repeat,setModal,openEntry,openRem,go,lang}){
  const [earlier,setEarlier]=useState(0);
  const [busy,setBusy]=useState(false);
  const pending=useRef(false);
  const now=Math.max(tick,Date.parse(entries[0]?.at)||0);
  const olderChild=(profileInfo(p).months??0)>=48;
  const feed=lastOf(entries,'feed','breastfeed');
  const bottle=lastOf(entries,'feed');
  const nappy=lastOf(entries,'nappy');
  const wet=lastWet(entries),dirty=lastDirty(entries);
  const sleepTimer=state.sleepTimers?.[p.id];
  const feedTimer=state.feedTimers?.[p.id];
  const lastSleep=latestCompletedSleep(entries,now);
  const next=reminders.find(row=>!row.done);
  const due=next&&Date.parse(next.due)<=tick;
  const medicine=lastMedicine(entries,now);
  const side=nextSide(entries);
  const double=likelyDouble(entries,now);
  const first=p.name.split(' ')[0];

  async function run(task){
    if(pending.current)return;
    pending.current=true;
    setBusy(true);
    try{await task();}
    catch(error){toast(error.message);}
    finally{pending.current=false;setBusy(false);}
  }
  const log=(type,fields,message)=>run(async()=>{
    const result=await mutate('entry',{profile:p.id,type,value:null,detail:'',...fields,at:new Date(Date.now()-earlier*60000).toISOString()});
    const undo=result.entryId?()=>mutate('entry-hide',{profile:p.id,id:result.entryId,revision:0}):null;
    toast(result.queued?'Entry saved as a pending draft.':message+(earlier?' · '+EARLIER.find(([minutes])=>minutes===earlier)[1]:''),undo);
    setEarlier(0);
  });
  const act=(path,body,message)=>run(async()=>{await mutate(path,{profile:p.id,...body});toast(message);});
  const button=(label,onClick,props={})=><button type="button" className="btn" disabled={busy} onClick={onClick} {...props}>{label}</button>;

  return <section className="care-now" aria-labelledby="care-now-title">
    <div className="care-now-bar">
      <h2 id="care-now-title">Right now</h2>
      {canEdit&&!olderChild&&<div className="care-now-when" role="group" aria-label="When the next one-tap entry happened">
        {EARLIER.map(([minutes,label])=><button key={minutes} type="button" aria-pressed={earlier===minutes} onClick={()=>setEarlier(minutes)}>{label}</button>)}
      </div>}
    </div>
    <div className="care-now-grid">
      {olderChild?<Card type="note" title="Daily care" value="Add an entry" caption={entries[0]?'Last entry '+agoLabel(entries[0].at,now).toLowerCase():'Nothing recorded yet'}>
        {canEdit&&['symptom','solids','milestone','note'].map(type=><React.Fragment key={type}>{button(type==='solids'?'Meal':kinds[type].label,()=>add(type))}</React.Fragment>)}
      </Card>:<>
      {feedTimer?<Card type="breastfeed" live title={(feedTimer.kind==='pump'?'Pumping · ':'Nursing · ')+sideName[feedTimer.side]} value={elapsed(feedTimer.at,tick)}
        caption={'Started '+clock(feedTimer.at)+' · '+feedTimer.by} onOpen={()=>go('Feeding lab')}>
        {canEdit&&<>
          {feedTimer.kind==='pump'?button('Enter volume',()=>go('Feeding lab')):button('Finish feed',()=>act('feed-end',{id:feedTimer.id},'Breastfeed saved'),{className:'btn is-suggested'})}
          {feedTimer.side!=='both'&&button('Switch to '+(feedTimer.side==='left'?'right':'left'),()=>act('feed-start',{kind:feedTimer.kind,side:feedTimer.side==='left'?'right':'left'},'Switched sides'))}
        </>}
      </Card>:<Card type="feed" title="Last feed" value={feed?agoLabel(feed.at,now):'None logged'}
        caption={feed&&(feed.type==='feed'?feed.value+' mL bottle':duration(feed.value)+' nursing'+(feed.lastSide||feed.side?' · '+(feed.lastSide?'ended '+feed.lastSide:feed.side):''))+' · '+when(feed)} onOpen={feed&&(()=>openEntry(feed))}>
        {canEdit&&<>
          {recentVolumes(entries).map(volume=><React.Fragment key={volume}>{button(volume+' mL',()=>log('feed',{value:volume},volume+' mL bottle saved'),{'aria-label':'Save a '+volume+' mL bottle'})}</React.Fragment>)}
          {button(bottle?tr('Repeat bottle',lang):'Log bottle',repeat)}
          <span className="care-now-label">Nurse</span>
          {['left','right'].map(value=><React.Fragment key={value}>{button(sideName[value]+(side===value?' · next':''),()=>act('feed-start',{kind:'breastfeed',side:value},'Nursing timer started'),{'aria-label':'Start nursing on the '+value+(side===value?', suggested next side':''),className:'btn'+(side===value?' is-suggested':'')})}</React.Fragment>)}
        </>}
      </Card>}
      <Card type="nappy" title="Last nappy" value={nappy?agoLabel(nappy.at,now):'None logged'} onOpen={nappy&&(()=>openEntry(nappy))}
        caption={[wet&&'Wet '+agoLabel(wet.at,now).toLowerCase(),dirty&&'Dirty '+agoLabel(dirty.at,now).toLowerCase()].filter(Boolean).join(' · ')}>
        {canEdit&&<>
          {['Wet','Dirty','Mixed'].map(kind=><React.Fragment key={kind}>{button(kind,()=>log('nappy',{detail:kind+' nappy'},kind+' nappy saved'),{'aria-label':'Save a '+kind.toLowerCase()+' nappy'})}</React.Fragment>)}
          {button(tr('Log nappy',lang),()=>add('nappy'))}
        </>}
      </Card></>}
      <Card type="sleep" live={Boolean(sleepTimer)} title={sleepTimer?'Asleep':'Awake'} onOpen={()=>go('Sleep tracker')}
        value={sleepTimer?elapsed(sleepTimer.at,tick):lastSleep?duration(lastSleep.awakeMinutes):'No sleep logged'}
        caption={sleepTimer?'Since '+clock(sleepTimer.at)+' · '+sleepTimer.by:lastSleep?'Since '+clock(lastSleep.entry.at)+' · last slept '+duration(lastSleep.entry.value):undefined}>
        {canEdit&&(sleepTimer?button('End sleep',()=>act('sleep-end',{id:sleepTimer.id},'Sleep saved'),{className:'btn is-suggested'}):<>
          {button('Start nap',()=>act('sleep-start',{sleepKind:'nap'},'Nap timer started'))}
          {button('Start night',()=>act('sleep-start',{sleepKind:'night'},'Night sleep timer started'))}
        </>)}
      </Card>
      <Card type="appointment" live={due} title={due?'Due now':'Next reminder'} value={next?.title||'Nothing scheduled'}
        caption={next&&(due?'Was due '+(localDay(next.due)===localDay()?'':dateLabel(next.due)+', ')+clock(next.due):'In '+duration(Math.ceil((Date.parse(next.due)-tick)/60000))+' · '+clock(next.due))}
        onOpen={()=>next?openRem(next):go('Care planner')}>
        {canEdit&&(due?<>
          {button('Done',()=>act('complete',{id:next.id,due:next.due},'Reminder completed'),{'aria-label':'Mark '+next.title+' done'})}
          {button('Snooze 15m',()=>act('snooze',{id:next.id,due:next.due},'Reminder snoozed'))}
        </>:button('Add reminder',()=>setModal({kind:'reminder'})))}
      </Card>
    </div>
    <div className="care-now-notes">
      {medicine&&<div className="care-now-note"><Pill size={16} aria-hidden="true"/>
        <span><strong>Last medicine {agoLabel(medicine.at,now).toLowerCase()}</strong> · {medicine.detail} · {when(medicine)}</span>
        <button type="button" className="link" onClick={()=>openEntry(medicine)}>Open</button>
        {canEdit&&<button type="button" className="link" onClick={()=>setModal({kind:'entry',type:'medication',detail:medicine.detail})}>Record another</button>}
      </div>}
      {double&&<div className="care-now-note is-warning" role="status"><TriangleAlert size={16} aria-hidden="true"/>
        <span><strong>Logged twice?</strong> {double.earlier.by} and {double.latest.by} each recorded a {kinds[double.type].title.toLowerCase()} for {first} {double.minutes<1?'at the same time':'within '+double.minutes+' min'}.</span>
        <button type="button" className="link" onClick={()=>openEntry(double.latest)}>Review</button>
      </div>}
    </div>
  </section>;
}
