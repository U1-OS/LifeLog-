import {useEffect,useLayoutEffect,useState} from 'react';

export const palettes=[
  {id:'nursery',label:'Baby Days',detail:'Peach, buttercream and sky blue · Nursery layout'},
  {id:'aurora',label:'Aurora',detail:'Lavender and mint · Soft panels'},
  {id:'moonrise',label:'Moonrise',detail:'Indigo and violet · Compact workspace'},
  {id:'tideline',label:'Tideline',detail:'Mint and plum · Journal layout'},
];
const PALETTE_EPOCH_KEY='lifelog-palette-v';
const PALETTE_EPOCH='2';
const initialValues={'lifelog-theme':'light','lifelog-motion':'animated','lifelog-palette':'nursery'};

function readPreference(key){
  try{
    if(key==='lifelog-palette'&&localStorage.getItem(PALETTE_EPOCH_KEY)!==PALETTE_EPOCH){
      localStorage.setItem(PALETTE_EPOCH_KEY,PALETTE_EPOCH);
      localStorage.setItem('lifelog-palette','nursery');
      return 'nursery';
    }
    return localStorage.getItem(key)||initialValues[key];
  }
  catch{return initialValues[key];}
}

function asPalette(value){
  return palettes.find(item=>item.id===value)?.id||'nursery';
}

export function useAppearance(){
  const [dark,setDark]=useState(()=>readPreference('lifelog-theme')==='dark');
  const [motion,setMotion]=useState(()=>readPreference('lifelog-motion')!=='still');
  const [palette,setPalette]=useState(()=>asPalette(readPreference('lifelog-palette')));

  useLayoutEffect(()=>{
    const theme=dark?'dark':'light';
    const movement=motion?'animated':'still';
    Object.assign(document.documentElement.dataset,{theme,motion:motion?'on':'off',palette});
    try{
      localStorage.setItem('lifelog-theme',theme);
      localStorage.setItem('lifelog-motion',movement);
      localStorage.setItem('lifelog-palette',palette);
    }catch{}
  },[dark,motion,palette]);

  useEffect(()=>{
    const onStorage=event=>{
      if(event.key==='lifelog-theme')setDark(event.newValue==='dark');
      if(event.key==='lifelog-motion')setMotion(event.newValue!=='still');
      if(event.key==='lifelog-palette')setPalette(asPalette(event.newValue));
    };
    window.addEventListener('storage',onStorage);
    return ()=>window.removeEventListener('storage',onStorage);
  },[]);

  return {dark,setDark,motion,setMotion,palette,setPalette};
}
