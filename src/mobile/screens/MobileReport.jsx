import VisitBrief from '../../VisitBrief.jsx';
import React, { useState } from 'react';
import { Activity, ChartNoAxesCombined, Download, FileText, Flag, Milk, MoonStar, ShieldCheck } from 'lucide-react';
import { duration, localDay, profileInfo, shiftDay } from '../../domain.js';
import { downloadReport, reportRows } from '../../Report.jsx';

export default function MobileReport({ p, entries }) {
  const [period, setPeriod] = useState('7');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const firstName = p.name.split(' ')[0];

  const es = entries.filter((e) => period === 'all' || localDay(e.at) >= shiftDay(localDay(), 1 - Number(period)));
  const rows = reportRows(es);
  const feeds = es.filter((e) => e.type === 'feed');
  const avgFeed = feeds.length
    ? Math.round(feeds.reduce((sum, f) => sum + (f.value || 0), 0) / feeds.length)
    : 0;
  const breastfeeds = es.filter((e) => e.type === 'breastfeed');
  const sleeps = es.filter((e) => e.type === 'sleep');
  const symptoms = es.filter((e) => e.type === 'symptom');
  const milestones = es.filter((e) => e.type === 'milestone');
  const weight = es.find((e) => e.type === 'weight') || entries.find((e) => e.type === 'weight');
  const height = es.find((e) => e.type === 'height') || entries.find((e) => e.type === 'height');

  async function exportPdf() {
    setBusy(true);
    setErr('');
    try {
      await downloadReport(p, period === 'all' ? 'Lifetime' : `Last ${period} days`, rows);
    } catch {
      setErr('The PDF could not be made on this phone. It may contain characters PDFs here can’t show. Open the PC version and use Print report.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="m-screen-stack">
      <div className="m-subscreen-head">
        <h1 className="m-screen-title">{firstName}’s Health Summary</h1>
        <button type="button" className="iconbtn" aria-label="Export health report PDF" disabled={busy} onClick={exportPdf}>
          <Download size={17} />
        </button>
      </div>

      <VisitBrief key={p.id} p={p} entries={entries}/>

      <div className="m-filter-row center" role="group" aria-label="Report period">
        {[['7', 'This week'], ['30', 'This month'], ['all', 'All time']].map(([val, label]) => (
          <button
            key={val}
            type="button"
            aria-pressed={period === val}
            className={period === val ? 'm-filter-chip active' : 'm-filter-chip'}
            onClick={() => setPeriod(val)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="m-card-list">
        <div className="m-sum-card">
          <span className="m-tile-ic violet" aria-hidden="true"><Milk size={17} /></span>
          <div className="m-sum-copy">
            <strong>Feeding</strong>
            <small>{[feeds.length && `${feeds.length} bottles, ${avgFeed} mL on average`, breastfeeds.length && `${breastfeeds.length} breastfeeds`].filter(Boolean).join(' · ') || 'No feeds in this period'}</small>
          </div>
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic blue" aria-hidden="true"><MoonStar size={17} /></span>
          <div className="m-sum-copy">
            <strong>Sleep</strong>
            <small>{sleeps.length ? `${duration(sleeps.reduce((sum, e) => sum + e.value, 0))} over ${sleeps.length} ${sleeps.length === 1 ? 'session' : 'sessions'}` : 'No sleep in this period'}</small>
          </div>
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic mint" aria-hidden="true"><ChartNoAxesCombined size={17} /></span>
          <div className="m-sum-copy">
            <strong>Growth</strong>
            <small>{weight ? `${weight.value} kg` : '—'}{height ? ` · ${height.value} cm` : ''}</small>
          </div>
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic rose" aria-hidden="true"><Activity size={17} /></span>
          <div className="m-sum-copy">
            <strong>Symptoms</strong>
            <small>{symptoms.length ? `${symptoms.length} observed` : 'No symptoms logged for this period'}</small>
          </div>
        </div>

        <div className="m-sum-card">
          <span className="m-tile-ic peach" aria-hidden="true"><Flag size={17} /></span>
          <div className="m-sum-copy">
            <strong>Milestones</strong>
            <small>{milestones.length ? `${milestones.length} recorded moments` : `Stage: ${profileInfo(p).stage} · Age-aligned`}</small>
          </div>
        </div>
      </div>

      <section className="m-doctor-card">
        <div className="m-sum-card compact">
          <span className="m-tile-ic violet" aria-hidden="true"><FileText size={17} /></span>
          <div className="m-sum-copy">
            <strong>Doctor-ready report</strong>
            <small>A clear, chronological summary of feeds, growth, symptoms and more ({rows.length} entries).</small>
          </div>
        </div>
        <button type="button" className="m-primary-cta" disabled={busy} onClick={exportPdf}>
          <Download size={16} />
          Export Report (PDF)
        </button>
        {err && <p role="alert" className="error">{err}</p>}
      </section>

      <div className="privacy-reassurance-card">
        <span className="guidance-ic" aria-hidden="true"><ShieldCheck size={17} /></span>
        <div>
          <strong>No child photos stored</strong>
          <small>Your family’s data stays private and secure.</small>
        </div>
      </div>
    </div>
  );
}
