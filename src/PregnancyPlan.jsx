import React,{useEffect,useRef,useState} from 'react';
import {ArrowUpRight,Download,HeartHandshake,PackageCheck,Plus,X} from 'lucide-react';
import {AsyncForm} from './ui.jsx';
import {BAG_ITEM_LIMIT,BAG_SOURCE,PREFERENCE_LIMIT,preferenceFields,readBirthPlan} from './birthPlan.js';
import './pregnancy-plan.css';

const SAVE_DELAY=1200;

function Preference({label,saved,canEdit,save}){
  const [draft,setDraft]=useState(null);
  const [status,setStatus]=useState('');
  const latest=useRef({});
  const timer=useRef(null);
  latest.current={draft,saved,save};

  async function commit(){
    clearTimeout(timer.current);
    const {draft:text,saved:previous,save:send}=latest.current;
    if(text===null)return;
    if(text.trim()===previous){setDraft(null);return;}
    setStatus('Saving…');
    try{
      await send(text);
      // Keep typing that happened while this save was on its way.
      setDraft(value=>value===text?null:value);
      setStatus('Saved');
    }catch(error){
      setStatus('Not saved. '+error.message+' Your words are still here.');
    }
  }

  useEffect(()=>()=>{
    clearTimeout(timer.current);
    const {draft:text,saved:previous,save:send}=latest.current;
    if(text!==null&&text.trim()!==previous)send(text).catch(()=>{});
  },[]);

  return <label>{label}<textarea rows={2} maxLength={PREFERENCE_LIMIT} readOnly={!canEdit} value={draft??saved}
    onChange={event=>{
      setDraft(event.target.value);
      setStatus('');
      clearTimeout(timer.current);
      timer.current=setTimeout(commit,SAVE_DELAY);
    }} onBlur={commit}/>
    <small role="status" className="preference-status">{status}</small>
  </label>;
}

export default function PregnancyPlan({p,canEdit,setModal,mutate}){
  const plan=readBirthPlan(p);
  const [error,setError]=useState('');
  const [pending,setPending]=useState({});
  const [addKey,setAddKey]=useState(0);
  const update=change=>mutate('pregnancy-plan',{profile:p.id,...change});

  async function pack(id,packed){
    setError('');
    setPending(current=>({...current,[id]:packed}));
    try{await update({pack:{id,packed}});}
    catch(problem){setError('The bag list was not saved. '+problem.message);}
    finally{setPending(({[id]:_done,...rest})=>rest);}
  }

  async function remove(id){
    setError('');
    try{await update({removeItem:id});}
    catch(problem){setError('The item was not removed. '+problem.message);}
  }

  function exportPlan(){
    const lines=['LifeLog · Birth preferences',p.name,'Prepared '+new Date().toLocaleDateString('en-AU'),'',
      ...preferenceFields.flatMap(([key,label])=>[label,plan.preferences[key]||'Not entered','']),
      'Hospital bag',...plan.groups.flatMap(group=>[group.title,...group.items.map(item=>(item.packed?'[x] ':'[ ] ')+item.label),'']),
      'Discuss these preferences and the packing list with the maternity care team.'];
    const url=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;link.download='LifeLog-birth-preferences.txt';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }

  return <div className="columns flush pregnancy-plan" id="birth-plan">
    <section className="card stack">
      <div className="control-label"><HeartHandshake size={20}/><h2 id="birth-plan-title" tabIndex={-1}>Birth preferences</h2></div>
      <p className="contextline">A conversation guide for your maternity team. It saves as you type, and everyone with access to this profile can see it.</p>
      {preferenceFields.map(([key,label])=><Preference key={key} label={label} saved={plan.preferences[key]} canEdit={canEdit}
        save={text=>update({preference:{key,text}})}/>)}
      <button type="button" className="btn" onClick={exportPlan}><Download size={16}/>Download preferences and bag list</button>
    </section>
    <section className="card stack">
      <div className="spread"><div className="control-label"><PackageCheck size={20}/><h2>Hospital bag</h2></div>
        <span className="pill" role="status">{plan.packedCount} of {plan.total} packed</span></div>
      <progress className="bag-progress" max={plan.total} value={plan.packedCount} aria-label="Hospital bag packed"/>
      {error&&<p role="alert" className="error">{error}</p>}
      {plan.groups.map(group=><fieldset key={group.id}><legend>{group.title}</legend>
        {group.items.map(item=><div className="bag-item" key={item.id}>
          <label className="checkline"><input type="checkbox" disabled={!canEdit||item.id in pending}
            checked={pending[item.id]??item.packed} onChange={event=>pack(item.id,event.target.checked)}/>{item.label}</label>
          {item.custom&&canEdit&&<button type="button" className="iconbtn" aria-label={'Remove '+item.label} onClick={()=>remove(item.id)}><X size={15}/></button>}
        </div>)}
      </fieldset>)}
      {canEdit&&<AsyncForm key={addKey} button={<><Plus size={15}/>Add to bag</>} save={async values=>{
        await update({addItem:{group:values.group,label:values.label}});
        setAddKey(value=>value+1);
      }}><div className="formgrid">
        <label>Add your own item<input name="label" required maxLength={BAG_ITEM_LIMIT} placeholder="Favourite pillow"/></label>
        <label>Who it is for<select name="group">{plan.groups.map(group=><option key={group.id} value={group.id}>{group.title.replace('For ','').replace(/^./,letter=>letter.toUpperCase())}</option>)}</select></label>
      </div></AsyncForm>}
      {canEdit&&<button type="button" className="btn" onClick={()=>setModal({kind:'reminder',category:'Task',title:'Review hospital bag with maternity team'})}>Add a bag reminder</button>}
      <p className="contextline">Check what your hospital or birth centre asks you to bring.</p>
      <a className="link" href={BAG_SOURCE} target="_blank" rel="noreferrer">Pregnancy, Birth and Baby · Birth bag checklist <ArrowUpRight size={14}/></a>
    </section>
  </div>;
}
