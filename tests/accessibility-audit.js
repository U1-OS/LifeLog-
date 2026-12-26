import {chromium,devices} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import {failingAuditRows} from './accessibility-results.js';

const base=process.env.LIFELOG_AUDIT_ORIGIN||'http://127.0.0.1:4173';
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(base)) throw Error('Audit requires a loopback demo.');
const routes=['Overview','Daily log','Growth & profile','Care planner','Health visits',
  'Feeding lab','Sleep tracker','Sleep sounds','Storybooks','Baby catalogue','Connected devices','Pregnancy studio',
  'LifeLog assistant','Health reports','Family achievements','Care team','Privacy & access','Appearance'];
const mobileRoutes=['Overview','Growth & profile','Daily log','LifeLog assistant','Care planner','Health reports','Storybooks','More'];
const narrowPhone={...devices['iPhone 13'],viewport:{width:320,height:720}};
const variants=[
  ['desktop light',{viewport:{width:1440,height:1000}},'light','',routes],
  ['phone 320 light',narrowPhone,'light','',routes],
  ['phone 320 dark',narrowPhone,'dark','',routes],
  ['mobile-build light',narrowPhone,'light','/mobile/',mobileRoutes],
  ['mobile-build dark',narrowPhone,'dark','/mobile/',mobileRoutes],
];
const browser=await chromium.launch();
try{
  const results=await Promise.all(variants.map(async([profile,options,theme,prefix,routeSet])=>{
    const context=await browser.newContext({...options,reducedMotion:'reduce'});
    const page=await context.newPage();
    await page.addInitScript(t=>localStorage.setItem('lifelog-theme',t),theme);
    try {
      const scans=[];
      for (const route of routeSet) {
        await page.goto(base+(prefix||'/')+'#'+encodeURIComponent(route));
        await page.locator('main h1').waitFor();
        const scan=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
        const overflow=await page.locator('html').evaluate((el,width)=>el.scrollWidth>width,options.viewport.width);
        scans.push({profile,route,overflow,issues:scan.violations.map(i=>({id:i.id,targets:i.nodes.map(n=>n.target.join(' '))}))});
      }
      return scans;
    } finally {await context.close();}
  }));
  const rows=results.flat();
  for (const row of rows) console.log(JSON.stringify(row));
  const failures=failingAuditRows(rows);
  console.log(`Accessibility sweep: ${rows.length} route scans, ${failures.length} with violations or overflow.`);
  if(failures.length)process.exitCode=1;
} finally {await browser.close();}
