import Scene from './Scene.jsx';
import {localRecognition,speakLocal,endVoice} from './privateVoice.js';
import {FamilyAchievements} from './FamilyProgress.jsx';
import GrowthMeasurements from './GrowthMeasurements.jsx';
import {palettes} from './useAppearance.js';
import AssistantIdeas from './AssistantIdeas.jsx';
import ConcernSupport from './ConcernSupport.jsx';
import {BrandMark} from './Identity.jsx';
import React,{lazy,Suspense,useEffect,useRef,useState} from 'react';
import {Activity,ArrowRight,ArrowUpRight,Bell,CalendarDays,Check,ChevronRight,Crown,Database,Download,FileText,History,ImageOff,KeyRound,LockKeyhole,Mail,Mic,MicOff,Milk,Plus,Send,ShieldCheck,Sparkles,Upload,UsersRound,Volume2,VolumeX} from 'lucide-react';
import {kinds,profileInfo,dateLabel,clock,guides} from './domain.js';
import {Avatar,Tile,Empty} from './ui.jsx';
import {answer} from './assistant.js';
import {ADDONS,linkLocalAccount,loadAccountPlan,PLANS,PREGNANCY_ADDON,saveAccountPlan} from './accountPlans.js';
import {formatLocalPrice,loadLocalePrefs} from './regionConfig.js';
import ReminderSettings from './ReminderSettings.jsx';
import Timeline from './Timeline.jsx';

