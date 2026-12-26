import React, { useRef, useState } from 'react';
import { ChevronRight, Minus, Plus } from 'lucide-react';
import { clock, duration, kinds } from '../domain.js';
import { Modal, Tile } from '../ui.jsx';
import { MILKS, NAPPIES, WHEN, careNow, milkOf, minutesSince, sleepKindAt, stepVolume } from './phoneCare.js';

const TITLES = { all: 'Log care', bottle: 'Bottle', breast: 'Breastfeed', nappy: 'Nappy', sleep: 'Sleep' };
const OTHER = ['solids', 'medication', 'symptom', 'pump', 'weight', 'note', 'milestone'];
const PREGNANCY = ['contraction', 'symptom', 'medication', 'appointment', 'note'];

export default function QuickLog({ p, entries, state, tick, only = 'all', mutate, toast, setModal, go }) {
  const { bottle, breastfeed } = careNow(entries);
  const [back, setBack] = useState(0);
  const [volume, setVolume] = useState(bottle?.value ? String(bottle.value) : '');
  const [milk, setMilk] = useState(() => milkOf(bottle));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const close = () => setModal(null);
  const show = (part) => p.kind !== 'pregnancy' && (only === 'all' || only === part);
  const sleepTimer = state.sleepTimers?.[p.id];
  const feedTimer = state.feedTimers?.[p.id];

  async function send(path, body, text, stayOpen) {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await mutate(path, { profile: p.id, ...body });
      const undo = path === 'entry' && result.entryId
        ? () => mutate('entry-hide', { profile: p.id, id: result.entryId, revision: 0 })
        : null;
      navigator.vibrate?.(12);
      toast(result.queued ? 'Entry saved as a pending draft.' : text, undo);
      if (!stayOpen) close();
    } catch (failure) {
      setError(failure.message || 'This could not be saved. Try again.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const log = (type, detail, value = null) => {
    const at = new Date(Date.now() - back * 60000).toISOString();
    const what = value == null ? detail : `${value} mL bottle`;
    return send('entry', { type, detail, value, at }, `${what} saved for ${clock(at)}`);
  };
  const full = (type) => setModal({ kind: 'entry', type });
  const amount = Number(volume);

  const when = (
    <div className="q-when" role="group" aria-label="When it happened">
      {WHEN.map(([minutes, label]) => (
        <button key={minutes} type="button" aria-pressed={back === minutes} onClick={() => setBack(minutes)}>{label}</button>
      ))}
    </div>
  );

  return (
    <Modal title={only === 'all' ? `${TITLES.all} for ${p.name.split(' ')[0]}` : TITLES[only]} close={close}>
      <div className="q-log">
        {error && <p role="alert" className="error">{error}</p>}
        {(show('bottle') || show('nappy')) && when}

        {show('nappy') && (
          <section aria-label="Nappy">
            {only === 'all' && <h3>Nappy</h3>}
            <div className="q-grid">
              {NAPPIES.map((kind) => (
                <button key={kind} type="button" className="q-big" disabled={busy} onClick={() => log('nappy', kind)}>
                  {kind.replace(' nappy', '')}
                </button>
              ))}
            </div>
          </section>
        )}

        {show('bottle') && (
          <section aria-label="Bottle">
            {only === 'all' && <h3>Bottle</h3>}
            <div className="q-volume">
              <button type="button" aria-label="5 mL less" disabled={!amount} onClick={() => setVolume((v) => stepVolume(v, -5))}><Minus size={22} /></button>
              <label>
                <span className="q-hidden">Amount drunk in mL</span>
                <input type="number" inputMode="decimal" min="0" max="5000" step="any" placeholder="0" value={volume} onChange={(e) => setVolume(e.target.value)} />
                <span aria-hidden="true">mL</span>
              </label>
              <button type="button" aria-label="5 mL more" onClick={() => setVolume((v) => stepVolume(v, 5))}><Plus size={22} /></button>
            </div>
            {bottle && <p className="q-note">Starts at the last bottle, {bottle.value} mL at {clock(bottle.at)}. Change it to what was drunk.</p>}
            <div className="q-grid">
              {MILKS.map((kind) => (
                <button key={kind} type="button" className="q-choice" aria-pressed={milk === kind} onClick={() => setMilk(milk === kind ? '' : kind)}>{kind}</button>
              ))}
            </div>
            <button type="button" className="primary q-save" disabled={busy || !(amount > 0)} onClick={() => log('feed', milk, amount)}>
              {amount > 0 ? `Save ${amount} mL bottle` : 'Enter an amount'}
            </button>
            {only === 'bottle' && <button type="button" className="q-link" onClick={() => full('feed')}>Add brand, scoops or notes <ChevronRight size={16} /></button>}
          </section>
        )}

        {show('breast') && (
          <section aria-label="Breastfeed">
            {only === 'all' && <h3>Breastfeed</h3>}
            {feedTimer?.kind === 'pump' ? (
              <button type="button" className="q-link" onClick={() => go('Feeding lab')}>A pumping session is running. Open Feeding Lab to finish it <ChevronRight size={16} /></button>
            ) : feedTimer ? (
              <>
                <p className="q-timer"><strong>{duration(minutesSince(feedTimer.at, tick))}</strong> Now on {feedTimer.side === 'both' ? 'both sides' : `the ${feedTimer.side} side`}. Started {clock(feedTimer.at)}.</p>
                <div className="q-grid">
                  {['left', 'right'].map((side) => (
                    <button key={side} type="button" className="q-choice" disabled={busy} aria-pressed={feedTimer.side === side}
                      onClick={() => feedTimer.side !== side && send('feed-start', { kind: 'breastfeed', side }, `Now on the ${side} side`, true)}>
                      {side === 'left' ? 'Left' : 'Right'}
                    </button>
                  ))}
                </div>
                <button type="button" className="primary q-save" disabled={busy} onClick={() => send('feed-end', { id: feedTimer.id }, 'Breastfeed saved')}>End feed and save</button>
              </>
            ) : (
              <>
                {breastfeed && <p className="q-note">Last feed: {breastfeed.side ? (breastfeed.side === 'both' ? 'both sides' : `${breastfeed.side} side`) : 'side not recorded'}, {clock(breastfeed.at)}.</p>}
                <div className="q-grid">
                  {['left', 'right'].map((side) => (
                    <button key={side} type="button" className="q-big" disabled={busy}
                      onClick={() => send('feed-start', { kind: 'breastfeed', side }, `Feed started on the ${side} side`)}>
                      Start {side}
                    </button>
                  ))}
                </div>
                {only === 'breast' && <button type="button" className="q-link" onClick={() => full('breastfeed')}>Log a feed that already finished <ChevronRight size={16} /></button>}
              </>
            )}
          </section>
        )}

        {show('sleep') && (
          <section aria-label="Sleep">
            {only === 'all' && <h3>Sleep</h3>}
            {sleepTimer ? (
              <>
                <p className="q-timer"><strong>{duration(minutesSince(sleepTimer.at, tick))}</strong> Asleep since {clock(sleepTimer.at)}.</p>
                <button type="button" className="primary q-save" disabled={busy} onClick={() => send('sleep-end', { id: sleepTimer.id }, 'Sleep saved')}>End sleep and save</button>
              </>
            ) : (
              <button type="button" className="q-big q-wide" disabled={busy}
                onClick={() => send('sleep-start', { sleepKind: sleepKindAt(new Date().getHours()) }, 'Sleep started')}>
                Start {sleepKindAt(new Date(tick).getHours()) === 'night' ? 'night sleep' : 'nap'}
              </button>
            )}
            {only === 'sleep' && (
              <>
                {!sleepTimer && <button type="button" className="q-link" onClick={() => full('sleep')}>Log a sleep that already finished <ChevronRight size={16} /></button>}
                <button type="button" className="q-link" onClick={() => go('Sleep tracker')}>Open Sleep Studio <ChevronRight size={16} /></button>
              </>
            )}
          </section>
        )}

        {only === 'all' && (
          <section aria-label={p.kind === 'pregnancy' ? 'Pregnancy care' : 'Other care'}>
            {p.kind !== 'pregnancy' && <h3>Something else</h3>}
            <div className="q-grid q-other">
              {(p.kind === 'pregnancy' ? PREGNANCY : OTHER).map((type) => (
                <button key={type} type="button" onClick={() => full(type)}><Tile type={type} /><span>{kinds[type].label}</span></button>
              ))}
            </div>
          </section>
        )}
      </div>
    </Modal>
  );
}

export function RunningTimers({ p, state, tick, page, canEdit, setModal, go }) {
  const sleep = page !== 'Sleep tracker' && state.sleepTimers?.[p.id];
  const feed = page !== 'Feeding lab' && state.feedTimers?.[p.id];
  if (!sleep && !feed) return null;
  const open = (only, route) => (canEdit ? setModal({ kind: 'quick', only }) : go(route));
  return (
    <div className="m-running" role="group" aria-label="Running timers">
      {sleep && (
        <button type="button" onClick={() => open('sleep', 'Sleep tracker')}>
          <Tile type="sleep" /><span>Asleep</span><strong>{duration(minutesSince(sleep.at, tick))}</strong>
        </button>
      )}
      {feed && (
        <button type="button" onClick={() => (feed.kind === 'pump' ? go('Feeding lab') : open('breast', 'Feeding lab'))}>
          <Tile type="breastfeed" /><span>{feed.kind === 'pump' ? 'Pumping' : feed.side === 'both' ? 'Both sides' : `${feed.side === 'left' ? 'Left' : 'Right'} side`}</span><strong>{duration(minutesSince(feed.at, tick))}</strong>
        </button>
      )}
    </div>
  );
}
