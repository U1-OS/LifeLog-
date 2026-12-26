import React,{useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Phone,Timer} from 'lucide-react';
import {Tile} from './ui.jsx';
import {clock,duration} from './domain.js';
import {clockLength,contractionSession,FULL_TERM_DAYS,LONG_CONTRACTION_SECONDS,spokenLength} from './labour.js';

const SOURCE='https://www.pregnancybirthbaby.org.au/giving-birth-contractions';

function readStart(key){
  try{return Number(sessionStorage.getItem(key))||null;}
  catch{return null;}
}

function writeStart(key,value){
  try{
    if(value)sessionStorage.setItem(key,String(value));
    else sessionStorage.removeItem(key);
  }catch{}
}

export function CareContacts({contacts}){
  if(!contacts.length)return null;
  return <div className="wrap">{contacts.map(contact=>
    <a className="btn" key={contact.id} href={'tel:'+contact.phone.replace(/[^\d+]/g,'')}><Phone size={15}/>Call {contact.name}</a>)}</div>;
}

export default function ContractionTracker({p,entries,days,tick,canEdit,mutate,toast,openEntry,setModal,contacts}){
  const key='lifelog-contraction-'+p.id;
  const [start,setStart]=useState(()=>readStart(key));
  const [now,setNow]=useState(Date.now);
  // Contractions that are still saving, waiting for a connection, or failed to save.
  const [unsaved,setUnsaved]=useState([]);
  const button=useRef(null);

  useEffect(()=>{
    if(!start)return;
    setNow(Date.now());
    const timer=setInterval(()=>setNow(Date.now()),500);
    return ()=>clearInterval(timer);
  },[start]);

  const savedRequests=new Set(entries.map(row=>row.requestId).filter(Boolean));
  const waiting=unsaved.filter(row=>!savedRequests.has(row.requestId));
  const current=Math.max(now,tick);
  const session=contractionSession([...waiting,...entries],current);
  const latest=session.rows[0];
  const minutesAgo=latest?Math.floor((current-latest.startMs)/60000):0;
  const early=days<FULL_TERM_DAYS;
  const active=Boolean(start)||session.rows.length>0;

  function change(value){
    writeStart(key,value);
    setStart(value);
  }

  async function save(row){
    const update=status=>setUnsaved(rows=>[...rows.filter(item=>item.requestId!==row.requestId),{...row,status}]);
    update('saving');
    try{
      const {at,value,requestId}=row;
      const result=await mutate('entry',{profile:p.id,type:'contraction',at,value,detail:'',requestId});
      if(result.queued){update('waiting');return;}
      setUnsaved(rows=>rows.filter(item=>item.requestId!==requestId));
      toast('Contraction saved · '+spokenLength(value),()=>mutate('entry-hide',{profile:p.id,id:result.entryId,revision:0}));
    }catch{
      update('failed');
    }
  }

  function stop(){
    const ended=Date.now();
    const seconds=Math.max(1,Math.round((ended-start)/1000));
    change(null);
    if(seconds>LONG_CONTRACTION_SECONDS){
      setModal({kind:'entry',type:'contraction',value:Math.min(7200,seconds)});
      return;
    }
    const requestId=crypto.randomUUID();
    save({id:requestId,requestId,type:'contraction',at:new Date(ended).toISOString(),value:seconds,detail:''});
  }

  return <section className="card stack contraction-tracker" id="contraction-tracker" aria-labelledby="contraction-title">
    <div className="spread">
      <div className="control-label"><Tile icon={Timer} colour="violet"/><h2 id="contraction-title" tabIndex={-1}>Contraction timer</h2></div>
      {canEdit&&start&&<button type="button" className="link" onClick={()=>{change(null);button.current?.focus();}}>Discard this one</button>}
    </div>
    {early&&active&&<div className="care-alert" role="alert">
      <strong>Before 37 weeks, call your midwife or doctor and go straight to hospital</strong>
      <p>This is the Australian advice for contractions or other signs of labour this early.</p>
      <CareContacts contacts={contacts}/>
    </div>}
    <div className="contraction-live">
      <strong className="bigvalue" role="timer" aria-label="Current contraction">{clockLength(start?(now-start)/1000:0)}</strong>
      <p>{start?'Timing now. Tap when it eases.':latest?'Last one started '+(minutesAgo<1?'less than a minute':duration(minutesAgo))+' ago.':'Tap when a contraction starts, and again when it eases.'}</p>
      {canEdit&&<button ref={button} type="button" className={'primary contraction-button'+(start?' is-running':'')}
        onClick={()=>start?stop():change(Date.now())}>{start?'Contraction ended':'Contraction started'}</button>}
    </div>
    <dl className="contraction-summary">
      <div><dt>Last hour</dt><dd>{session.hourCount}</dd></div>
      <div><dt>Usually lasting</dt><dd>{spokenLength(session.averageSeconds)}</dd></div>
      <div><dt>Start to start</dt><dd>{spokenLength(session.averageInterval)}</dd></div>
    </dl>
    {!early&&session.tenMinuteCount>=2&&<div className="care-alert" role="status">
      <strong>{session.tenMinuteCount} contractions timed in the last 10 minutes</strong>
      <p>If they are painful and regular, Australian advice is to contact your birth unit or midwife at 2 or more in 10 minutes.</p>
      <CareContacts contacts={contacts}/>
    </div>}
    {session.rows.length>0&&<div className="contraction-table-wrap"><table className="contraction-table">
      <caption className="sr-only">Contractions in this session, newest first</caption>
      <thead><tr><th scope="col">Started</th><th scope="col">Lasted</th><th scope="col">Since previous start</th><th scope="col"><span className="sr-only">Details</span></th></tr></thead>
      <tbody>{session.rows.slice(0,12).map(({entry,seconds,startMs,intervalSeconds})=><tr key={entry.id}>
        <td>{clock(startMs)}</td><td>{spokenLength(seconds)}</td><td>{spokenLength(intervalSeconds)}</td>
        <td>{entry.status==='failed'?<button type="button" className="btn" onClick={()=>save(entry)}>Not saved. Try again</button>:
          entry.status?<small>{entry.status==='waiting'?'Waiting to sync':'Saving…'}</small>:
          <button type="button" className="link" aria-label={'Open contraction from '+clock(startMs)} onClick={()=>openEntry(entry)}>Open</button>}</td>
      </tr>)}</tbody>
    </table></div>}
    <details className="care-guidance">
      <summary>When to call</summary>
      <p><strong>Call your birth unit or midwife</strong> if your waters break, contractions become painful and regular (2 or more in 10 minutes), your baby’s movements change, you need more support with pain, you have a planned caesarean and labour starts, or you have any concern.</p>
      <p><strong>Call 000</strong> for heavy vaginal bleeding, a severe headache or blurred vision, or if labour is moving too quickly to reach your birthplace.</p>
      <p>Your own team’s instructions come first, especially if you live a long way from hospital.</p>
      <a className="link" href={SOURCE} target="_blank" rel="noreferrer">Pregnancy, Birth and Baby · Contractions <ArrowUpRight size={14}/></a>
    </details>
    <p className="contextline">The timer records what you tap. It can’t tell whether you are in labour.</p>
  </section>;
}
