const TERM=280;
const plural=(count,unit)=>count+' '+unit+(count===1?'':'s');

// `days` counts completed days of pregnancy, with the estimated due date at 40 weeks.
export function gestation(days){
  const whole=Math.max(0,days);
  const weeks=Math.floor(whole/7),extra=whole%7;
  return plural(weeks,'week')+(extra?' and '+plural(extra,'day'):'')+' pregnant';
}

export function countdown(days){
  const left=TERM-days;
  if(left===0)return 'Today is the estimated due date';
  if(left<0)return plural(-left,'day')+' past the estimated due date';
  if(left<14)return plural(left,'day')+' until the estimated due date';
  const weeks=Math.floor(left/7),extra=left%7;
  return plural(weeks,'week')+(extra?' and '+plural(extra,'day'):'')+' until the estimated due date';
}
