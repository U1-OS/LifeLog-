const EMERGENCY=/\b(?:not breathing|(?:can.?t|cannot|struggling to|trouble|difficulty) breath\w*|turn(?:ing|ed)? blue|blue lips|cyanos\w*|unresponsive|unconscious|(?:won.?t|can.?t|cannot) wake|seizure\w*|convuls\w*|chok(?:ing|ed)|anaphyla\w*|severe bleeding|bleeding heavily|head injur\w*|drown\w*)\b/;
const POISON=/\b(?:poison\w*|overdos\w*|ingested|(?:swallow\w*|ate|eaten) (?:\w+ ){0,3}(?:batter(?:y|ies)|magnets?|bleach|detergent|medications?|medicines?|pills?|tablets?|chemicals?))\b/;
const FEVER=/\b(?:fevers?|feverish|high temp(?:erature)?|(?:38|39|4[01])(?:\.\d)?\s*(?:°|degrees|celsius|c\b)|(?:3[89]|4[01])\.\d(?!\d|\s*(?:cm|kg|g|ml|mm|%)))/;
const URGENT=/\b(?:(?:projectile|forceful|green)(?: \w+)? ?vomit\w*|vomit\w* (?:blood|green)|blood in|dehydrat\w*|no wet napp\w*|(?:hasn.?t|has not) had a wet napp\w*|(?:bulging|sunken) (?:fontanelle|soft spot)|wheez\w*|stridor|letharg\w*|flopp(?:y|iness)|non.?blanching|glass test|rash\w*|burn(?:s|t|ed)?)\b/;
const SELF_HARM=/\b(?:suicid\w*|kill (?:myself|me)|end my life|hurt(?:ing)? myself|self.?harm\w*|harm(?:ing)? myself)\b/;
const HARM_CHILD=/\b(?:hurt|harm|shake|shaking)(?:ing)? (?:my|the|our) (?:baby|child|son|daughter)\b/;
const SUPPORT=/\b(?:harm\w*|(?:can.?t|cannot|not) cop(?:e|ing)|overwhelm\w*|unsafe|domestic|violen\w*|abus\w*|(?:postnatal|perinatal) (?:depress\w*|anxi\w*)|panic\w*)\b/;
// Phrases that record the absence of a symptom, or an everyday complaint, are not warnings.
const RULED_OUT=/\b(?:no|without|not|never had) (?:a |any )?(?:fevers?|rash(?:es)?|wheez\w*|burns?|blood in)\b|\bnappy rash\w*/g;

const TRIPLE_ZERO={label:'Call 000 Emergency',tel:'000'};
const HEALTHDIRECT={label:'healthdirect 1800 022 222 (24/7)',tel:'1800022222'};
export const UNDER_THREE_MONTHS_DAYS=91;

export function hasFever(text=''){
  return FEVER.test(String(text).toLowerCase().replace(RULED_OUT,' '));
}

export function evaluateSafetyRisk(text='',sleepHealth='',ageDays=null){
  const combined=`${text||''} ${sleepHealth||''}`.toLowerCase().replace(/’/g,"'").replace(RULED_OUT,' ').trim();
  if(!combined)return null;

  if(POISON.test(combined))return {
    severity:'critical',
    title:'Urgent Poisoning / Ingestion Warning',
    message:'Call the Poisons Information Centre on 13 11 26 immediately (or Triple Zero 000 if breathing or consciousness is affected). For a swallowed battery or magnet, go to the nearest emergency department.',
    authorities:[TRIPLE_ZERO,{label:'Poisons Info 13 11 26',tel:'131126'}],
  };
  if(EMERGENCY.test(combined))return {
    severity:'critical',
    title:'Immediate Emergency Warning',
    message:'If a child or person is in immediate danger, call Triple Zero (000) now and stay with them.',
    authorities:[TRIPLE_ZERO],
  };
  if(SELF_HARM.test(combined)||HARM_CHILD.test(combined))return {
    severity:'support',
    title:'You deserve support right now',
    message:'If you or your child may be in danger, call Triple Zero (000). If you feel close to losing control, put your baby safely in the cot and step away. Lifeline answers 24 hours a day.',
    authorities:[TRIPLE_ZERO,{label:'Lifeline 13 11 14',tel:'131114'},{label:'PANDA 1300 726 306',tel:'1300726306'}],
  };
  if(hasFever(combined)&&Number.isFinite(ageDays)&&ageDays>=0&&ageDays<UNDER_THREE_MONTHS_DAYS)return {
    severity:'critical',
    title:'Fever in a baby under 3 months',
    message:'Australian guidance is to take a baby under 3 months with a temperature above 38°C to the nearest hospital emergency department immediately.',
    authorities:[TRIPLE_ZERO,HEALTHDIRECT],
  };
  if(hasFever(combined)||URGENT.test(combined)||sleepHealth==='vomit')return {
    severity:'urgent',
    title:'Urgent Medical Review Recommended',
    message:'This entry mentions symptoms that should be assessed promptly by a clinician, especially in newborns and young babies.',
    authorities:[HEALTHDIRECT,{label:'Emergency 000',tel:'000'}],
  };
  if(SUPPORT.test(combined))return {
    severity:'support',
    title:'Parent & Family Safety Support',
    message:'You do not have to carry this alone. Lifeline and 1800RESPECT answer 24 hours a day. PANDA supports parents in pregnancy and after birth. Call 000 if anyone is in immediate danger.',
    authorities:[
      {label:'PANDA 1300 726 306',tel:'1300726306'},
      {label:'Lifeline 13 11 14',tel:'131114'},
      {label:'1800RESPECT 1800 737 732',tel:'1800737732'},
    ],
  };
  return null;
}
