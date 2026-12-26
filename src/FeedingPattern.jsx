import React from 'react';
import {feedGaps,feedingPattern} from './feedingPattern.js';
import {clock,duration,kinds,localDay,stamp} from './domain.js';

export default function FeedingPattern({p,entries,openEntry}){
  const days=feedingPattern(entries);
  const gaps=feedGaps(entries);
  const today=localDay();
  if(!days.some(day=>day.feeds.length))return <section className="card stack" aria-label="Seven-day feeding pattern">
    <h2>Seven-day feeding pattern</h2><p className="contextline">Bottles and breastfeeds will appear here by time of day once they are logged.</p>
  </section>;
  return <section className="card stack feed-pattern" aria-label="Seven-day feeding pattern">
    <div className="spread"><div><h2>Seven-day feeding pattern</h2>
      <p className="contextline">{gaps?`Last 24 hours: ${gaps.feeds} feeds, about ${duration(gaps.average)} apart, longest gap ${duration(gaps.longest)}.`:'When each feed was logged, by time of day.'}</p></div>
      <div className="feed-pattern-key" aria-hidden="true"><span><i className="is-feed"/>Bottle</span><span><i className="is-breastfeed"/>Nursing</span></div>
    </div>
    <div className="feed-pattern-axis" aria-hidden="true"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>12 am</span></div>
    <ol>{days.map(day=><li key={day.day}>
      <strong>{day.day===today?'Today':stamp(day.day,{weekday:'short',day:'numeric'})}</strong>
      <div className="feed-pattern-lane">{day.feeds.map(feed=><button type="button" key={feed.id} className={'is-'+feed.type} style={{left:feed.position+'%'}}
        aria-label={`${kinds[feed.type].title} at ${clock(feed.at)}, ${feed.type==='feed'?feed.value+' mL':duration(feed.value)}`} title={`${clock(feed.at)} · ${feed.type==='feed'?feed.value+' mL':duration(feed.value)}`}
        onClick={()=>openEntry(feed.row)}/>)}</div>
      <small>{[day.bottles&&`${day.volume} mL in ${day.bottles}`,day.nursing&&`${day.nursing} nursing`].filter(Boolean).join(' · ')||'None logged'}</small>
    </li>)}</ol>
    <p className="contextline">This shows what was logged for {p.name.split(' ')[0]}. It does not say how much a baby should drink. Your child and family health nurse can talk it through with you.</p>
  </section>;
}
