import React, {useEffect, useState} from 'react';
import {ArrowUpRight, Clock3, Download, Laptop, Milk, RefreshCw, ScanBarcode, Search, ShoppingBag, Smartphone, Tablet, Watch} from 'lucide-react';
import {AsyncForm, BottleFields, bottleFields, DatePick, Tile} from './ui.jsx';
import {clock, deviceTime, entryTimestamp, localDay} from './domain.js';
import {measure, nutrients, nutritionFor, nutritionSummary, products} from './feeding.js';
import {FeedingProgress} from './FamilyProgress.jsx';
import Scanner from './Scanner.jsx';
import FeedingPattern from './FeedingPattern.jsx';
import NursingTimer from './NursingTimer.jsx';
import './care-now.css';
import {productByBarcode} from './scanReading.js';
import LiveRetail from './LiveRetail.jsx';
import {LiveWidgetShowcase} from './LiveWidgets.jsx';

import {MAIN_SHOPS,stores,chemistWarehouseSearchUrl,woolworthsSearchUrl,colesSearchUrl,mainShopSearchUrl,retailProducts} from './retail.js';
import {AUSTRALIAN_FORMULAS,BOTTLE_CATALOGUE,FEATURED_BOTTLE_PHOTOS,FEATURED_FORMULA_PHOTOS,lowestKnownPrice,normText,resolveFeedVisuals,searchAustralianCatalogue} from './australianCatalogue.js';
import {parseNutritionTable} from './nutritionParser.js';

const retailFormulaIds = new Set(retailProducts.filter(p=>p.category==='Formula').map(p=>p.id));
const metaOf = id => AUSTRALIAN_FORMULAS.find(f=>f.id===id);
const formulaCatalogueOptions=[
  {key:'fictional:little-meadow',brand:'Little Meadow',stage:'demo',name:products[0].name,detail:products[0].detail,image:'/products/little-meadow.svg',per100:products[0].per100,refPrices:null,verifiedLabel:true},
  ...retailProducts.filter(p=>p.category==='Formula').map(p=>{
    const meta = metaOf(p.id);
    const refPrices = p.refPrices || meta?.refPrices || null;
    const minP = lowestKnownPrice({...p, refPrices});
    const priceLabel = minP != null ? ` · from $${minP.toFixed(2)} AUD` : '';
    return {key:'retail:'+p.id,brand:p.brand||p.name.split(' ')[0],stage:meta?.stage||'1',name:p.name,detail:p.detail+priceLabel,keywords:p.keywords,image:'/products/'+p.image,per100:null,refPrices,verifiedLabel:false};
  }),
  ...AUSTRALIAN_FORMULAS.filter(f=>!retailFormulaIds.has(f.id)).map(f=>{
    const minP = lowestKnownPrice(f);
    const priceLabel = minP != null ? ` · from $${minP.toFixed(2)} AUD` : '';
    return {key:'au:'+f.id,brand:f.brand,stage:f.stage,name:f.name,detail:f.detail+priceLabel,keywords:f.keywords,image:'/products/'+f.image,per100:null,refPrices:f.refPrices||null,verifiedLabel:false};
  }),
];
const formulaGroups = [
  ['Stage 1 · Newborn (0–6 months)', opt => opt.stage === '1'],
  ['Stage 2 · Follow-On (6–12 months)', opt => opt.stage === '2'],
  ['Stage 3 & 4 · Toddler & Junior', opt => opt.stage === '3' || opt.stage === '4'],
  ['Goat, A2, Organic & Specialty Formulas', opt => opt.stage === 'specialty'],
  ['Workspace & Saved Labels', opt => opt.stage === 'demo' || opt.stage === 'saved'],
];

