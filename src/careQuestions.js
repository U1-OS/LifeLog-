import {agoLabel,isDirty,isWet,lastDirty,lastOf,lastWet,nextSide} from './careNow.js';
import {clock,dateLabel,duration,kinds,localDay,melbourneMidnightMs,profileInfo,shiftDay} from './domain.js';
import {UNDER_THREE_MONTHS_DAYS,evaluateSafetyRisk,hasFever} from './safetyAlerts.js';

const pbb='https://www.pregnancybirthbaby.org.au';
export const careSources={
  emergency:['https://www.healthdirect.gov.au/healthcare-and-services/emergency-and-urgent-care/calling-triple-zero','healthdirect · Calling Triple Zero'],
  poison:['https://www.healthdirect.gov.au/healthy-living/toxins-and-poisoning/poisoning','healthdirect · Poisoning'],
  fever:['https://www.healthdirect.gov.au/fever-and-high-temperature-in-children','healthdirect · Fever in children and babies'],
  dehydration:[pbb+'/babies/health-and-wellbeing/dehydration-in-babies','Pregnancy, Birth and Baby · Dehydration in babies'],
  medicines:['https://www.healthdirect.gov.au/amp/article/medicines-for-babies-and-children','healthdirect · Medicines for babies and children'],
  crying:[pbb+'/crying-baby','Pregnancy, Birth and Baby · Crying baby'],
  support:['https://www.panda.org.au/articles/pandas-national-perinatal-mental-health-helpline','PANDA · National Perinatal Mental Health Helpline'],
};

const guidance=(source,text,extra={})=>({text,url:careSources[source][0],sourceName:careSources[source][1],basis:'Australian guidance',...extra});
const normal=text=>String(text||'').toLowerCase().replace(/’/g,"'");
// "When was the last fever?" is a question about the log. "My baby has a fever" is not.
const asksForRecord=q=>/\b(?:last|latest|log(?:ged)?|record(?:ed|s)?|how many|when (?:was|did|were)|how long (?:since|ago)|summar\w+)\b/.test(q);

