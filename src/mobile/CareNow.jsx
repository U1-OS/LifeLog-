import React from 'react';
import { Baby, HeartHandshake, Milk, MoonStar } from 'lucide-react';
import { clock, duration } from '../domain.js';
import { ago, careNow, minutesSince } from './phoneCare.js';

export function CareNow({ entries, sleepTimer, tick, openEntry }) {
  const { feed, nappy, sleep } = careNow(entries);
  const feedNote = feed && (feed.type === 'feed' ? `${feed.value} mL` : feed.side && feed.side !== 'both' ? `${feed.side} side` : 'breastfeed');
  const tiles = [
    ['Fed', feed, feed && ago(feed.at, tick), feedNote],
    [sleepTimer ? 'Asleep' : 'Awake', sleepTimer ? null : sleep,
      sleepTimer ? duration(minutesSince(sleepTimer.at, tick)) : sleep && ago(sleep.at, tick), 'since'],
    ['Nappy', nappy, nappy && ago(nappy.at, tick), nappy?.detail?.replace(' nappy', '')],
  ];
  return (
    <div className="m-now" role="group" aria-label="Time since last care">
      {tiles.map(([label, entry, value, note]) => {
        const at = entry?.at || (label === 'Asleep' ? sleepTimer.at : '');
        const body = (
          <>
            <small>{label}</small>
            <strong>{value || 'Not logged'}</strong>
            {at && <span>{note === 'since' ? `since ${clock(at)}` : [clock(at), note].filter(Boolean).join(', ')}</span>}
          </>
        );
        return entry
          ? <button key={label} type="button" onClick={() => openEntry(entry)}>{body}</button>
          : <div key={label}>{body}</div>;
      })}
    </div>
  );
}

export function QuickButtons({ state, p, setModal }) {
  const sleeping = Boolean(state.sleepTimers?.[p.id]);
  const feeding = state.feedTimers?.[p.id]?.kind === 'breastfeed';
  return (
    <div className="m-quick" role="group" aria-label="Quick log">
      {[
        ['bottle', 'Bottle', Milk],
        ['breast', feeding ? 'End feed' : 'Breastfeed', HeartHandshake],
        ['nappy', 'Nappy', Baby],
        ['sleep', sleeping ? 'End sleep' : 'Sleep', MoonStar],
      ].map(([only, label, Icon]) => (
        <button key={only} type="button" data-kind={only} onClick={() => setModal({ kind: 'quick', only })}>
          <Icon size={24} aria-hidden="true" />{label}
        </button>
      ))}
    </div>
  );
}
