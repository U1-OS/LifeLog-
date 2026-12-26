import {careQuestion,careSources} from './careQuestions.js';
import {handoffUpdates} from './handoff.js';
import {sleepMinutesOnDay,guides,kinds,localDay,profileInfo,shiftDay,clock,dateLabel,duration,recent} from './domain.js';
import {measure,nutritionSummary} from './feeding.js';
// A small multinomial naïve Bayes classifier trained solely on fixed synthetic phrases.
// The browser scores a question transiently. User text never updates the classifier.
const corpus={
 anxiety:['I feel anxious overwhelmed worried exhausted scared stressed lonely','help me cope with parenting anxiety panic worry','I need emotional support as a parent'],
 logs:['summarise our day show daily summary recent activity records today','how many feeds sleeps and nappies did I log','tell me what is in my logbook'],
 visit:['prepare questions for a doctor visit appointment GP paediatrician','what to bring for my appointment health report','prepare for my next care visit'],
 vaccines:['vaccination immunisation vaccines schedule immunize needles jabs when immunisations due'],
 pregnancy:['pregnancy pregnant trimester fetal week development antenatal baby bump'],
 growth:['weight height growth measurement length chart growing tracking'],
 symptoms:['fever vomiting pain rash symptom temperature breathing sick unwell cough illness medication medicine dosage dose treatment'],
 sleep:['sleep naps bedtime settle settling routine tired night waking'],
 feed:['feed fed feeding bottle breast milk breastfeeding feeds formula volumes'],
};
const words=s=>s.toLowerCase().match(/[a-z]+/g)||[];
const vocab=new Set(),counts={};for(const [k,docs] of Object.entries(corpus)){const c=new Map();let total=0;for(const w of words(docs.join(' '))){c.set(w,(c.get(w)||0)+1);vocab.add(w);total++;}counts[k]={c,total};}
export function classify(q){const tokens=words(q).filter(w=>vocab.has(w)&&!['baby','newborn','a','the','i','my','me','in','is','as','what','to','for','how','did','of','our','and','when'].includes(w));if(!tokens.length)return 'other';return Object.keys(counts).sort((a,b)=>score(b)-score(a))[0];function score(k){const {c,total}=counts[k];return tokens.reduce((s,t)=>s+Math.log(((c.get(t)||0)+1)/(total+vocab.size)),0);}}
const formulaGuide='https://www.pregnancybirthbaby.org.au/babies/feeding-and-nutrition/feeding-your-baby-with-formula';
const weightGuide='https://www.pregnancybirthbaby.org.au/babies/growth-and-development/how-your-baby-gains-weight';
const panda='https://www.panda.org.au/articles/pandas-national-perinatal-mental-health-helpline';
const babySleep='https://raisingchildren.net.au/babies/sleep';
const sourceNames={
 ...Object.fromEntries(Object.values(careSources)),
 [weightGuide]:'Pregnancy, Birth and Baby · How babies gain weight',
 [formulaGuide]:'Pregnancy, Birth and Baby · Formula feeding',
 [panda]:'PANDA · National Perinatal Mental Health Helpline',
 [babySleep]:'Raising Children Network · Baby sleep',
 [guides.health]:'healthdirect · How healthdirect can help',
 [guides.vaccine]:'Australian Department of Health · National Immunisation Program',
 [guides.pregnancy]:'Pregnancy, Birth and Baby · Week-by-week guide',
};

