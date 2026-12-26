import { profileInfo } from './domain.js';
import { latestCompletedSleep } from './sleepSummary.js';

const TIRED_SIGNS = 'https://raisingchildren.net.au/babies/sleep/understanding-sleep/tired-signs';
const NEWBORN_SLEEP = 'https://raisingchildren.net.au/newborns/sleep/understanding-sleep/newborn-sleep';
const BABY_SLEEP = 'https://raisingchildren.net.au/babies/sleep/understanding-sleep/baby-sleep-2-12-months';
const ALL_AGES = 'https://raisingchildren.net.au/newborns/sleep/understanding-sleep/about-sleep';
const MINUTE = 60000;
// Awake for this many times the usual range means a sleep was probably not logged.
const MISSED_SLEEP_FACTOR = 2;

// Raising Children Network ranges, checked December 2026.
const GUIDES = [
  { below: 3, label: 'Newborn (under 3 months)', minAwakeMin: 60, maxAwakeMin: 90, sleepHours: '14–17 hours in every 24', sleepSource: NEWBORN_SLEEP },
  { below: 6, label: 'Baby (3–6 months)', minAwakeMin: 90, maxAwakeMin: 180, sleepHours: '12–15 hours in every 24', sleepSource: BABY_SLEEP },
  { below: 12, label: 'Baby (6–12 months)', minAwakeMin: 120, maxAwakeMin: 180, sleepHours: '11–14 hours in every 24 by their first birthday', sleepSource: BABY_SLEEP },
  { below: 36, label: 'Toddler (1–3 years)', sleepHours: '11–14 hours in every 24', sleepSource: ALL_AGES },
  { below: 60, label: 'Child (3–5 years)', sleepHours: '10–13 hours a night', sleepSource: ALL_AGES },
  { below: 144, label: 'Child (5–11 years)', sleepHours: '9–11 hours a night', sleepSource: ALL_AGES },
  { below: 216, label: 'Teen', sleepHours: '8–10 hours a night', sleepSource: ALL_AGES },
];

export function sleepGuide(p) {
  if (!p || p.kind === 'pregnancy') return null;
  const { months } = profileInfo(p);
  return GUIDES.find(guide => months < guide.below) || null;
}

export function computeSleepFeedSync(p, entries, state, now = Date.now()) {
  const guide = sleepGuide(p);
  if (!guide?.minAwakeMin) return null;
  const feeds = (entries || []).filter(row => !row.archived && (row.type === 'feed' || row.type === 'breastfeed') && Date.parse(row.at) <= now);
  const lastFeed = feeds.reduce((latest, row) => (!latest || row.at > latest.at ? row : latest), null);
  const completed = latestCompletedSleep(entries, now);
  const activeTimer = state?.sleepTimers?.[p.id] || null;
  const awakeMinutes = completed?.awakeMinutes ?? null;

  let status = 'before';
  if (activeTimer) status = 'asleep';
  else if (awakeMinutes === null || awakeMinutes > guide.maxAwakeMin * MISSED_SLEEP_FACTOR) status = 'unknown';
  else if (awakeMinutes > guide.maxAwakeMin) status = 'past';
  else if (awakeMinutes >= guide.minAwakeMin) status = 'within';

  const known = status !== 'asleep' && status !== 'unknown';
  return {
    guide,
    status,
    activeTimer,
    lastFeed,
    lastSleep: completed?.entry || null,
    awakeMinutes,
    feedMinutes: lastFeed ? Math.max(0, Math.floor((now - Date.parse(lastFeed.at)) / MINUTE)) : null,
    windowStartMs: known ? completed.endedAtMs + guide.minAwakeMin * MINUTE : null,
    windowEndMs: known ? completed.endedAtMs + guide.maxAwakeMin * MINUTE : null,
    source: TIRED_SIGNS,
  };
}
