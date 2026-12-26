import React from 'react';
import {ArrowUpRight,Plus} from 'lucide-react';
import {dateLabel} from './domain.js';
import {NIP_REVIEWED,NIP_SOURCE,immunisationPoints} from './immunisationSchedule.js';

export default function ImmunisationGuide({p,canEdit,setModal}){
  const points=immunisationPoints(p.date);
  const next=points.find(point=>point.status==='next');
  return <section className="card stack nip-guide" aria-label="Free vaccines by age">
    <div className="spread"><div><h2>Free vaccines by age</h2>
      <p className="contextline">{next?`Next for ${p.name.split(' ')[0]}’s age: ${next.label}, ${next.from?`from ${dateLabel(next.from)}, due by ${dateLabel(next.date)}`:`around ${dateLabel(next.date)}`}.`:'The routine early childhood ages on the national schedule have passed.'}</p></div>
      {canEdit&&next&&<button type="button" className="btn" onClick={()=>setModal({kind:'reminder',category:'Vaccination',title:`Book ${next.label} vaccines`,due:(next.from||next.date)+'T09:00'})}><Plus size={15}/>Remind me to book</button>}
    </div>
    <ol>{points.map(point=><li key={point.id} data-status={point.status} aria-current={point.status==='next'?'step':undefined}>
      <strong>{point.label}</strong><small>{dateLabel(point.date)}</small>
      <span>{point.covers}.{point.note&&' '+point.note}</span>
    </li>)}</ol>
    <p className="contextline">Dates are worked out from the birth date only. They do not show which vaccines were given. Your GP, nurse or the Australian Immunisation Register can confirm that. Aboriginal and Torres Strait Islander children and children with some medical conditions can have extra free vaccines.</p>
    <a className="link" href={NIP_SOURCE} target="_blank" rel="noreferrer">National Immunisation Program schedule, checked {NIP_REVIEWED} <ArrowUpRight size={14}/></a>
  </section>;
}