function answerFromLog(q,p,entries,reminders){
 const today=localDay();
 const period=/\b(?:last|past)\s+([1-9]\d?)\s+days?\b/i.exec(q);
 const yesterday=/\byesterday\b/i.test(q);
 const days=period?Number(period[1]):/\b(?:this week|past week|last week)\b/i.test(q)?7:1;
 const end=yesterday?shiftDay(today,-1):today;
 const start=shiftDay(end,1-days);
 const range=yesterday?'yesterday':days===1?'today':'in the last '+days+' days, including today';
 const rows=entries.flatMap(row=>{
   const date=localDay(row.at);
   if(row.type!=='sleep')return date>=start&&date<=end?[row]:[];
   if(date<start||date>shiftDay(end,1))return [];
   const prior=shiftDay(date,-1);
   const minutes=(date<=end?sleepMinutesOnDay(row,date):0)+(prior>=start?sleepMinutesOnDay(row,prior):0);
   return minutes?[{...row,value:minutes}]:[];
 });
 const requested=[
   ['feed',/\b(?:feed(?:s|ing)?|bottles?|milk|drink|drank|formula)\b/i],['sleep',/\b(?:sleep|slept|naps?)\b/i],
   ['nappy',/\b(?:napp(?:y|ies)|diapers?)\b/i],['weight',/\b(?:weight|weigh|weighed)\b/i],
   ['height',/\b(?:height|length)\b/i],['vaccine',/\b(?:vaccin\w*|immunis\w*)\b/i],
   ['breastfeed',/\b(?:nurs\w*|breastfeed\w*)\b/i],['pump',/\b(?:pump\w*|expressed)\b/i],['solids',/\bsolids?\b/i],
   ['medication',/\b(?:medication|medicine|medicines)\b/i],['symptom',/\bsymptoms?\b/i],
   ['milestone',/\bmilestones?\b/i],['appointment',/\bappointments?|visits?\b/i],
 ].filter(([,pattern])=>pattern.test(q)).map(([kind])=>kind);
 const last=/\b(?:last|latest|most recent)\s+(?!(?:\d+\s+days?|week)\b)/i.test(q);
 if(last&&requested.length===1){
   const kind=requested[0];
   const scoped=yesterday||period||/\btoday\b/i.test(q);
   const row=recent(scoped?entries.filter(e=>localDay(e.at)>=start&&localDay(e.at)<=end):entries).find(e=>e.type===kind);
   if(!row)return {text:'There is no '+kinds[kind].label.toLowerCase()+' entry recorded for '+p.name+'.',basis:'Selected child’s log'};
   const value=row.value==null?'':(kind==='sleep'||kind==='breastfeed'?duration(row.value):row.value+' '+kinds[kind].unit)+' · ';
   const detail=row.detail?' Note: '+row.detail+'.':'';
   return {text:'Latest '+kinds[kind].label.toLowerCase()+' entry for '+p.name+' was '+value+dateLabel(row.at)+' at '+clock(row.at)+'.'+detail,basis:'Selected child’s log',recordIds:[row.id].filter(Boolean)};
 }
 if(/\b(?:next|upcoming)\b/i.test(q)&&/\b(?:reminder|appointment|visit|vaccin\w*|tasks?)\b/i.test(q)){
   const r=reminders.filter(item=>!item.done&&Date.parse(item.due)>=Date.now()&&(!/\b(?:appointment|visit)\b/i.test(q)||item.category==='Appointment')&&(!/\bvaccin/i.test(q)||item.category==='Vaccination')&&(!/\btasks?\b/i.test(q)||item.category==='Task')).sort((a,b)=>a.due.localeCompare(b.due))[0];
   return {text:r?'Next matching reminder is '+r.title+' on '+dateLabel(r.due)+' at '+clock(r.due)+'.':'There is no matching upcoming reminder in LifeLog.',basis:'Selected child’s care planner',reminderId:r?.id};
 }
 const selected=requested.length?requested:['feed','sleep','nappy'];
 const details=selected.map(kind=>{
   const matches=rows.filter(e=>e.type===kind);
   const total=matches.reduce((sum,e)=>sum+(e.value||0),0);
   if(kind==='feed'||kind==='pump')return kinds[kind].label+' · '+matches.length+' entries, '+measure(total)+' mL recorded';
   if(kind==='breastfeed')return 'Breastfeeding · '+matches.length+' sessions, '+duration(total)+' recorded';
   if(kind==='sleep')return 'Sleep · '+matches.length+' entries, '+duration(total)+' recorded';
   return kinds[kind].label+' · '+matches.length+' entries';
 });
 const nutr=nutritionSummary(rows);
 if(/\b(?:nutrition|energy|protein|carbohydrate|fat)\b/i.test(q)) details.push(
   nutr.covered?'Formula labels cover '+measure(nutr.covered)+' mL. Estimated energy '+measure(nutr.totals.energy)+' kJ, protein '+measure(nutr.totals.protein)+' g, fat '+measure(nutr.totals.fat)+' g and carbohydrate '+measure(nutr.totals.carbs)+' g.':'No prepared-formula nutrition was recorded for this period.');
 const nutritionQuestion=/\b(?:nutrition|energy|protein|carbohydrate|fat)\b/i.test(q);
 const relevant=recent(rows.filter(row=>selected.includes(row.type)||(nutritionQuestion&&row.type==='feed')));
 return {text:p.name+' has '+rows.length+' entries '+range+'. '+details.join('. ')+'. These totals reflect the entries saved in LifeLog.',basis:'Selected child’s records · Melbourne dates',recordIds:relevant.slice(0,4).map(row=>row.id).filter(Boolean),matchedRecords:relevant.length};
}

