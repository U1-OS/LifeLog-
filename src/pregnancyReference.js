export const WHO_WEIGHT_SOURCE='https://doi.org/10.1371/journal.pmed.1002220.t011';
export const WHO_HEAD_SOURCE='https://doi.org/10.1371/journal.pmed.1002220.t007';
export const WHO_FEMUR_SOURCE='https://doi.org/10.1371/journal.pmed.1002220.t009';
const guideBase='https://www.nhs.uk/best-start-in-life/pregnancy/week-by-week-guide-to-pregnancy/';
// WHO fetal growth study, Table 11, sex-combined median estimated fetal weight (grams).
const weights=[90,114,144,179,222,272,330,398,476,565,665,778,902,1039,
  1189,1350,1523,1707,1901,2103,2312,2527,2745,2966,3186,3403,3617];
// WHO Tables 7 and 9, median head circumference and femur length (millimetres).
const head=[100,111,123,135,148,161,173,186,198,210,222,233,244,254,264,273,
  281,289,296,303,309,315,321,326,332,337,342];
const femur=[13,16,19,22,26,29,32,35,38,41,43,46,48,50,52,54,56,59,61,63,65,67,
  69,70,72,73,73];
// NHS Best Start in Life weekly guides (weeks 5–40). Early millimetres are converted to cm.
const lengths=[.2,.6,1,1.6,2.2,3,4.1,5.4,7.4,8.5,10.1,11.6,12,14.2,15.3,
  25.6,26.7,27.8,28.9,30,34.6,35.6,36.6,37.6,38.6,39.9,41.1,42.4,43.7,45,46.2,
  47.4,48.6,49.8,50.7,51.2];
export const weightSeries=weights.map((weight,index)=>({week:index+14,weight}));

export function weekReference(week) {
  const length=lengths[week-5];
  const trimester=week<13?'1st':week<28?'2nd':'3rd';
  return {
    weight:weights[week-14],
    head:head[week-14],
    femur:femur[week-14],
    length,
    lengthBasis:week<7?'embryo length':week<20?'head to bottom':'head to heel',
    lengthSource:length===undefined?null:guideBase+trimester+'-trimester/week-'+week+'/',
  };
}

const SIZE_COMPARISONS=[
  [3,'Poppy seed cluster'],[4,'Poppy seed'],[5,'Sesame seed'],[6,'Lentil'],
  [7,'Blueberry'],[8,'Raspberry'],[9,'Cherry'],[10,'Kumquat'],
  [11,'Fig'],[12,'Plum'],[13,'Peapod'],[14,'Lemon'],
  [15,'Apple'],[16,'Avocado'],[17,'Pear'],[18,'Sweet potato'],
  [19,'Mango'],[20,'Banana'],[21,'Carrot'],[22,'Pawpaw'],
  [23,'Large mango'],[24,'Ear of corn'],[25,'Swede'],[26,'Spring onion bunch'],
  [27,'Cauliflower'],[28,'Eggplant'],[29,'Butternut pumpkin'],[30,'Cabbage'],
  [31,'Coconut'],[32,'Wombok'],[33,'Pineapple'],[34,'Rockmelon'],
  [35,'Honeydew melon'],[36,'Cos lettuce'],[37,'Silverbeet bunch'],[38,'Leek bunch'],
  [39,'Mini watermelon'],[40,'Small watermelon'],[41,'Watermelon'],[42,'Large watermelon']
];

export function sizeComparison(week) {
  const w=Math.max(3,Math.min(42,Math.round(Number(week)||24)));
  const found=SIZE_COMPARISONS.find(([k])=>k===w)||SIZE_COMPARISONS[21];
  const trimester=w<13?'First trimester':w<28?'Second trimester':'Third trimester';
  return {label:found[1],trimester,week:w};
}

export function australianAntenatalWeek(week) {
  const pbb='https://www.pregnancybirthbaby.org.au/pregnancy/antenatal-care-and-tests/antenatal-care-during-your-pregnancy';
  const nip='https://www.health.gov.au/topics/immunisation/when-to-get-vaccinated/national-immunisation-program-schedule';
  if (week <= 12) {
    return {
      title:'First trimester · Early antenatal booking',
      checks:[
        'Confirm pregnancy dating and routine blood/urine screening with your GP or midwife.',
        'Take recommended daily folic acid and iodine supplements (NHMRC guidance).',
        'Discuss 11–13 week combined screening or NIPT options with your maternity provider.',
      ],
      sourceName:'Pregnancy, Birth and Baby · Antenatal care',
      sourceUrl:pbb,
    };
  }
  if (week <= 19) {
    return {
      title:'Early second trimester · Morphology preparation',
      checks:[
        'Confirm hospital or midwifery group practice booking and maternity care plan.',
        'Schedule the 18–22 week morphology ultrasound scan.',
        'Log maternal blood pressure checks, symptom notes, and appointment questions separately.',
      ],
      sourceName:'Pregnancy, Birth and Baby · Antenatal care',
      sourceUrl:pbb,
    };
  }
  if (week <= 27) {
    return {
      title:'Mid pregnancy · Morphology, pertussis & glucose screening',
      checks:[
        'Review 18–22 week morphology scan results with your midwife or doctor.',
        'Plan your 24–28 week Oral Glucose Tolerance Test (OGTT) for gestational diabetes.',
        'Free Australian NIP pertussis (dTpa) vaccination is recommended from 20–32 weeks.',
      ],
      sourceName:'Australian National Immunisation Program',
      sourceUrl:nip,
    };
  }
  if (week <= 35) {
    return {
      title:'Early third trimester · Movements & maternal immunisations',
      checks:[
        'Complete maternal pertussis (20–32w) and discuss maternal RSV vaccination (28–36w).',
        'Review Rh negative Anti-D schedule if applicable and monitor usual movement patterns.',
        'Contact your maternity unit promptly if baby’s usual movements slow or change.',
      ],
      sourceName:'Pregnancy, Birth and Baby · Antenatal care',
      sourceUrl:pbb,
    };
  }
  return {
    title:'Late third trimester · Birth readiness & weekly checks',
    checks:[
      'Weekly antenatal check-ups monitoring maternal wellbeing and baby’s position.',
      'Confirm hospital bag, support contacts, and safe sleep cot setup (Red Nose Australia).',
      'Contact your maternity unit promptly for regular contractions, waters breaking, or movement changes.',
    ],
    sourceName:'Pregnancy, Birth and Baby · Antenatal care',
    sourceUrl:pbb,
  };
}
