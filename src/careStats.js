import { localDay, shiftDay, sleepMinutesOnDay } from './domain.js';

export function computeParentStats(entries, today = localDay()) {
  const active = (entries || []).filter(e => !e.archived);
  const days7 = [];
  for (let i = 6; i >= 0; i--) {
    const day = shiftDay(today, -i);
    const dayRows = active.filter(e => localDay(e.at) === day);
    const feedMl = dayRows
      .filter(e => e.type === 'feed')
      .reduce((sum, e) => sum + (Number(e.value) || 0), 0);
    const feedCount = dayRows.filter(e => e.type === 'feed' || e.type === 'breastfeed').length;
    const sleepMin = active.reduce((sum, e) => sum + sleepMinutesOnDay(e, day), 0);
    const nappies = dayRows.filter(e => e.type === 'nappy').length;
    days7.push({ day, feedMl, feedCount, sleepMin, nappies });
  }

  const prevDays = [];
  for (let i = 13; i >= 7; i--) {
    const day = shiftDay(today, -i);
    const dayRows = active.filter(e => localDay(e.at) === day);
    const feedMl = dayRows
      .filter(e => e.type === 'feed')
      .reduce((sum, e) => sum + (Number(e.value) || 0), 0);
    const sleepMin = active.reduce((sum, e) => sum + sleepMinutesOnDay(e, day), 0);
    const nappies = dayRows.filter(e => e.type === 'nappy').length;
    prevDays.push({ day, feedMl, sleepMin, nappies });
  }

  const totalMl7 = days7.reduce((s, d) => s + d.feedMl, 0);
  const totalSleep7 = days7.reduce((s, d) => s + d.sleepMin, 0);
  const totalNappies7 = days7.reduce((s, d) => s + d.nappies, 0);
  const prevMl7 = prevDays.reduce((s, d) => s + d.feedMl, 0);
  const prevSleep7 = prevDays.reduce((s, d) => s + d.sleepMin, 0);

  // Today is still in progress, so it only counts when there is no complete day to compare.
  const recorded = days7.filter(d => d.feedMl > 0);
  const completeDays = recorded.filter(d => d.day !== today);
  const daysWithFeed = completeDays.length ? completeDays : recorded;
  const lowestFeedDay = daysWithFeed.length
    ? daysWithFeed.reduce((min, d) => (d.feedMl < min.feedMl ? d : min), daysWithFeed[0])
    : null;
  const highestFeedDay = daysWithFeed.length
    ? daysWithFeed.reduce((max, d) => (d.feedMl > max.feedMl ? d : max), daysWithFeed[0])
    : null;

  return {
    days7,
    avgMlPerDay: daysWithFeed.length ? Math.round(daysWithFeed.reduce((s, d) => s + d.feedMl, 0) / daysWithFeed.length) : 0,
    averagedDays: daysWithFeed.length,
    totalMl7: Math.round(totalMl7),
    totalSleep7,
    totalNappies7,
    prevMl7: Math.round(prevMl7),
    prevSleep7,
    lowestFeedDay,
    highestFeedDay,
  };
}