const supportReply=['That sounds like a lot to carry. If it feels manageable, pause and name one thing you need help with today. A trusted person could take one task while you talk with your GP or child and family health nurse. For support in pregnancy or after birth, PANDA can help on 1300 726 306.',panda];

function memoryNote(history){
  if(!Array.isArray(history)||!history.length)return '';
  const recentQs=history.slice(-4).map(h=>String(h?.q||h?.question||'')).join(' ');
  if(/\b(?:anxious|overwhelmed|panic|exhausted|scared|stressed|crying|lonely|tired)\b/i.test(recentQs)){
    return 'Holding what you shared earlier in mind — take this one small step at a time. ';
  }
  if(/\b(?:vomit|spew|fever|sick|rash|worried)\b/i.test(recentQs)){
    return 'Keeping your earlier concern in mind: ';
  }
  return '';
}

export function answer(q,p,entries,reminders=[],history=[],seen,live){
 const info=profileInfo(p);
 const visible=row=>!row.archived&&(row.profile==null||row.profile===p.id);
 entries=entries.filter(visible);
 reminders=reminders.filter(visible);
 const direct=careQuestion(q,p,entries,{live});
 if(direct)return direct;
 if(/\b(?:i.?m|i am|i feel|i.?ve been|feeling)\b.*\b(?:tired|exhausted|overwhelmed|anxious|lonely|stressed|crying|sad|down|alone)\b/i.test(q)){
   const [text,url]=supportReply;
   return {text,url,sourceName:sourceNames[url],basis:'General guidance',followUps:['Baby won’t stop crying','Summarise today’s log']};
 }
 if(/\b(?:what can you do|how do i use lifelog|help using lifelog)\b/i.test(q))return {
   text:'Ask for the latest weight, today’s feed total, the next appointment, a visit brief or an Australian parenting resource.',
   basis:'LifeLog help',
 };
 if(/\b(?:how old|life stage)\b/i.test(q))return {text:p.name+' is '+info.age+' · '+info.stage+'.',basis:'Selected profile date'};
 if(/\b(?:weight gain|weight target|target weight|required weight|gaining weight|gain weight|los(?:e|ing) weight)\b/i.test(q))return {
   text:'If you are concerned about growth or feeding, speak with your child and family health nurse or doctor. In Feeding Lab you can compare the latest measured weight with a target your clinician already gave you.',
   basis:'Australian guidance',url:weightGuide,sourceName:sourceNames[weightGuide],
 };
 const note=memoryNote(history);
 const topic=classify(q);
 const healthDecision=/\b(?:should|safe|normal|dangerous|enough|diagnos\w*|dosage|dose|sick|fever)\b/i.test(q);
 if(!healthDecision&&/\b(?:handoff|handover|since my shift|since (?:i|we) last checked)\b/i.test(q)){
   const changes=handoffUpdates(entries,seen);
   const range=seen?'since '+dateLabel(seen)+' at '+clock(seen):'in the last 8 hours';
   const latest=changes.slice(0,4).map(row=>kinds[row.type].title+' · '+clock(row.at)).join(', ');
   return {text:p.name+' has '+changes.length+' care updates '+range+'.'+(latest?' '+latest:''),basis:'Care handoff · event times',matchedRecords:changes.length,recordIds:changes.slice(0,4).map(row=>row.id)};
 }
 const bottle=/^(?:log|record|add) (?:a )?(?:bottle(?: feed)?(?: of)? )?(\d{1,4}(?:\.\d+)?)\s*ml(?: bottle(?: feed)?)?[.!]?$/i.exec(q.trim());
 if(bottle&&Number(bottle[1])>0&&Number(bottle[1])<=kinds.feed.max&&p.kind!=='pregnancy'){
   return {text:'Bottle for '+p.name+' · '+Number(bottle[1])+' mL. Nothing has been saved.',basis:'Draft from your message',draft:{kind:'entry',type:'feed',value:Number(bottle[1])}};
 }
 const recorded=/\b(?:log(?:s|ged|book)?|how much\b.*\b(?:today|yesterday|this week|last \d+ days)|record(?:s|ed)?|summary|summarise|summarize|how many|how much did|when (?:was|did)|next (?:appointment|reminder|vaccination|task)|upcoming (?:appointment|reminder|vaccination|task)|latest|last (?:feed|bottle|nap|sleep|weight|height|nappy|diaper|medication|medicine|symptom|milestone))\b/i.test(q);
 if(!healthDecision&&(topic==='logs'||recorded)){
   const res=answerFromLog(q,p,entries,reminders);
   return note?{...res,text:note+res.text}:res;
 }
 const replies={anxiety:supportReply,
 visit:['For '+p.name+'’s next appointment, use the Visit brief in Health reports to pick recent observations, include measured growth and write the questions you want to ask.',null],
 vaccines:['Your vaccination log can hold dates and names from your immunisation provider. The Australian National Immunisation Program and your state or territory schedule cover eligibility and timing. Ask your provider which dates apply to your family.',guides.vaccine],
 pregnancy:['The pregnancy studio follows the estimated due date and lets you explore individual weeks. Pregnancy, Birth and Baby has an Australian week-by-week guide for questions to discuss with your maternity team.',guides.pregnancy],
 growth:['Open Growth & profile to compare dated measurements for '+p.name+'. A clinician can interpret the pattern in context. Age alone cannot predict an individual child’s weight or height.',guides.health],
 symptoms:['For a symptom, medicine or dose question, contact your clinician or pharmacist. In Australia, a healthdirect nurse is available on 1800 022 222. For a life-threatening emergency call 000. You can record what happened and when for that conversation.',guides.health],
 sleep:['You can log sleep duration and observations to discuss patterns at your next visit. For personalised settling or sleep advice, contact your child and family health nurse.',babySleep],
 feed:['For formula preparation, follow the instructions on the tin for that exact product. Your child and family health nurse can discuss feeding questions for the '+info.stage.toLowerCase()+' stage. LifeLog can total recorded feeds and show how much has a confirmed nutrition label.',formulaGuide],
 other:['I couldn’t match that question to a care record or a topic I can cover. Try asking about a specific date, feed, measurement, sleep log or care visit. For individual health advice call healthdirect on 1800 022 222.',guides.health]};
 const safeTopic=healthDecision&&/\b(?:feed\w*|formula|bottle|milk|drink|eat)\b/i.test(q)&&! /\b(?:fever|sick|dose|dosage|symptom|medicine|medication)\b/i.test(q)?'feed':topic;

 // Smart specialised parenting Q&A & dynamic contextual fallback
 if(/\b(?:colic|wind|burp|gas|gassy|anti.?colic|teat|nipple flow)\b/i.test(q)){
   return {
     text:note+'For colic or trapped wind, paced bottle feeding (holding the bottle nearly horizontal with a slow-flow or vented anti-colic bottle like Dr. Brown’s, Philips Avent AirFree, or Tommee Tippee Advanced Anti-Colic) and gentle upright winding for 15–20 minutes after feeds often helps. If '+p.name+' has persistent inconsolable crying or fewer wet nappies, call healthdirect on 1800 022 222.',
     url:formulaGuide,sourceName:sourceNames[formulaGuide],basis:'Feeding & colic guidance',
     followUps:['How to pace a bottle','Summarise today’s log','I feel overwhelmed'],
   };
 }
 if(/\b(?:spit.?up|posset|reflux|spew|vomit)\b/i.test(q)&&!/\b(?:summary|summarise|last|latest|how many)\b/i.test(q)){
   return {
     text:note+'Small milky possets after feeds are common while a baby’s valve matures. Keep '+p.name+' upright for 15–20 minutes after feeding and avoid overfilling. Seek prompt medical care (GP, healthdirect 1800 022 222, or 000 for emergencies) for forceful/green vomiting, blood, fever, or fewer wet nappies.',
     url:guides.health,sourceName:sourceNames[guides.health],basis:'Clinical safety & feeding notes',
     followUps:['When was the last feed?','Summarise today’s log','Help me prepare for a visit'],
   };
 }
 if(/\b(?:tummy time|milestone|play|bond|talk|sing|develop)\b/i.test(q)&&!/\b(?:last|latest|how many)\b/i.test(q)){
   return {
     text:note+p.name+' is in the '+info.stage+' stage ('+info.age+'). Short, supervised awake tummy-time moments, skin-to-skin cuddles, high-contrast eye contact, and gentle talking support early bonding and motor confidence. Log special moments in Care timeline.',
     url:guides.health,sourceName:sourceNames[guides.health],basis:'Stage-aligned guidance · '+info.stage,
     followUps:['Summarise today’s log','What is the next reminder?'],
   };
 }
 if(/\b(?:tell me more|more detail|what else|expand|continue|explain)\b/i.test(q)&&history.length){
   const prev=history[history.length-1];
   return {
     text:note+'Building on “'+String(prev.question||'your last question').slice(0,60)+'”: you can log every observation with 1-tap chips in Today, set quiet-hour reminders in Care planner, or export a doctor-ready PDF summary in Health reports.',
     url:prev?.result?.url||guides.health,sourceName:prev?.result?.sourceName||sourceNames[guides.health],basis:'Session-memory follow-up',
     followUps:['Summarise today’s log','Help me prepare for a visit'],
   };
 }

 const [baseText,url]=replies[safeTopic]??replies.other;
 if(safeTopic==='other'){
   const todayRows=entries.filter(r=>localDay(r.at)===localDay());
   const lastF=recent(entries).find(e=>e.type==='feed'||e.type==='breastfeed');
   const nextR=reminders.find(r=>!r.done);
   const liveSnap=p.name+' ('+info.age+' · '+info.stage+') has '+todayRows.length+' entries today'+(lastF?' · last feed '+dateLabel(lastF.at)+' at '+clock(lastF.at):'')+(nextR?' · next reminder: '+nextR.title+' at '+clock(nextR.due):'')+'.';
   return {
     text:note+'I can’t answer that one. For a health question, call healthdirect on 1800 022 222, day or night. From the log: '+liveSnap,
     url:guides.health,sourceName:sourceNames[guides.health],basis:'No matching answer',
     followUps:['Summarise today’s log','Colic & anti-colic bottles','Sleep rhythm','I feel overwhelmed'],
   };
 }
 return {text:note+baseText,url,sourceName:sourceNames[url],basis:note?'Session-memory & guidance':'General guidance',followUps:['Summarise today’s log','Help me prepare for a visit']};
}