function urgentAnswer(q,p){
  const born=p.kind!=='pregnancy';
  const days=born?profileInfo(p).days:null;
  const risk=evaluateSafetyRisk(q,'',days);
  if(risk?.severity==='critical'){
    if(/poison/i.test(risk.title))return guidance('poison','Call the Poisons Information Centre on 13 11 26 now, even if there are no symptoms yet. Call Triple Zero (000) if someone is having trouble breathing or is hard to wake. For a swallowed battery or magnet, go to the nearest emergency department. Do not make them vomit.',{urgent:true});
    if(!/fever/i.test(risk.title))return guidance('emergency','If someone may be in immediate danger, call Triple Zero (000) now. Ask someone nearby to stay with you while you get help.',{urgent:true});
  }
  if(risk?.title==='You deserve support right now')return guidance('support','If you or your baby may be in danger, call Triple Zero (000) now. If you feel close to losing control, put your baby safely in the cot and step away. You can talk to Lifeline on 13 11 14 at any time, or PANDA on 1300 726 306.',{urgent:true});
  if(asksForRecord(q))return null;

  if(hasFever(q)||/\b(?:temperature|burning up|feels? hot)\b/.test(q)){
    if(born&&days<UNDER_THREE_MONTHS_DAYS)return guidance('fever',p.name+' is under 3 months old. Australian guidance is that a baby under 3 months with a temperature above 38°C should go to the nearest hospital emergency department immediately. For any other worry about temperature, call healthdirect on 1800 022 222, day or night.',{urgent:true});
    return guidance('fever','A temperature of 38°C or higher is a fever. Call Triple Zero (000) for drowsiness, trouble breathing or a stiff neck. See a doctor straight away for a temperature above 40°C or a weakened immune system, and see a doctor if a fever lasts more than 2 days. A healthdirect nurse can help you decide on 1800 022 222, day or night.',{urgent:true});
  }
  if(/\b(?:no wet napp\w*|(?:hasn't|has not|not) had a wet napp\w*|dehydrat\w*|(?:not|isn't|won't|wont|refus\w*|stopped) (?:to )?(?:be )?(?:feed\w*|eat\w*|drink\w*|tak(?:e|ing) (?:the |a |her |his |their )?(?:bottle|breast|milk)))\b/.test(q)){
    return guidance('dehydration','See a doctor right away or go to an emergency department if a baby has refused to drink for a few hours, has not had a wet nappy for 4 to 6 hours, or cannot keep fluids down. Call Triple Zero (000) if your baby is very sleepy, breathing fast, has a sunken soft spot or cold hands and feet. A healthdirect nurse is on 1800 022 222, day or night.',{urgent:true});
  }
  return null;
}

const medicineNames={
  paracetamol:/\b(?:paracetamol|panadol|dymadon|panamax)\b/i,
  ibuprofen:/\b(?:ibuprofen|nurofen|advil)\b/i,
};

const withRecord=(text,row)=>({text,basis:'Selected child’s log',recordIds:[row.id].filter(Boolean)});
function describe(row){
  const value=row.value==null?'':['sleep','breastfeed'].includes(row.type)?duration(row.value):row.value+' '+kinds[row.type].unit;
  return [kinds[row.type].title.toLowerCase(),value,row.detail].filter(Boolean).join(' · ');
}
function lastAnswer(p,row,label,now){
  if(!row)return {text:'There is no '+label+' recorded for '+p.name+'.',basis:'Selected child’s log'};
  const ago=agoLabel(row.at,now);
  return withRecord('The last '+label+' for '+p.name+' was '+(ago==='Just now'?'just now':ago)+', '+dateLabel(row.at)+' at '+clock(row.at)+' ('+describe(row)+').',row);
}

function medicineAnswer(q,p,entries,now){
  const name=Object.keys(medicineNames).find(key=>medicineNames[key].test(q));
  if(!name&&!/\b(?:medicines?|medications?|dose|dosage)\b/.test(q))return null;
  const last=lastOf(entries.filter(row=>!name||medicineNames[name].test(row.detail||'')),'medication');
  if(asksForRecord(q)||/\bhow long\b/.test(q))return name?lastAnswer(p,last,name+' entry',now):null;
  if(!/\b(?:can|could|should|how much|dose|dosage|safe|give|okay|ok|when)\b/.test(q))return null;
  const days=p.kind==='pregnancy'?null:profileInfo(p).days;
  const ages=days==null?'':name==='ibuprofen'?'healthdirect says ibuprofen can be used in babies over 3 months'+(days<UNDER_THREE_MONTHS_DAYS?', and '+p.name+' is younger than that. ':'. ')
    :name==='paracetamol'?'healthdirect says paracetamol can be used in babies over 1 month'+(days<31?', and '+p.name+' is younger than that. ':'. '):'';
  return guidance('medicines',(last?'The last '+(name||'medicine')+' in the log was '+agoLabel(last.at,now).toLowerCase()+' ('+last.detail+'). ':'There is no '+(name||'medicine')+' in the log. ')+
    ages+'LifeLog can’t work out a dose. Ask your pharmacist or doctor, or call healthdirect on 1800 022 222, before giving any medicine you are unsure about.',{recordIds:last?.id?[last.id]:[]});
}

function nightSleep(p,entries,now){
  const today=localDay(now);
  const start=melbourneMidnightMs(today)-5*3600000;
  const end=Math.min(now,melbourneMidnightMs(today)+7*3600000);
  const rows=entries.filter(row=>row.type==='sleep').map(row=>{
    const to=Date.parse(row.at);
    const from=row.startedAt?Date.parse(row.startedAt):to-row.value*60000;
    return {row,minutes:Math.round(Math.max(0,Math.min(to,end)-Math.max(from,start))/60000)};
  }).filter(item=>item.minutes>0);
  const total=rows.reduce((sum,item)=>sum+item.minutes,0);
  return {text:rows.length?p.name+' has '+duration(total)+' of sleep logged between 7 pm and '+clock(new Date(end).toISOString())+' across '+rows.length+(rows.length===1?' sleep.':' sleeps.')
    :'No sleep is logged for '+p.name+' between 7 pm and 7 am last night.',
    basis:'Selected child’s log · Melbourne time',recordIds:rows.slice(0,4).map(item=>item.row.id).filter(Boolean),matchedRecords:rows.length};
}

function recordAnswer(q,p,entries,now,live){
  const wantsLast=/\b(?:last|latest|most recent|how long (?:since|ago)|when (?:did|was))\b/.test(q);
  if(/\b(?:which|what|next) (?:side|breast|boob)\b/.test(q)){
    const last=lastOf(entries,'breastfeed');
    if(!last)return {text:'There is no breastfeed recorded for '+p.name+' yet, so LifeLog can’t say which side was last.',basis:'Selected child’s log'};
    const side=last.lastSide||last.side,next=nextSide(entries);
    return withRecord((side&&side!=='both'?'The last breastfeed finished on the '+side+' side, '+agoLabel(last.at,now).toLowerCase()+'.':'The last breastfeed was '+agoLabel(last.at,now).toLowerCase()+' on both sides.')+(next?' Next is '+next+' if you alternate.':''),last);
  }
  if(/\bsleep\b.*\blast night\b|\blast night\b.*\bsl(?:eep|ept)\b/.test(q))return nightSleep(p,entries,now);
  if(/\b(?:awake|asleep|still sleeping|wake window|been up)\b/.test(q)&&!/\b(?:can't|cannot|should|normal|help)\b/.test(q)){
    if(live?.sleepTimer)return {text:p.name+' has been asleep for '+duration(Math.max(0,Math.floor((now-Date.parse(live.sleepTimer.at))/60000)))+', since '+clock(live.sleepTimer.at)+'.',basis:'Sleep timer'};
    const last=lastOf(entries,'sleep');
    if(!last)return {text:'There is no sleep recorded for '+p.name+' yet.',basis:'Selected child’s log'};
    return withRecord('The last logged sleep for '+p.name+' ended '+agoLabel(last.at,now).toLowerCase()+', at '+clock(last.at)+'.'+(live?' No sleep timer is running.':' Check Sleep Studio for a running timer.'),last);
  }
  const wet=/\b(?:wet|wee|weed|pee|peed)\b/.test(q),dirty=/\b(?:poo|pooed|poop|pooped|dirty|soiled)\b/.test(q);
  if(wet||dirty){
    const label=wet?'wet nappy':'dirty nappy';
    if(wantsLast)return lastAnswer(p,wet?lastWet(entries):lastDirty(entries),label,now);
    if(/\bhow many\b/.test(q)){
      const day=/\byesterday\b/.test(q)?shiftDay(localDay(now),-1):localDay(now);
      const rows=entries.filter(row=>localDay(row.at)===day&&(wet?isWet(row):isDirty(row)));
      return {text:p.name+' has '+rows.length+' '+(wet?'wet':'dirty')+(rows.length===1?' nappy':' nappies')+' logged '+(day===localDay(now)?'today':'yesterday')+'. Mixed nappies count as both wet and dirty.',
        basis:'Selected child’s log · Melbourne dates',recordIds:rows.slice(0,4).map(row=>row.id).filter(Boolean),matchedRecords:rows.length};
    }
  }
  if(wantsLast&&/\b(?:eat|ate|eaten|fed|feed|feeds|fee?ding)\b/.test(q)&&!/\b(?:breastfeed\w*|nurs\w*|solids?|in the last|past)\b/.test(q)){
    return lastAnswer(p,lastOf(entries,'feed','breastfeed'),'feed',now);
  }
  return null;
}

function cryingAnswer(q,p,entries,now,live){
  if(asksForRecord(q)||p.kind==='pregnancy'||!/\b(?:cry|crying|cries|screaming|unsettled|won't settle|wont settle)\b/.test(q))return null;
  const feed=lastOf(entries,'feed','breastfeed'),nappy=lastOf(entries,'nappy'),sleep=lastOf(entries,'sleep');
  const facts=[feed&&'last feed '+agoLabel(feed.at,now).toLowerCase(),nappy&&'last nappy '+agoLabel(nappy.at,now).toLowerCase(),
    !live?.sleepTimer&&sleep&&'last sleep ended '+agoLabel(sleep.at,now).toLowerCase()].filter(Boolean);
  return guidance('crying',(facts.length?'From the log: '+facts.join(', ')+'. ':'')+
    'You can try holding your baby close and gently rocking, a walk, a warm bath or a comforting feed. If the crying is getting too much, put your baby in the cot, walk away and come back when you feel calm. Never shake a baby. See a doctor if you think something is wrong. A maternal child health nurse is on 1800 882 436, 7 am to midnight (AET), every day.',
    {recordIds:[feed,nappy].filter(Boolean).map(row=>row.id).filter(Boolean)});
}

export function careQuestion(question,p,entries,{now=Date.now(),live}={}){
  const q=normal(question);
  return urgentAnswer(q,p)||medicineAnswer(q,p,entries,now)||recordAnswer(q,p,entries,now,live)||cryingAnswer(q,p,entries,now,live);
}
