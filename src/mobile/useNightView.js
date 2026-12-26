import {useEffect, useState} from 'react';
import {nightActive} from './phoneCare.js';

const KEY = 'lifelog-night-view';
const SETTINGS = ['off', 'on', 'auto'];
const BAR = {night: '#000000', dark: '#151024', light: '#fff9f2'};

function read() {
  try {
    const saved = localStorage.getItem(KEY);
    return SETTINGS.includes(saved) ? saved : 'off';
  } catch { return 'off'; }
}

// Night view borrows the dark theme without changing the saved light or dark choice.
export function useNightView({dark, motion, palette}, tick) {
  const [setting, setSetting] = useState(read);
  const night = nightActive(setting, new Date(tick).getHours());

  useEffect(() => {
    const root = document.documentElement;
    const theme = dark ? 'dark' : 'light';
    root.dataset.theme = night ? 'dark' : theme;
    root.dataset.night = night ? 'on' : 'off';
    document.querySelectorAll('meta[name=theme-color]').forEach((meta) => {
      meta.content = BAR[night ? 'night' : theme];
    });
    return () => { root.dataset.theme = theme; delete root.dataset.night; };
  }, [night, dark, motion, palette]);

  function setNight(next) {
    setSetting(next);
    try { localStorage.setItem(KEY, next); } catch {}
  }

  return {night, nightSetting: setting, setNight};
}
