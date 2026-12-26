import React from 'react';
import { Bell, ChevronRight } from 'lucide-react';
import { clock } from '../../domain.js';
import { CareNow, QuickButtons } from '../CareNow.jsx';

export default function MobileNight({ p, entries, reminders, state, tick, canEdit, openEntry, openRem, setModal, setNight }) {
  const next = reminders.find((r) => !r.done && Date.parse(r.due) - tick < 12 * 3600000);
  return (
    <div className="m-night">
      <div className="m-night-head">
        <h1>{clock(tick)}</h1>
        <p>{p.name}</p>
      </div>
      <CareNow {...{ entries, tick, openEntry }} sleepTimer={state.sleepTimers?.[p.id]} />
      {next && (
        <button type="button" className="m-night-next" onClick={() => openRem(next)}>
          <Bell size={18} aria-hidden="true" />
          <span>{next.title}, {Date.parse(next.due) <= tick ? 'due now' : clock(next.due)}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      )}
      {canEdit && <QuickButtons {...{ state, p, setModal }} />}
      <button type="button" className="m-night-leave" onClick={() => setNight('off')}>Leave night view</button>
    </div>
  );
}
