// Applies the saved theme before the first paint, so a dark workspace never
// flashes white while it loads. src/useAppearance.js owns these preferences.
try{
  const root=document.documentElement.dataset;
  root.theme=localStorage.getItem('lifelog-theme')==='dark'?'dark':'light';
  const palette=localStorage.getItem('lifelog-palette-v')==='2'&&localStorage.getItem('lifelog-palette');
  root.palette=['nursery','aurora','moonrise','tideline'].includes(palette)?palette:'nursery';
}catch{}
