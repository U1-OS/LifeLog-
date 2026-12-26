const labels={left:'Left',right:'Right',both:'Both sides'};
const MIN_SIDE_MS=30_000;

function sideTotals(timer,at){
  const totals={...timer.sides};
  totals[timer.side]=(totals[timer.side]||0)+Math.max(0,Date.parse(at)-Date.parse(timer.sideAt||timer.at));
  return totals;
}

export function switchSide(timer,side,at){
  if(timer.side===side)return;
  timer.sides=sideTotals(timer,at);
  timer.sideAt=at;
  timer.side=side;
}

// Sides used for under 30 seconds are treated as a mis-tap unless nothing else was used.
export function sessionSides(timer,at){
  const totals=sideTotals(timer,at);
  const used=['left','right','both'].filter(side=>totals[side]>=MIN_SIDE_MS);
  if(used.length<2){
    const side=used[0]||timer.side;
    return {side,lastSide:side,detail:side==='both'?'Both sides':labels[side]+' side'};
  }
  return {
    side:'both',
    lastSide:totals[timer.side]>=MIN_SIDE_MS?timer.side:used.at(-1),
    detail:used.map(side=>labels[side]+' '+Math.max(1,Math.round(totals[side]/60000))+' min').join(' · '),
  };
}