const loadPregnancy=()=>import('./Pregnancy.jsx');
const loadReport=()=>import('./Report.jsx');
const loadSleepSounds=()=>import('./SleepSounds.jsx');
const loadSleepTracker=()=>import('./SleepTracker.jsx');
const loadHealthVisits=()=>import('./HealthVisits.jsx');
const loadCatalogue=()=>import('./FeedingTools.jsx').then(module=>({default:module.Catalogue}));
const loadDevices=()=>import('./FeedingTools.jsx').then(module=>({default:module.Devices}));
const loadFeedingLab=()=>import('./FeedingTools.jsx').then(module=>({default:module.FeedingLab}));
const Pregnancy=lazy(loadPregnancy);
const Report=lazy(loadReport);
const SleepSounds=lazy(loadSleepSounds);
const SleepTracker=lazy(loadSleepTracker);
const HealthVisits=lazy(loadHealthVisits);
const Catalogue=lazy(loadCatalogue);
const Devices=lazy(loadDevices);
const FeedingLab=lazy(loadFeedingLab);
if(typeof window!=='undefined'){
  const initial=decodeURIComponent((window.location.hash||'').replace(/^#/,'')).toLowerCase();
  if(initial.startsWith('pregnancy'))loadPregnancy();
  else if(initial.startsWith('sleep sounds'))loadSleepSounds();
  else if(initial.startsWith('sleep'))loadSleepTracker();
  else if(initial.startsWith('feeding')||initial.startsWith('baby')||initial.startsWith('connected'))loadFeedingLab();
  else if(initial.startsWith('health visits'))loadHealthVisits();
  else if(initial.startsWith('health reports'))loadReport();
}
const stageGuide={Pregnancy:'Keep your appointment questions and movement observations together.',Newborn:'Keep feeds, sleep, nappy changes and health visits together for your newborn check-ups.',Baby:'Record new skills, feeding changes and measurements as your baby grows.',Toddler:'Capture first words, play and everyday routines to share at care visits.',Child:'Keep school milestones, health appointments and activity notes in one place.',Teen:'Discuss privacy and consent together before adding adolescent care notes.',Adult:'Review consent and access with the adult before continuing a shared record.'};
function Growth({p,entries,canEdit,add,mutate,toast}){
  const info=profileInfo(p);
  const latestWeight=entries.find(e=>e.type==='weight');
  const latestHeight=entries.find(e=>e.type==='height');
  return <div className="stack">
    <section className="card growth-overview">
      <div className="growth-hero-main">
        <Avatar id={p.avatar||(p.kind==='pregnancy'?'moon':'bear')}/>
        <div><span className="pill">{info.stage}</span><h2>{p.name}</h2><p className="contextline">{info.age} · {p.kind==='pregnancy'?'Due':'Born'} {dateLabel(p.date)}</p></div>
      </div>
      {(latestWeight||latestHeight)&&<div className="growth-kpis">
        {latestWeight&&<div className="growth-kpi kpi-mint"><small>Latest weight</small><strong>{latestWeight.value} kg</strong></div>}
        {latestHeight&&<div className="growth-kpi kpi-blue"><small>Latest height</small><strong>{latestHeight.value} cm</strong></div>}
      </div>}
    </section>
    <GrowthMeasurements key={p.id} {...{p,entries,canEdit,add,mutate,toast}}/>
    <section className="card stack growth-care-card"><h2>{info.stage} care</h2><p>{stageGuide[info.stage]}</p>
      <p className="contextline">Age determines the stage shown. Growth values come from dated measurements. A clinician can assess development and interpret growth.</p>
      <a href={p.kind==='pregnancy'?guides.pregnancy:guides.parent} rel="noreferrer" target="_blank" className="link">Australian family guidance <ArrowUpRight size={14}/></a>
    </section>
  </div>;
}
function SectionHeading({icon,colour='violet',title,children}){
  return <div className="section-heading">
    <Tile icon={icon} colour={colour}/>
    <h2>{title}</h2>
    {children}
  </div>;
}

function Planner({reminders,openRem,tick,state}){
  const [done,setDone]=useState(false);
  const [cat,setCat]=useState('All');
  const catGroups={
    All:()=>true,
    Feeding:r=>r.category==='Feeding',
    Health:r=>['Health','Medication','Vaccination','Appointment'].includes(r.category),
    Tasks:r=>!['Feeding','Health','Medication','Vaccination','Appointment'].includes(r.category),
  };
  const statusRows=reminders.filter(reminder=>reminder.done===done);
  const rows=statusRows.filter(catGroups[cat]||catGroups.All);
  const counts=reminders.reduce((acc,row)=>{
    acc[row.done?'complete':'upcoming']++;
    return acc;
  },{upcoming:0,complete:0});
  const dueCount=reminders.filter(r=>!r.done&&Date.parse(r.due)<=tick).length;
  return <section className="card stack planner-panel">
    <div className="spread">
      <SectionHeading icon={Bell} title="Family reminders">{dueCount>0&&<span className="pill planner-due">{dueCount} due</span>}</SectionHeading>
      <div className="seg" role="group" aria-label="Reminder status">
        <button className={!done?'sel':''} aria-pressed={!done} onClick={()=>setDone(false)}>Upcoming <span aria-hidden="true">{counts.upcoming}</span></button>
        <button className={done?'sel':''} aria-pressed={done} onClick={()=>setDone(true)}>Completed <span aria-hidden="true">{counts.complete}</span></button>
      </div>
    </div>
    <div className="planner-cat-tabs" role="group" aria-label="Reminder categories">
      {['All','Feeding','Health','Tasks'].map(name=><button key={name} type="button" aria-pressed={cat===name} className={cat===name?'pill sim-jump active':'pill sim-jump'} onClick={()=>setCat(name)}>{name}</button>)}
    </div>
    <p className="contextline">Reminder alerts appear while LifeLog is open. Times use Melbourne time.</p>
    <div className="planner-list">
      {rows.map(reminder=>{
        const claimant=state.members.find(person=>person.id===reminder.claimedBy);
        const due=!reminder.done&&Date.parse(reminder.due)<=tick;
        const catSlug=(reminder.category||'task').toLowerCase();
        return <button className={'profileChoice planner-item planner-cat-'+catSlug} onClick={()=>openRem(reminder)} key={reminder.id}>
          <Tile icon={reminder.done?Check:Bell} colour={reminder.done?'mint':'violet'}/>
          <span><strong>{reminder.title}</strong><small>{reminder.category} · {dateLabel(reminder.due)} · {clock(reminder.due)} · {claimant?'Claimed by '+claimant.name:reminder.assignee}</small></span>
          {due&&<span className="pill planner-due">Due</span>}
          <ChevronRight size={16}/>
        </button>;
      })}
    </div>
    {!rows.length&&<Empty>No {done?'completed':'upcoming'} reminders.</Empty>}
  </section>;
}
function CalmBreathBubble(){
  const [active,setActive]=useState(false);
  const [sec,setSec]=useState(0);
  useEffect(()=>{
    if(!active){setSec(0);return;}
    const id=setInterval(()=>setSec(s=>(s+1)%19),1000);
    return ()=>clearInterval(id);
  },[active]);
  const phase=sec<4?['Breathe in gently',4-sec,'inhale']:sec<11?['Hold softly',11-sec,'hold']:['Breathe out slowly',19-sec,'exhale'];
  return <div className="breath-widget">
    <div className={'breath-orb '+(active?'is-running is-'+phase[2]:'')} aria-live="polite">
      <span>{active?phase[1]+'s':'4-7-8'}</span>
    </div>
    <div className="breath-copy">
      <strong>{active?phase[0]:'Parent calm breath reset'}</strong>
      <small>An unhurried 4-7-8 breath rhythm when caregiving feels heavy. PANDA support: 1300 726 306.</small>
    </div>
    <button type="button" className="btn" aria-pressed={active} onClick={()=>setActive(!active)}>{active?'Pause breath':'Start breathing'}</button>
  </div>;
}

function Assistant({p,entries,reminders,openEntry,openRem,add,go,canEdit,state,setModal}){
  const [chat,setChat]=useState([]),[q,setQ]=useState(''),[listening,setListening]=useState(false),[speakReply,setSpeakReply]=useState(false),[voiceNote,setVoiceNote]=useState(''),end=useRef(),recRef=useRef(null);
  function speakOut(text){
    if(!speakReply||typeof window==='undefined'||!('speechSynthesis' in window))return;
    if(!speakLocal(text))setVoiceNote('No local English voice available. The answer is shown below.');
  }
  function submit(question){
    if(!question.trim())return;
    const reply=answer(question,p,entries,reminders,chat,state.handoffSeen?.[p.id],{sleepTimer:state.sleepTimers?.[p.id]});
    setChat(previous=>[...previous,{q:question,...reply}].slice(-20));
    setQ('');
    speakOut(reply.text);
  }
  function toggleVoiceInput(){
    if(listening){try{recRef.current?.stop();}catch{}setListening(false);return;}
    const rec=localRecognition();
    if(!rec){setVoiceNote('Local dictation is unavailable. Please type your question.');return;}
    setVoiceNote('');
    rec.lang=document.documentElement.lang||'en-AU';
    rec.interimResults=false;
    rec.onresult=e=>{const transcript=e.results?.[0]?.[0]?.transcript||'';if(transcript)submit(transcript);setListening(false);};
    rec.onerror=()=>{setListening(false);setVoiceNote('Voice input unavailable or blocked on this device.');};
    rec.onend=()=>setListening(false);
    recRef.current=rec;
    setListening(true);
    try{rec.start();}catch{setListening(false);}
  }
  useEffect(()=>()=>{endVoice(recRef);},[]);
  useEffect(()=>{if(chat.length)end.current?.scrollIntoView({block:'nearest'});},[chat]);
  return <div className="assistant-shell">
    <section className="card stack assistant assistant-primary">
      <div className="assistant-hero-bar">
        <div className="assistant-hero-id">
          <BrandMark/>
          <div>
            <h2>Ask about {p.name.split(' ')[0]}’s care</h2>
            <p className="contextline">Private voice &amp; session-memory support — clears when you lock or leave.</p>
          </div>
        </div>
        <div className="wrap" role="group" aria-label="Voice assistant controls">
          <button type="button" className="btn" aria-pressed={listening} onClick={toggleVoiceInput}>{listening?<MicOff size={15}/>:<Mic size={15}/>}{listening?'Stop listening':'Voice ask'}</button>
          <button type="button" className="btn" aria-pressed={speakReply} onClick={()=>setSpeakReply(v=>!v)}>{speakReply?<Volume2 size={15}/>:<VolumeX size={15}/>}{speakReply?'Voice replies on':'Read replies aloud'}</button>
          {chat.length>0&&<button type="button" className="btn" onClick={()=>setChat([])}>Clear session memory</button>}
        </div>
        {voiceNote&&<p role="status" className="contextline">{voiceNote}</p>}
      </div>
      <div className="assistant-prompts" role="group" aria-label="Suggested questions">{['Summarise today’s log','When was the last feed?','What was the latest weight?','Summarise sleep in the last 7 days','Help me prepare for a visit','I feel overwhelmed'].map(prompt=><button key={prompt} className="btn assistant-prompt-chip" onClick={()=>submit(prompt)}>{prompt}</button>)}</div>
      <div className="chat" aria-live="polite">{chat.length?chat.map((message,i)=>{
        const records=(message.recordIds||[]).map(id=>entries.find(row=>row.id===id)).filter(Boolean);
        const reminder=reminders.find(row=>row.id===message.reminderId);
        return <React.Fragment key={i}><p className="question">{message.q}</p>
        <div className="answer"><Sparkles size={15}/><div>{message.basis&&<small className="assistant-basis">{message.basis}</small>}<p>{message.text}</p>
            {canEdit&&message.draft&&<button className="btn" onClick={()=>setModal(message.draft)}>Review bottle</button>}
          {message.url&&<a href={message.url} target="_blank" rel="noreferrer">{message.sourceName||'Read the Australian source'} ↗</a>}
          {records.length>0&&<div className="assistant-records"><small>{message.matchedRecords>records.length?'Recent records used':'Records used'}</small>{records.map(row=><button className="link" key={row.id} onClick={()=>openEntry(row)}>{kinds[row.type].title} · {dateLabel(row.at)} · {clock(row.at)} <ArrowRight size={14}/></button>)}</div>}
          {reminder&&<button className="link" onClick={()=>openRem(reminder)}>Open {reminder.title} <ArrowRight size={14}/></button>}
        </div></div>
      </React.Fragment>;})
      :<div className="answer assistant-welcome"><Sparkles size={16}/><div><small className="assistant-basis">Ready on this device</small><p>Tap a prompt above or ask anything about {p.name.split(' ')[0]}’s bottles, nappies, sleep patterns, growth check-ups, or support when feeling overwhelmed.</p></div></div>}<div ref={end}/></div>
      <form onSubmit={e=>{e.preventDefault();submit(q);}} className="ask assistant-composer">
        <input aria-label="Assistant question" value={q} maxLength={400} onChange={e=>setQ(e.target.value)} placeholder="Ask a parenting or log question…"/>
        <button className="primary" aria-label="Send question" disabled={!q.trim()}><Send size={16}/></button>
      </form>
      <div className="assistant-actions" role="group" aria-label="Quick care shortcuts">
        <button type="button" className="btn" onClick={()=>canEdit?add('feed'):go('Feeding lab')}><Milk size={15}/>Log Feed</button>
        <button type="button" className="btn" onClick={()=>canEdit?add('symptom'):go('Daily log')}><Activity size={15}/>Log Symptom</button>
        <button type="button" className="btn" onClick={()=>go('Care planner')}><CalendarDays size={15}/>Set Reminder</button>
        <button type="button" className="btn" onClick={()=>go('Health reports')}><FileText size={15}/>View Report</button>
      </div>
      <AssistantIdeas state={state}/>
      <p className="contextline">Questions stay on this device and clear when you leave. For health advice call <a href="tel:1800022222">healthdirect on 1800 022 222</a>. In an emergency call <a href="tel:000">000</a>.</p>
    </section>
    <aside className="stack assistant-support-rail" aria-label="Calm parent & clinical support">
      <ConcernSupport key={p.id}/>
      <div className="card stack ems-support-card" role="region" aria-label="Public EMS and after-hours services">
        <strong>After-hours, Urgent Care &amp; Support</strong>
        <div className="ems-links-grid">
          <a className="btn" href="https://www.health.gov.au/find-a-medicare-ucc" target="_blank" rel="noreferrer">Medicare Urgent Care ↗</a>
          <a className="btn" href="tel:1800022222">After-Hours GP · 1800 022 222</a>
          <a className="btn" href="tel:131126">Poisons · 13 11 26</a>
          <a className="btn" href="tel:1300726306">PANDA · 1300 726 306</a>
          <a className="btn" href="tel:1800882436">Pregnancy &amp; Baby · 1800 882 436</a>
          <a className="btn" href="tel:131114">Lifeline 24/7 · 13 11 14</a>
        </div>
      </div>
      <CalmBreathBubble/>
    </aside>
  </div>;
}
function Team({state,setModal,owner}){
  return <section className="card stack team-panel">
    <div className="spread">
      <SectionHeading icon={UsersRound} title="Your care team"/>
      {owner&&<button className="btn" onClick={()=>setModal({kind:'member'})}><Plus size={15}/>Add caregiver</button>}
    </div>
    <ul className="team-roster">
      {state.members.map(member=>{
        const isMe=member.id===state.me.id;
        const scopeLabel=Array.isArray(member.allowedProfiles)
          ? member.allowedProfiles.map(id=>state.profiles.find(p=>p.id===id)?.name).filter(Boolean).join(', ')||'Scoped profiles'
          : 'All household profiles';
        return <li key={member.id} className="team-member">
          <Avatar id={state.memberAvatars?.[member.id]||(member.role==='owner'?'star':member.role==='editor'?'owl':'moon')}/>
          <div><strong>{member.name}</strong><small>{isMe?'Signed in as you · ':''}{scopeLabel}</small></div>
          <span className={'pill team-role role-'+member.role}>{member.role}</span>
          {owner&&member.role!=='owner'&&<button className="link" onClick={()=>setModal({kind:'revoke',id:member.id,name:member.name})}>Revoke</button>}
        </li>;
      })}
    </ul>
    <p className="contextline">Viewers read reports and logs. Editors also record care and manage reminders. Owners manage profiles, profile scoping and access across the family.</p>
  </section>;
}

function Privacy({setModal,owner}){
  const [auditEvents,setAuditEvents]=useState(null);
  const [auditError,setAuditError]=useState('');
  const [accountPlan,setAccountPlan]=useState(()=>loadAccountPlan());
  const [emailDraft,setEmailDraft]=useState('');
  const [accountMsg,setAccountMsg]=useState('');
  const locale=loadLocalePrefs();
  const protections=[
    [Database,'Encrypted records','Family records and caregiver names use authenticated AES-256-GCM encryption on the local server (LIFELOG_KEY_PATH supports separate key storage).'],
    [ImageOff,'No family media','LifeLog does not accept child photo or video uploads. When live product scanning is enabled, frames are processed on the device without saving photos.'],
    [ShieldCheck,'Private assistant','Questions stay in browser memory. No advertising, analytics or family-data training.'],
  ];
  function connectProvider(provider){
    setAccountMsg('');
    const fallbackEmail=provider==='apple'?'alex.bennett@icloud.example':provider==='google'?'alex.bennett@gmail.example':emailDraft;
    try{
      const next=linkLocalAccount(accountPlan,{provider,email:fallbackEmail,name:provider==='apple'?'Apple Account':provider==='google'?'Google Account':'Email Account'});
      setAccountPlan(next);
      setEmailDraft('');
      setAccountMsg(`Linked ${next.linkedAccount.provider} account (${next.linkedAccount.email}) on this device.`);
    }catch(err){setAccountMsg(err.message);}
  }
  function selectTier(tier){
    const next={...accountPlan,tier};
    setAccountPlan(next);saveAccountPlan(next);
  }
  function togglePregnancyPlus(){
    const next={...accountPlan,pregnancyPlus:!accountPlan.pregnancyPlus};
    setAccountPlan(next);saveAccountPlan(next);
  }
  function toggleAddon(addonId){
    if(addonId==='pregnancy_plus'){togglePregnancyPlus();return;}
    const next={...accountPlan,addons:{...(accountPlan.addons||{}),[addonId]:!accountPlan.addons?.[addonId]}};
    setAccountPlan(next);saveAccountPlan(next);
  }
  async function loadAudit(){
    setAuditError('');
    try{
      const r=await fetch('/api/audit',{cache:'no-store'});
      const data=await r.json();
      if(!r.ok)throw Error(data.error||'Audit log unavailable.');
      setAuditEvents(data.events);
    }catch(e){setAuditError(e.message);}
  }
  return <div className="stack">
    <section className="card stack privacy-panel">
      <div className="spread"><SectionHeading icon={ShieldCheck} colour="mint" title="Workspace protection"/><span className="pill linked-badge">AES-256-GCM Active</span></div>
      <div className="protection-grid">{protections.map(([Icon,title,description])=>
        <div className="protection-card" key={title}><Tile icon={Icon} colour="mint"/><h3>{title}</h3><p>{description}</p></div>
      )}</div>
    </section>
    <section className="card stack">
      <div className="spread">
        <SectionHeading icon={Crown} colour="violet" title="Account, Subscriptions & Pregnancy+ Add-on"/>
        <span className="pill">{accountPlan.linkedAccount?`Linked: ${accountPlan.linkedAccount.provider}`:'Local demo account'}</span>
      </div>
      <p className="contextline">Auto sign-up links your household workspace to Apple, Google or email (local preview — live OAuth &amp; App Store/Stripe billing require production credentials).</p>
      <div className="wrap" role="group" aria-label="Account sign-in providers">
        <button type="button" className="btn" onClick={()=>connectProvider('apple')}>Continue with Apple</button>
        <button type="button" className="btn" onClick={()=>connectProvider('google')}>Continue with Google</button>
      </div>
      <form className="wrap" onSubmit={e=>{e.preventDefault();connectProvider('email');}}>
        <input aria-label="Email address for account link" type="email" value={emailDraft} onChange={e=>setEmailDraft(e.target.value)} placeholder="parent@example.com"/>
        <button type="submit" className="btn"><Mail size={14}/>Link email</button>
      </form>
      {accountMsg&&<p role="status" className="contextline">{accountMsg}</p>}
      <div className="formgrid">
        {Object.values(PLANS).map(plan=><button key={plan.id} type="button" aria-pressed={accountPlan.tier===plan.id} className={'card stack '+(accountPlan.tier===plan.id?'track-selected':'')} onClick={()=>selectTier(plan.id)} style={{textAlign:'left'}}>
          <div className="spread"><strong>{plan.name} {plan.badge?<small className="pill">{plan.badge}</small>:null}</strong><span className="pill">{plan.audMonthly===0?'Free':`${formatLocalPrice(plan.audMonthly,locale.country)}/mo`}</span></div>
          <small className="contextline">{plan.summary}</small>
          {plan.audYearly&&<small className="contextline">Annual saver: {formatLocalPrice(plan.audYearly,locale.country)}/year</small>}
        </button>)}
      </div>
      <div className="stack" style={{gap:10,paddingTop:6}} role="group" aria-label="Optional monthly add-ons">
        <strong>Optional Add-ons (Included automatically in Complete Care Bundle)</strong>
        {ADDONS.map(addon=>{
          const enabled=accountPlan.tier==='complete'||(addon.id==='pregnancy_plus'?accountPlan.pregnancyPlus:Boolean(accountPlan.addons?.[addon.id]));
          return <div className="spread" key={addon.id} style={{gap:12,padding:'10px 12px',borderRadius:14,border:'1px solid var(--ll-border)'}}>
            <div><strong>{addon.name} ({formatLocalPrice(addon.audMonthly,locale.country)}/mo)</strong><p className="contextline">{addon.summary}</p></div>
            <button type="button" className="btn" aria-pressed={enabled} onClick={()=>toggleAddon(addon.id)}>{accountPlan.tier==='complete'?'Included in Bundle':enabled?'Active':'Enable Add-on'}</button>
          </div>;
        })}
      </div>
    </section>
    <section className="card stack">
      <SectionHeading icon={LockKeyhole} title="Access controls &amp; encrypted backups"/>
      <p>Use your key to reopen this family on an authorised browser. Owners can export or restore passphrase-wrapped AES-256-GCM backups.</p>
      <div className="wrap">
        {owner&&<button className="btn" onClick={()=>setModal({kind:'key'})}><KeyRound size={15}/>Manage owner key</button>}
        <button className="btn" onClick={()=>setModal({kind:'lock'})}><LockKeyhole size={15}/>Lock workspace</button>
        {owner&&<button className="btn" onClick={()=>setModal({kind:'backup'})}><Download size={15}/>Export encrypted backup</button>}
        {owner&&<button className="btn" onClick={()=>setModal({kind:'restore'})}><Upload size={15}/>Restore backup</button>}
        {owner&&<button className="btn" onClick={loadAudit}><History size={15}/>Security audit log</button>}
      </div>
      {auditError&&<p role="alert" className="error">{auditError}</p>}
      {auditEvents&&<div className="stack">
        <h3>Recent security events ({auditEvents.length})</h3>
        {!auditEvents.length?<Empty>No security events recorded yet.</Empty>:auditEvents.slice(0,20).map(ev=>
          <div key={ev.id} className="reportrow"><small>{dateLabel(ev.at)} {clock(ev.at)}</small><b>{ev.action}</b><span>{ev.detail}</span><small>{ev.actor}</small></div>
        )}
      </div>}
    </section>
    <section className="card stack" aria-label="Terms of Service, Privacy and Clinical Safety">
      <SectionHeading icon={ShieldCheck} title="Terms of Service, Privacy (APP) &amp; Clinical Safety"/>
      <p className="contextline"><strong>Privacy &amp; Encryption:</strong> Encrypted at rest (AES-256-GCM), CSRF &amp; household isolation enforced, zero third-party ad trackers, zero AI training on family records, and zero child photo/video retention.</p>
      <p className="contextline"><strong>Non-Diagnostic Medical Disclaimer:</strong> LifeLog is not a medical device and does not diagnose, prescribe, or replace your GP, midwife, paediatrician, or Triple Zero (000). Pre-launch independent legal, clinical, and penetration testing sign-off is required before public release.</p>
    </section>
  </div>;
}
function Appearance({preferences}){
  const {dark,setDark,motion,setMotion,palette,setPalette}=preferences;
  return <section className="card stack appearance-controls">
    <div className="appearance-row">
      <div><h2>Colour theme</h2><p className="contextline">Applies on this device.</p></div>
      <div className="seg" role="group" aria-label="Colour theme">
        <button type="button" className={dark?'':'sel'} aria-pressed={!dark} onClick={()=>setDark(false)}>Light</button>
        <button type="button" className={dark?'sel':''} aria-pressed={dark} onClick={()=>setDark(true)}>Dark</button>
      </div>
    </div>
    <fieldset className="palette-picker">
      <legend>Animated theme</legend>
      <div className="palette-options">
        {palettes.map(({id,label,detail})=><label className="palette-option" key={id} data-swatch={id}>
          <input type="radio" name="palette" value={id} checked={palette===id} onChange={()=>setPalette(id)}/>
          <span className="palette-swatch" aria-hidden="true"><Scene palette={id}/><BrandMark palette={id}/></span>
          <span><strong>{label}</strong><small>{detail}</small></span>
        </label>)}
      </div>
    </fieldset>
    <label className="appearance-row">
      <span><strong>Interface animation</strong><small>Movement follows your device’s reduced-motion setting.</small></span>
      <input type="checkbox" checked={motion} onChange={event=>setMotion(event.target.checked)}/>
    </label>
  </section>;
}

const pages={
  'Daily log':Timeline,
  'Growth & profile':Growth,
  'Pregnancy studio':Pregnancy,
  'Health reports':Report,
  'Family achievements':FamilyAchievements,
  'LifeLog assistant':Assistant,
  'Care team':Team,
  'Privacy & access':Privacy,
  Appearance,
  'Feeding lab':FeedingLab,
  'Baby catalogue':Catalogue,
  'Connected devices':Devices,
  'Sleep tracker':SleepTracker,
  'Storybooks':lazy(()=>import('./StoryLibrary.jsx')),
  'Sleep sounds':SleepSounds,
  'Health visits':HealthVisits,
};

export default function Pages(props){
  if(props.page==='Care planner'){
    return <div className="stack"><Planner {...props}/><ReminderSettings alerts={props.alerts} csrf={props.state?.csrf}/></div>;
  }
  const Page=pages[props.page];
  return Page?<Suspense fallback={<p className="contextline" role="status">Opening view…</p>}><Page key={props.page==='LifeLog assistant'?props.p.id:undefined} {...props}/></Suspense>:null;
}
