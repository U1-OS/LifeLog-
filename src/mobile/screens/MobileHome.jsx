import CareWeek from '../../CareWeek.jsx';
import CareHandoff from '../../CareHandoff.jsx';
import React from 'react';
import { Activity, Bell, ChevronRight, Droplets, Milk, MoonStar, NotebookPen, Orbit, Sparkles, Timer } from 'lucide-react';
import { clock, dateLabel, duration, localDay, profileInfo, shiftDay, sleepMinutesOnDay, stamp } from '../../domain.js';
import { Avatar } from '../../ui.jsx';
import { CareHeroArt, GrowthRings } from '../../Identity.jsx';
import { CareNow, QuickButtons } from '../CareNow.jsx';
import { dayTotals } from '../phoneCare.js';
import { WidgetDrawer } from '../../LiveWidgets.jsx';

export default function MobileHome({ p, entries, reminders, day, setDay, tick, add, canEdit, go, openEntry, openRem, setModal, state, refresh, toast, mutate, setNight, filterLog }) {
  const info = profileInfo(p);
  const prenatal = p.kind === 'pregnancy';
  const hour = new Date(tick).getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const isToday=day===localDay(tick);
  const today = entries.filter((e) => localDay(e.at) === day);
  const totals = dayTotals(entries, day);
  const todayNappies = today.filter((e) => e.type === 'nappy');
  const sleepCount = entries.filter(e=>sleepMinutesOnDay(e,day)>0).length;

  const lastBottle = entries.find((e) => e.type === 'feed');
  const latestWeight = entries.find((e) => e.type === 'weight');
  const nextRem = reminders.find((r) => !r.done);

  const remDeltaMin = nextRem ? Math.round((Date.parse(nextRem.due) - tick) / 60000) : null;
  const remCountdown = nextRem
    ? (remDeltaMin <= 0
      ? 'Due now'
      : remDeltaMin < 60
        ? `in ${remDeltaMin} min`
        : `in ${duration(remDeltaMin)}`)
    : 'All caught up';

  const nappyWet = todayNappies.filter((e) => /\bwet\b/i.test(e.detail || '')).length;
  const nappyDirty = todayNappies.filter((e) => /\bdirty|soiled|poo\b/i.test(e.detail || '')).length;
  const nappyMixed = todayNappies.filter((e) => /\bmixed|both\b/i.test(e.detail || '')).length;
  const nappyMeta = [nappyWet && `${nappyWet} wet`, nappyDirty && `${nappyDirty} dirty`, nappyMixed && `${nappyMixed} mixed`]
    .filter(Boolean)
    .join(' · ') || (todayNappies.length ? `${todayNappies.length} logged` : 'None logged');

  const spark = Array.from({ length: 7 }, (_, i) => {
    const target = shiftDay(day, i - 6);
    return entries
      .filter((e) => e.type === 'sleep')
      .reduce((sum, row) => sum + sleepMinutesOnDay(row, target), 0);
  });
  const maxSpark = Math.max(60, ...spark);

  const repeatBottle = () => (lastBottle
    ? setModal({
      kind: 'entry',
      type: 'feed',
      repeat: true,
      value: lastBottle.value,
      product: lastBottle.bottle?.label || lastBottle.formula?.label,
      scoops: lastBottle.bottle?.scoops,
      formula: lastBottle.formula,
      detail: lastBottle.detail,
    })
    : add('feed'));

  return (
    <div className="m-screen-stack">
      <div className="m-home-head">
        <div>
          <h1>{greeting}</h1>
          <p>{stamp(tick, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
        </div>
        {!prenatal && <button type="button" className="m-night-on" onClick={() => setNight('on')}><MoonStar size={18} aria-hidden="true" />Night view</button>}
      </div>

      <button type="button" className="m-child-card" data-profile-kind={p.kind} onClick={() => setModal({ kind: 'switch' })}>
        {!prenatal&&<span className="m-hero-media" aria-hidden="true"><CareHeroArt/></span>}
        <GrowthRings/>
        <span className="m-child-art" aria-hidden="true">
          <Avatar id={p.avatar || (prenatal ? 'moon' : 'bear')} />
        </span>
        <div className="m-child-meta">
          <strong>{p.name}</strong>
          <small>{info.age}{latestWeight ? ` · ${latestWeight.value} kg` : ''}</small>
          <span className="m-stage-tag">{info.stage}</span>
        </div>
        <ChevronRight size={16} aria-hidden="true" />
      </button>

      {!prenatal && <CareNow {...{ entries, tick, openEntry }} sleepTimer={state.sleepTimers?.[p.id]} />}

      {canEdit && (prenatal ? (
        <div className="m-quick" role="group" aria-label="Quick log">
          <button type="button" data-kind="breast" onClick={() => go('Pregnancy studio')}><Activity size={24} aria-hidden="true" />Movements</button>
          <button type="button" data-kind="sleep" onClick={() => add('contraction')}><Timer size={24} aria-hidden="true" />Contraction</button>
          <button type="button" data-kind="bottle" onClick={() => add('note')}><NotebookPen size={24} aria-hidden="true" />Note</button>
          <button type="button" data-kind="nappy" onClick={() => go('Pregnancy studio')}><Orbit size={24} aria-hidden="true" />3D Studio</button>
        </div>
      ) : <QuickButtons {...{ state, p, setModal }} />)}

      <button
        type="button"
        className="m-next-card"
        onClick={() => (nextRem ? openRem(nextRem) : go('Care planner'))}
      >
        <span className="m-tile-ic violet m-tile-lg" aria-hidden="true">
          {nextRem?.category === 'Feeding' ? <Milk size={22} /> : <Bell size={22} />}
        </span>
        <div className="m-next-copy">
          <small>{nextRem ? nextRem.title : 'Care reminders'}</small>
          <strong>{remCountdown}</strong>
          <span>{nextRem ? `${localDay(nextRem.due) === localDay(tick) ? 'Today' : dateLabel(nextRem.due)}, ${clock(nextRem.due)}` : 'Tap to add a reminder'}</span>
        </div>
        <ChevronRight size={16} aria-hidden="true" />
      </button>

      {!prenatal&&<section className="card" aria-label="Day at a glance">
        <div className="spread"><h2>{isToday?'Today':dateLabel(day)}</h2>
          {!isToday&&<button className="link" onClick={()=>setDay(localDay(tick))}>Return to today</button>}
        </div>
        <CareWeek {...{day,setDay,tick,entries}}/>
      </section>}
      {!prenatal && (
        <div className="m-stat-pair">
          <button
            type="button"
            className="m-mini-card metric-feed"
            onClick={() => filterLog('feed', day)}
          >
            <div className="m-mini-head">
              <span className="m-tile-ic mint m-tile-sm" aria-hidden="true"><Milk size={14} /></span>
              <small>Feeds</small>
            </div>
            <strong>{totals.feeds} {isToday ? 'today' : 'logged'}</strong>
            <span>{totals.ml ? `${totals.ml} mL from bottles` : 'No bottles logged'}</span>
          </button>

          <button
            type="button"
            className="m-mini-card"
            onClick={() => filterLog('nappy', day)}
          >
            <div className="m-mini-head">
              <span className="m-tile-ic blue m-tile-sm" aria-hidden="true"><Droplets size={14} /></span>
              <small>Nappy changes</small>
            </div>
            <strong>{todayNappies.length} {isToday?'today':'logged'}</strong>
            <span>{nappyMeta}</span>
          </button>
        </div>
      )}

      {!prenatal&&<button type="button" className="m-sleep-card" onClick={() => go('Sleep tracker')}>
        <div className="m-sleep-copy">
          <div className="m-sleep-head">
            <span className="m-tile-ic violet m-tile-sm" aria-hidden="true"><MoonStar size={14} /></span>
            <small>Sleep</small>
          </div>
          <strong>{duration(totals.sleep)}</strong>
          <span>({sleepCount} {sleepCount === 1 ? 'session' : 'sessions'})</span>
        </div>
        <div className="m-sparkline" aria-hidden="true">
          {spark.map((mins, idx) => (
            <i
              key={idx}
              style={{ height: `${Math.max(22, Math.round((mins / maxSpark) * 100))}%` }}
            />
          ))}
        </div>
      </button>}

      {!prenatal&&<CareHandoff key={p.id} {...{p,state,entries,reminders,openEntry,openRem,go,tick,refresh,toast,mutate,canEdit}}/>}
      {!prenatal&&<WidgetDrawer compact p={p} entries={entries} reminders={reminders} state={state} add={add} repeat={repeatBottle} go={go} canEdit={canEdit}/>}

      <button
        type="button"
        className="guidance-banner m-guidance-card"
        onClick={() => go(prenatal ? 'Pregnancy studio' : 'Growth & profile')}
      >
        <span className="guidance-ic" aria-hidden="true"><Sparkles size={15} /></span>
        <span className="guidance-copy">
          <strong>Age-based guidance active</strong>
          <small>{info.stage} care insights tailored for {info.age}</small>
        </span>
        <ChevronRight size={16} aria-hidden="true" />
      </button>

    </div>
  );
}
