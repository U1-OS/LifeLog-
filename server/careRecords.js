import {randomUUID} from 'node:crypto';
import {recordAudit} from './store.js';
import {fields,str,choice,instant,profileDate,entry,fail} from './validation.js';
import {nextDue,sleepFeedOptions,sleepHealthOptions} from '../src/domain.js';
import {amendEntry} from './entryHistory.js';
import {updateBirthPlan} from './pregnancyPlan.js';
import {DOCTOR_ROLES} from '../src/australianDoctors.js';

// A caregiver can say when a sleep began or ended, up to a day ago.
function sleepMoment(value,now){
 if(value===undefined)return new Date(now).toISOString();
 const at=instant(value),ms=Date.parse(at);
 if(ms>now+60000)fail(400,'Choose a time that has already passed.');
 if(ms<now-86400000)fail(400,'Choose a time within the last 24 hours.');
 return ms>now?new Date(now).toISOString():at;
}

export function writeCareRecord({store,path,b,m,members,canAccessProfile}){
 if(m.role==='viewer')fail(403,'Read-only access.');
 let entryId;
 store.mutate(m.family,s=>{
 if(path==='/api/profile'){if(m.role!=='owner')fail(403,'Owner access required.');fields(b,['name','kind','date']);if(s.profiles.length>=20)fail(400,'Profile limit reached.');const kind=choice(b.kind,['born','pregnancy']);s.profiles.push({id:randomUUID(),name:str(b.name,48),kind,date:profileDate(b.date,kind)});return;}
 const p=s.profiles.find(p=>p.id===b.profile);if(!p)fail(404,'Profile unavailable.');
 if(!canAccessProfile(p.id))fail(403,'You do not have access to this profile.');
 if(path==='/api/profile-update'){fields(b,['profile','name','date']);if(b.name!==undefined)p.name=str(b.name,48);if(b.date!==undefined)p.date=profileDate(b.date,p.kind);recordAudit(s,m,'PROFILE_UPDATED',{profile:p.id});return;}
 if(path==='/api/profile-delete'){if(m.role!=='owner')fail(403,'Owner access required.');fields(b,['profile']);if(s.profiles.length<=1)fail(400,'Keep at least one family profile.');s.profiles=s.profiles.filter(x=>x.id!==p.id);s.entries=s.entries.filter(e=>e.profile!==p.id);s.reminders=s.reminders.filter(r=>r.profile!==p.id);if(s.sleepTimers)delete s.sleepTimers[p.id];if(s.feedTimers)delete s.feedTimers[p.id];if(s.doctors)s.doctors=s.doctors.filter(d=>d.profile!==p.id);recordAudit(s,m,'PROFILE_DELETED',{profile:p.id});return;}
 if(path==='/api/birth'){if(m.role!=='owner')fail(403,'Owner access required.');fields(b,['profile','date','name']);if(p.kind!=='pregnancy')fail(400,'Birth already recorded.');const born=profileDate(b.date,'born');if(Math.abs(Date.parse(born)-Date.parse(p.date))>280*86400000)fail(400,'Check birth date against due date.');p.dueDate=p.date;p.date=born;p.kind='born';p.name=str(b.name,48);}
 else if(path==='/api/sleep-start'){
   fields(b,['profile','sleepKind','feedBefore','sleepHealth','detail','startedAt']);
   if(p.kind!=='born')fail(400,'Select a child profile to track sleep.');
   const sleepKind=b.sleepKind===undefined?undefined:choice(b.sleepKind,['nap','night']);
   const feedBefore=b.feedBefore&&b.feedBefore!==''?choice(b.feedBefore,Object.keys(sleepFeedOptions)):undefined;
   const sleepHealth=b.sleepHealth&&b.sleepHealth!==''?choice(b.sleepHealth,Object.keys(sleepHealthOptions)):undefined;
   const detail=b.detail?str(b.detail,180,0):undefined;
   const at=sleepMoment(b.startedAt,Date.now());
   s.sleepTimers??={};
   s.sleepTimers[p.id]??={id:randomUUID(),at,by:m.name,sleepKind,feedBefore,sleepHealth,detail};
 }
 else if(path==='/api/sleep-end'){
   fields(b,['profile','id','feedBefore','sleepHealth','detail','endedAt']);
   const timer=s.sleepTimers?.[p.id];
   if(!timer||timer.id!==b.id)return;
   if(s.entries.length>=50000)fail(400,'Local demo capacity reached.');
   const at=sleepMoment(b.endedAt,Date.now());
   if(b.endedAt!==undefined&&at<=timer.at)fail(400,'The wake time must be after the sleep started.');
   const minutes=Math.max(1,Math.round((Date.parse(at)-Date.parse(timer.at))/60000));
   const feedBefore=b.feedBefore&&b.feedBefore!==''?choice(b.feedBefore,Object.keys(sleepFeedOptions)):timer.feedBefore;
   const sleepHealth=b.sleepHealth&&b.sleepHealth!==''?choice(b.sleepHealth,Object.keys(sleepHealthOptions)):timer.sleepHealth;
   const noteText=b.detail?str(b.detail,180,0):timer.detail;
   entryId=randomUUID();
   s.entries.push({id:entryId,profile:p.id,type:'sleep',at,recordedAt:new Date().toISOString(),value:minutes,detail:noteText||'Timed sleep',by:m.name,startedAt:timer.at,startedBy:timer.by,sleepKind:timer.sleepKind,feedBefore,sleepHealth});
   delete s.sleepTimers[p.id];
 }
 else if(path==='/api/sleep-cancel'){
   fields(b,['profile','id']);
   if(s.sleepTimers?.[p.id]?.id===b.id)delete s.sleepTimers[p.id];
 }
 else if(path==='/api/pregnancy-plan')updateBirthPlan(b,p);
 else if(path==='/api/feed-start'){
   fields(b,['profile','kind','side']);
   if(p.kind!=='born')fail(400,'Select a child profile to track feeding.');
   const kind=choice(b.kind,['breastfeed','pump']);
   const side=choice(b.side,['left','right','both']);
   s.feedTimers??={};
   const existing=s.feedTimers[p.id];
   if(existing&&existing.kind===kind){
     existing.side=side;
   }else{
     s.feedTimers[p.id]={id:randomUUID(),at:new Date().toISOString(),by:m.name,kind,side};
   }
 }
 else if(path==='/api/feed-end'){
   fields(b,['profile','id','value']);
   const timer=s.feedTimers?.[p.id];
   if(!timer||timer.id!==b.id)return;
   if(s.entries.length>=50000)fail(400,'Local demo capacity reached.');
   const at=new Date().toISOString();
   const minutes=Math.max(1,Math.round((Date.parse(at)-Date.parse(timer.at))/60000));
   const value=timer.kind==='pump'?(Number.isFinite(b.value)&&b.value>0?b.value:minutes):minutes;
   const sideLabel=timer.side==='left'?'Left side':timer.side==='right'?'Right side':'Both sides';
   entryId=randomUUID();
   s.entries.push({
     id:entryId,profile:p.id,type:timer.kind,at,recordedAt:at,value,
     detail:sideLabel+(timer.kind==='pump'?' · '+minutes+' min':''),
     by:m.name,startedAt:timer.at,startedBy:timer.by,side:timer.side,
   });
   delete s.feedTimers[p.id];
 }
 else if(path==='/api/entry'){
   const {requestId,...values}=b;
   if(requestId!==undefined){
     if(typeof requestId!=='string'||!/^[a-f0-9-]{36}$/.test(requestId))fail(400,'Invalid request identifier.');
     const saved=s.entries.find(row=>row.profile===p.id&&row.requestId===requestId);
     if(saved){entryId=saved.id;return;}
   }
   if(s.entries.length>=50000)fail(400,'Local demo capacity reached.');
   entryId=randomUUID();
   s.entries.push({...entry(values,p,m.name),id:entryId,requestId,recordedAt:new Date().toISOString()});
 }
 else if(['/api/entry-correct','/api/entry-hide','/api/entry-restore','/api/entry-undo'].includes(path))amendEntry(path,b,s,p,m.name);
 else if(path==='/api/doctor'){
   fields(b,['profile','name','role','clinic','suburb','phone','website','notes']);
   s.doctors??=[];
   if(s.doctors.length>=50)fail(400,'Linked doctor limit reached.');
   const name=str(b.name,80,1);
   const role=choice(b.role,DOCTOR_ROLES);
   const clinic=str(b.clinic||'',100,0);
   const suburb=str(b.suburb||'',80,0);
   const phone=str(b.phone||'',32,0);
   if(phone&&!/^[0-9+\s()-]{4,32}$/.test(phone))fail(400,'Enter a valid phone number.');
   let website=str(b.website||'',200,0);
   if(website){
     let parsed;
     try{parsed=new URL(website);}catch{fail(400,'Enter an https:// clinic website link.');}
     if(parsed.protocol!=='https:')fail(400,'Enter an https:// clinic website link.');
     website=parsed.href;
   }
   const notes=str(b.notes||'',180,0);
   const exists=s.doctors.find(d=>d.profile===p.id&&d.name.toLowerCase()===name.toLowerCase()&&(d.clinic||'').toLowerCase()===clinic.toLowerCase());
   if(!exists){
     s.doctors.push({id:randomUUID(),profile:p.id,name,role,clinic,suburb,phone,website,notes,linkedAt:new Date().toISOString(),by:m.name});
     recordAudit(s,m.name,'DOCTOR_LINKED','Linked '+name+' to '+p.name);
   }
 }
 else if(path==='/api/doctor-remove'){
   fields(b,['profile','id']);
   s.doctors??=[];
   const before=s.doctors.length;
   s.doctors=s.doctors.filter(d=>!(d.profile===p.id&&d.id===b.id));
   if(s.doctors.length===before)fail(404,'Doctor record unavailable.');
   recordAudit(s,m.name,'DOCTOR_UNLINKED','Removed linked doctor for '+p.name);
 }
 else if(path==='/api/reminder'){fields(b,['profile','title','category','due','repeat','assignee']);if(s.reminders.length>=2000)fail(400,'Reminder capacity reached.');const person=members().find(v=>v.id===b.assignee);if(!person&&b.assignee!=='')fail(400,'Choose a care team member.');s.reminders.push({id:randomUUID(),profile:p.id,title:str(b.title,80),category:choice(b.category,['Feeding','Sleep','Medication','Vaccination','Appointment','Task']),repeat:choice(b.repeat,['none','daily','weekly']),due:instant(b.due),assignee:person?.name||'Shared',assigneeId:person?.id||null,done:false});}
 else if(path==='/api/task-claim'||path==='/api/task-release'){
   fields(b,['profile','id','due']);
   const task=s.reminders.find(r=>r.profile===p.id&&r.id===b.id&&r.category==='Task');
   if(!task)fail(404,'Task unavailable.');
   if(task.done||task.due!==b.due)fail(409,'This task changed. Reopen it to see the latest details.');
   const claimedBy=task.claimedBy&&members().find(person=>person.id===task.claimedBy);
   if(path==='/api/task-release'){
     if(claimedBy&&claimedBy.id!==m.id&&m.role!=='owner')fail(403,'Only the claimant or family owner can release this task.');
     delete task.claimedBy;
   }else{
     if(claimedBy&&claimedBy.id!==m.id)fail(409,'Another caregiver already claimed this task.');
     task.claimedBy=m.id;
   }
 }
 else if(path==='/api/complete'||path==='/api/snooze'){
   fields(b,['profile','id','due']);
   const r=s.reminders.find(r=>r.profile===p.id&&r.id===b.id);
   if(!r)fail(404,'Reminder unavailable.');
   if(r.done||r.due!==b.due)return;
   if(path==='/api/snooze'){
     r.scheduledDue??=r.due;
     r.due=new Date(Math.max(Date.now(),Date.parse(r.due))+15*60000).toISOString();
   } else {
     if(r.repeat==='none')r.done=true;
     else r.due=nextDue({...r,due:r.scheduledDue??r.due},Date.now());
     delete r.scheduledDue;
     delete r.claimedBy;
   }
 }
 else fail(404,'Action unavailable.');
 });
 return {ok:true,entryId};
}
