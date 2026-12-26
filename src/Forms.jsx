import React,{useState} from 'react';
import {Plus,Check,KeyRound} from 'lucide-react';
import {Modal,AsyncForm,Tile,Avatar} from './ui.jsx';
import {kinds,profileInfo,dateLabel,clock,localDay,shiftDay,deviceTime,sleepFeedOptions,sleepHealthOptions} from './domain.js';
import {avatars} from './avatars.js';
import {EntryEditor,LogPicker,RecordHistory} from './EntryEditor.jsx';
export default function Forms({modal,close,state,p,selectProfile,setModal,mutate,toast,canEdit,owner,logout}){
 const [kind,setKind]=useState(modal.profileKind||'born'),[code,setCode]=useState('');
 const [avatar,setAvatar]=useState(modal.profile?p.avatar||'bear':state.memberAvatars?.[state.me.id]||'star');
 const [scopeAll,setScopeAll]=useState(true);
 const [scopedIds,setScopedIds]=useState(()=>state.profiles.map(pr=>pr.id));
 const titles={entry:'Add a care entry',logpicker:'Log care',editentry:'Correct care entry',removeentry:'Remove from timeline',reminder:'Add a reminder',remdetail:'Reminder details',detail:'Care entry',switch:'Family profiles',profile:'Add a fictional profile',editprofile:'Edit child profile',deleteprofile:'Delete profile',birth:'Record birth',member:'Add a caregiver',key:'Workspace access key',revoke:'Revoke caregiver access',lock:'Lock workspace',avatar:'Choose an avatar',backup:'Export encrypted backup',restore:'Restore encrypted backup'};
 const save=async(path,body,msg)=>{
   const result=await mutate(path,body);
   const undo=path==='entry'&&result.entryId?()=>mutate('entry-hide',{profile:body.profile,id:result.entryId,revision:0}):null;
   toast(result.queued?'Entry saved as a pending draft.':msg,undo);
   close();
 };
 let content;const k=modal.kind;
 if(k==='switch')content=<div className="stack">{state.profiles.map(f=><div key={f.id} className="stack" style={{gap:6}}><button className="profileChoice" onClick={()=>selectProfile(f.id)}><Avatar id={f.avatar}/><span><strong>{f.name}</strong><small>{profileInfo(f).age}</small></span>{p.id===f.id&&<Check size={16}/>}</button>{canEdit&&<div className="wrap" style={{paddingLeft:8}}><button type="button" className="btn" onClick={()=>setModal({kind:'editprofile',targetProfile:f})}>Edit {f.name.split(' ')[0]}</button>{owner&&state.profiles.length>1&&<button type="button" className="btn" onClick={()=>setModal({kind:'deleteprofile',targetProfile:f})}>Delete</button>}</div>}</div>)}{owner&&<div className="wrap"><button className="btn" onClick={()=>setModal({kind:'profile'})}><Plus size={15}/>Add profile</button><button className="btn" onClick={()=>setModal({kind:'avatar',profile:p.id})}>Change active profile avatar</button></div>}</div>;
if(k==='editprofile'&&modal.targetProfile){const tp=modal.targetProfile;content=<AsyncForm button="Save profile changes" save={v=>save('profile-update',{profile:tp.id,name:v.name,date:v.date},'Profile updated')}><label>Child name<input name="name" defaultValue={tp.name} maxLength={48} required/></label><label>{tp.kind==='pregnancy'?'Estimated due date':'Date of birth'}<input type="date" name="date" defaultValue={tp.date} required/></label></AsyncForm>;}
if(k==='deleteprofile'&&modal.targetProfile){const tp=modal.targetProfile;content=<AsyncForm button="Delete profile" save={async()=>{await save('profile-delete',{profile:tp.id},`${tp.name} deleted`);const next=state.profiles.find(x=>x.id!==tp.id);if(next)selectProfile(next.id);}}><p>Delete <strong>{tp.name}</strong> and its care entries from this local workspace? This cannot be undone.</p></AsyncForm>;}
 if(k==='avatar')content=<AsyncForm button="Save avatar" save={()=>save('avatar',{avatar,profile:modal.profile},'Avatar updated')}><p className="contextline">{modal.profile?p.name:state.me.name}</p><div className="avatar-grid" role="group" aria-label="Built-in avatars">{avatars.map(item=><button type="button" key={item.id} aria-pressed={avatar===item.id} onClick={()=>setAvatar(item.id)}><Avatar id={item.id}/><small>{item.label}</small></button>)}</div></AsyncForm>;
 if(k==='logpicker')content=<LogPicker pregnancy={p.kind==='pregnancy'} choose={type=>setModal({kind:'entry',type})}/>;
 if(k==='entry'||k==='editentry')content=<EntryEditor modal={modal} p={p} save={save} entries={state.entries.filter(row=>row.profile===p.id)} linkedDoctors={(state.doctors||[]).filter(d=>d.profile===p.id)}/>;
 if(k==='removeentry')content=<AsyncForm button="Remove entry" save={()=>save('entry-hide',{profile:p.id,id:modal.entry.id,revision:modal.entry.revision??0},'Entry removed. Restore it from the timeline.')}>
   <p>You can restore this entry from Recently removed in the timeline.</p>
 </AsyncForm>;
 if(k==='reminder')content=<AsyncForm button="Save reminder" save={v=>save('reminder',{...v,profile:p.id,due:new Date(v.due).toISOString()},'Reminder saved')}><label>Reminder title<input name="title" required maxLength="80" defaultValue={modal.title}/></label><div className="formgrid"><label>Category<select name="category" defaultValue={modal.category}>{['Feeding','Sleep','Medication','Vaccination','Appointment','Task'].map(c=><option key={c}>{c}</option>)}</select></label><label>Repeat<select name="repeat"><option value="none">Once</option><option value="daily">Every 24 hours</option><option value="weekly">Every 7 days</option></select></label></div><label>Due · device time<input type="datetime-local" name="due" required defaultValue={modal.due??deviceTime(Date.now()+3600000)}/></label><label>Assigned to<select name="assignee" defaultValue={modal.category==='Task'?'':state.me.id}><option value="">Shared · anyone</option>{state.members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label></AsyncForm>;
 if(k==='detail'){const e=modal.entry,revision={profile:p.id,id:e.id,revision:e.revision??0};content=<div className="stack"><Tile type={e.type}/><h3>{kinds[e.type].title}</h3><p>{e.value!=null?(e.type==='sleep'||e.type==='breastfeed'?e.value+' min':e.value+' '+kinds[e.type].unit):''} {e.detail}</p>{e.side&&<p className="contextline">Side: {e.side}</p>}{e.reaction&&<p className="contextline">Observed reaction: {e.reaction}</p>}{e.feedBefore&&e.feedBefore!=='none'&&<p className="contextline">Feed before sleep: {sleepFeedOptions[e.feedBefore]}</p>}{e.sleepHealth&&e.sleepHealth!=='none'&&<p className="contextline">Vomit / sickness check: {sleepHealthOptions[e.sleepHealth]}</p>}{e.wakes>0&&<p className="contextline">Night wakes recorded: {e.wakes}</p>}{e.bottle&&<p>{[e.bottle.label,e.bottle.scoops!=null?e.bottle.scoops+' scoops recorded':''].filter(Boolean).join(' · ')}</p>}<p className="contextline">{dateLabel(e.at)} · {clock(e.at)} · {e.by}</p><RecordHistory row={e}/>
   {canEdit&&(e.archived
     ? <AsyncForm button="Restore entry" save={()=>save('entry-restore',revision,'Entry restored')}/>
     : <div className="stack"><div className="wrap"><button className="btn" onClick={()=>setModal({kind:'editentry',entry:e})}>Correct entry</button><button className="btn" onClick={()=>setModal({kind:'removeentry',entry:e})}>Remove entry</button></div>{e.history?.at(-1)?.action==='Corrected'&&<AsyncForm button="Undo last correction" save={()=>save('entry-undo',revision,'Correction undone')}/>}</div>)}
 </div>;}
 if(k==='remdetail'){const r=modal.rem,claimant=state.members.find(person=>person.id===r.claimedBy),mine=claimant?.id===state.me.id;
 const taskAction=claimant?'task-release':'task-claim',taskBody={profile:p.id,id:r.id,due:r.due};
 content=<div className="stack"><h3>{r.title}</h3><p>{dateLabel(r.due)} · {clock(r.due)}</p><p className="contextline">{r.category} · {r.assignee} · {r.repeat==='none'?'One time':r.repeat}{r.scheduledDue?' · Snoozed':''}</p>
 {r.category==='Task'&&!r.done&&<p>{claimant?'Claimed by '+claimant.name:'Available to claim'}</p>}
 {canEdit&&!r.done&&<>
   {r.category==='Task'&&(!claimant||mine||owner)&&<AsyncForm button={claimant?'Release task':'Claim task'} save={()=>save(taskAction,taskBody,claimant?'Task released':'Task claimed')}/>}
   <AsyncForm button="Snooze 15 minutes" save={()=>save('snooze',{profile:p.id,id:r.id,due:r.due},'Reminder snoozed')}/>
   <AsyncForm button="Mark complete" save={()=>save('complete',{profile:p.id,id:r.id,due:r.due},r.repeat==='none'?'Reminder completed':'Next occurrence scheduled')}/>
 </>}</div>;}
 if(k==='profile'||k==='birth')content=<AsyncForm button={k==='birth'?'Record birth':'Create profile'} save={async v=>{if(k==='birth')await save('birth',{name:v.name,date:v.date,profile:p.id},'Birth recorded. The pregnancy journal is preserved.');else await save('profile',{name:v.name,date:v.date,kind},'Profile created');}}><p className="contextline">{k==='birth'?'Pregnancy entries will stay in this lifetime record.':'Use fictional demonstration details only.'}</p><label>Profile name<input name="name" maxLength="48" defaultValue={k==='birth'?p.name:''} required/></label>{k==='profile'&&<label>Life stage<select value={kind} onChange={e=>setKind(e.target.value)}><option value="born">Child or adult</option><option value="pregnancy">Pregnancy</option></select></label>}<label>{kind==='pregnancy'?'Estimated due date':'Date of birth'}<input type="date" name="date" required max={kind==='pregnancy'?shiftDay(localDay(),280):localDay()} defaultValue={localDay()}/></label></AsyncForm>;
 if(k==='member'||k==='key'){content=code?<div className="stack"><KeyRound/><p>Keep this key in a password manager. It grants {k==='key'?'owner':'caregiver'} access to this demo family.</p><input aria-label="Generated access key" readOnly value={code} onFocus={e=>e.target.select()}/><button className="primary" onClick={close}>Done</button></div>:<AsyncForm button={k==='member'?'Create caregiver key':'Generate new key'} save={async v=>{
   const payload=k==='member'?{name:v.name,role:v.role,allowedProfiles:scopeAll?null:scopedIds}:{};
   setCode((await mutate(k==='member'?'member':'key',payload)).code);
 }}>{k==='member'?<><label>Fictional caregiver name<input name="name" maxLength="48" required/></label><label>Access level<select name="role"><option value="viewer">Viewer · read records</option><option value="editor">Editor · log care and manage reminders</option></select></label><fieldset className="quiet-hours"><legend>Profile access</legend><label className="quiet-toggle"><input type="checkbox" checked={scopeAll} onChange={e=>setScopeAll(e.target.checked)}/>All household profiles</label>{!scopeAll&&state.profiles.map(pr=><label key={pr.id} className="quiet-toggle"><input type="checkbox" checked={scopedIds.includes(pr.id)} onChange={e=>setScopedIds(old=>e.target.checked?[...old,pr.id]:old.filter(x=>x!==pr.id))}/>{pr.name}</label>)}</fieldset></>:<p>Generate an owner key to reopen this family after locking. Generating a new key replaces your previous key and signs out your other owner sessions.</p>}</AsyncForm>;}
 if(k==='backup')content=<AsyncForm button="Download encrypted backup" save={async v=>{
   const {backup}=await mutate('backup/export',{passphrase:v.passphrase});
   const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
   const url=URL.createObjectURL(blob);
   const a=document.createElement('a');a.href=url;a.download='lifelog-encrypted-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);
   toast('Encrypted backup downloaded.');close();
 }}><p className="contextline">Choose a strong backup passphrase (10+ characters). The exported file is AES-256-GCM encrypted.</p><label>Backup passphrase<input name="passphrase" type="password" minLength={10} required autoComplete="new-password"/></label></AsyncForm>;
 if(k==='restore')content=<AsyncForm button="Restore encrypted backup" save={async v=>{
   let parsed;
   try{parsed=JSON.parse(await v.backupFile.text());}
   catch{throw Error('Choose a valid encrypted backup JSON file.');}
   await mutate('backup/restore',{passphrase:v.passphrase,backup:parsed});
   toast('Family vault restored from encrypted backup.');close();
 }}><p className="contextline">Restoring replaces the current family records. Caregiver accounts and their access settings stay in this workspace. Export an encrypted copy first if you need to keep the current records.</p><label>Encrypted backup file<input type="file" name="backupFile" accept=".json,application/json" required/></label><label><input type="checkbox" required/>Replace the current family records</label><label>Backup passphrase<input name="passphrase" type="password" minLength={10} required autoComplete="off"/></label></AsyncForm>;
 if(k==='revoke')content=<AsyncForm button="Revoke access" save={()=>save('revoke',{id:modal.id},'Access revoked')}><p>Remove {modal.name}’s access key and active sessions for this family.</p></AsyncForm>;
 if(k==='lock')content=<AsyncForm button="Lock now" save={logout}><p>Keep your access key before locking. You will need it to reopen this family.</p>{owner&&<button className="link" type="button" onClick={()=>setModal({kind:'key'})}>Generate an owner key</button>}</AsyncForm>;
 return <Modal title={titles[k]} close={close}>{content}</Modal>;
}
