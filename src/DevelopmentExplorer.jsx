import React,{lazy,Suspense,useState} from 'react';
import {ArrowLeft,ArrowRight,ArrowUpRight,Bone,Columns2,Radius,Ruler,Scale} from 'lucide-react';
import {Tile} from './ui.jsx';
import {dateLabel} from './domain.js';
import {weekReference,weightSeries,WHO_FEMUR_SOURCE,WHO_HEAD_SOURCE,WHO_WEIGHT_SOURCE} from './pregnancyReference.js';
import {weekHighlight} from './weekHighlights.js';
import FetalPreview from './FetalPreview.jsx';
const Model=lazy(()=>import('./Model.jsx'));
const weeks=new Intl.NumberFormat('en-AU');
const atlasWeeks=[4,8,12,20,28,36,40];
const weightPoints=weightSeries.map(({week,weight})=>[(week-14)*10+8,65-weight*.016]);

function WeightTrend({week,weight}) {
  const point=weightPoints[week-14];
  const previous=weekReference(week-1).weight;
  return <figure className="fetal-weight-trend">
    <figcaption><strong>Median weight by week</strong><small>WHO reference · weeks 14–40</small></figcaption>
    <svg viewBox="0 0 276 72" aria-hidden="true">
      <path d="M8 65H268" className="fetal-trend-grid"/>
      <polyline points={weightPoints.map(p=>p.join(',')).join(' ')} className="fetal-trend-line"/>
      {point&&<><path d={`M${point[0]} ${point[1]}V65`} className="fetal-trend-grid"/><circle cx={point[0]} cy={point[1]} r="4"/></>}
    </svg>
    <div className="fetal-trend-caption"><span>14 weeks</span><span>40 weeks</span></div>
    {previous!==undefined&&weight!==undefined&&<small className="fetal-trend-delta">+{weeks.format(weight-previous)} g versus last week’s reference</small>}
  </figure>;
}

function Measurement({icon,colour,label,value,unit,source,sourceName}) {
  return <div className="reference-stat">
    <Tile icon={icon} colour={colour}/>
    <div><small>{label}</small><strong>{value===undefined?'—':weeks.format(value)+' '+unit}</strong>
      {source&&value!==undefined&&<a href={source} target="_blank" rel="noreferrer">{sourceName}</a>}
    </div>
  </div>;
}

class ModelBoundary extends React.Component {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    return this.state.failed?<div className="modelwrap fetal-view"><div className="modelcanvas fetal-stage">
      <FetalPreview week={this.props.week}/>
    </div></div>:this.props.children;
  }
}

function WeekModel({week}){
  return week<3?<div className="early modelcanvas">Pregnancy dating starts before conception. The illustrations begin at week 3.</div>:
    week<12?<div className="fetal-stage early-study"><FetalPreview week={week} early/></div>:
    <ModelBoundary week={week}><Suspense fallback={<div className="early modelcanvas">Loading development model…</div>}><Model week={week}/></Suspense></ModelBoundary>;
}

function ComparisonWeek({week}){
  const ref=weekReference(week);
  const measurements=[
    ['Median estimated weight',ref.weight,'g',WHO_WEIGHT_SOURCE],
    ['Approximate length · '+ref.lengthBasis,ref.length,'cm',ref.lengthSource],
    ['Median head circumference',ref.head,'mm',WHO_HEAD_SOURCE],
    ['Median thigh bone length',ref.femur,'mm',WHO_FEMUR_SOURCE],
  ];
  return <section className="comparison-week">
    <h3>Week {week}</h3>
    <WeekModel week={week}/>
    <dl className="comparison-measurements">{measurements.map(([label,value,unit,source])=>
      <div key={label}><dt>{label}</dt><dd>{value===undefined?'Unavailable':<a href={source} target="_blank" rel="noreferrer">{weeks.format(value)+' '+unit}<span className="sr-only"> · source</span></a>}</dd></div>)}</dl>
  </section>;
}

