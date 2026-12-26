import test from 'node:test';
import assert from 'node:assert/strict';
import {contractionSession,clockLength,spokenLength} from '../src/labour.js';
import {countdown,gestation} from '../src/gestation.js';
import {computeSleepFeedSync,sleepGuide} from '../src/sleepSync.js';
import {averageLoggedSleep,sleepBlocks} from '../src/sleepSummary.js';
import {weekHighlight} from '../src/weekHighlights.js';
import {sizeComparison} from '../src/pregnancyReference.js';
import {readBirthPlan} from '../src/birthPlan.js';
import {updateBirthPlan} from '../server/pregnancyPlan.js';
import {localDay,shiftDay} from '../src/domain.js';

const now=Date.parse('2026-12-20T03:00:00.000Z');
const ago=minutes=>new Date(now-minutes*60000).toISOString();
const contraction=(startedMinutesAgo,seconds,extra={})=>({
  id:'c'+startedMinutesAgo,type:'contraction',value:seconds,at:new Date(now-startedMinutesAgo*60000+seconds*1000).toISOString(),...extra,
});

test('contractions are measured start to start and grouped into one session',()=>{
  const session=contractionSession([
    contraction(5,60),contraction(9,50),contraction(14,40),contraction(400,45),
    contraction(7,30,{archived:true}),{type:'note',at:ago(1)},
  ],now);
  assert.equal(session.rows.length,3);
  assert.deepEqual(session.rows.map(row=>row.intervalSeconds),[240,300,null]);
  assert.equal(session.hourCount,3);
  assert.equal(session.tenMinuteCount,2);
  assert.equal(session.averageSeconds,50);
  assert.equal(session.averageInterval,270);
});

test('an empty or single contraction session shows no invented interval',()=>{
  assert.deepEqual(contractionSession([],now),{rows:[],hourCount:0,tenMinuteCount:0,averageSeconds:null,averageInterval:null});
  assert.equal(contractionSession([contraction(3,45)],now).averageInterval,null);
  assert.equal(contractionSession([contraction(121,45)],now).rows.length,0);
  assert.equal(clockLength(3725),'1:02:05');
  assert.equal(clockLength(65),'1:05');
  assert.equal(spokenLength(null),'—');
  assert.equal(spokenLength(240),'4 min');
});

test('gestation and countdown use whole days around the due date',()=>{
  assert.equal(gestation(171),'24 weeks and 3 days pregnant');
  assert.equal(countdown(168),'16 weeks until the estimated due date');
  assert.equal(countdown(279),'1 day until the estimated due date');
  assert.equal(countdown(280),'Today is the estimated due date');
  assert.equal(countdown(283),'3 days past the estimated due date');
  assert.equal(sizeComparison(12).trimester,'First trimester');
  assert.equal(sizeComparison(13).trimester,'Second trimester');
});

test('every pregnancy week has a highlight linked to its Australian source',()=>{
  for(let week=1;week<=42;week++){
    const {points,sourceUrl}=weekHighlight(week);
    assert.ok(points.length&&points.every(Boolean));
    assert.match(sourceUrl,/^https:\/\/www\.pregnancybirthbaby\.org\.au\//);
    if(week>=5&&week<=40)assert.ok(sourceUrl.endsWith('week-'+week));
  }
});

test('awake guidance follows age, and never points to a time that has passed',()=>{
  const child=days=>({id:'baby',kind:'born',date:shiftDay(localDay(now),-days)});
  assert.equal(sleepGuide({kind:'pregnancy',date:'2027-01-01'}),null);
  assert.equal(computeSleepFeedSync(child(900),[],{},now),null);
  const sleep=minutes=>[{type:'sleep',value:60,at:ago(minutes)}];
  const check=minutes=>computeSleepFeedSync(child(10),sleep(minutes),{},now);
  assert.equal(check(20).status,'before');
  assert.equal(check(20).windowStartMs,now+40*60000);
  assert.equal(check(75).status,'within');
  assert.equal(check(170).status,'past');
  assert.equal(check(200).status,'unknown');
  assert.equal(check(200).windowStartMs,null);
  assert.equal(computeSleepFeedSync(child(10),[],{},now).status,'unknown');
  assert.equal(computeSleepFeedSync(child(10),sleep(20),{sleepTimers:{baby:{at:ago(5)}}},now).status,'asleep');
});

test('sleep averages leave out today and empty days',()=>{
  const daily=[{date:'a',minutes:0},{date:'b',minutes:600},{date:'c',minutes:800},{date:'today',minutes:90}];
  assert.deepEqual(averageLoggedSleep(daily,'today'),{minutes:700,days:2});
  assert.deepEqual(averageLoggedSleep([{date:'today',minutes:90}],'today'),{minutes:null,days:0});
});

test('sleep blocks split at Melbourne midnight and include a running timer',()=>{
  const night={id:'n',type:'sleep',sleepKind:'night',value:480,startedAt:'2026-12-19T11:00:00.000Z',at:'2026-12-19T19:00:00.000Z'};
  const [before]=sleepBlocks([night],'2026-12-19');
  assert.equal(before.from,22/24);
  assert.ok(Math.abs(before.size-2/24)<1e-9);
  const after=sleepBlocks([night,{...night,id:'x',archived:true}],'2026-12-20',{id:'t',at:ago(30)},now);
  assert.equal(after.length,2);
  assert.equal(after[0].from,0);
  assert.ok(Math.abs(after[0].size-.25)<1e-9);
  assert.equal(after[1].live,true);
});

test('birth plans change one part at a time and reject unknown fields',()=>{
  const profile={id:'p',kind:'pregnancy'};
  const update=change=>updateBirthPlan({profile:'p',...change},profile);
  update({preference:{key:'comfort',text:'Dim lights\nQuiet music'}});
  update({pack:{id:'baby-nappies',packed:true}});
  update({pack:{id:'baby-nappies',packed:true}});
  update({addItem:{group:'parent',label:'Favourite pillow'}});
  const [custom]=profile.birthPlan.custom;
  update({pack:{id:custom.id,packed:true}});
  let plan=readBirthPlan(profile);
  assert.equal(plan.preferences.comfort,'Dim lights\nQuiet music');
  assert.equal(plan.packedCount,2);
  update({removeItem:custom.id});
  plan=readBirthPlan(profile);
  assert.equal(plan.packedCount,1);
  for(const change of [{},{pack:{id:'nope',packed:true}},{pack:{id:'baby-nappies',packed:'yes'}},{removeItem:'baby-nappies'},
    {preference:{key:'__proto__',text:'x'}},{preference:{key:'comfort',text:'x'.repeat(601)}},{addItem:{group:'pets',label:'x'}},
    {removeItem:custom.id,pack:{id:'baby-nappies',packed:false}},{extra:1}]){
    assert.throws(()=>update(change),error=>error.status===400);
  }
  assert.throws(()=>updateBirthPlan({profile:'b',removeItem:'x'},{kind:'born'}),error=>error.status===400);
  assert.deepEqual(readBirthPlan({birthPlan:{preferences:{comfort:5},packed:'x',custom:[null,{id:1}]}}).preferences.comfort,'');
});
