import { melbourneMidnightMs, shiftDay, sleepMinutesOnDay } from './domain.js';

export function latestCompletedSleep(entries, nowMs = Date.now()) {
  let latest = null;
  let latestEndMs = -Infinity;
  for (const entry of entries || []) {
    if (entry?.type !== 'sleep' || entry.archived) continue;
    const endMs = Date.parse(entry.at);
    if (!Number.isFinite(endMs) || endMs > nowMs) continue;
    if (endMs > latestEndMs) {
      latestEndMs = endMs;
      latest = entry;
    }
  }
  if (!latest) return null;
  return {
    entry: latest,
    endedAtMs: latestEndMs,
    awakeMinutes: Math.max(0, Math.floor((nowMs - latestEndMs) / 60000)),
  };
}

export function compareSleepWindows(entries, todayDay) {
  const sleepRows = (entries || []).filter(entry => entry?.type === 'sleep' && !entry.archived);
  let currentTotal = 0;
  let previousTotal = 0;
  let napTotal = 0;
  let nightTotal = 0;

  for (let i = 0; i < 7; i += 1) {
    const currDay = shiftDay(todayDay, -i);
    const prevDay = shiftDay(todayDay, -7 - i);
    for (const row of sleepRows) {
      const currMins = sleepMinutesOnDay(row, currDay);
      currentTotal += currMins;
      if (row.sleepKind === 'nap') napTotal += currMins;
      else if (row.sleepKind === 'night') nightTotal += currMins;
      previousTotal += sleepMinutesOnDay(row, prevDay);
    }
  }

  return {
    currentTotal,
    previousTotal,
    deltaMinutes: currentTotal - previousTotal,
    napTotal,
    nightTotal,
  };
}

// Average only finished days that have sleep logged. A partly logged day or an
// empty one would make a child look as if they slept far less than they did.
export function averageLoggedSleep(daily, todayDay) {
  const logged = daily.filter(row => row.date !== todayDay && row.minutes > 0);
  if (!logged.length) return { minutes: null, days: 0 };
  const total = logged.reduce((sum, row) => sum + row.minutes, 0);
  return { minutes: Math.round(total / logged.length), days: logged.length };
}

// Sleep blocks for one Melbourne day, as fractions of that day.
export function sleepBlocks(entries, day, timer = null, nowMs = Date.now()) {
  const dayStart = melbourneMidnightMs(day);
  const length = melbourneMidnightMs(shiftDay(day, 1)) - dayStart;
  const sessions = (entries || [])
    .filter(row => row?.type === 'sleep' && !row.archived && row.value > 0)
    .map(row => {
      const endMs = Date.parse(row.at);
      const startMs = row.startedAt ? Date.parse(row.startedAt) : endMs - row.value * 60000;
      return { id: row.id, kind: row.sleepKind || 'other', startMs, endMs };
    });
  if (timer) sessions.push({ id: timer.id, kind: timer.sleepKind || 'other', startMs: Date.parse(timer.at), endMs: nowMs, live: true });
  return sessions
    .filter(({ startMs, endMs }) => endMs > startMs && endMs > dayStart && startMs < dayStart + length)
    .map(session => {
      const from = Math.max(0, (session.startMs - dayStart) / length);
      const to = Math.min(1, (session.endMs - dayStart) / length);
      return { ...session, from, size: to - from };
    })
    .sort((a, b) => a.from - b.from);
}
