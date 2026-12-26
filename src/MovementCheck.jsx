import React,{useState} from 'react';
import {ArrowUpRight,Footprints} from 'lucide-react';
import {Tile} from './ui.jsx';
import {clock,dateLabel} from './domain.js';
import {CareContacts} from './ContractionTracker.jsx';

const SOURCE='https://www.pregnancybirthbaby.org.au/pregnancy/health-conditions-and-complications/baby-movements-during-pregnancy';
const PREFIX='Movement check-in · ';
const options=[
  {id:'usual',label:'Usual for my baby'},
  {id:'less',label:'Fewer or weaker',concern:true},
  {id:'different',label:'Different, or I’m worried',concern:true},
];

export default function MovementCheck({p,entries,days,canEdit,mutate,toast,openEntry,setModal,contacts}){
  const [choice,setChoice]=useState('');
  const [note,setNote]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const selected=options.find(option=>option.id===choice);
  const checks=entries.filter(row=>row.type==='kick'||row.type==='note'&&row.detail?.startsWith(PREFIX)).slice(0,5);

  async function save(event){
    event.preventDefault();
    if(!selected||busy)return;
    setBusy(true);
    setError('');
    try{
      await mutate('entry',{
        profile:p.id,type:'note',value:null,at:new Date().toISOString(),
        detail:PREFIX+selected.label+(note.trim()?' · '+note.trim():''),
        requestId:crypto.randomUUID(),
      });
      toast('Movement check-in saved');
      setNote('');
      // Keep the advice on screen after a concern is saved.
      if(!selected.concern)setChoice('');
    }catch(problem){
      setError(problem.message);
    }finally{
      setBusy(false);
    }
  }

  return <section className="card stack movement-check" id="movement-check" aria-labelledby="movement-title">
    <div className="control-label"><Tile icon={Footprints} colour="rose"/><h2 id="movement-title" tabIndex={-1}>Baby’s movements</h2></div>
    <p>Take a quiet moment each day to notice your baby’s own pattern. There is no set number to reach, and Australian guidance no longer recommends counting kicks.</p>
    {days<24*7&&<p className="contextline">Most people first feel movement between 16 and 24 weeks. If you haven’t felt any by 24 weeks, contact your doctor or midwife.</p>}
    {canEdit&&<form className="stack" onSubmit={save}>
      <fieldset className="movement-options"><legend>How do movements feel today?</legend>
        {options.map(option=><label key={option.id}>
          <input type="radio" name="movement" value={option.id} checked={choice===option.id} onChange={()=>setChoice(option.id)}/>{option.label}
        </label>)}
      </fieldset>
      {selected?.concern&&<div className="care-alert" role="alert">
        <strong>Contact your midwife, birth unit or doctor now</strong>
        <p>Do not wait until tomorrow or your next appointment. If you can’t reach them, go to your nearest hospital birthing or emergency unit. You are not wasting their time.</p>
        <CareContacts contacts={contacts}/>
      </div>}
      {selected&&<label>Anything to remember (optional)<input value={note} maxLength={120} onChange={event=>setNote(event.target.value)} placeholder="Most active after dinner"/></label>}
      {error&&<p role="alert" className="error">{error}</p>}
      <div className="wrap">
        <button type="submit" className="btn" disabled={!selected||busy}>{busy?'Saving…':'Save check-in'}</button>
        <button type="button" className="link" onClick={()=>setModal({kind:'reminder',category:'Task',title:'Notice baby’s movements'})}>Set a reminder</button>
      </div>
    </form>}
    {checks.length>0&&<ul className="movement-history" aria-label="Recent movement records">{checks.map(row=><li key={row.id}>
      <button type="button" className="link" onClick={()=>openEntry(row)}>{row.type==='kick'?row.value+' movements recorded':row.detail.slice(PREFIX.length)}</button>
      <small>{dateLabel(row.at)} · {clock(row.at)}</small>
    </li>)}</ul>}
    <a className="link" href={SOURCE} target="_blank" rel="noreferrer">Pregnancy, Birth and Baby · Movements <ArrowUpRight size={14}/></a>
    <p className="contextline">A saved check-in is a memory aid. It can’t show whether your baby is well.</p>
  </section>;
}