export function FeedingLab({p, entries, mutate, canEdit, toast, state, day, setDay, go, openEntry}) {
  const [code, setCode] = useState('');
  const [matched, setMatched] = useState(null);
  const [labelReading, setLabelReading] = useState(null);
  const [searched, setSearched] = useState(false);
  const [volume, setVolume] = useState('');
  const [offered, setOffered] = useState('');
  const [feedTipKey, setFeedTipKey] = useState('pace');
  const [formulaQuery, setFormulaQuery] = useState('');
  const [selectedFormulaKey, setSelectedFormulaKey] = useState('custom');
  const [pinnedByProfile, setPinnedByProfile] = useState(() => {
    try { return JSON.parse(localStorage.getItem('lifelog-frequent-formulas') || '{}') || {}; }
    catch { return {}; }
  });
  const [liveStoreSearch, setLiveStoreSearch] = useState({query:'',busy:false,results:[],error:'',target:''});
  const firstName = p.name.split(' ')[0];
  const pinnedKeys = Array.isArray(pinnedByProfile[p.id]) ? pinnedByProfile[p.id] : [];
  function togglePinFormula(key) {
    setPinnedByProfile(prev => {
      const current = Array.isArray(prev[p.id]) ? prev[p.id] : [];
      const next = current.includes(key) ? current.filter(k => k !== key) : [key, ...current].slice(0, 6);
      const updated = { ...prev, [p.id]: next };
      try { localStorage.setItem('lifelog-frequent-formulas', JSON.stringify(updated)); } catch {}
      return updated;
    });
  }
  const savedHistoryFormulas = [];
  const seenLabels = new Set(formulaCatalogueOptions.map(o => o.name.toLowerCase()));
  for (const row of entries) {
    if (row.type === 'feed' && row.formula?.label && !seenLabels.has(row.formula.label.toLowerCase())) {
      seenLabels.add(row.formula.label.toLowerCase());
      savedHistoryFormulas.push({
        key: 'saved:' + row.formula.label,
        brand: row.formula.label,
        stage: 'saved',
        name: row.formula.label,
        detail: 'Saved label from your log',
        image: '/products/little-meadow.svg',
        per100: row.formula.per100,
        verifiedLabel: true,
      });
    }
  }
  const allFormulaChoices = [...formulaCatalogueOptions, ...savedHistoryFormulas];
  const frequentKeys = [...new Set([
    ...pinnedKeys,
    ...savedHistoryFormulas.map(o => o.key),
  ])].slice(0, 6);
  const frequentChoices = frequentKeys.map(k => allFormulaChoices.find(o => o.key === k)).filter(Boolean);
  const offeredNum = offered === '' ? null : Number(offered);
  const consumedNum = volume === '' ? null : Number(volume);
  const hasAmounts = offeredNum != null && consumedNum != null && Number.isFinite(offeredNum) && Number.isFinite(consumedNum) && offeredNum > 0 && consumedNum > 0;
  const leftoverMl = hasAmounts ? Number((offeredNum - consumedNum).toFixed(2)) : null;
  const formulaNorm = normText(formulaQuery);
  const formulaTokens = formulaNorm ? formulaNorm.split(' ').filter(Boolean) : [];
  const formulaAutoMatches = formulaTokens.length && formulaNorm.length >= 2
    ? allFormulaChoices.filter(item => {
        const hay = normText([item.brand, item.name, item.detail, item.keywords].filter(Boolean).join(' '));
        const compact = hay.replace(/\s+/g, '');
        return formulaTokens.every(tok => hay.includes(tok) || compact.includes(tok));
      }).slice(0, 10)
    : [];
  const [selectedPresetBottle, setSelectedPresetBottle] = useState('');
  const [labelTextPaste, setLabelTextPaste] = useState('');
  const [parsedNutr, setParsedNutr] = useState(null);
  const [bottleTimerStart, setBottleTimerStart] = useState(null);
  const [bottleTimerTick, setBottleTimerTick] = useState(() => Date.now());
  useEffect(() => {
    if (!bottleTimerStart) return;
    const id = setInterval(() => setBottleTimerTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, [bottleTimerStart]);

  const selectedPreset = allFormulaChoices.find(o => o.key === selectedFormulaKey) || null;
  // Only values from a real label are filled in. A parsed label can be partial, and the gaps stay empty.
  const demoFormula = parsedNutr || selectedPreset?.per100 || null;
  const labelComplete = Boolean(demoFormula) && nutrients.every(([key]) => demoFormula[key] != null);
  const bottleVisual = resolveFeedVisuals(selectedPreset?.name || '', selectedPresetBottle);
  const previewImage = selectedPreset ? selectedPreset.image : null;
  const previewName = selectedPreset ? selectedPreset.name : '';
  const previewDetail = selectedPreset ? selectedPreset.detail : '';
  const [revision, setRevision] = useState(0);
  const [defaultFeedAt] = useState(() => deviceTime());
  const timer = state.feedTimers?.[p.id];
  const summary = nutritionSummary(entries.filter(row => localDay(row.at) === day));
  function lookup(digits) {
    const found = productByBarcode(digits) || null;
    setCode(digits);
    setMatched(found);
    setLabelReading(null);
    setSearched(true);
    if (found?.code === products[0].code) setSelectedFormulaKey('fictional:little-meadow');
    else if (found?.id) setSelectedFormulaKey('retail:' + found.id);
    setRevision(n => n + 1);
  }
  function reviewLabel(result) {
    setCode('');
    setSearched(true);
    setMatched(result.product || null);
    setLabelReading(result);
    if (result.product?.id) setSelectedFormulaKey('retail:' + result.product.id);
    setRevision(n=>n+1);
  }
  function choosePreset(key) {
    setSelectedFormulaKey(key);
    setParsedNutr(null);
    setRevision(n => n + 1);
  }
  async function runLiveStoreSearch(term, target) {
    const clean = term.trim();
    if (clean.length < 2) return;
    setLiveStoreSearch({query: clean, busy: true, results: [], error: '', target});
    try {
      const response = await fetch('/api/retail-search', {
        method: 'POST',
        headers: {'Content-Type': 'application/json', 'X-CSRF-Token': state.csrf},
        body: JSON.stringify({query: clean}),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'Store search unavailable right now.');
      setLiveStoreSearch({query: clean, busy: false, results: data.results || [], error: '', target});
    } catch (error) {
      setLiveStoreSearch({query: clean, busy: false, results: [], error: error.message, target});
    }
  }
  const cleanSearch = code.trim();
  const isDigits = /^\d+$/.test(cleanSearch);
  const localDemoMatches = cleanSearch.length >= 2 ? products.map(item => ({
    key: 'local:' + item.code, name: item.name, detail: item.detail, code: item.code,
    category: item.category, image: item.code === products[0].code ? '/products/little-meadow.svg' : null,
    formulaKey: item.code === products[0].code ? 'fictional:little-meadow' : null,
  })).filter(item => normText([item.name, item.detail, item.category, item.code].join(' ')).includes(normText(cleanSearch))) : [];
  const autoMatches = cleanSearch.length >= 2 ? [
    ...localDemoMatches,
    ...searchAustralianCatalogue(cleanSearch, {limit: 8}).map(item => ({
      key: (item.live ? 'retail:' : 'au:') + item.id,
      name: item.name,
      detail: `${item.brand ? item.brand + ' · ' : ''}${item.detail}${item.minPrice != null ? ' · from $' + item.minPrice.toFixed(2) : ''}`,
      code: item.gtin || item.brand,
      category: item.category,
      image: '/products/' + item.image,
      formulaKey: item.category === 'Formula' ? ((item.live ? 'retail:' : 'au:') + item.id) : null,
    })),
  ].slice(0, 8) : [];

  function handleSearchChange(raw) {
    const next = raw.slice(0, 80);
    setCode(next);
    const trimmed = next.trim();
    if (/^\d{8,14}$/.test(trimmed)) {
      const hit = productByBarcode(trimmed);
      if (hit) {
        lookup(trimmed);
        return;
      }
    }
    if (!trimmed) {
      setMatched(null);
      setLabelReading(null);
      setSearched(false);
    }
  }
  function pickSuggestion(item) {
    setCode(item.code || item.name);
    setMatched(productByBarcode(item.code) || item);
    setLabelReading(null);
    setSearched(true);
    if (item.formulaKey) setSelectedFormulaKey(item.formulaKey);
    setRevision(n => n + 1);
  }
  const googleProductQuery = cleanSearch
    ? `${cleanSearch} ${isDigits && cleanSearch.length >= 8 ? 'barcode ' : ''}baby product Australia`
    : '';
  const googleSearchUrl = googleProductQuery
    ? 'https://www.google.com/search?' + new URLSearchParams({ q: googleProductQuery })
    : '';
  async function save(values) {
    const ml = Number(values.volume);
    const filled = nutrients.filter(([key]) => values[key] !== '');
    if (filled.length && filled.length < nutrients.length) throw Error('Enter all four nutrition values from the label, or leave them all empty.');
    if (filled.length && !values.labelChecked) throw Error('Tick the box to confirm you checked the values against the label.');
    const per100 = Object.fromEntries(nutrients.map(([key]) => [key, Number(values[key])]));
    const bNote = selectedPresetBottle ? `Bottle: ${selectedPresetBottle}` : '';
    const tNote = bottleTimerStart ? `Feed timer: ${Math.max(1, Math.round((Date.now() - bottleTimerStart) / 60000))}m` : '';
    const extraDetail = [values.product, bNote, tNote, hasAmounts ? `Offered ${offeredNum} mL · Leftover ${leftoverMl} mL` : ''].filter(Boolean).join(' · ').slice(0, 180);
    await mutate('entry', {
      profile:p.id, type:'feed', at:entryTimestamp(values.at, defaultFeedAt), value:ml,
      detail:extraDetail, formula:filled.length ? {label:values.product, per100} : undefined,
      bottle:bottleFields({...values,formulaName:values.product}),
    });
    setVolume('');
    setOffered('');
    setBottleTimerStart(null);
    toast('Formula feed saved');
  }
  const feedEntries=entries.filter(e=>!e.archived&&e.type==='feed'&&Number.isFinite(e.value)&&e.value>0).slice(0,7).reverse();
  const average=feedEntries.length?Math.round(feedEntries.reduce((sum,f)=>sum+f.value,0)/feedEntries.length):0;
  const maxBar=Math.max(1,...feedEntries.map(f=>f.value));

  return <div className="stack feeding-studio">
    <div className="feed-bento-pair">
    {canEdit && p.kind === 'born' && <NursingTimer {...{p,entries,timer,mutate,toast}}/>}
    <section className="card stack">
      <div className="spread"><div><h2>Feeding totals</h2><p className="contextline">{p.name} · {summary.count} feeds · {measure(summary.volume)} mL recorded</p></div><DatePick value={day} onChange={setDay}/></div>
      <p className="contextline">Nutrition estimates cover {measure(summary.covered)} mL with a prepared-formula label.</p>
      <div className="nutritiongrid">{nutrients.map(([key,label,unit]) => <div className="nutrient" key={key}><small>{label}</small><strong>{summary.covered ? measure(summary.totals[key])+' '+unit : '—'}</strong></div>)}</div>
    </section>
    </div>
    {p.kind === 'born' && <FeedingPattern {...{p,entries,openEntry}}/>}
    {canEdit && <section className="card stack">
      <div className="control-label"><Tile icon={Milk} colour="mint"/><h2>Log a formula feed</h2></div>
      <p className="contextline">Record the volume your baby actually drank. Nutrition values from the tin are optional.</p>
      <div className="formula-finder stack">
        <label>Auto-search formula brand ({formulaCatalogueOptions.length} Coles, Woolworths &amp; Chemist Warehouse formulas)
          <input
            aria-label="Search formula brand"
            type="search"
            value={formulaQuery}
            onChange={e=>{
              const v=e.target.value.slice(0,80);
              setFormulaQuery(v);
              const nq=normText(v);
              const tokens=nq?nq.split(' ').filter(Boolean):[];
              if(tokens.length && nq.length>=2){
                const exact=allFormulaChoices.find(item=>{
                  const hay=normText([item.brand,item.name,item.keywords].filter(Boolean).join(' '));
                  const compact=hay.replace(/\s+/g,'');
                  return tokens.every(t=>hay.includes(t)||compact.includes(t));
                });
                if(exact){setSelectedFormulaKey(exact.key);setRevision(n=>n+1);}
              }
            }}
            placeholder="Type formula name (e.g. a2, Aptamil, NAN, Karicare Goat, Oli6, Novalac)"
          />
        </label>
        {formulaNorm.length >= 2 && <div className="stack" style={{gap:8}} role="region" aria-label="Detected formula options">
          <div className="wrap">
            {formulaAutoMatches.map(item=><button key={item.key} type="button" className={'btn '+(selectedFormulaKey===item.key?'track-selected':'')} onClick={()=>{choosePreset(item.key);setFormulaQuery(item.name);}}>
              {item.name} · {item.detail.split('·')[0].trim()}
            </button>)}
            <button type="button" className="btn" disabled={liveStoreSearch.busy} onClick={()=>runLiveStoreSearch(`${formulaQuery.trim()} formula`,'formula')}><RefreshCw className={liveStoreSearch.busy&&liveStoreSearch.target==='formula'?'rotating':''} size={14}/>{liveStoreSearch.busy&&liveStoreSearch.target==='formula'?'Searching…':'Check live Australian stores'}</button>
            <a className="btn cw-primary" href={chemistWarehouseSearchUrl(`${formulaQuery.trim()} infant formula`)} target="_blank" rel="noreferrer">Chemist Warehouse <ArrowUpRight size={14}/></a>
            <a className="btn woolies-btn" href={woolworthsSearchUrl(`${formulaQuery.trim()} infant formula`)} target="_blank" rel="noreferrer">Woolworths <ArrowUpRight size={14}/></a>
            <a className="btn coles-btn" href={colesSearchUrl(`${formulaQuery.trim()} infant formula`)} target="_blank" rel="noreferrer">Coles <ArrowUpRight size={14}/></a>
            <a className="btn" href={'https://www.google.com/search?'+new URLSearchParams({q:`${formulaQuery.trim()} infant formula Australia`})} target="_blank" rel="noreferrer"><Search size={13}/>Compare web <ArrowUpRight size={13}/></a>
          </div>
          {liveStoreSearch.target==='formula' && liveStoreSearch.error && <p role="alert">{liveStoreSearch.error}</p>}
          {liveStoreSearch.target==='formula' && !liveStoreSearch.busy && !liveStoreSearch.error && liveStoreSearch.results.length > 0 && <div className="autodetect-chips">
            {liveStoreSearch.results.map(r=><a key={r.id} className="autodetect-chip" href={r.url} target="_blank" rel="noreferrer">
              <span><strong>{r.title}</strong><small>{r.storeName}{r.price!=null?' · $'+r.price.toFixed(2)+' AUD':''}</small></span>
              <span className="pill cw-badge">View <ArrowUpRight size={12}/></span>
            </a>)}
          </div>}
        </div>}
      </div>
      {frequentChoices.length > 0 && <div className="stack" style={{gap:6}} role="group" aria-label={`Frequent formulas for ${firstName}`}>
        <small className="contextline">Frequent formulas for {firstName}</small>
        <div className="wrap">
          {frequentChoices.map(item => <button key={item.key} type="button" className={'btn ' + (selectedFormulaKey === item.key ? 'track-selected' : '')} onClick={() => choosePreset(item.key)}>
            {item.image && <img src={item.image} alt="" width="24" height="24" style={{borderRadius:6,objectFit:'contain',background:'#fff'}}/>}
            <span>{item.name}</span>
          </button>)}
        </div>
      </div>}
      <div className="stack" style={{gap:6}}>
        <small className="contextline">Popular formulas &amp; anti-colic bottles (visual quick pick)</small>
        <div className="feed-photo-strip" role="group" aria-label="Visual formula and bottle gallery">
          {FEATURED_FORMULA_PHOTOS.map(item=>{
            const match = allFormulaChoices.find(c=>normText(c.name)===normText(item.name));
            return <button key={item.name} type="button" className={'feed-photo-chip '+(match&&selectedFormulaKey===match.key?'track-selected':'')} onClick={()=>{if(match)choosePreset(match.key);}}>
              <img src={item.image} alt="" width="34" height="34"/><span>{item.short}</span>
            </button>;
          })}
          {FEATURED_BOTTLE_PHOTOS.map(item=><div key={item.name} className="feed-photo-chip" title={item.name}>
            <img src={item.image} alt={item.name} width="34" height="34"/><span>{item.short}</span>
          </div>)}
        </div>
      </div>
      <label>Select formula
        <select value={selectedFormulaKey} onChange={e=>choosePreset(e.target.value)}>
          <option value="custom">Custom / enter formula manually</option>
          {formulaGroups.map(([groupLabel, pred])=>{
            const opts = allFormulaChoices.filter(pred);
            return opts.length ? <optgroup key={groupLabel} label={groupLabel}>{opts.map(item=><option key={item.key} value={item.key}>{item.name} · {item.detail}</option>)}</optgroup> : null;
          })}
        </select>
      </label>
      {previewImage && <div className="formula-selected-card">
        <img src={previewImage} alt={previewName} width="76" height="76"/>
        <div className="stack" style={{gap:4}}>
          <strong>{previewName}</strong>
          <small>{previewDetail}</small>
          <button type="button" className="btn" style={{alignSelf:'flex-start'}} aria-pressed={pinnedKeys.includes(selectedFormulaKey)} onClick={() => togglePinFormula(selectedFormulaKey)}>
            {pinnedKeys.includes(selectedFormulaKey) ? 'Pinned' : `Pin for ${firstName}`}
          </button>
          
          <div className="main-shop-prices">
            {MAIN_SHOPS.map(shopId=>{
              const shopPrice = selectedPreset?.refPrices?.[shopId] ?? null;
              const pillCls = shopId==='chemistwarehouse'?'shop-cw':shopId==='woolworths'?'shop-woolworths':'shop-coles';
              return <a key={shopId} className={'shop-price-pill '+pillCls} href={mainShopSearchUrl(shopId, previewName)} target="_blank" rel="noreferrer">
                {stores[shopId].name}{shopPrice!=null?` · $${shopPrice.toFixed(2)}`:''} <ArrowUpRight size={12}/>
              </a>;
            })}
          </div>
        </div>
      </div>}
      <AsyncForm key={revision} button="Save formula feed" save={save}>
        <div className="spread" style={{gap:8,flexWrap:'wrap'}}>
          <label style={{flex:'1 1 220px'}}>Feed time · device time<input name="at" type="datetime-local" defaultValue={defaultFeedAt} required max={deviceTime()}/></label>
          <div style={{display:'flex',alignItems:'flex-end',gap:8}}>
            {!bottleTimerStart
              ? <button type="button" className="btn" onClick={()=>{setBottleTimerStart(Date.now());setBottleTimerTick(Date.now());}}>Start feed timer</button>
              : <button type="button" className="btn track-selected" onClick={()=>setBottleTimerStart(null)}>Timer: {Math.floor((bottleTimerTick-bottleTimerStart)/60000)}:{String(Math.floor(((bottleTimerTick-bottleTimerStart)/1000)%60)).padStart(2,'0')} (Stop)</button>}
          </div>
        </div>
        <div className="formgrid">
          <label>Formula label<input name="product" maxLength={80} required defaultValue={previewName}/></label>
          <label>Bottle brand &amp; type (inc. anti-colic)<select value={selectedPresetBottle} onChange={e=>setSelectedPresetBottle(e.target.value)}>
            <option value="">Choose bottle brand / anti-colic…</option>
            {BOTTLE_CATALOGUE.map(b=><option key={b.id} value={b.name}>{b.name}{b.antiColic?' · Anti-colic':''}</option>)}
          </select></label>
        </div>
        {bottleVisual.bottleImage&&<div className="feed-visual-item" role="status">
          <img src={bottleVisual.bottleImage} alt={selectedPresetBottle} width="46" height="46"/>
          <span><strong>{selectedPresetBottle}</strong><small>{bottleVisual.bottleDetail}</small></span>
        </div>}
        <div className="wrap" style={{alignItems:'center'}} role="group" aria-label="Quick bottle volumes">
          <button type="button" className="btn" onClick={()=>setVolume(v=>String(Math.max(10,(Number(v)||15)-5)))}>-5 mL</button>
          <button type="button" className="btn" onClick={()=>setVolume(v=>String((Number(v)||10)+5))}>+5 mL</button>
          {[10,30,60,90,120,150,180].map(ml=><button key={ml} type="button" className={'btn '+(String(volume)===String(ml)?'track-selected':'')} onClick={()=>setVolume(String(ml))}>{ml} mL</button>)}
        </div>
        <div className="formgrid">
          <label>Volume offered (mL, optional)<input type="number" min="0" max="5000" step="any" value={offered} onChange={e=>setOffered(e.target.value)} placeholder="Prepared bottle amount"/></label>
          <label>Volume drunk (mL)<input name="volume" type="number" min=".01" max="5000" step="any" value={volume} onChange={e=>setVolume(e.target.value)} required/></label>
        </div>
        {hasAmounts && <p role="status" className="contextline">{leftoverMl >= 0
          ? `Offered ${offeredNum} mL · Consumed ${consumedNum} mL · Leftover ${leftoverMl} mL — prepared nutrition below uses ${consumedNum} mL consumed.`
          : 'Consumed volume exceeds offered volume; check both amounts.'}</p>}
        <BottleFields showFormula={false}/>
        {labelComplete && consumedNum > 0 && <div className="feed-visual-item" role="status" aria-label="Auto-calculated feed nutrition">
          <span>
            <strong>Auto-calculated for {consumedNum} mL</strong>
            <small>{nutrients.map(([key,label,unit])=>`${measure(nutritionFor(consumedNum,demoFormula)[key])} ${unit} ${label.toLowerCase()}`).join(' · ')}</small>
          </span>
        </div>}
        <details className="entry-more" open={Boolean(demoFormula)}>
          <summary>Add nutrition from the tin (optional)</summary>
          <div className="stack" style={{gap:12,paddingTop:8}}>
            <p className="contextline">Copy the “per 100 mL prepared” column. LifeLog only estimates nutrition for feeds with label values you have checked.</p>
        <details className="growth-records">
          <summary>Auto-fill from scanned / copied tin label text (on-device)</summary>
          <div className="stack" style={{gap:8,paddingTop:8}}>
            <textarea rows={2} maxLength={400} value={labelTextPaste} onChange={e=>setLabelTextPaste(e.target.value)} placeholder="Paste per 100 mL nutrition panel text, e.g. Energy 280 kJ Protein 1.4g Fat 3.4g Carbohydrate 7.4g"/>
            <div className="wrap">
              <button type="button" className="btn" onClick={()=>{
                const res=parseNutritionTable(labelTextPaste);
                if(res){setParsedNutr(res);setRevision(n=>n+1);toast('Nutrition values extracted locally — verify against tin');}
                else toast('Could not detect per-100 mL values; enter manually below');
              }}>Extract nutrition values</button>
            </div>
          </div>
        </details>
        <div className="formgrid">{nutrients.map(([key,label,unit,max]) =>
          <label key={key}>{label} ({unit} per 100 mL)<input name={key} type="number" step="any" min={key==='energy'?'.01':0} max={max} defaultValue={demoFormula?.[key]}/></label>)}</div>
        <label className="checkline"><input type="checkbox" name="labelChecked"/>I checked the values against the prepared-formula column.</label>
          </div>
        </details>
      </AsyncForm>
      {labelComplete && <p className="contextline">Sample label · {nutrients.map(([key,label,unit])=>measure(nutritionFor(1,demoFormula)[key])+' '+unit+' '+label.toLowerCase()).join(' · ')} per mL.</p>}
      <a className="link" href="https://www.foodstandards.gov.au/consumer/special-purpose-foods/infant-formula-products" target="_blank" rel="noreferrer">How to read a formula label <ArrowUpRight size={15}/></a>
    </section>}
    <div className="feed-bento-pair feed-tools-pair">
    <section className="card stack">
      <div className="control-label"><Tile icon={ScanBarcode} colour="violet"/><h2>Identify a product</h2></div>
      <p>Start typing a barcode or product name for instant local matches, scan with the camera, or identify unknown items with Google Search.</p>
      <Scanner enabled={state.features?.camera} onRead={lookup} onLabel={reviewLabel}/>
      <form className="ask" onSubmit={e=>{e.preventDefault();if(autoMatches.length===1&&!isDigits)pickSuggestion(autoMatches[0]);else lookup(cleanSearch);}}>
        <input aria-label="Product barcode" type="search" value={code} onChange={e=>handleSearchChange(e.target.value)} maxLength={80} placeholder="Barcode or product (e.g. NAN)" required/>
        <button className="btn">Look up</button>
      </form>
      <button className="link" onClick={()=>lookup(products[0].code)}>Try a fictional formula barcode</button>
      {autoMatches.length > 0 && <div className="autosearch-list" role="region" aria-label="Instant local matches">
        {autoMatches.map(item=><button key={item.key} type="button" className="profileChoice" onClick={()=>pickSuggestion(item)}>
          {item.image && <img src={item.image} alt="" width="34" height="34" style={{borderRadius:8,objectFit:'contain',background:'#fff'}}/>}
          <span><strong>{item.name}</strong><small>{item.category} · {item.detail}</small></span>
          <span className="pill">Select</span>
        </button>)}
      </div>}
      {cleanSearch.length >= 2 && <div className="scanresult stack" style={{gap:8}}>
        <small className="contextline">Auto-search ready · {googleProductQuery} (Chemist Warehouse, Woolworths &amp; Coles · keep personal child info out)</small>
        <div className="wrap">
          <button type="button" className="btn" disabled={liveStoreSearch.busy} onClick={()=>runLiveStoreSearch(cleanSearch,'identify')}><RefreshCw className={liveStoreSearch.busy&&liveStoreSearch.target==='identify'?'rotating':''} size={14}/>{liveStoreSearch.busy&&liveStoreSearch.target==='identify'?'Searching…':'Search live Australian stores'}</button>
          <a className="btn cw-primary" href={chemistWarehouseSearchUrl(cleanSearch)} target="_blank" rel="noreferrer"><ShoppingBag size={14}/>Chemist Warehouse <ArrowUpRight size={14}/></a>
          <a className="btn woolies-btn" href={woolworthsSearchUrl(cleanSearch)} target="_blank" rel="noreferrer">Woolworths <ArrowUpRight size={14}/></a>
          <a className="btn coles-btn" href={colesSearchUrl(cleanSearch)} target="_blank" rel="noreferrer">Coles <ArrowUpRight size={14}/></a>
          <a className="btn" href={googleSearchUrl} target="_blank" rel="noreferrer"><Search size={14}/>Search Google <ArrowUpRight size={14}/></a>
          {[['Baby Bunting','babybunting.com.au'],['BIG W','bigw.com.au']].map(([store,domain])=>
            <a key={store} className="btn" href={'https://www.google.com/search?'+new URLSearchParams({q:`${cleanSearch} site:${domain}`})} target="_blank" rel="noreferrer">{store} <ArrowUpRight size={14}/></a>)}
        </div>
        {liveStoreSearch.target==='identify' && liveStoreSearch.error && <p role="alert">{liveStoreSearch.error}</p>}
        {liveStoreSearch.target==='identify' && !liveStoreSearch.busy && !liveStoreSearch.error && liveStoreSearch.query && <div className="autodetect-chips">
          {liveStoreSearch.results.map(r=><a key={r.id} className="autodetect-chip" href={r.url} target="_blank" rel="noreferrer">
            <span><strong>{r.title}</strong><small>{r.storeName}{r.price!=null?' · $'+r.price.toFixed(2)+' AUD':''}</small></span>
            <span className="pill cw-badge">View <ArrowUpRight size={12}/></span>
          </a>)}
          {!liveStoreSearch.results.length && <small className="contextline">No live pharmacy suggestions returned — use Chemist Warehouse or Google above.</small>}
        </div>}
      </div>}
      {searched && <div role="status" className="scanresult">
        {matched && <strong>{matched.name} · {matched.detail}</strong>}
        {!matched && <strong>{labelReading?.kind==='formula'?'Formula label detected':labelReading?.kind==='bottle'?'Bottle markings detected':'No matching item in the local catalogue'}</strong>}
        {!!labelReading?.marks?.length && <p>Printed markings · {labelReading.marks.join(', ')} mL</p>}
        {(matched?.category==='Bottles'||labelReading?.kind==='bottle') && <p>Check the markings against the bottle. Enter the amount actually drunk in the feed form.</p>}
        {(matched?.category==='Formula'||labelReading?.kind==='formula') && !demoFormula && <p>Confirm the product and transcribe the label values for prepared formula below.</p>}
      </div>}
    </section>
    {p.kind==='born'&&<section className="card stack" aria-label="Recent bottle volumes">
      <div className="spread">
        <div>
          <h2>Recent bottles ({p.name.split(' ')[0]})</h2>
          <p className="contextline">{feedEntries.length?'Average of the last '+feedEntries.length+' logged bottles · '+average+' mL':'No bottles recorded yet.'}</p>
        </div>
        <span className="pill">Recorded volumes</span>
      </div>
      <div className="feed-chart-bars" role="group" aria-label="Bottles compared with their recorded average">
        {feedEntries.length?feedEntries.map((f,i)=>{
          const pct=Math.min(100,Math.round((f.value/maxBar)*100));
          const refPct=Math.min(100,Math.round((average/maxBar)*100));
          return <div className="feed-bar-col" key={f.id||i} style={{'--bar-pct':`${pct}%`,'--ref-pct':`${refPct}%`}}>
            <div className="feed-bar-track">
              <span className="feed-bar-ref" title={`Recorded average ${average} mL`}/>
              <span className="feed-bar-fill"/>
            </div>
            <strong>{f.value} mL</strong>
            <small>{clock(f.at)}</small>
          </div>;
        }):<p className="contextline">Log bottle feeds below to populate your animated per-feed intake chart.</p>}
      </div>
    </section>}
    </div>
    <FeedingProgress key={p.id} {...{p,entries,go}}/>
  </div>;
}

const aud = new Intl.NumberFormat('en-AU',{style:'currency',currency:'AUD'});
const shops = ['Fern & Finch','Nursery Corner','Little Lane'];
const retailers = [
  ['Chemist Warehouse', 'chemistwarehouse.com.au'],
  ['Baby Bunting', 'babybunting.com.au'],
  ['Woolworths', 'woolworths.com.au'],
  ['Coles', 'coles.com.au'],
  ['BIG W', 'bigw.com.au'],
  ['Kmart', 'kmart.com.au'],
  ['Target', 'target.com.au'],
  ['ALDI', 'aldi.com.au'],
  ['Priceline', 'priceline.com.au'],
  ['Baby Kingdom', 'babykingdom.com.au'],
];
const categories = ['All', ...products.map(p=>p.category)];
const searchUrl = (query, domain) => 'https://www.google.com/search?'+new URLSearchParams({
  q: [query, domain?'site:'+domain:'Australia'].join(' '),
});

export function Catalogue({state}) {
  const [category, setCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [publicQuery, setPublicQuery] = useState('');
  const [preparedQuery, setPreparedQuery] = useState('');
  const results = products.filter(p => (category==='All'||p.category===category) &&
    (p.name+' '+p.code+' '+p.detail).toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="stack">
    <LiveRetail csrf={state.csrf}/>
    <details className="card catalogue-demo">
    <summary>Browse the fictional demo catalogue</summary>
    <div className="stack">
      <div className="control-label"><Tile icon={ShoppingBag} colour="peach"/><h2>Compare baby products</h2></div>
      <p className="contextline">Fictional products and AUD prices show how same-item comparison works.</p>
      <label>Search demo catalogue<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name or barcode"/></label>
      <div className="wrap">{categories.map(value => <button className={'btn '+(value===category?'track-selected':'')} aria-pressed={value===category} key={value} onClick={()=>setCategory(value)}>{value}</button>)}</div>
      <div className="cataloggrid">{results.map(p => <article className="product" key={p.code}>
        <small className="pill">{p.category}</small><h3>{p.name}</h3><p>{p.detail}</p>
        <dl>{p.prices.map((price,i)=>({shop:shops[i],price})).sort((a,b)=>a.price-b.price).map(({shop,price},i) =>
          <div key={shop}><dt>{shop}{i===0?' · lowest sample':''}</dt><dd>{aud.format(price)}</dd></div>)}</dl>
      </article>)}</div>
      {!results.length && <p>No demo products match.</p>}
    </div>
    </details>
    <section className="card stack">
      <h2>Search Australian retailers</h2>
      <p className="contextline">Enter a public product name, size or barcode. Opening a result sends the displayed query to Google. Prices and availability are shown by the retailer.</p>
      <form className="ask" onSubmit={e=>{e.preventDefault();setPreparedQuery(publicQuery.trim());}}>
        <input aria-label="Public product search" value={publicQuery} type="search" maxLength={100} onChange={e=>{setPublicQuery(e.target.value);setPreparedQuery('');}} placeholder="e.g. fitted cot sheet 70 × 130" required/>
        <button className="btn"><Search size={16}/>Prepare search</button>
      </form>
      {preparedQuery && <><p>Search query · {preparedQuery}</p><div className="wrap">{[['Google',null],...retailers].map(([name,domain]) =>
        <a key={name} className="btn" href={searchUrl(preparedQuery,domain)} rel="noreferrer" target="_blank">{name} <ArrowUpRight size={14}/></a>)}</div></>}
    </section>
  </div>;
}

export function Devices({p,entries=[],reminders=[],state={}}) {
  const [canInstall, setCanInstall] = useState(() => Boolean(typeof window !== 'undefined' && window.__lifelogInstallPrompt));
  const [installNote, setInstallNote] = useState('');
  useEffect(() => {
    const sync = () => setCanInstall(Boolean(window.__lifelogInstallPrompt));
    window.addEventListener('lifelog-install-ready', sync);
    return () => window.removeEventListener('lifelog-install-ready', sync);
  }, []);
  async function installApp() {
    const promptEvent = window.__lifelogInstallPrompt;
    if (!promptEvent) return;
    promptEvent.prompt();
    const res = await promptEvent.userChoice.catch(() => ({outcome: 'dismissed'}));
    window.__lifelogInstallPrompt = null;
    setCanInstall(false);
    setInstallNote(res?.outcome === 'accepted' ? 'LifeLog installed as a standalone app.' : 'Install dismissed — you can install anytime from your browser menu.');
  }
  return <div className="stack">
    <section className="card stack device-card">
      <div className="spread">
        <div className="control-label"><Tile icon={Watch} colour="blue"/><div><h2>Owlet Dream Sock</h2><small className="contextline">Nursery wearable status</small></div></div>
        <span className="pill">Not connected</span>
      </div>
      <p>Account linking is unavailable in this build. Open Owlet’s official app for readings and notifications.</p>
      <p className="contextline">Observations and care notes can still be logged manually inside Hazel’s daily timeline without connecting external cloud accounts.</p>
      <a className="btn" href="https://support.owletcare.com/hc/en-us/articles/36307322862093-Owlet360-FAQ" rel="noreferrer" target="_blank">Owlet support <ArrowUpRight size={15}/></a>
    </section>

    {p&&<LiveWidgetShowcase {...{p,entries,reminders,state}}/>}

    <section className="card stack">
      <div className="spread">
        <div className="control-label">
          <Tile icon={Smartphone} colour="violet"/>
          <div>
            <h2>Install LifeLog on iPhone, iPad, Android &amp; PC</h2>
            <p className="contextline">Responsive standalone PWA, Electron PC wrapper &amp; Capacitor native configs</p>
          </div>
        </div>
        <div className="wrap">
          <a className="primary" href="/mobile/"><Smartphone size={15}/>Open Mobile App Build (/mobile/)</a>
          {canInstall && <button type="button" className="btn" onClick={installApp}><Download size={15}/>Install LifeLog App</button>}
        </div>
      </div>
      {installNote && <p className="contextline" role="status">{installNote}</p>}
      <div className="platform-grid">
        <article className="platform-card">
          <div className="control-label"><Tile icon={Smartphone} colour="rose"/><div><h3>iPhone &amp; iPad</h3><small className="contextline">iOS / iPadOS App</small></div></div>
          <p className="contextline">Open in Safari, tap Share → <strong>Add to Home Screen</strong> for the full-screen icon app, or open the Capacitor iOS workspace with Xcode on macOS.</p>
        </article>
        <article className="platform-card">
          <div className="control-label"><Tile icon={Tablet} colour="mint"/><div><h3>Android Phone &amp; Tablet</h3><small className="contextline">Android App &amp; Adaptive Icon</small></div></div>
          <p className="contextline">Tap <strong>Install App</strong> in Chrome / Edge (or menu → Install app), or sync the Capacitor Android project with Android Studio.</p>
        </article>
        <article className="platform-card">
          <div className="control-label"><Tile icon={Laptop} colour="blue"/><div><h3>Windows, Mac &amp; Linux PC</h3><small className="contextline">Desktop App &amp; Electron</small></div></div>
          <p className="contextline">Click the browser address bar Install icon, or run <code>npm run desktop</code> for the dedicated desktop Electron window.</p>
        </article>
      </div>
    </section>
  </div>;
}
