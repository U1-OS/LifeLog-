import React,{useRef,useState} from 'react';
import {AsyncForm,BottleFields,bottleFields,Tile} from './ui.jsx';
import {clock,dateLabel,dayDiff,deviceTime,entryTimestamp,kinds,localDay,sleepFeedOptions,sleepHealthOptions} from './domain.js';
import {measure} from './feeding.js';
import {AUSTRALIAN_FORMULAS,BOTTLE_CATALOGUE,FEATURED_BOTTLE_PHOTOS,FEATURED_FORMULA_PHOTOS,resolveFeedVisuals} from './australianCatalogue.js';
import {evaluateSafetyRisk} from './safetyAlerts.js';
import {nextSide,reconcileSleep} from './careNow.js';

const BOTTLE_PRESETS=['125 mL bottle','150 mL bottle','240 mL bottle','260 mL bottle','330 mL bottle','Cup / syringe'];
const BOTTLE_BRAND_TYPES=BOTTLE_CATALOGUE.map(b=>b.name);
const FEED_NOTE_PRESETS=['Settled well','Mild spit-up / posset','Vomited after feed','Gassy / colic discomfort','Refused / sleepy','Burped cleanly'];
const FEED_HELPER_TIPS={
  posset:'Small gentle milky spit-ups (possets) after feeds are very common in newborns. Keep baby upright for 15–20 minutes and wind gently.',
  colic:'Anti-colic vented bottles help reduce swallowed air. Try paced feeding (bottle horizontal, slow teat flow) and frequent gentle burps.',
  pace:'Let baby set the rhythm: hold the bottle nearly horizontal so milk fills the teat without rushing, and pause when baby pauses.',
  urgent:'Seek prompt medical review (GP, healthdirect 1800 022 222, or 000 in an emergency) for repeated forceful/green vomit, fewer wet nappies, fever, or lethargy.',
};
const QUICK_ML=[30,45,60,90,120,150,180];
const EARLIER=[[0,'Now'],[10,'10 min ago'],[30,'30 min ago'],[60,'1 hour ago']];

export function LogPicker({choose,pregnancy}) {
  const items=pregnancy?['note','symptom','contraction','appointment','medication']:
    ['feed','nappy','sleep','breastfeed','pump','solids','symptom','medication','note','milestone'];
  return <div className="log-picker">
    {items.map(type=><button type="button" key={type} onClick={()=>choose(type)}>
      <Tile type={type}/><span>{kinds[type].label}</span>
    </button>)}
    <button type="button" className="all-log-types" onClick={()=>choose(pregnancy?'note':'feed')}>See all entry types</button>
  </div>;
}

