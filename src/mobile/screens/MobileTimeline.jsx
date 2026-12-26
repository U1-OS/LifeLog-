import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { clock, dateLabel, duration, kinds, localDay, shiftDay } from '../../domain.js';
import { DatePick, Empty, Tile } from '../../ui.jsx';
import { dayTotals } from '../phoneCare.js';

const PAGE = 60;
const ALWAYS = ['feed', 'breastfeed', 'sleep', 'nappy'];

export default function MobileTimeline({ entries, removed, p, day, setDay, filter, setFilter, tick, openEntry, canEdit, setModal }) {
  const [scope, setScope] = useState('day');
  const [limit, setLimit] = useState(PAGE);
  const today = localDay(tick);
  const recorded = new Set(entries.map((e) => e.type));
  const types = Object.keys(kinds).filter((type) => recorded.has(type) || type === filter || (p.kind !== 'pregnancy' && ALWAYS.includes(type)));
  const totals = dayTotals(entries, day);
  const changeScope = (next) => { setScope(next); setLimit(PAGE); };

  const rows = (scope === 'day' ? entries.filter((e) => localDay(e.at) === day) : entries)
    .filter((e) => filter === 'all' || e.type === filter);

  return (
    <div className="m-screen-stack">
      <div className="m-subscreen-head">
        <h1 className="m-screen-title">Daily Log</h1>
      </div>

      <div className="m-scope" role="group" aria-label="Records to show">
        <button type="button" aria-pressed={scope === 'day'} onClick={() => changeScope('day')}>One day</button>
        <button type="button" aria-pressed={scope === 'all'} onClick={() => changeScope('all')}>All records</button>
      </div>

      {scope === 'day' && (
        <div className="m-date-bar">
          <button type="button" className="iconbtn" aria-label="Previous day" onClick={() => setDay(shiftDay(day, -1))}>
            <ChevronLeft size={16} />
          </button>
          <DatePick value={day} onChange={setDay} />
          <button type="button" className="iconbtn" aria-label="Next day" disabled={day >= today} onClick={() => setDay(shiftDay(day, 1))}>
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {scope === 'day' && p.kind !== 'pregnancy' && (
        <p className="m-day-totals">
          {totals.feeds} {totals.feeds === 1 ? 'feed' : 'feeds'}{totals.ml ? ` (${totals.ml} mL)` : ''}, {totals.nappies} {totals.nappies === 1 ? 'nappy' : 'nappies'}, {duration(totals.sleep)} asleep
        </p>
      )}

      <div className="m-filter-row m-scroll-row" role="group" aria-label="Type of care">
        {['all', ...types].map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={filter === type}
            className={filter === type ? 'm-filter-chip active' : 'm-filter-chip'}
            onClick={() => { setFilter(type); setLimit(PAGE); }}
          >
            {type === 'all' ? 'All' : kinds[type].label}
          </button>
        ))}
      </div>

      {rows.length ? (
        <div className="m-rail-list">
          {rows.slice(0, limit).map((entry) => {
            const k = kinds[entry.type];
            const metric = k.unit
              ? (entry.type === 'sleep' || entry.type === 'breastfeed'
                ? duration(entry.value)
                : `${entry.value} ${k.unit}`)
              : '';
            const subtitle = [metric, entry.type === 'sleep' && entry.startedAt ? `from ${clock(entry.startedAt)}` : '', entry.detail].filter(Boolean).join(' · ');
            return (
              <button
                key={entry.id}
                type="button"
                className="m-rail-row"
                onClick={() => openEntry(entry)}
              >
                <span className="m-rail-dot" aria-hidden="true">
                  <Tile type={entry.type} size={15} />
                </span>
                <span className="m-rail-time">
                  {scope === 'all' ? `${dateLabel(entry.at)} · ` : ''}{clock(entry.at)}
                </span>
                <span className="m-rail-body">
                  <strong>{k.title}</strong>
                  {subtitle && <span>{subtitle}</span>}
                </span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      ) : (
        <Empty>{scope === 'day' ? 'Nothing logged for this day yet.' : 'Nothing logged of this type yet.'}</Empty>
      )}

      {rows.length > limit && (
        <button type="button" className="btn m-full-btn" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, rows.length - limit)} more</button>
      )}

      {removed.length > 0 && (
        <details className="m-removed">
          <summary>Recently removed ({removed.length})</summary>
          <div className="stack">
            {removed.map((row) => (
              <button key={row.id} type="button" className="m-removed-row" onClick={() => openEntry(row)}>
                <strong>{kinds[row.type].title}</strong>
                <small>{dateLabel(row.at)} · {clock(row.at)}</small>
              </button>
            ))}
          </div>
        </details>
      )}

      {canEdit && (
        <button
          type="button"
          className="m-primary-cta"
          onClick={() => setModal({ kind: 'quick' })}
        >
          <Plus size={18} />
          Log care
        </button>
      )}
    </div>
  );
}