export default function DevelopmentExplorer({p,week,setWeek,currentWeek}) {
  const [comparison,setComparison]=useState(null);
  const trimester=week<13?'First':week<28?'Second':'Third';
  const ref=weekReference(week);
  const highlight=weekHighlight(week);
  const current=Math.max(1,Math.min(42,currentWeek??24));
  return <section className="card pregnancy-explorer">
    <div className="spread explorer-heading">
      <div><p className="studio-kicker">3D development explorer</p><h2>Week {week} · {trimester} trimester</h2></div>
      <div className="wrap">
        <button className="btn" aria-pressed={comparison!==null} onClick={()=>setComparison(comparison===null?(week<=38?week+4:week-4):null)}><Columns2 size={16}/>{comparison===null?'Compare weeks':'Close comparison'}</button>
        <button className="btn" onClick={()=>setWeek(current)}>{p?'Current week ('+currentWeek+')':'Back to week 24'}</button>
      </div>
    </div>
    <div className="atlas-track" role="group" aria-label="Development week shortcuts">
      {atlasWeeks.map(target=><button key={target} type="button" aria-label={'Jump to week '+target}
        aria-pressed={week===target} onClick={()=>setWeek(target)}><span>{target}</span></button>)}
    </div>
    <div className="gestation-controls">
    <div className="trimester-nav" role="group" aria-label="Jump to trimester">
      {[[8,'First'],[20,'Second'],[32,'Third']].map(([target,label])=>
        <button key={target} aria-pressed={trimester===label} onClick={()=>setWeek(target)}>{label} trimester</button>)}
    </div>
    <div className="week-controls">
      <button className="btn" aria-label="Previous week" disabled={week===1} onClick={()=>setWeek(week-1)}><ArrowLeft size={18}/></button>
      <label>Explore gestational week · {week}<input className="range atlas-range" style={{'--week-fill': (week-1)/41*100+'%'}} type="range" min="1" max="42" value={week} aria-valuetext={'Week '+week} onChange={e=>setWeek(+e.target.value)}/></label>
      <button className="btn" aria-label="Next week" disabled={week===42} onClick={()=>setWeek(week+1)}><ArrowRight size={18}/></button>
    </div>
    </div>
    {comparison!==null?<div className="week-comparison">
      <div className="comparison-inputs">
        <label>First week<select value={week} onChange={e=>setWeek(+e.target.value)}>{Array.from({length:42},(_,i)=><option key={i} value={i+1}>Week {i+1}</option>)}</select></label>
        <label>Compare with week<select value={comparison} onChange={e=>setComparison(+e.target.value)}>{Array.from({length:42},(_,i)=><option key={i} value={i+1}>Week {i+1}</option>)}</select></label>
      </div>
      <div className="comparison-models"><ComparisonWeek week={week}/><ComparisonWeek week={comparison}/></div>
      <p className="contextline">Each model fills its own viewer. Use the reference figures to compare size. The NHS length measurement switches to head-to-heel at week 20.</p>
    </div>:<div className="pregnancy-grid">
      <div className="atlas-viewport">
        <WeekModel week={week}/>
        <span className="atlas-corner" aria-hidden="true"/>
      </div>
      <div className="stack reference-panel" aria-live="polite">
        <h3>Week {week} reference measurements</h3>
        <div className="fetal-stat-grid">
          <Measurement icon={Scale} colour="mint" label="Median estimated weight" value={ref.weight} unit="g" source={WHO_WEIGHT_SOURCE} sourceName="WHO study"/>
          <Measurement icon={Ruler} colour="blue" label="Approximate length" value={ref.length} unit="cm" source={ref.lengthSource} sourceName={'NHS · '+ref.lengthBasis}/>
          {ref.head!==undefined&&<Measurement icon={Radius} colour="violet" label="Median head circumference" value={ref.head} unit="mm" source={WHO_HEAD_SOURCE} sourceName="WHO study"/>}
          {ref.femur!==undefined&&<Measurement icon={Bone} colour="peach" label="Median thigh bone length" value={ref.femur} unit="mm" source={WHO_FEMUR_SOURCE} sourceName="WHO study"/>}
        </div>
        <WeightTrend week={week} weight={ref.weight}/>
        <div className="fetal-milestone-note">
          <strong>Week {week} development highlight</strong>
          <ul className="week-highlights">{highlight.points.map(point=><li key={point}>{point}</li>)}</ul>
          <a className="link" href={highlight.sourceUrl} target="_blank" rel="noreferrer">{highlight.sourceName} <ArrowUpRight size={14}/></a>
        </div>
        <p className="contextline">Published reference figures describe how babies typically grow. Your care team can interpret measurements from your scans.</p>
      </div>
    </div>}
    <p className="contextline explorer-note">{p&&<>Estimated due date {dateLabel(p.date)}. </>}These artistic illustrations are enlarged for viewing. They do not represent your baby’s measurements and await independent clinical review.</p>
  </section>;
}
