import Scene from './Scene.jsx';
import React from 'react';

const marks={
  daily:['✨','🌌','🌊','🧸'],
  clinical:['🫧','🛰️','🩺','🩹'],
  clay:['🌸','🪐','🐚','🐣'],
  night:['🌙','🌘','🌃','💤'],
  market:['💎','🔭','🪸','🧺'],
  assistant:['💫','📡','💬','💛'],
  privacy:['🔮','🔐','⚓','🔒'],
  feed:['💧','🧪','🥛','🍼'],
  reminder:['⭐','⏱️','📅','🗓️'],
};
const identities=['aurora','moonrise','tideline','nursery'];

export function BrandMark({palette}) {
  const id=React.useId();
  return <span className="lifelog-mark" data-logo={palette} aria-hidden="true">
    <svg viewBox="0 0 48 48" width="42" height="42" fill="none">
      <defs><linearGradient id={id} x2="1" y2="1">
        <stop stopColor="var(--mark-light,#ac83ff)"/><stop offset="1" stopColor="var(--mark-deep,#5537bf)"/>
      </linearGradient>
      <linearGradient id={id+'shine'} x2="0" y2="1"><stop stopColor="white" stopOpacity=".4"/><stop offset="1" stopColor="white" stopOpacity="0"/></linearGradient></defs>
      <rect x="1" y="1" width="46" height="46" rx="15" fill={`url(#${id})`}/>
      <path d="M4 19Q4 4 18 4H31Q44 4 44 17Q21 11 4 27Z" fill={`url(#${id}shine)`}/>
      <path d="M24 39C16 33 8 28 10 21Q13 12 24 21Q35 12 38 21C40 28 32 33 24 39Z" stroke="white" strokeWidth="3" strokeLinejoin="round"/>
      <g className="crest-aurora">
        <circle cx="21" cy="11" r="4" fill="white"/>
        <circle cx="29" cy="13" r="2.6" fill="#baffed"/>
        <path d="M17 26Q22 34 31 25" stroke="#c2ffef" strokeWidth="2.5" strokeLinecap="round"/>
      </g>
      <g className="crest-moonrise" fill="white">
        <path d="M25 6a5 5 0 1 0 4 7Q22 14 25 6"/>
        <ellipse cx="24" cy="26" rx="19" ry="4" transform="rotate(-18 24 26)" fill="none" stroke="#e4ceff" strokeWidth="1.8"/>
      </g>
      <g className="crest-tideline">
        <circle cx="24" cy="12" r="4.5" fill="#ffe5ac"/>
        <path d="M12 25q6 -5 12 0t12 0M17 30q4 -3 8 0t6 0" fill="none" stroke="#c6f6e7" strokeWidth="2.2" strokeLinecap="round"/>
      </g>
      <g className="crest-nursery">
        <circle cx="15" cy="14" r="4.8" fill="#ffe8d6"/>
        <circle cx="33" cy="14" r="4.8" fill="#ffe8d6"/>
        <circle cx="24" cy="24" r="10.5" fill="#fffbf5"/>
        <ellipse cx="19.5" cy="24.5" rx="1.7" ry="1.2" fill="#f9a8d4" opacity=".85"/>
        <ellipse cx="28.5" cy="24.5" rx="1.7" ry="1.2" fill="#f9a8d4" opacity=".85"/>
        <circle cx="20.4" cy="22.4" r="1.45" fill="#4a1d4f"/>
        <circle cx="27.6" cy="22.4" r="1.45" fill="#4a1d4f"/>
        <path d="M21.8 26.8Q24 29.2 26.2 26.8" stroke="#be185d" strokeWidth="1.9" strokeLinecap="round" fill="none"/>
        <path d="M12 36q2 -2 4 0q-2 2 -4 0M34 34q2 -2 4 0q-2 2 -4 0" fill="#fde68a"/>
      </g>
    </svg>
  </span>;
}

const sectionIcons = {
  daily: { g: ['#fb7185', '#f59e0b'], p: 'M12 4v3M12 17v3M4 12h3M17 12h3M6.3 6.3l2.1 2.1M15.6 15.6l2.1 2.1M17.7 6.3l-2.1 2.1M8.4 15.6l-2.1 2.1M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z' },
  clinical: { g: ['#ec4899', '#0ea5e9'], p: 'M12 3l7 3v5c0 4.5-3 8.4-7 10-4-1.6-7-5.5-7-10V6l7-3Zm-3 9h2l1.2-2.5 1.8 5 1.2-2.5H15' },
  clay: { g: ['#f472b6', '#a855f7'], p: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8Z' },
  night: { g: ['#7c3aed', '#f472b6'], p: 'M15.5 14.5A6.5 6.5 0 0 1 9.5 6c0-.4.1-.9.2-1.3A7 7 0 1 0 19.3 14c-.4.2-.9.5-1.3.5h-2.5Z' },
  market: { g: ['#10b981', '#0ea5e9'], p: 'M6 7h12l-1 12H7L6 7Zm3-2a3 3 0 0 1 6 0v2H9V5Z' },
  assistant: { g: ['#9d174d', '#7c3aed'], p: 'M12 3l2.2 6.2L20 11.5l-5.8 2.3L12 20l-2.2-6.2L4 11.5l5.8-2.3L12 3Z' },
  privacy: { g: ['#0284c7', '#10b981'], p: 'M7 11V8a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h1Zm2 0h6V8a3 3 0 0 0-6 0v3Z' },
  feed: { g: ['#10b981', '#38bdf8'], p: 'M9 4h6v3l2 3v9a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2v-9l2-3V4Zm1 8h4m-4 4h4' },
  reminder: { g: ['#f97316', '#ec4899'], p: 'M12 4a5 5 0 0 0-5 5v4l-1.5 2h13L17 13V9a5 5 0 0 0-5-5Zm-2 13a2 2 0 0 0 4 0' },
};

export function ThemeEmoji({kind='daily',icon:Icon}) {
  const spec=sectionIcons[kind]||sectionIcons.daily;
  const gid=React.useId();
  return <span className="theme-emoji theme-emoji-svg" aria-hidden="true">
    {identities.map((identity,index)=><span key={identity} data-symbol={identity}>
      <svg viewBox="0 0 24 24" width="28" height="28" fill="none">
        <defs>
          <linearGradient id={`${gid}-${index}`} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={spec.g[0]}/>
            <stop offset="100%" stopColor={spec.g[1]}/>
          </linearGradient>
        </defs>
        <rect width="24" height="24" rx="7" fill={`url(#${gid}-${index})`} opacity="1"/>
        {Icon?<Icon x={5} y={5} size={14} color="white" strokeWidth={2.2}/>:
          <path d={spec.p} transform="translate(1.8 1.8) scale(.85)" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>}
      </svg>
    </span>)}
  </span>;
}

export function GrowthRings() {
  return <span className="growth-rings" aria-hidden="true">
    <i/><i/><i/><i/><b/><b/>
  </span>;
}

export function PageAtmosphere() {
  return <span className="page-atmosphere" aria-hidden="true">
    <Scene/><b/><b/>
  </span>;
}

export function CareHeroArt(){
  const src=import.meta.env.BASE_URL+'art/lifelog-nursery.jpg';
  return <><img className="care-hero-art" src={src} width="1350" height="900"
    aria-hidden="true" alt="" decoding="async"/><Scene/></>;
}
