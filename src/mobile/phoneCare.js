import {duration, localDay, sleepMinutesOnDay} from '../domain.js';

export const NAPPIES = ['Wet nappy', 'Dirty nappy', 'Mixed nappy', 'Dry check'];
export const MILKS = ['Expressed milk', 'Formula'];
export const WHEN = [[0, 'Now'], [10, '10 min ago'], [20, '20 min ago'], [30, '30 min ago'], [60, '1 hour ago']];

export const minutesSince = (at, now) => Math.max(0, Math.floor((now - Date.parse(at)) / 60000));

export function ago(at, now) {
  const minutes = minutesSince(at, now);
  if (minutes < 1) return 'Just now';
  if (minutes < 1440) return duration(minutes);
  const days = Math.floor(minutes / 1440);
  return days === 1 ? '1 day' : days + ' days';
}

export const isNightHour = (hour) => hour >= 21 || hour < 6;
export const nightActive = (setting, hour) => setting === 'on' || (setting === 'auto' && isNightHour(hour));
export const sleepKindAt = (hour) => (hour >= 19 || hour < 6 ? 'night' : 'nap');

// Entries arrive newest first, so the first match is the latest one.
export function careNow(entries) {
  const active = entries.filter((e) => !e.archived);
  const latest = (...types) => active.find((e) => types.includes(e.type)) || null;
  return {
    feed: latest('feed', 'breastfeed'),
    bottle: latest('feed'),
    breastfeed: latest('breastfeed'),
    nappy: latest('nappy'),
    sleep: latest('sleep'),
  };
}

export function milkOf(bottle) {
  const text = [bottle?.detail, bottle?.bottle?.label, bottle?.formula?.label].filter(Boolean).join(' ');
  if (/expressed|breast/i.test(text)) return MILKS[0];
  if (/formula/i.test(text)) return MILKS[1];
  return '';
}

export function stepVolume(value, change) {
  return String(Math.min(5000, Math.max(0, (Number(value) || 0) + change)));
}

export function dayTotals(entries, day) {
  const rows = entries.filter((e) => !e.archived && localDay(e.at) === day);
  const bottles = rows.filter((e) => e.type === 'feed');
  return {
    feeds: rows.filter((e) => e.type === 'feed' || e.type === 'breastfeed').length,
    ml: Math.round(bottles.reduce((sum, e) => sum + (e.value || 0), 0)),
    nappies: rows.filter((e) => e.type === 'nappy').length,
    sleep: entries.filter((e) => !e.archived).reduce((sum, e) => sum + sleepMinutesOnDay(e, day), 0),
  };
}