export function EntryEditor({modal,p,save,entries=[],linkedDoctors=[]}) {
  const editing=modal.kind==='editentry';
  const existing=modal.entry;
  const [type,setType]=useState(existing?.type||modal.type||'feed');
  const [keepFormula,setKeepFormula]=useState(Boolean(modal.repeat&&modal.formula));
  const [detailText,setDetailText]=useState(existing?.detail??modal.detail??'');
  const [sleepHealth,setSleepHealth]=useState(existing?.sleepHealth||'none');
  const safetyFlag=evaluateSafetyRisk(detailText,type==='sleep'?sleepHealth:'',p.kind==='born'?dayDiff(localDay(),p.date):null);
  const [feedVol,setFeedVol]=useState(existing?.value??(type===modal.type?modal.value:'')??'');
  const [bottlePick,setBottlePick]=useState('');
  const [bottleBrand,setBottleBrand]=useState('');
  const [helperKey,setHelperKey]=useState('');
  const [feedProduct,setFeedProduct]=useState(existing?.bottle?.label||existing?.formula?.label||modal.product||'');
  const [openedDeviceAt]=useState(()=>deviceTime());
  const [requestId]=useState(()=>crypto.randomUUID());
  const whenField=useRef(null);
  const suggestedSide=nextSide(entries);
  const quickBottle=modal.repeat&&type==='feed';
  const spec=kinds[type];
  const carriedFormula=type==='feed'&&modal.repeat?modal.formula:null;
  const feedVisuals=type==='feed'?resolveFeedVisuals(feedProduct,bottleBrand):null;
  return <AsyncForm button={editing?'Save correction':'Save entry'} save={values=>{
    const bottle=type==='feed'?bottleFields(values):undefined;
    const keepMatchedFormula=carriedFormula&&keepFormula&&(!bottle?.label||bottle.label===carriedFormula.label);
    const body={
      profile:p.id,
      at:entryTimestamp(values.at,openedDeviceAt,existing?.at),
      value:spec.unit?Number(values.value):null,
      detail:values.detail,
      bottle,
      formula:keepMatchedFormula?carriedFormula:undefined,
      sleepKind:type==='sleep'?values.sleepKind||undefined:undefined,
      startedAt:type==='sleep'&&values.startedAt?new Date(values.startedAt).toISOString():undefined,
      wakes:type==='sleep'&&values.wakes!==''&&values.wakes!==undefined?Number(values.wakes):undefined,
      feedBefore:type==='sleep'&&values.feedBefore?values.feedBefore:undefined,
      sleepHealth:type==='sleep'&&values.sleepHealth?values.sleepHealth:undefined,
      side:(type==='breastfeed'||type==='pump')&&values.side?values.side:undefined,
      reaction:type==='solids'&&values.reaction?values.reaction:undefined,
    };
    if(editing&&type==='sleep')Object.assign(body,reconcileSleep(existing,body));
    return editing
      ? save('entry-correct',{...body,formula:undefined,id:existing.id,revision:existing.revision??0},'Correction saved')
      : save('entry',{...body,type,requestId},'Entry added to the timeline');
  }}>
    <div className="entry-context"><Tile type={type}/><span><strong>{existing?'Correct '+spec.title.toLowerCase():spec.title}</strong><small>{p.name} · Fictional record</small></span></div>
    {modal.repeat&&<p className="contextline">Confirm the amount drunk. The time defaults to when you opened this entry.</p>}
    {!editing&&!quickBottle&&<label>Entry type<select value={type} onChange={e=>setType(e.target.value)}>{Object.entries(kinds).map(([key,item])=><option key={key} value={key}>{item.label}</option>)}</select></label>}
    {!editing&&!quickBottle&&<div className="wrap" role="group" aria-label="When it happened">
      {EARLIER.map(([minutes,label])=><button key={minutes} type="button" className="btn" onClick={()=>{if(whenField.current)whenField.current.value=minutes?deviceTime(Date.now()-minutes*60000):openedDeviceAt;}}>{label}</button>)}
    </div>}
    {!quickBottle&&<label>When · device time<input ref={whenField} type="datetime-local" name="at" defaultValue={existing?.at?deviceTime(Date.parse(existing.at)):openedDeviceAt} required max={deviceTime()}/></label>}
    {spec.unit&&<label>{spec.field} ({spec.unit})<input key={type} data-initial-focus={quickBottle?true:undefined} type="number" step="any" min=".01" max={Math.max(spec.max,existing?.value||0)} name="value" required value={type==='feed'?feedVol:undefined} onChange={type==='feed'?e=>setFeedVol(e.target.value):undefined} defaultValue={type==='feed'?undefined:(existing?.value??(type===modal.type?modal.value:undefined))}/></label>}
    {type==='feed'&&<div className="stack" style={{gap:8}}>
      <div className="wrap" style={{alignItems:'center'}} role="group" aria-label="Quick bottle volumes">
        <button type="button" className="btn" onClick={()=>setFeedVol(v=>String(Math.max(10,(Number(v)||15)-5)))}>-5 mL</button>
        <button type="button" className="btn" onClick={()=>setFeedVol(v=>String((Number(v)||10)+5))}>+5 mL</button>
      </div>
      <div className="wrap" role="group" aria-label="Popular feed sizes">
        {QUICK_ML.map(ml=><button key={ml} type="button" className={'btn '+(String(feedVol)===String(ml)?'track-selected':'')} onClick={()=>setFeedVol(String(ml))}>{ml} mL</button>)}
      </div>
      {(feedVisuals?.formulaImage||feedVisuals?.bottleImage)&&<div className="feed-visual-preview" role="status" aria-label="Selected formula and bottle preview">
        {feedVisuals.formulaImage&&<div className="feed-visual-item">
          <img src={feedVisuals.formulaImage} alt={feedProduct||'Selected formula'} width="52" height="52"/>
          <span><strong>{feedProduct}</strong><small>{feedVisuals.formulaDetail||'Confirmed feed'}</small></span>
        </div>}
        {feedVisuals.bottleImage&&<div className="feed-visual-item">
          <img src={feedVisuals.bottleImage} alt={bottleBrand||'Selected bottle'} width="52" height="52"/>
          <span><strong>{bottleBrand}{feedVisuals.antiColic?' · Anti-colic':''}</strong><small>{feedVisuals.bottleDetail}</small></span>
        </div>}
      </div>}
      <details className="entry-more">
        <summary>Choose a formula, bottle or feeding note</summary>
        <div className="stack" style={{gap:8,paddingTop:8}}>
      <div className="feed-photo-strip" role="group" aria-label="Formula and bottle photos">
        {FEATURED_FORMULA_PHOTOS.map(item=><button key={item.name} type="button" className={'feed-photo-chip '+(feedProduct===item.name?'track-selected':'')} onClick={()=>setFeedProduct(item.name)}>
          <img src={item.image} alt="" width="34" height="34"/><span>{item.short}</span>
        </button>)}
        {FEATURED_BOTTLE_PHOTOS.map(item=><button key={item.name} type="button" className={'feed-photo-chip '+(bottleBrand===item.name?'track-selected':'')} onClick={()=>{
          setBottleBrand(item.name);
          setDetailText(prev=>prev&&!prev.includes(item.name)?`${item.name} · ${prev}`.slice(0,180):item.name);
        }}>
          <img src={item.image} alt="" width="34" height="34"/><span>{item.short}</span>
        </button>)}
      </div>
      <div className="formgrid">
        <label>Formula / milk quick pick<select value={feedProduct} onChange={e=>setFeedProduct(e.target.value)}>
          <option value="">Choose formula or milk…</option>
          <option value="Expressed breast milk">Expressed breast milk</option>
          {AUSTRALIAN_FORMULAS.map(f=><option key={f.id} value={f.name}>{f.name}</option>)}
        </select></label>
        <label>Bottle brand &amp; type (inc. anti-colic)<select value={bottleBrand} onChange={e=>{
          const b=e.target.value;setBottleBrand(b);
          if(b)setDetailText(prev=>prev&&!prev.includes(b)?`${b} · ${prev}`.slice(0,180):b);
        }}>
          <option value="">Choose bottle brand / anti-colic type…</option>
          {BOTTLE_BRAND_TYPES.map(b=><option key={b} value={b}>{b}</option>)}
        </select></label>
      </div>
      <div className="formgrid">
        <label>Bottle size / container<select value={bottlePick} onChange={e=>{
          const b=e.target.value;setBottlePick(b);
          if(b)setDetailText(prev=>prev&&!prev.includes(b)?`${prev} · ${b}`.slice(0,180):b);
        }}>
          <option value="">Optional bottle size…</option>
          {BOTTLE_PRESETS.map(b=><option key={b} value={b}>{b}</option>)}
        </select></label>
        <label>Feeding notes / vomit check<select defaultValue="" onChange={e=>{
          const note=e.target.value;
          if(note)setDetailText(prev=>prev&&!prev.includes(note)?`${prev} · ${note}`.slice(0,180):note);
        }}>
          <option value="">Quick observation (vomit, spit-up, colic…)</option>
          {FEED_NOTE_PRESETS.map(n=><option key={n} value={n}>{n}</option>)}
        </select></label>
      </div>
        </div>
      </details>
      <details className="card" style={{padding:'10px 12px'}}>
        <summary style={{cursor:'pointer',fontWeight:600}}>Calm Feed Assistant (for nervous parents)</summary>
        <div className="stack" style={{gap:8,marginTop:8}}>
          <div className="wrap">
            <button type="button" className="btn" aria-pressed={helperKey==='posset'} onClick={()=>setHelperKey('posset')}>Spit-up / posset?</button>
            <button type="button" className="btn" aria-pressed={helperKey==='colic'} onClick={()=>setHelperKey('colic')}>Gassy / colic tips</button>
            <button type="button" className="btn" aria-pressed={helperKey==='pace'} onClick={()=>setHelperKey('pace')}>Paced bottle feeding</button>
            <button type="button" className="btn" aria-pressed={helperKey==='urgent'} onClick={()=>setHelperKey('urgent')}>When to call a nurse</button>
          </div>
          {helperKey&&<p role="status" className="contextline">{FEED_HELPER_TIPS[helperKey]}</p>}
        </div>
      </details>
    </div>}
    {type==='feed'&&(quickBottle?<details className="quick-bottle-details">
      <summary>Bottle details · now{feedProduct?' · '+feedProduct:''}</summary>
      <label>When · device time<input type="datetime-local" name="at" defaultValue={existing?.at?deviceTime(Date.parse(existing.at)):openedDeviceAt} required max={deviceTime()}/></label>
      <BottleFields key={feedProduct} product={feedProduct} scoops={modal.scoops}/>
    </details>:<BottleFields key={feedProduct} product={feedProduct} scoops={modal.scoops}/>)}
    {carriedFormula&&<label className="checkline"><input type="checkbox" checked={keepFormula} onChange={e=>setKeepFormula(e.target.checked)}/>Keep confirmed nutrition label ({carriedFormula.label} · {measure(carriedFormula.per100.energy)} kJ/100 mL)</label>}
    {(type==='breastfeed'||type==='pump')&&<label>Side<select name="side" defaultValue={existing?.side||modal.side||(type==='breastfeed'&&suggestedSide)||'left'}><option value="left">Left side</option><option value="right">Right side</option><option value="both">Both sides</option></select></label>}
    {type==='nappy'&&<div className="wrap" role="group" aria-label="Nappy type">
      {['Wet nappy','Dirty nappy','Mixed nappy','Dry check'].map(kind=><button key={kind} type="button" className={'btn '+(detailText===kind?'track-selected':'')} onClick={()=>setDetailText(kind)}>{kind}</button>)}
    </div>}
    {type==='solids'&&<label>Observed reaction<select name="reaction" defaultValue={existing?.reaction||'none'}><option value="none">No reaction noted</option><option value="mild">Mild / watch closely</option><option value="watch">Discuss with clinician</option></select></label>}
    {type==='sleep'&&<div className="formgrid">
      <label>Sleep category<select name="sleepKind" defaultValue={existing?.sleepKind||''}><option value="">Uncategorised</option><option value="nap">Daytime nap</option><option value="night">Night sleep</option></select></label>
      <label>Night wakes (optional)<input type="number" name="wakes" min="0" max="20" step="1" defaultValue={existing?.wakes??''} placeholder="0"/></label>
      <label>Feed before sleep<select name="feedBefore" defaultValue={existing?.feedBefore||'none'}>{Object.entries(sleepFeedOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
      <label>Vomit / sickness check<select name="sleepHealth" value={sleepHealth} onChange={e=>setSleepHealth(e.target.value)}>{Object.entries(sleepHealthOptions).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    </div>}
    {type==='sleep'&&<label>Sleep started (optional · splits overnight at midnight)<input type="datetime-local" name="startedAt" defaultValue={existing?.startedAt?deviceTime(Date.parse(existing.startedAt)):''} max={deviceTime()}/></label>}
    {safetyFlag&&<div className={'safety-flag-banner safety-'+safetyFlag.severity} role="alert">
      <strong>{safetyFlag.title}</strong>
      <p>{safetyFlag.message}</p>
      <div className="wrap">{safetyFlag.authorities.map(a=><a key={a.tel} className="btn" href={'tel:'+a.tel}>{a.label}</a>)}</div>
    </div>}
    {(type==='appointment'||type==='vaccine')&&linkedDoctors.length>0&&<div className="wrap" aria-label="Quick-fill linked doctor">
      <small className="contextline">Linked provider:</small>
      {linkedDoctors.map(doc=><button key={doc.id} type="button" className="btn" onClick={()=>setDetailText(old=>{
        const tag=`${doc.name}${doc.clinic?' ('+doc.clinic+')':''}`;
        return old&&!old.includes(doc.name)?`${tag} · ${old}`.slice(0,180):tag;
      })}>{doc.name}</button>)}
    </div>}
    <label>{type==='medication'?'Medication and dose as recorded':type==='vaccine'?'Vaccine, dose and provider':type==='appointment'?'Visit, provider and follow-up':type==='solids'?'Food offered and notes':'Details'}
      <input name="detail" maxLength="180" required={!spec.unit} value={detailText} onChange={e=>setDetailText(e.target.value)} placeholder={type==='breastfeed'?'e.g. Settled well':type==='feed'?'e.g. Expressed milk':'Add a short observation'}/>
    </label>
  </AsyncForm>;
}

export function RecordHistory({row}) {
  if(!row.history?.length)return null;
  return <details className="record-history"><summary>Change history · {row.history.length}</summary>
    <ol>{row.history.toReversed().map((event,i)=><li key={i}>
      <strong>{event.action}</strong><small>{event.by} · {dateLabel(event.at)} · {clock(event.at)}</small>
      {event.action==='Corrected'&&<span>Previous entry · {[event.previous.value!=null?event.previous.value+' '+kinds[row.type].unit:'',event.previous.detail].filter(Boolean).join(' · ')||'No details'}</span>}
    </li>)}</ol>
  </details>;
}
