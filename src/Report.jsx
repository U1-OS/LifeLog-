import VisitBrief from './VisitBrief.jsx';
import React,{useState} from 'react';import {Download,FileText,Printer,ShieldCheck} from 'lucide-react';import {kinds,localDay,shiftDay,dateLabel,clock,profileInfo,duration} from './domain.js';
import {measure, nutrients, nutritionFor} from './feeding.js';
export const reportRows=es=>es.map(e=>{
  const detail = [e.value!=null?e.value+' '+kinds[e.type].unit:'',e.detail];
  if (e.bottle?.label && !detail.includes(e.bottle.label)) detail.push(e.bottle.label);
  if (e.bottle?.scoops!=null) detail.push(e.bottle.scoops+' scoops recorded');
  if (e.formula) {
    const totals = nutritionFor(e.value,e.formula.per100);
    detail.push('Label estimate: '+nutrients.map(([key,label,unit])=>measure(totals[key])+' '+unit+' '+label.toLowerCase()).join(', '));
  }
  return [dateLabel(e.at)+' '+clock(e.at),kinds[e.type].label,detail.filter(Boolean).join(' · '),e.by];
});
export async function downloadReport(p,period,rows){
 const {PDFDocument,StandardFonts,rgb}=await import('pdf-lib');const doc=await PDFDocument.create(),font=await doc.embedFont(StandardFonts.Helvetica),bold=await doc.embedFont(StandardFonts.HelveticaBold);
 doc.setTitle('LifeLog fictional care report');let page,y;
 function newPage(){page=doc.addPage([595,842]);y=790;page.drawText('LifeLog  /  Private Family Care',{font:bold,size:13,x:42,y,color:rgb(.43,.28,.65)});y-=30;}
 function line(text,f=font,size=10){if(y<56)newPage();page.drawText(text,{x:42,y,size,font:f});y-=size+6;}
 function wrap(s){let current='';for(const char of s){if(font.widthOfTextAtSize(current+char,10)>508){line(current);current='';}current+=char;}if(current)line(current);}
 newPage();line('Family health report',bold,20);wrap(p.name+' | '+profileInfo(p).age+' | '+period);wrap('Fictional demo. Caregiver-entered observations. Melbourne times.');wrap('Prepared '+dateLabel(Date.now())+' | '+rows.length+' entries');y-=12;
 for(const [at,type,detail,by] of rows){if(y<105)newPage();line(at+'  /  '+type,bold);wrap(detail);wrap('Recorded by '+by);y-=6;}if(!rows.length)line('No entries in this period.');
 const pdf=await doc.save(),url=URL.createObjectURL(new Blob([pdf],{type:'application/pdf'}));const a=document.createElement('a');a.href=url;a.download='LifeLog-care-report.pdf';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
export default function Report({p,entries}) {
 const [period,setPeriod]=useState('7'),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const es=entries.filter(e=>period==='all'||localDay(e.at)>=shiftDay(localDay(),1-Number(period)));
 const rows=reportRows(es),label=period==='all'?'Lifetime':'Last '+period+' days';
 const feeds=es.filter(e=>e.type==='feed');
 const sleep=es.filter(e=>e.type==='sleep');
 const growth=es.find(e=>e.type==='weight');
 async function exportReport(){
   setBusy(true);setError('');
   try{await downloadReport(p,label,rows);}
   catch{setError('Use Print report to save a PDF with all characters in this browser.');}
   finally{setBusy(false);}
 }
 return <div className="report-layout">
   <section className="card report-cover">
     <span className="report-mark"><FileText size={26}/></span>
     <h2>{p.name}</h2>
     <p>{profileInfo(p).age} · {label}</p>
     <div className="seg screenonly" role="group" aria-label="Report period">
       {[['7','This week'],['30','This month'],['all','All time']].map(([val,text])=><button key={val} type="button" className={period===val?'sel':''} aria-pressed={period===val} onClick={()=>setPeriod(val)}>{text}</button>)}
     </div>
     <label className="screenonly">Report period<select value={period} onChange={e=>setPeriod(e.target.value)}>
       <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="all">Lifetime</option>
     </select></label>
     <div className="report-tiles">
       <div className="report-tile-mint"><small>Bottle feeds</small><strong>{feeds.length}</strong></div>
       <div className="report-tile-violet"><small>Sleep logged</small><strong>{duration(sleep.reduce((sum,e)=>sum+e.value,0))}</strong></div>
       <div className="report-tile-peach"><small>Recorded weight</small><strong>{growth?growth.value+' kg':'—'}</strong></div>
     </div>
     <p className="contextline">Fictional caregiver records. Exported PDFs contain a readable copy of the selected period.</p>
     <div className="wrap screenonly">
       <button className="primary" disabled={busy} onClick={exportReport}><Download size={16}/>Export PDF</button>
       <button className="btn" onClick={()=>window.print()}><Printer size={15}/>Print report</button>
     </div>
     <div className="privacy-reassurance-card">
       <span className="guidance-ic" aria-hidden="true"><ShieldCheck size={18}/></span>
       <div><strong>No child photos stored</strong><small>Your family’s data stays private and secure.</small></div>
     </div>
     {error&&<p role="alert">{error}</p>}
   </section>
   <VisitBrief key={p.id} p={p} entries={entries}/>
   <section className="card report"><div className="spread"><h2>Included in the report</h2><span className="pill">{rows.length} entries</span></div>
     {rows.length?rows.map(([at,type,detail,by],i)=><div key={es[i].id} className="reportrow"><small>{at}</small><b>{type}</b><span>{detail}</span><small>{by}</small></div>):<p className="empty">Nothing recorded in this period.</p>}
   </section>
 </div>;
}
