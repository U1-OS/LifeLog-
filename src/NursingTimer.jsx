import React,{useEffect,useState} from 'react';
import {Clock3} from 'lucide-react';
import {AsyncForm,Tile} from './ui.jsx';
import {clock} from './domain.js';
import {nextSide} from './careNow.js';

const timeText=seconds=>Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
const sideName={left:'Left',right:'Right',both:'Both'};

export default function NursingTimer({p,entries,timer,mutate,toast}){
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    if(!timer)return;
    setNow(Date.now());
    const id=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(id);
  },[timer?.id]);
  const suggested=nextSide(entries);
  const send=async(path,body,message)=>{await mutate(path,{profile:p.id,...body});toast(message);};
  const quietly=promise=>promise.catch(error=>toast(error.message));
  const seconds=side=>Math.max(0,Math.floor(((timer.sides?.[side]||0)+(timer.side===side?now-Date.parse(timer.sideAt||timer.at):0))/1000));
  const pumping=timer?.kind==='pump';
  return <section className="card stack">
    <div className="control-label"><Tile icon={Clock3} colour="peach"/><h2>Nursing &amp; pumping timer</h2></div>
    {timer?<>
      <p><strong>{pumping?'Pumping':'Breastfeeding'} · {timer.side} side</strong> · started at {clock(timer.at)} (<span aria-label="Elapsed feeding">{timeText(Math.max(0,Math.floor((now-Date.parse(timer.at))/1000)))}</span>)</p>
      <div className="nursing-sides" role="group" aria-label="Side in use">
        {['left','right','both'].map(side=><button key={side} type="button" aria-label={sideName[side]} aria-pressed={timer.side===side} className={'btn '+(timer.side===side?'track-selected':'')}
          onClick={()=>quietly(send('feed-start',{kind:timer.kind,side},side==='both'?'Timing both sides':'Switched to '+side+' side'))}><span>{sideName[side]}</span><small>{timeText(seconds(side))}</small></button>)}
      </div>
      <AsyncForm button="End & save session" save={values=>send('feed-end',{id:timer.id,...(pumping?{value:Number(values.volume)}:{})},'Feeding session saved')}
        secondary={<button type="button" className="btn" onClick={()=>quietly(send('feed-cancel',{id:timer.id},'Timer discarded. Nothing was saved.'))}>Discard timer</button>}>
        {pumping&&<label>Volume expressed (mL)<input name="volume" type="number" min=".01" max="5000" step="any" inputMode="decimal" required/></label>}
      </AsyncForm>
    </>:<AsyncForm key={suggested} button="Start feeding timer" save={values=>send('feed-start',{kind:values.kind,side:values.side},'Feeding timer started')}>
      <div className="formgrid">
        <label>Session type<select name="kind"><option value="breastfeed">Breastfeeding</option><option value="pump">Pumping</option></select></label>
        <label>Side<select name="side" defaultValue={suggested||'left'}><option value="left">Left side</option><option value="right">Right side</option><option value="both">Both sides</option></select></label>
      </div>
      {suggested&&<p className="contextline">The last breastfeed ended on the {suggested==='left'?'right':'left'}, so {suggested} is chosen for you.</p>}
    </AsyncForm>}
  </section>;
}
