import {localRecognition,speakLocal,endVoice} from './privateVoice.js';
import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowRight,MessageCircle,Mic,MicOff,Send,Sparkles,Volume2,VolumeX,X} from 'lucide-react';
import {answer} from './assistant.js';
import {clock,dateLabel,kinds} from './domain.js';
import './assistant-dock.css';

const suggestions={
  'Overview':['What changed since my shift?','Summarise today’s log','I feel overwhelmed'],
  'Growth & profile':['What was the latest weight?','Summarise growth in the last 7 days'],
  'Feeding lab':['When was the last feed?','How to pace a bottle','Colic & vented bottles','Spit-up vs vomiting'],
  'Sleep tracker':['Summarise sleep in the last 7 days','When was the last sleep?'],
  'Health reports':['Help me prepare for a visit','When was the last appointment?'],
  'Care planner':['When is the next appointment?','I feel overwhelmed'],
  'Pregnancy studio':['What week of pregnancy is this?','Help me prepare for a visit'],
};
export default function AssistantDock({p,entries,reminders,page,go,openEntry,state,setModal,canEdit,inline=false,compact=false}){
  const [open,setOpen]=useState(false);
  const [input,setInput]=useState('');
  const [chat,setChat]=useState([]);
  const [listening,setListening]=useState(false);
  const [speakReply,setSpeakReply]=useState(false);
  const field=useRef(null);
  const panel=useRef(null);
  const trigger=useRef(null);
  const [voiceNote,setVoiceNote]=useState('');
  useEffect(()=>{
    if(!open){setListening(false);setVoiceNote('');return;}
    return ()=>endVoice(recRef);
  },[open,p.id]);
  const recRef=useRef(null);
  const wasOpen=useRef(false);
  useEffect(()=>{
    if(open)field.current?.focus();
    else if(wasOpen.current)trigger.current?.focus();
    wasOpen.current=open;
  },[open]);
  useEffect(()=>{
    if(!open)return;
    const onKey=event=>{
      if(event.key==='Escape'){setOpen(false);return;}
      if(event.key!=='Tab')return;
      const controls=[...panel.current.querySelectorAll('button:not(:disabled),input,a[href]')];
      const first=controls[0],last=controls.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
    };
    window.addEventListener('keydown',onKey);
    return ()=>window.removeEventListener('keydown',onKey);
  },[open]);
  function ask(question){
    const text=question.trim();
    if(!text)return;
    const result=answer(text,p,entries,reminders,chat,state.handoffSeen?.[p.id],{sleepTimer:state.sleepTimers?.[p.id]});
    setChat(previous=>[...previous,{question:text,result}].slice(-12));
    setInput('');
    if(speakReply&&!speakLocal(result.text))setVoiceNote('No local English voice available. The answer is shown below.');
  }
  function toggleMic(){
    if(listening){try{recRef.current?.stop();}catch{}setListening(false);return;}
    const rec=localRecognition();
    if(!rec){setVoiceNote('Local dictation is unavailable. Please type your question.');return;}
    setVoiceNote('');
    rec.lang=document.documentElement.lang||'en-AU';
    rec.interimResults=false;
    rec.onresult=e=>{const t=e.results?.[0]?.[0]?.transcript||'';if(t)ask(t);setListening(false);};
    rec.onerror=()=>setListening(false);
    rec.onend=()=>setListening(false);
    recRef.current=rec;setListening(true);
    try{rec.start();}catch{setListening(false);}
  }
  if(page==='LifeLog assistant')return null;
  const prompts=suggestions[page]||['Summarise today’s log','I feel overwhelmed','Gentle feeding tips','Sleep rhythm'];
  const modalTree=open&&<>
    <button type="button" className="assistant-dock-backdrop" aria-label="Close assistant" onClick={()=>setOpen(false)}/>
    <section ref={panel} className="assistant-dock-panel dock-astra-panel" role="dialog" aria-modal="true" aria-labelledby="assistant-dock-title">
      <header className="dock-astra-header"><div className="assistant-dock-identity"><span className="dock-astra-orb"><Sparkles size={20}/></span><div>
        <h2 id="assistant-dock-title">LifeLog assistant</h2><p>{p.name} · {page} · Private Voice &amp; Memory</p>
      </div></div><div className="wrap" style={{gap:4}}>
        <button type="button" className="iconbtn" aria-pressed={speakReply} aria-label={speakReply?'Mute spoken replies':'Read replies aloud'} onClick={()=>setSpeakReply(v=>!v)}>{speakReply?<Volume2 size={17}/>:<VolumeX size={17}/>}</button>
        <button type="button" className="iconbtn" aria-label="Close assistant" onClick={()=>{setOpen(false);}}><X size={19}/></button>
      </div></header>
      <div className="assistant-dock-body">
        {!chat.length&&<div className="assistant-dock-intro dock-astra-intro"><MessageCircle size={22}/><div><strong>Calm, private family companion</strong><p>Ask about {p.name}’s care logs, feeding &amp; sleep rhythms, or tap below for instant parent support.</p></div></div>}
        <div className="assistant-dock-suggestions" role="group" aria-label="Suggested questions">{prompts.map(prompt=>
          <button type="button" key={prompt} className="btn dock-astra-chip" onClick={()=>ask(prompt)}>{prompt}</button>)}</div>
        <div className="assistant-dock-messages" aria-live="polite">{chat.map(({question,result},index)=><div className="assistant-dock-exchange" key={index}>
          <p className="assistant-dock-question">{question}</p><div className="assistant-dock-answer"><small>{result.basis||'LifeLog guidance'}</small><p>{result.text}</p>
            {!!result.followUps?.length&&<div className="wrap" style={{gap:6,marginTop:6}}>{result.followUps.map(f=><button key={f} type="button" className="btn dock-astra-chip" onClick={()=>ask(f)}>{f}</button>)}</div>}
            {canEdit&&result.draft&&<button className="btn" onClick={()=>{setOpen(false);setModal(result.draft);}}>Review bottle</button>}
            {result.url&&<a href={result.url} target="_blank" rel="noreferrer">{result.sourceName||'Australian guidance'} <ArrowRight size={13}/></a>}
            {(result.recordIds||[]).map(id=>entries.find(row=>row.id===id)).filter(Boolean).map(row=>
              <button type="button" className="link" key={row.id} onClick={()=>{setOpen(false);openEntry(row);}}>
                {kinds[row.type].label} · {dateLabel(row.at)} {clock(row.at)}
              </button>)}
          </div>
        </div>)}</div>
      </div>
      {voiceNote&&<p role="status" className="contextline">{voiceNote}</p>}
      <form onSubmit={event=>{event.preventDefault();ask(input);}} className="assistant-dock-form dock-astra-form">
        <label htmlFor="assistant-dock-question">Ask LifeLog AI</label><div className="dock-astra-composer"><input ref={field} id="assistant-dock-question" maxLength={400} value={input}
          onChange={event=>setInput(event.target.value)} placeholder="Ask by typing or tap mic…"/>
          <button type="button" className={'iconbtn '+(listening?'track-selected':'')} aria-pressed={listening} aria-label={listening?'Stop voice input':'Ask by voice'} onClick={toggleMic}>{listening?<MicOff size={17}/>:<Mic size={17}/>}</button>
          <button type="submit" className="primary" aria-label="Send question" disabled={!input.trim()}><Send size={17}/></button></div>
        <p>For health advice call <a href="tel:1800022222">healthdirect 1800 022 222</a>. In an emergency call <a href="tel:000">000</a>.</p>
        <button type="button" className="link" onClick={()=>{setOpen(false);go('LifeLog assistant');}}>Open full assistant <ArrowRight size={14}/></button>
      </form>
    </section>
  </>;
  const triggerClass=(inline?'assistant-dock-inline':'assistant-dock-trigger')+(compact?' is-compact':'')+' dock-astra-trigger';
  return <>
    <button ref={trigger} type="button" className={triggerClass} onClick={()=>setOpen(true)}
      aria-label="Ask LifeLog assistant"><Sparkles size={compact?17:16} aria-hidden="true"/>{!compact&&<span>Ask LifeLog</span>}</button>
    {modalTree&&typeof document!=='undefined'?createPortal(modalTree,document.body):modalTree}
  </>;
}
