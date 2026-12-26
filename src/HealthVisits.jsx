import React, {useState} from 'react';
import {ArrowUpRight, Building2, CalendarDays, Check, Globe, MapPin, Phone, Plus, Search, Stethoscope, Syringe, Trash2, UserPlus} from 'lucide-react';
import {ActivityRow, Empty, Tile} from './ui.jsx';
import {PlannerRows} from './Dashboard.jsx';
import {guides,profileInfo} from './domain.js';
import ImmunisationGuide from './ImmunisationGuide.jsx';
import './care-now.css';
import {getRegionalHealthAlerts,loadLocalePrefs,REGIONS} from './regionConfig.js';
import {
  DOCTOR_ROLES,
  ahpraRegisterUrl,
  clinicMapsSearchUrl,
  clinicWebSearchUrl,
  healthdirectFinderUrl,
  healthengineSearchUrl,
  hotdocSearchUrl,
  searchAustralianClinics,
} from './australianDoctors.js';

const quickRoleFilters = [
  'All',
  'GP (General Practitioner)',
  'Paediatrician',
  'Obstetrician / Midwife',
  'Maternal & Child Health Nurse',
  'Children’s Hospital / Specialist',
  'Helpline / Telehealth',
];

export default function HealthVisits({reminders, entries, setModal, add, canEdit, openRem, openEntry, p, state, mutate, toast}) {
  const [doctorQuery, setDoctorQuery] = useState('');
  const [suburb, setSuburb] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [showAllClinics, setShowAllClinics] = useState(false);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [draft, setDraft] = useState({
    name: '',
    role: DOCTOR_ROLES[0],
    clinic: '',
    suburb: '',
    phone: '',
    website: '',
    notes: '',
  });

  const linkedDoctors = (state?.doctors || []).filter(d => d.profile === p.id);
  const linkedKeys = new Set(linkedDoctors.map(d => `${d.name.toLowerCase()}|${(d.clinic || '').toLowerCase()}`));
  const matches = searchAustralianClinics(doctorQuery, {role: roleFilter, suburb});
  const visibleClinics = (doctorQuery.trim() || suburb.trim() || roleFilter !== 'All' || showAllClinics)
    ? matches
    : matches.slice(0, 6);

  async function linkDoctorPayload(payload) {
    setBusy(true);
    setFormError('');
    try {
      await mutate('doctor', {profile: p.id, ...payload});
      toast(`Linked ${payload.name} to ${p.name}`);
      return true;
    } catch (error) {
      setFormError(error.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submitCustomDoctor(event) {
    event.preventDefault();
    const ok = await linkDoctorPayload(draft);
    if (ok) {
      setDraft({name: '', role: DOCTOR_ROLES[0], clinic: '', suburb: '', phone: '', website: '', notes: ''});
      setShowLinkForm(false);
    }
  }

  function prefillCustomFromSearch() {
    setDraft(old => ({
      ...old,
      name: doctorQuery.trim() || old.name,
      suburb: suburb.trim() || old.suburb,
      role: roleFilter !== 'All' ? roleFilter : old.role,
    }));
    setShowLinkForm(true);
    setFormError('');
  }

  const tracks = [
    {name: 'Appointments', type: 'appointment', category: 'Appointment', icon: CalendarDays},
    {name: 'Immunisations', type: 'vaccine', category: 'Vaccination', icon: Syringe},
  ];

  const loc = loadLocalePrefs();
  const region = REGIONS[loc.country] || REGIONS.AU;
  const regionalAlerts = getRegionalHealthAlerts(region.code);

  function HospitalCrest({role}) {
    const isHosp = /Hospital|Specialist/i.test(role || '');
    const isMat = /Obstetrician|Midwife|Maternal/i.test(role || '');
    const bg = isHosp ? 'linear-gradient(135deg,#0284c7,#2563eb)' : isMat ? 'linear-gradient(135deg,#db2777,#7c3aed)' : 'linear-gradient(135deg,#059669,#0d9488)';
    return <span className="hospital-crest" style={{background:bg}} aria-hidden="true">
      <svg viewBox="0 0 28 28" width="22" height="22" fill="none">
        <rect x="3" y="3" width="22" height="22" rx="7" stroke="#fff" strokeWidth="1.8" opacity=".45"/>
        <path d="M14 8.5v11M8.5 14h11" stroke="#fff" strokeWidth="2.4" strokeLinecap="round"/>
      </svg>
    </span>;
  }

  return <div className="stack">
    {tracks.map(({name, type, category, icon}) => <section className="card stack" key={type}>
      <div className="spread"><div className="control-label"><Tile icon={icon} colour={type === 'vaccine' ? 'mint' : 'blue'}/><div><h2>{name}</h2><p className="contextline">{p.name}</p></div></div>
        {canEdit && <div className="wrap">
          <button className="btn" onClick={() => setModal({kind: 'reminder', category})}><Plus size={15}/>Set {type === 'vaccine' ? 'immunisation' : 'appointment'} reminder</button>
          <button className="btn" onClick={() => add(type)}>Log {type === 'vaccine' ? 'immunisation' : 'visit'}</button>
        </div>}
      </div>
      <div><h3>Upcoming</h3><PlannerRows rows={reminders.filter(r => r.category === category && !r.done)} onOpen={openRem}/></div>
      <div><h3>Recorded history</h3>{entries.some(e => e.type === type) ? entries.filter(e => e.type === type).slice(0, 12).map(e => <ActivityRow key={e.id} entry={e} open={openEntry} showDate/>) : <Empty>No entries recorded.</Empty>}</div>
      {type === 'vaccine' && <a href={guides.vaccine} className="link" target="_blank" rel="noreferrer">Australian National Immunisation Program <ArrowUpRight size={14}/></a>}
    </section>)}
    {p.kind === 'born' && region.code === 'AU' && (profileInfo(p).months ?? 0) < 60 && <ImmunisationGuide {...{p, canEdit, setModal}}/>}
    <section className="card stack" aria-label="Regional health alerts">
      <div className="spread">
        <h2>Health alerts &amp; advisories ({region.name})</h2>
        <small className="contextline">Public official guidance · non-diagnostic</small>
      </div>
      <div className="alerts-grid">
        {regionalAlerts.map(a => <article className="alert-card" key={a.id}>
          <div>
            <span className="pill doctor-role-pill">{a.level}</span>
            <h3>{a.title}</h3>
            <small className="contextline">{a.detail}</small>
          </div>
          <a className="btn" href={a.url} target="_blank" rel="noreferrer">Official advisory <ArrowUpRight size={13}/></a>
        </article>)}
      </div>
    </section>
    <section className="card stack">
      <div className="spread">
        <div className="control-label">
          <Tile icon={Stethoscope} colour="rose"/>
          <div>
            <h2>Linked doctors &amp; clinics</h2>
            <p className="contextline">Encrypted care team directory for {p.name}</p>
          </div>
        </div>
        {canEdit && <button type="button" className="btn" aria-expanded={showLinkForm} onClick={() => {setShowLinkForm(v => !v); setFormError('');}}>
          <UserPlus size={15}/>{showLinkForm ? 'Close form' : 'Add doctor / clinic'}
        </button>}
      </div>

      {canEdit && showLinkForm && <form className="card stack" style={{background: 'var(--bg)'}} onSubmit={submitCustomDoctor}>
        <h3>Link a doctor or clinic to {p.name}</h3>
        <div className="clinic-search-grid">
          <label>Doctor or clinic name
            <input required maxLength={80} value={draft.name} onChange={e => setDraft(old => ({...old, name: e.target.value}))} placeholder="e.g. Dr Maya Chen"/>
          </label>
          <label>Specialty / role
            <select value={draft.role} onChange={e => setDraft(old => ({...old, role: e.target.value}))}>
              {DOCTOR_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label>Medical centre / hospital (optional)
            <input maxLength={100} value={draft.clinic} onChange={e => setDraft(old => ({...old, clinic: e.target.value}))} placeholder="e.g. Melbourne Family GP Clinic"/>
          </label>
          <label>Suburb or postcode (optional)
            <input maxLength={80} value={draft.suburb} onChange={e => setDraft(old => ({...old, suburb: e.target.value}))} placeholder="e.g. Melbourne VIC 3000"/>
          </label>
          <label>Phone number (optional)
            <input maxLength={32} value={draft.phone} onChange={e => setDraft(old => ({...old, phone: e.target.value}))} placeholder="e.g. 03 9000 1234"/>
          </label>
          <label>Clinic website https:// (optional)
            <input maxLength={200} value={draft.website} onChange={e => setDraft(old => ({...old, website: e.target.value}))} placeholder="https://..."/>
          </label>
        </div>
        <label>Notes for visits (optional)
          <input maxLength={180} value={draft.notes} onChange={e => setDraft(old => ({...old, notes: e.target.value}))} placeholder="e.g. Bulk billed visits, referral details"/>
        </label>
        {formError && <p className="error" role="alert">{formError}</p>}
        <div className="wrap">
          <button type="submit" className="primary" disabled={busy}>{busy ? 'Linking…' : 'Save linked doctor'}</button>
          <button type="button" className="btn" onClick={() => setShowLinkForm(false)}>Cancel</button>
        </div>
      </form>}

      {linkedDoctors.length > 0 ? <div className="doctor-grid">
        {linkedDoctors.map(doc => <article className="doctor-card" key={doc.id}>
          <div className="spread">
            <div>
              <span className="pill doctor-role-pill">{doc.role}</span>
              <h3>{doc.name}</h3>
              {doc.clinic && <small className="contextline"><Building2 size={12}/> {doc.clinic}</small>}
              {doc.suburb && <small className="contextline"><MapPin size={12}/> {doc.suburb}</small>}
            </div>
            {canEdit && <button type="button" className="btn" aria-label={`Unlink ${doc.name}`} disabled={busy} onClick={() => mutate('doctor-remove', {profile: p.id, id: doc.id}).then(() => toast('Doctor unlinked'))}>
              <Trash2 size={14}/>Unlink
            </button>}
          </div>
          {doc.notes && <p className="contextline">{doc.notes}</p>}
          <div className="wrap">
            {doc.phone && <a className="btn" href={`tel:${doc.phone.replace(/\s+/g, '')}`}><Phone size={13}/>{doc.phone}</a>}
            {doc.website && <a className="btn" href={doc.website} target="_blank" rel="noreferrer"><Globe size={13}/>Website <ArrowUpRight size={13}/></a>}
            <a className="btn" href={clinicMapsSearchUrl(doc.clinic || doc.name, doc.suburb)} target="_blank" rel="noreferrer"><MapPin size={13}/>Directions <ArrowUpRight size={13}/></a>
            {canEdit && <>
              <button type="button" className="btn" onClick={() => setModal({kind: 'reminder', category: 'Appointment', title: `Appointment · ${doc.name}${doc.clinic ? ' (' + doc.clinic + ')' : ''}`})}>
                <CalendarDays size={13}/>Schedule appointment
              </button>
              <button type="button" className="btn" onClick={() => setModal({kind: 'entry', type: 'appointment', detail: `${doc.name}${doc.clinic ? ' · ' + doc.clinic : ''}`})}>
                <Plus size={13}/>Log visit
              </button>
            </>}
          </div>
        </article>)}
      </div> : <Empty>No doctors or clinics linked yet for {p.name}. Search below or add your own GP, midwife or paediatrician.</Empty>}
    </section>

    <section className="card stack">
      <div className="control-label">
        <Tile icon={Search} colour="violet"/>
        <div>
          <h2>Search Australian doctors &amp; medical clinics</h2>
          <p className="contextline">Find GPs, paediatricians, midwives, MCH nurses or hospitals, verify practitioners on AHPRA, or link directly to {p.name}.</p>
        </div>
      </div>
      <div className="clinic-search-grid">
        <label>Doctor, clinic or specialty
          <input aria-label="Search doctors or clinics" type="search" maxLength={80} value={doctorQuery} onChange={e => setDoctorQuery(e.target.value)} placeholder="e.g. Dr Smith, Royal Children’s, GP, Paediatrician, MCH"/>
        </label>
        <label>Suburb or postcode (optional)
          <input aria-label="Clinic suburb or postcode" type="search" maxLength={60} value={suburb} onChange={e => setSuburb(e.target.value)} placeholder="e.g. Melbourne VIC 3000 or Parramatta NSW"/>
        </label>
      </div>
      <div className="wrap" role="group" aria-label="Filter clinics by specialty">
        {quickRoleFilters.map(r => <button key={r} type="button" className={'btn ' + (roleFilter === r ? 'track-selected' : '')} aria-pressed={roleFilter === r} onClick={() => setRoleFilter(r)}>
          {r === 'All' ? 'All care types' : r.split(' (')[0]}
        </button>)}
      </div>
      <div className="autodetect-panel stack" style={{gap: 8}}>
        <small className="contextline">Privacy notice: external finder links only send your clinic query and suburb — child names and health logs stay private on this device.</small>
        <div className="wrap">
          <a className="btn" href={healthdirectFinderUrl(doctorQuery, suburb)} target="_blank" rel="noreferrer">healthdirect Service Finder <ArrowUpRight size={14}/></a>
          <a className="btn" href={hotdocSearchUrl(doctorQuery, suburb)} target="_blank" rel="noreferrer">HotDoc Booking <ArrowUpRight size={14}/></a>
          <a className="btn" href={healthengineSearchUrl(doctorQuery, suburb)} target="_blank" rel="noreferrer">HealthEngine <ArrowUpRight size={14}/></a>
          <a className="btn" href={clinicMapsSearchUrl(doctorQuery, suburb)} target="_blank" rel="noreferrer"><MapPin size={14}/>Find on Maps <ArrowUpRight size={14}/></a>
          <a className="btn" href={ahpraRegisterUrl()} target="_blank" rel="noreferrer">Verify on AHPRA <ArrowUpRight size={14}/></a>
          <a className="btn" href={clinicWebSearchUrl(doctorQuery, suburb)} target="_blank" rel="noreferrer"><Search size={14}/>Web clinic search <ArrowUpRight size={14}/></a>
          {canEdit && doctorQuery.trim().length > 0 && <button type="button" className="primary" onClick={prefillCustomFromSearch}>
            <UserPlus size={14}/>Link “{doctorQuery.trim()}” to {p.name}
          </button>}
        </div>
      </div>

      {matches.length > 0 ? <>
        <div className="clinic-grid">
          {visibleClinics.map(clinic => {
            const isLinked = linkedKeys.has(`${clinic.name.toLowerCase()}|${clinic.clinic.toLowerCase()}`);
            return <article className="clinic-card" key={clinic.id}>
              <div style={{display:'flex',gap:12,alignItems:'flex-start'}}>
                <HospitalCrest role={clinic.role}/>
                <div>
                  <div className="wrap" style={{gap:6}}>
                    <span className="pill doctor-role-pill">{clinic.role}</span>
                    <span className="pill">{/Hospital|Line|healthdirect/i.test(clinic.name) ? 'Public service' : 'Clinic'}</span>
                  </div>
                  <h3>{clinic.name}</h3>
                  <small className="contextline">{clinic.clinic} · {clinic.suburb}</small>
                </div>
              </div>
              <div className="wrap">
                {clinic.phone && <a className="btn" href={`tel:${clinic.phone.replace(/\s+/g, '')}`}><Phone size={13}/>{clinic.phone}</a>}
                <a className="btn" href={clinic.website} target="_blank" rel="noreferrer"><Globe size={13}/>Official site <ArrowUpRight size={13}/></a>
                {canEdit && (isLinked
                  ? <span className="pill linked-badge"><Check size={13}/>Linked to {p.name}</span>
                  : <button type="button" className="btn" disabled={busy} onClick={() => linkDoctorPayload({
                      name: clinic.name,
                      role: clinic.role,
                      clinic: clinic.clinic,
                      suburb: clinic.suburb,
                      phone: clinic.phone,
                      website: clinic.website,
                      notes: '',
                    })}>
                      <Plus size={13}/>Link to {p.name}
                    </button>)}
              </div>
            </article>;
          })}
        </div>
        {!doctorQuery.trim() && !suburb.trim() && roleFilter === 'All' && matches.length > 6 && <button type="button" className="btn" onClick={() => setShowAllClinics(v => !v)}>
          {showAllClinics ? 'Show fewer hospitals & helplines' : `Show all ${matches.length} Australian hospitals & helplines`}
        </button>}
      </> : <Empty>No built-in hospitals or helplines match “{doctorQuery || suburb}”. Use HotDoc, healthdirect or Maps above, or click “Link” to save your doctor directly.</Empty>}
    </section>

  </div>;
}
