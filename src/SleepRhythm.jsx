import React from 'react';
import {clock,duration,stamp} from './domain.js';
import {sleepBlocks} from './sleepSummary.js';

const names={night:'Night sleep',nap:'Nap',other:'Uncategorised'};
const hours=[[0,'12 am'],[.25,'6 am'],[.5,'12 pm'],[.75,'6 pm'],[1,'12 am']];

function describe(block){
  return names[block.kind]+' '+clock(block.startMs)+' to '+(block.live?'now':clock(block.endMs));
}

export default function SleepRhythm({entries,daily,timer,now}){
  return <figure className="sleep-rhythm">
    <figcaption className="spread"><strong>When sleep happens</strong>
      <span className="sleep-rhythm-key" aria-hidden="true">{Object.entries(names).map(([kind,label])=><span key={kind}><i data-kind={kind}/>{label}</span>)}</span>
    </figcaption>
    <ul>{daily.map(({date,minutes})=>{
      const blocks=sleepBlocks(entries,date,timer,now);
      return <li key={date}>
        <span className="sleep-rhythm-day">{stamp(date+'T00:00:00Z',{weekday:'short',day:'numeric'})}</span>
        <span className="sleep-rhythm-track" aria-hidden="true">{blocks.map(block=>
          <i key={block.id} data-kind={block.kind} data-live={block.live||undefined} title={describe(block)}
            style={{left:block.from*100+'%',width:block.size*100+'%'}}/>)}</span>
        <span className="sr-only">{blocks.length?blocks.map(describe).join(', '):'No sleep logged'}</span>
        <span className="sleep-rhythm-total">{minutes?duration(minutes):'—'}</span>
      </li>;
    })}</ul>
    <div className="sleep-rhythm-hours" aria-hidden="true"><span>{hours.map(([at,label])=><small key={at} style={{left:at*100+'%'}}>{label}</small>)}</span></div>
  </figure>;
}
