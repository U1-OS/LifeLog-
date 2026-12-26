import {test,before,after} from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,rmSync,readFileSync,statSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';import {createApp} from '../server/main.js';import {openStore} from '../server/store.js';import {fetchCityWeather} from '../server/weather.js';import {localDay,shiftDay} from '../src/domain.js';
import {randomUUID} from 'node:crypto';
let dir,app,base,owner,other,profile;
async function call(path,body,ctx={},headers={}){const req={method:body===undefined?'GET':'POST',headers:{origin:base,'content-type':'application/json',cookie:ctx.cookie||'','x-csrf-token':ctx.csrf||'',...headers}};if(body!==undefined)req.body=JSON.stringify(body);const res=await fetch(base+'/api/'+path,req);return {status:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0],headers:res.headers};}
async function login(path='demo',body={}){const a=await call(path,body);assert.equal(a.status,200);const c={cookie:a.cookie};const st=await call('state',undefined,c);return {...c,...st.data};}
before(async()=>{dir=mkdtempSync(join(tmpdir(),'lifelog-test-'));app=createApp(dir);await new Promise(r=>app.server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+app.server.address().port;owner=await login();other=await login();profile=owner.profiles[0].id;});
after(async()=>{await new Promise(r=>app.server.close(r));rmSync(dir,{recursive:true,force:true});});
test('records require a session, correct origin and CSRF token',async()=>{assert.equal((await call('state')).status,401);assert.equal((await call('profile',{},owner,{origin:'https://elsewhere.invalid'})).status,403);assert.equal((await call('profile',{},owner,{'x-csrf-token':''})).status,403);});
test('isolated households, forbidden camera and cache controls',async()=>{assert.notEqual(other.profiles[0].id,profile);assert.equal((await call('entry',{profile},other)).status,404);const r=await call('state',undefined,owner);assert.match(r.headers.get('permissions-policy'),/camera=\(\)/);assert.equal(r.headers.get('cache-control'),'no-store');});
test('fictional preview roster has no shared caregiver login credentials',()=>{
  assert.deepEqual(owner.members.map(({name,role})=>[name,role]).sort(),[
    ['Alex Bennett','owner'],['Morgan Bennett','editor'],['River Vale','viewer'],
  ]);
  const store=openStore(dir);
  try {
    for(const {id} of owner.members.filter(m=>m.role!=='owner')){
      assert.equal(store.db.prepare('SELECT credential FROM member WHERE id=?').get(id).credential,null);
    }
  } finally {store.db.close();}
});
test('all supported entry types save and retain authorship',async()=>{for(const [type,value] of Object.entries({feed:42,sleep:39,nappy:null,symptom:null,medication:null,vaccine:null,milestone:null,note:null,weight:3.4,height:50,kick:4,contraction:40})){const r=await call('entry',{profile,type,value,detail:'Fictional test observation',at:new Date().toISOString()},owner);assert.equal(r.status,200,type);}const r=await call('state',undefined,owner);assert.equal(r.data.entries.filter(e=>e.detail==='Fictional test observation'&&e.by==='Alex Bennett').length,12);});
test('rejects media fields, invalid measurements and invalid calendar dates',async()=>{const e={profile,type:'weight',value:3.4,detail:'',at:new Date().toISOString()};for(const v of [{...e,value:-1},{...e,image:'example'},{...e,at:'2026-02-30T01:00:00.000Z'},{...e,detail:'data:image/png;base64,example'}])assert.equal((await call('entry',v,owner)).status,400);assert.equal((await call('entry',{},owner,{'content-type':'image/png'})).status,415);assert.equal((await call('profile',{kind:'born',name:'Example',date:'2026-02-30'},owner)).status,400);});
test('viewer and editor scopes, owner and session revocation',async()=>{for(const role of ['viewer','editor']){const m=await call('member',{name:'Demo Carer',role},owner);const c=await login('login',{code:m.data.code});assert.equal(c.me.role,role);assert.equal((await call('key',{},c)).status,403);assert.equal((await call('profile',{name:'Demo',date:localDay(),kind:'born'},c)).status,403);const row={profile,type:'note',detail:'Fictional caregiver note',value:null,at:new Date().toISOString()};assert.equal((await call('entry',row,c)).status,role==='viewer'?403:200);assert.equal((await call('revoke',{id:m.data.id},owner)).status,200);assert.equal((await call('state',undefined,c)).status,401);assert.equal((await call('login',{code:m.data.code})).status,401);}});
test('owner-key rotation replaces both the calling session and every prior owner session',async()=>{
  const first=await call('key',{},other);
  assert.equal(first.status,200);
  const secondDevice=await login('login',{code:first.data.code});
  const callingState=await call('state',undefined,{cookie:first.cookie});
  const caller={cookie:first.cookie,csrf:callingState.data.csrf};
  const rotated=await call('key',{},caller);
  assert.equal(rotated.status,200);
  for(const prior of [other,caller,secondDevice]){
    assert.equal((await call('state',undefined,prior)).status,401);
  }
  assert.equal((await call('login',{code:first.data.code})).status,401);
  const newState=await call('state',undefined,{cookie:rotated.cookie});
  assert.equal(newState.status,200);
  assert.notEqual(newState.data.csrf,caller.csrf);
  assert.match((await call('logout',{},{cookie:rotated.cookie,csrf:newState.data.csrf})).headers.get('set-cookie'),/Max-Age=0/);
  assert.equal((await call('state',undefined,{cookie:rotated.cookie})).status,401);
});
test('birth transition retains pregnancy journal and due date',async()=>{const p=owner.profiles[1];const count=owner.entries.filter(e=>e.profile===p.id).length;assert.equal((await call('birth',{profile:p.id,name:'Demo Newborn',date:localDay()},owner)).status,200);const s=(await call('state',undefined,owner)).data;assert.equal(s.profiles[1].dueDate,p.date);assert.equal(s.entries.filter(e=>e.profile===p.id).length,count);assert.equal(s.profiles[1].kind,'born');});
test('repeated completion submissions advance a recurring reminder once',async()=>{const r=owner.reminders.find(r=>r.repeat==='daily'),req={profile,id:r.id,due:r.due};const both=await Promise.all([call('complete',req,owner),call('complete',req,owner)]);assert.ok(both.every(r=>r.status===200));const after=(await call('state',undefined,owner)).data.reminders.find(x=>x.id===r.id);assert.equal(Date.parse(after.due)-Date.parse(r.due),86400000);});
test('encrypted records persist on reopen, private files and fail-closed tamper detection',()=>{assert.ok(!readFileSync(join(dir,'family.sqlite')).includes('Hazel Bennett'));assert.equal(statSync(join(dir,'record.key')).mode&0o077,0);const s=openStore(dir);try{const id=s.db.prepare('SELECT family FROM member WHERE id=?').get(other.me.id).family;assert.equal(s.data(id).profiles[0].name,'Hazel Bennett');s.db.prepare('UPDATE family SET blob=zeroblob(64) WHERE id=?').run(id);assert.throws(()=>s.data(id));}finally{s.db.close();}});
test('prepared formula is validated and stored only with feeding entries', async()=>{
  const formula={label:'Sample label',per100:{energy:280,protein:1.7,fat:3.9,carbs:7.6}};
  const row={profile,type:'feed',value:45,detail:'Sample label',at:new Date().toISOString(),formula};
  assert.equal((await call('entry',row,owner)).status,200);
  assert.equal((await call('entry',{...row,type:'weight'},owner)).status,400);
  assert.equal((await call('entry',{...row,formula:{...formula,per100:{energy:280}}},owner)).status,400);
  const result=await call('state',undefined,owner);
  assert.deepEqual(result.data.entries.find(e=>e.formula)?.formula,formula);
});
test('sleep timer survives a reload and completes only once', async()=>{
  const before=(await call('state',undefined,owner)).data.entries.length;
  assert.equal((await call('sleep-start',{profile,sleepKind:'night'},owner)).status,200);
  const timer=(await call('state',undefined,owner)).data.sleepTimers[profile];
  assert.equal((await call('sleep-start',{profile},owner)).status,200);
  assert.equal((await call('state',undefined,owner)).data.sleepTimers[profile].id,timer.id);
  await Promise.all([call('sleep-end',{profile,id:timer.id},owner),call('sleep-end',{profile,id:timer.id},owner)]);
  const after=(await call('state',undefined,owner)).data;
  assert.equal(after.sleepTimers[profile],undefined);
  assert.equal(after.entries.length,before+1);
  assert.equal(after.entries.find(entry=>entry.detail==='Timed sleep').startedAt,timer.at);
  assert.equal(after.entries.find(entry=>entry.detail==='Timed sleep').sleepKind,'night');
});
test('care entry retries, corrections, undo and restore preserve authorship and history',async()=>{
  const requestId=randomUUID(), at=new Date().toISOString();
  const original={profile,type:'feed',value:40,detail:'Fictional retry feed',at,requestId};
  await Promise.all([call('entry',original,owner),call('entry',original,owner)]);
  const get=async()=>(await call('state',undefined,owner)).data.entries.filter(row=>row.requestId===requestId);
  let [row]=await get();assert.equal((await get()).length,1);
  const base={profile,id:row.id};
  assert.equal((await call('entry-correct',{...base,revision:0,at,value:48,detail:'Fictional correction'},owner)).status,200);
  assert.equal((await call('entry-correct',{...base,revision:0,at,value:49,detail:'Stale correction'},owner)).status,409);
  [row]=await get();assert.equal(row.by,'Alex Bennett');assert.equal(row.history[0].previous.value,40);
  assert.equal((await call('entry-undo',{...base,revision:1},owner)).status,200);
  assert.equal((await call('entry-hide',{...base,revision:2},owner)).status,200);
  [row]=await get();assert.equal(row.archived,true);assert.equal(row.value,40);
  assert.equal((await call('entry-restore',{...base,revision:3},owner)).status,200);
  [row]=await get();assert.equal(row.archived,false);assert.equal(row.history.length,4);
});
test('snooze postpones a reminder once and preserves its recurrence anchor',async()=>{
  const state=(await call('state',undefined,owner)).data;
  const r=state.reminders.find(row=>row.repeat==='daily');
  const original={profile,id:r.id,due:r.due};
  await Promise.all([call('snooze',original,owner),call('snooze',original,owner)]);
  const get=async()=>(await call('state',undefined,owner)).data.reminders.find(row=>row.id===r.id);
  const snoozed=await get();
  assert.equal(Date.parse(snoozed.due)-Date.parse(r.due),900000);
  assert.equal(snoozed.scheduledDue,r.due);
  await call('complete',{...original,due:snoozed.due},owner);
  assert.equal(Date.parse((await get()).due)-Date.parse(r.due),86400000);
});
test('task claims are exclusive and handoff checkpoints are private to the caregiver',async()=>{
  const invitation=await call('member',{name:'Second Test Carer',role:'editor'},owner);
  const editor=await login('login',{code:invitation.data.code});
  const source=await call('reminder',{
    profile,title:'Pack a demo bag',category:'Task',repeat:'none',assignee:'',due:new Date(Date.now()+3600000).toISOString(),
  },owner);
  assert.equal(source.status,200);
  const before=(await call('state',undefined,editor)).data;
  const {id,due}=before.reminders.find(r=>r.title==='Pack a demo bag');
  const body={profile,id,due};
  const isolated=await login();
  assert.equal((await call('task-claim',body,isolated)).status,404);
  const claims=await Promise.all([call('task-claim',body,editor),call('task-claim',body,owner)]);
  assert.deepEqual(claims.map(r=>r.status).sort(),[200,409]);
  const checkpoint={profile,through:before.serverAt};
  assert.equal((await call('handoff-seen',checkpoint,editor)).status,200);
  assert.equal((await call('state',undefined,editor)).data.handoffSeen[profile],before.serverAt);
  assert.equal((await call('state',undefined,owner)).data.handoffSeen[profile],undefined);
  assert.equal((await call('task-release',body,owner)).status,200);
});

test('breastfeed side, live nursing timer, solids reaction and paginated entries work end-to-end',async()=>{
  assert.equal((await call('feed-start',{profile,kind:'breastfeed',side:'left'},owner)).status,200);
  const mid=(await call('state',undefined,owner)).data;
  assert.equal(mid.feedTimers[profile].side,'left');
  assert.equal((await call('feed-start',{profile,kind:'breastfeed',side:'right'},owner)).status,200);
  const timer=(await call('state',undefined,owner)).data.feedTimers[profile];
  assert.equal(timer.side,'right');
  assert.equal((await call('feed-end',{profile,id:timer.id},owner)).status,200);
  const after=(await call('state',undefined,owner)).data;
  assert.equal(after.feedTimers[profile],undefined);
  assert.ok(after.entries.some(e=>e.type==='breastfeed'&&e.side==='right'));

  const solidsRes=await call('entry',{
    profile,type:'solids',value:null,detail:'Mashed avocado',at:new Date().toISOString(),reaction:'none',
  },owner);
  assert.equal(solidsRes.status,200);

  const page1=await call('entries?profile='+profile+'&limit=3&offset=0',undefined,owner);
  assert.equal(page1.status,200);
  assert.equal(page1.data.entries.length,3);
  assert.ok(page1.data.total>=4);
});

test('per-profile caregiver scoping, audit logs, separated key path and encrypted backup restore',async()=>{
  const isolatedDir=mkdtempSync(join(tmpdir(),'lifelog-sep-'));
  const customKeyPath=join(tmpdir(),'lifelog-external-'+randomUUID()+'.key');
  const sepApp=createApp(isolatedDir,undefined,{keyPath:customKeyPath});
  await new Promise(r=>sepApp.server.listen(0,'127.0.0.1',r));
  const sepBase='http://127.0.0.1:'+sepApp.server.address().port;
  const sepCall=async(path,body,ctx={},headers={})=>{
    const req={method:body===undefined?'GET':'POST',headers:{origin:sepBase,'content-type':'application/json',cookie:ctx.cookie||'','x-csrf-token':ctx.csrf||'',...headers}};
    if(body!==undefined)req.body=JSON.stringify(body);
    const res=await fetch(sepBase+'/api/'+path,req);
    return {status:res.status,data:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};
  };
  try{
    const a=await sepCall('demo',{});
    const st=await sepCall('state',undefined,{cookie:a.cookie});
    const sepOwner={cookie:a.cookie,...st.data};
    assert.equal(statSync(customKeyPath).mode&0o077,0);

    const hazelId=sepOwner.profiles[0].id;
    const bumpId=sepOwner.profiles[1].id;
    const scoped=await sepCall('member',{name:'Nanny Jo',role:'editor',allowedProfiles:[hazelId]},sepOwner);
    assert.equal(scoped.status,200);
    const loginRes=await sepCall('login',{code:scoped.data.code});
    const carerState=await sepCall('state',undefined,{cookie:loginRes.cookie});
    assert.deepEqual(carerState.data.profiles.map(p=>p.id),[hazelId]);

    const denied=await sepCall('entry',{profile:bumpId,type:'note',value:null,detail:'Blocked',at:new Date().toISOString()},{cookie:loginRes.cookie,csrf:carerState.data.csrf});
    assert.equal(denied.status,403);

    sepApp.store.mutate(sepApp.store.db.prepare('SELECT family FROM member WHERE id=?').get(sepOwner.me.id).family,family=>{
      for(let index=0;index<7000;index++){
        family.entries.push({id:randomUUID(),profile:hazelId,type:'note',value:null,
          detail:'Fictional recovery validation entry '+index,at:new Date().toISOString(),by:'Fictional caregiver'});
      }
    });
    const backup=await sepCall('backup/export',{passphrase:'StrongBackupPass!99'},sepOwner);
    assert.equal(backup.status,200);
    assert.ok(backup.data.backup.ciphertext.length>2_000_000);

    const badRestore=await sepCall('backup/restore',{passphrase:'WrongPassphrase!11',backup:backup.data.backup},sepOwner);
    assert.equal(badRestore.status,400);

    const goodRestore=await sepCall('backup/restore',{passphrase:'StrongBackupPass!99',backup:backup.data.backup},sepOwner);
    assert.equal(goodRestore.status,200);

    const audit=await sepCall('audit',undefined,sepOwner);
    assert.equal(audit.status,200);
    assert.ok(audit.data.events.some(ev=>ev.action==='BACKUP_EXPORTED'));
  }finally{
    await new Promise(r=>sepApp.server.close(r));
    rmSync(isolatedDir,{recursive:true,force:true});
    rmSync(customKeyPath,{force:true});
  }
});


test('weather endpoint enforces auth and allowlisted Australian cities cleanly',async()=>{
  assert.equal((await call('weather?city=Melbourne')).status,401);
  assert.equal((await call('weather?city=UnknownCity',undefined,owner)).status,400);
  const w=await fetchCityWeather('Melbourne',async(u,opts)=>{
    assert.match(u,/api\.open-meteo\.com/);
    assert.equal(opts.redirect,'error');
    return new Response(JSON.stringify({
      current:{temperature_2m:21.4,apparent_temperature:20.8,weather_code:1},
      daily:{temperature_2m_min:[14.2],temperature_2m_max:[24.6]}
    }));
  });
  assert.equal(w.city,'Melbourne');
  assert.equal(w.temp,21.4);
  assert.equal(w.condition,'Mainly clear');
  await assert.rejects(()=>fetchCityWeather('Sydney',async()=>{throw Error('Offline');}),err=>err.status===503);
});

test('linked doctors save encrypted per profile, enforce https and reject viewer writes',async()=>{
  const badUrl=await call('doctor',{
    profile,name:'Dr BadUrl',role:'GP (General Practitioner)',website:'javascript:alert(1)',
  },owner);
  assert.equal(badUrl.status,400);

  const viewer=await login('login',{code:(await call('member',{name:'Doctor Viewer',role:'viewer'},owner)).data.code});
  const blocked=await call('doctor',{
    profile,name:'Dr Blocked',role:'GP (General Practitioner)',
  },viewer);
  assert.equal(blocked.status,403);

  const saved=await call('doctor',{
    profile,
    name:'Dr Maya Chen',
    role:'Paediatrician',
    clinic:'Melbourne Kids Clinic',
    suburb:'Carlton VIC 3053',
    phone:'03 9000 1234',
    website:'https://www.hotdoc.com.au/',
    notes:'Bulk billed newborns',
  },owner);
  assert.equal(saved.status,200);

  const st=(await call('state',undefined,owner)).data;
  const doc=st.doctors.find(d=>d.name==='Dr Maya Chen');
  assert.ok(doc);
  assert.equal(doc.clinic,'Melbourne Kids Clinic');

  const audit=(await call('audit',undefined,owner)).data;
  assert.ok(audit.events.some(ev=>ev.action==='DOCTOR_LINKED'));

  assert.equal((await call('doctor-remove',{profile,id:doc.id},owner)).status,200);
  assert.equal((await call('doctor-remove',{profile,id:doc.id},owner)).status,404);
  const after=(await call('state',undefined,owner)).data;
  assert.ok(!after.doctors.some(d=>d.id===doc.id));
});

test('dedicated mobile build is served separately at /mobile/', async () => {
  const redir = await fetch(base + '/mobile', { redirect: 'manual' });
  assert.equal(redir.status, 302);
  assert.equal(redir.headers.get('location'), '/mobile/');
  const mobileRes = await fetch(base + '/mobile/');
  assert.equal(mobileRes.status, 200);
  const html = await mobileRes.text();
  assert.match(html, /LifeLog Mobile/);
});
test('sleep times can be set after the fact, and a mistaken timer leaves no entry',async()=>{
  const profile=owner.profiles[0].id;
  const minutesAgo=n=>new Date(Date.now()-n*60000).toISOString();
  const timers=async()=>(await call('state',undefined,owner)).data.sleepTimers;
  const count=async()=>(await call('state',undefined,owner)).data.entries.filter(row=>row.type==='sleep').length;
  assert.equal((await call('sleep-start',{profile,startedAt:new Date(Date.now()+3600000).toISOString()},owner)).status,400);
  assert.equal((await call('sleep-start',{profile,startedAt:minutesAgo(1500)},owner)).status,400);
  const before=await count();
  assert.equal((await call('sleep-start',{profile,startedAt:minutesAgo(30)},owner)).status,200);
  let id=(await timers())[profile].id;
  assert.equal((await call('sleep-end',{profile,id,endedAt:minutesAgo(40)},owner)).status,400);
  const ended=await call('sleep-end',{profile,id,endedAt:minutesAgo(10)},owner);
  assert.equal(ended.status,200);
  const saved=(await call('state',undefined,owner)).data.entries.find(row=>row.id===ended.data.entryId);
  assert.equal(saved.value,20);
  assert.equal((await call('sleep-start',{profile},owner)).status,200);
  id=(await timers())[profile].id;
  assert.equal((await call('sleep-cancel',{profile,id:'other'},owner)).status,200);
  assert.ok((await timers())[profile]);
  assert.equal((await call('sleep-cancel',{profile,id},owner)).status,200);
  assert.equal((await timers())[profile],undefined);
  assert.equal(await count(),before+1);
});
