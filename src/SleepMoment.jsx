import React,{useState} from 'react';
import {deviceTime} from './domain.js';

const recent=[5,10,15,20,30,45,60];

// A tired parent often taps after the fact, so offer recent times as well as an exact one.
export default function SleepMoment({name,label}){
  const [choice,setChoice]=useState('0');
  return <>
    <label>{label}<select name={name} value={choice} onChange={event=>setChoice(event.target.value)}>
      <option value="0">Just now</option>
      {recent.map(minutes=><option key={minutes} value={minutes}>{minutes===60?'1 hour':minutes+' min'} ago</option>)}
      <option value="exact">Choose a time…</option>
    </select></label>
    {choice==='exact'&&<label>{label} at<input type="datetime-local" name={name+'Exact'} required defaultValue={deviceTime()} max={deviceTime()}/></label>}
  </>;
}

export function sleepMomentIso(values,name,now=Date.now()){
  const choice=values[name];
  if(choice==='exact')return new Date(values[name+'Exact']).toISOString();
  return Number(choice)?new Date(now-Number(choice)*60000).toISOString():undefined;
}
