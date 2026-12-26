import {localDay,shiftDay} from './domain.js';

// National Immunisation Program Schedule, current from 9 October 2026.
export const NIP_SOURCE='https://www.health.gov.au/childhood-immunisation/immunisation-schedule';
export const NIP_REVIEWED='October 2026';
export const NIP_POINTS=[
  {id:'birth',label:'Birth',months:0,covers:'Hepatitis B, usually given in hospital'},
  {id:'2m',label:'2 months',months:2,earliestDays:42,covers:'Diphtheria, tetanus, whooping cough, hepatitis B, polio, Hib, pneumococcal and rotavirus',
    note:'Can be given from 6 weeks. The first rotavirus dose must be given by 14 weeks.'},
  {id:'4m',label:'4 months',months:4,covers:'Diphtheria, tetanus, whooping cough, hepatitis B, polio, Hib, pneumococcal and rotavirus',
    note:'The second rotavirus dose must be given by 24 weeks.'},
  {id:'6m',label:'6 months',months:6,covers:'Diphtheria, tetanus, whooping cough, hepatitis B, polio and Hib',
    note:'A yearly flu vaccine is also free from 6 months to under 5 years.'},
  {id:'12m',label:'12 months',months:12,covers:'Meningococcal ACWY, measles, mumps, rubella and pneumococcal'},
  {id:'18m',label:'18 months',months:18,covers:'Hib, measles, mumps, rubella, chickenpox, diphtheria, tetanus and whooping cough'},
  {id:'4y',label:'4 years',months:48,covers:'Diphtheria, tetanus, whooping cough and polio'},
];

export function addMonths(day,months){
  const [year,month,date]=day.split('-').map(Number);
  const target=new Date(Date.UTC(year,month-1+months,1));
  const last=new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate();
  target.setUTCDate(Math.min(date,last));
  return target.toISOString().slice(0,10);
}

export function immunisationPoints(birthDay,today=localDay()){
  const points=NIP_POINTS.map(point=>({
    ...point,
    date:addMonths(birthDay,point.months),
    from:point.earliestDays?shiftDay(birthDay,point.earliestDays):null,
  }));
  const next=points.find(point=>point.date>=today);
  return points.map(point=>({...point,status:point===next?'next':point.date<today?'reached':'later'}));
}
