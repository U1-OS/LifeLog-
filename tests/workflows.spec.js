import {test,expect} from '@playwright/test';
import {pageFor} from '../src/navigation.js';

async function nav(page,id){
  const menu=page.getByRole('button',{name:'Open menu',exact:true});
  if(await menu.isVisible())await menu.click();
  const rail=page.getByRole('navigation',{name:'Workspace',exact:true});
  const route=pageFor(id);
  if(route.railParent){
    await navInRail(rail,pageFor(route.railParent));
    await page.getByRole('group',{name:'Sleep Studio views'}).getByRole('button',{name:route.id==='Storybooks'?'Storybooks':'Sounds',exact:true}).click();
  }else await navInRail(rail,route);
}
async function navInRail(rail,route){
  await rail.waitFor();
  const link=rail.getByRole('button',{name:route.title||route.id,exact:true});
  if(!await link.isVisible()){
    await rail.getByRole('button',{name:route.section,exact:true}).click();
  }
  await link.click();
}
test('repeat bottle, handoff and reversible timeline corrections',async({page},testInfo)=>{
  test.skip(!['desktop-chromium','iphone-webkit'].includes(testInfo.project.name),'Desktop and phone care workflow');
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Care handoff'})).toBeVisible();
  const repeat=page.getByRole('button',{name:'Repeat bottle'});
  await repeat.focus();
  await repeat.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(repeat).toBeFocused();
  await repeat.click();
  await expect(page.getByLabel('Volume (mL)')).toHaveValue('45');
  await page.getByLabel('Details',{exact:true}).fill('Sample handoff bottle');
  await page.getByRole('button',{name:'Save entry'}).click();
  await page.locator('.today-activity').getByRole('button',{name:/Bottle feed 45 mL.*Sample handoff bottle/}).click();
  await page.getByRole('button',{name:'Correct entry'}).click();
  await page.getByLabel('Volume (mL)').fill('53');
  await page.getByRole('button',{name:'Save correction'}).click();
  await page.locator('.today-activity').getByRole('button',{name:/Bottle feed 53 mL.*Sample handoff bottle/}).click();
  await page.getByRole('button',{name:'Undo last correction'}).click();
  await page.locator('.today-activity').getByRole('button',{name:/Bottle feed 45 mL.*Sample handoff bottle/}).click();
  await page.getByRole('button',{name:'Remove entry',exact:true}).click();
  await page.getByRole('button',{name:'Remove entry',exact:true}).click();
  await nav(page,'Daily log');
  await expect(page.getByText(/Sample handoff bottle/)).toHaveCount(0);
  await page.getByText(/Recently removed/).click();
  await page.locator('.removed-records').getByRole('button').first().click();
  await page.getByRole('button',{name:'Restore entry'}).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  await expect(page.locator('.timeline-body').getByText('45 mL · Sample handoff bottle',{exact:true})).toBeVisible();
});
test('timed sleep survives a reload and reminders can sound while open',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop-chromium','Timer and chime workflow on Chromium');
  await page.goto('/#Sleep%20tracker');
  await page.getByRole('button',{name:'Start sleep',exact:true}).click();
  await expect(page.getByLabel('Elapsed sleep')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading',{name:'Sleep in progress'})).toBeVisible();
  await page.getByRole('button',{name:'End sleep and save'}).click();
  await expect(page.getByRole('button',{name:/Timed sleep/})).toBeVisible();
  await nav(page,'Care planner');
  await page.getByRole('button',{name:'Enable reminder sound'}).click();
  await expect(page.getByRole('button',{name:'Turn reminder sound off'})).toBeVisible();
  await page.getByRole('checkbox',{name:'Mute scheduled alerts during quiet hours'}).check();
  await expect(page.getByLabel('Quiet hours start')).toHaveValue('22:00');
  await page.getByRole('button',{name:'Test reminder delivery'}).click();
  await expect(page.getByText('Test chime played.',{exact:true})).toBeVisible();
});
test('newborn care on a trusted browser viewport',async({page})=>{
 const faults=[];page.on('pageerror',e=>faults.push(e.message));const external=[];page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4198/')&&!r.url().startsWith('blob:'))external.push(r.url());});
 await page.goto('/');await expect(page.getByRole('heading',{name:'Hazel Bennett'})).toBeVisible();await expect(page.locator('.herostats')).toContainText('1 week old');await expect(page.locator('input[type=file]')).toHaveCount(0);
 await expect(page.getByRole('region',{name:'Day at a glance'}).getByRole('button',{name:/Bottle feeds/})).toBeVisible();
 await expect.poll(()=>page.locator('.care-hero-art').evaluate(image=>image.naturalWidth)).toBeGreaterThan(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 const quick=page.getByRole('button',{name:'Log',exact:true});if(await quick.isVisible()){await quick.click();await page.getByRole('dialog').getByRole('button',{name:'Feeding',exact:true}).click();}else await page.getByRole('button',{name:'Add entry',exact:true}).click();await page.getByLabel('Volume (mL)').fill('42');await page.getByLabel('Details',{exact:true}).fill('Fictional evening feed');await page.getByRole('button',{name:'Save entry'}).click();await expect(page.locator('dialog')).toHaveCount(0);await expect(page.locator('.metric-feed')).toContainText('212');
 await nav(page,'Daily log');await page.getByLabel('Search entries').fill('Fictional evening');await expect(page.locator('.activityrow')).toHaveCount(1);
 await nav(page,'Growth & profile');await page.getByRole('button',{name:'Height',exact:true}).click();await expect(page.getByLabel('Inspect measurement')).toBeVisible();
 await nav(page,'Care planner');await page.getByRole('button',{name:'Add reminder',exact:true}).click();await page.getByLabel('Reminder title').fill('Demo health visit');await page.getByRole('button',{name:'Save reminder'}).click();await page.getByRole('button',{name:/Demo health visit/}).click();await page.getByRole('button',{name:'Mark complete'}).click();await page.getByRole('button',{name:'Completed',exact:true}).click();await expect(page.getByRole('button',{name:/Demo health visit/})).toBeVisible();
 await nav(page,'LifeLog assistant');await page.getByRole('button',{name:'I feel overwhelmed'}).click();await expect(page.locator('.answer')).toContainText('GP');await nav(page,'Health reports');const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Export PDF'}).click();expect((await dl).suggestedFilename()).toMatch(/\.pdf$/);
 await page.getByRole('button',{name:'Switch to dark mode'}).click();await page.reload();await expect(page.getByRole('button',{name:'Switch to light mode'})).toBeVisible();expect(faults).toEqual([]);expect(external).toEqual([]);
});
test('camera reads a simulated bottle scale entirely on device',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop-chromium','Synthetic video test on Chromium');
  const requests=[];
  page.on('request',r=>requests.push({url:r.url(),method:r.method()}));
  await page.addInitScript(()=>{
    navigator.mediaDevices.getUserMedia=async()=>{
      const canvas=document.createElement('canvas');canvas.width=960;canvas.height=650;
      const ctx=canvas.getContext('2d');
      const draw=()=>{
        ctx.fillStyle='white';ctx.fillRect(0,0,960,650);
        ctx.fillStyle='black';ctx.font='700 95px Arial';ctx.fillText('150 mL',280,305);ctx.fillText('100 mL',280,435);
      };
      draw();
      const stream=canvas.captureStream(8);
      const redraw=setInterval(()=>{
        if(stream.getVideoTracks()[0].readyState==='ended')clearInterval(redraw);
        else draw();
      },125);
      return stream;
    };
  });
  await page.goto('/#Feeding%20lab');
  await page.getByRole('button',{name:'Start live product scan'}).click();
  await expect(page.getByText('Printed markings · 100, 150 mL')).toBeVisible({timeout:32000});
  await expect(page.locator('video')).toHaveCount(0);
  await expect(page.getByLabel('Volume drunk (mL)')).toHaveValue('');
  expect(requests.filter(r=>r.method==='POST').map(r=>new URL(r.url).pathname)).toEqual(['/api/demo']);
  expect(requests.every(r=>r.url.startsWith('http://127.0.0.1:4198/'))).toBe(true);
});

test('log a bottle, set an immunisation reminder and choose a built-in avatar',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop-chromium','Extended record workflow on Chromium');
  await page.goto('/');
  await page.getByRole('button',{name:'Add entry',exact:true}).click();
  await page.getByLabel('Volume (mL)').fill('55');
  await page.getByLabel('Formula used (optional)').fill('Fictional starter formula');
  await page.getByLabel('Scoops used (optional)').fill('1.5');
  await page.getByRole('button',{name:'Save entry'}).click();
  await expect(page.locator('dialog')).toHaveCount(0);
  await page.locator('.today-activity').getByRole('button',{name:/Bottle feed 55 mL/}).click();
  await expect(page.getByText('Fictional starter formula · 1.5 scoops recorded')).toBeVisible();
  await page.getByRole('button',{name:'Close dialog'}).click();
  await nav(page,'Health visits');
  await page.getByRole('button',{name:'Set immunisation reminder'}).click();
  await expect(page.getByLabel('Category')).toHaveValue('Vaccination');
  await page.getByLabel('Reminder title').fill('Fictional immunisation visit');
  await page.getByRole('button',{name:'Save reminder'}).click();
  await expect(page.getByRole('button',{name:/Fictional immunisation visit/})).toBeVisible();
  await page.getByRole('button',{name:'Log immunisation'}).click();
  await page.getByLabel('Vaccine, dose and provider').fill('Fictional provider record');
  await page.getByRole('button',{name:'Save entry'}).click();
  await expect(page.getByRole('button',{name:/Fictional provider record/})).toBeVisible();
  await page.getByRole('button',{name:/Alex Bennett Change your avatar/}).click();
  await expect(page.getByRole('group',{name:'Built-in avatars'}).getByRole('button')).toHaveCount(25);
  await page.getByRole('button',{name:'Koala',exact:true}).click();
  await page.getByRole('button',{name:'Save avatar'}).click();
  await expect(page.locator('.account .avatar')).toHaveText('🐨');
});
test('pregnancy explorer, lifetime transition and profile isolation',async({page},testInfo)=>{
 test.skip(testInfo.project.name!=='desktop-chromium','Detailed family flow on Chromium');await page.goto('/');await nav(page,'Pregnancy studio');await page.getByRole('button',{name:/Baby Bennett 24 weeks/}).click();await expect(page.getByRole('heading',{name:'Week 24 · Second trimester'})).toBeVisible();await expect(page.locator('.modelcanvas canvas')).toBeVisible();await page.getByRole('button',{name:'Rotate right'}).click();await page.getByLabel(/Explore gestational week/).fill('30');await expect(page.getByRole('heading',{name:'Week 30 · Third trimester'})).toBeVisible();await page.getByRole('radio',{name:'Usual for my baby'}).check();await page.getByRole('button',{name:'Save check-in'}).click();await expect(page.getByRole('list',{name:'Recent movement records'})).toContainText('Usual for my baby');await page.getByRole('button',{name:'Record birth'}).click();await page.getByLabel('Profile name').fill('Demo Newborn');await page.locator('dialog').getByRole('button',{name:'Record birth'}).click();await expect(page.locator('dialog')).toHaveCount(0);await nav(page,'Daily log');await page.getByRole('button',{name:'Lifetime',exact:true}).click();await expect(page.locator('.activityrow')).toHaveCount(2);await expect(page.locator('main')).not.toContainText('Fictional evening feed');
});
test('pregnancy studio keeps weekly visuals when WebGL is unavailable',async({page},testInfo)=>{
  test.skip(!['desktop-chromium','iphone-webkit'].includes(testInfo.project.name),'Graphics fallback on desktop and phone');
  await page.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type.startsWith('webgl')?null:original.call(this,type,...args);
    };
  });
  await page.goto('/#Pregnancy%20studio');
  const week24=page.getByRole('img',{name:'Still illustration of development at week 24'});
  await expect.poll(()=>week24.evaluate(image=>image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText('665 g',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Next week'}).click();
  const week25=page.getByRole('img',{name:'Still illustration of development at week 25'});
  await expect.poll(()=>week25.evaluate(image=>image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText('778 g',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Retry 3D'}).click();
  await expect(week25).toBeVisible();
});
test('pregnancy studio resumes live 3D after the graphics context returns',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop-chromium','Graphics-context integration on Chromium');
  await page.goto('/#Pregnancy%20studio');
  const canvas=page.locator('canvas[data-week="24"]');
  await canvas.waitFor();
  await canvas.evaluate(node=>{
    const extension=node.getContext('webgl2').getExtension('WEBGL_lose_context');
    if(!extension)throw Error('WebGL context testing is unavailable');
    node.addEventListener('webglcontextlost',()=>setTimeout(()=>extension.restoreContext(),500),{once:true});
    extension.loseContext();
  });
  await expect(page.getByRole('img',{name:'Still illustration of development at week 24'})).toBeVisible();
  await expect(page.getByRole('button',{name:'Rotate right'})).toBeVisible();
  await page.getByRole('button',{name:'Next week'}).click();
  await expect(page.locator('canvas[data-week="25"]')).toBeVisible();
});
test('catalogue shows product photography and filters verified sale retailers',async({page},testInfo)=>{
  test.skip(!['desktop-chromium','iphone-webkit'].includes(testInfo.project.name),'Catalogue regression on desktop and phone');
  await page.route('**/api/prices',route=>{
    const {product}=route.request().postDataJSON();
    const checkedAt=new Date().toISOString();
    const rows=product==='avent-125-twin'?[
      {store:'babykingdom',offer:{price:27.99,referencePrice:34.99,available:true},url:'https://www.babykingdom.com.au/',checkedAt},
      {store:'babyworth',offer:{price:18,referencePrice:38,available:false},url:'https://babyworth.com.au/',checkedAt},
      {store:'bigw',offer:null,url:'https://www.bigw.com.au/',checkedAt},
    ]:[];
    return route.fulfill({json:{rows}});
  });
  await page.goto('/#Baby%20catalogue');
  const photo=page.getByRole('img',{name:/Philips Avent Natural Response Baby Bottles/});
  await expect(photo).toBeVisible();
  await expect.poll(()=>photo.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
  const compare=page.locator('.live-products').getByRole('button',{name:/^Compare /});
  await compare.nth(0).click();
  await compare.nth(1).click();
  await page.getByRole('button',{name:'Review comparison'}).click();
  const rack=page.getByRole('region',{name:'Product comparison'});
  await expect(rack).toBeFocused();
  await rack.getByRole('button',{name:'Check comparison prices'}).first().click();
  await expect(rack.getByRole('link',{name:/Baby Kingdom.*27\.99/})).toBeVisible();
  await expect(rack.getByRole('link',{name:/Babyworth/})).toHaveCount(0);
  await rack.getByRole('button',{name:/Remove .* from comparison/}).last().click();
  await expect(rack.locator('.comparison-product')).toHaveCount(1);
  await page.getByRole('button',{name:'On sale',exact:true}).click();
  const offers=page.locator('.live-products');
  await expect(offers.getByRole('link',{name:/Baby Kingdom.*27\.99.*Sale/})).toBeVisible();
  await expect(offers.getByText('$14.00 per bottle',{exact:true})).toBeVisible();
  await expect(offers.getByRole('link',{name:/Babyworth/})).toHaveCount(0);
  await expect(offers.getByRole('link',{name:/BIG W/})).toHaveCount(0);
});
test('studio navigation, development stages and retail categories',async({page},testInfo)=>{
  test.skip(!['desktop-chromium','iphone-webkit'].includes(testInfo.project.name),'Studio workflow on desktop and phone');
  await page.goto('/#Pregnancy%20studio');
  await expect(page.getByRole('heading',{name:'Week 24 · Second trimester'})).toBeVisible();
  await expect(page.getByText('222 mm',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Next week',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Week 25 · Second trimester'})).toBeVisible();
  await expect(page.getByText('778 g',{exact:true})).toBeVisible();
  await expect(page.getByText('233 mm',{exact:true})).toBeVisible();
  await expect(page.getByText('34.6 cm',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Compare weeks',exact:true}).click();
  await page.getByLabel('Compare with week').selectOption('32');
  await expect(page.getByRole('heading',{name:'Week 32',exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:/42.4 cm/})).toBeVisible();
  await page.getByRole('button',{name:'Close comparison',exact:true}).click();
  await page.getByRole('button',{name:'Jump to week 36',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Week 36 · Third trimester'})).toBeVisible();
  await page.getByRole('button',{name:'First trimester',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Week 8 · First trimester'})).toBeVisible();
  await expect(page.getByText('1.6 cm',{exact:true})).toBeVisible();
  await expect(page.getByText('Median head circumference',{exact:true})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);

  await nav(page,'Sleep tracker');
  await page.getByRole('button',{name:'Previous sleep day'}).click();
  await expect(page.getByRole('heading',{name:'Day breakdown'})).toBeVisible();
  const sleepDay=page.getByRole('group',{name:'Sleep totals by date'}).getByRole('button').first();
  await sleepDay.click();
  await expect(sleepDay).toHaveAttribute('aria-pressed','true');
  await page.getByRole('group',{name:'Sleep Studio views'}).getByRole('button',{name:'Sounds',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Playback settings'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);

  await nav(page,'Baby catalogue');
  await page.getByRole('group',{name:'Product categories'}).getByRole('button',{name:'Nursery',exact:true}).click();
  await expect(page.locator('.retail-product')).toHaveCount(1);
  await expect(page.getByRole('heading',{name:'Eldita Kent Cot V2'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
test('two caregivers share a bottle handoff and a single task claim',async({page,browser},testInfo)=>{
  test.skip(!['desktop-chromium','iphone-webkit'].includes(testInfo.project.name),'Shared workflow on desktop and phone');
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Care handoff'})).toBeVisible();
  const origin=new URL(page.url()).origin;
  const api=page.context().request;
  const owner=await (await api.get(origin+'/api/state')).json();
  const headers={origin,'x-csrf-token':owner.csrf};
  const invite=await api.post(origin+'/api/member',{headers,data:{name:'Test Caregiver',role:'editor'}});
  expect(invite.ok()).toBe(true);
  const profile=owner.profiles[0].id;
  const reminder=await api.post(origin+'/api/reminder',{headers,data:{
    profile,title:'Pack tomorrow’s nappy bag',category:'Task',repeat:'none',assignee:'',due:new Date(Date.now()+3600000).toISOString(),
  }});
  expect(reminder.ok()).toBe(true);
  const other=await browser.newContext({viewport:testInfo.project.use.viewport,timezoneId:'Australia/Melbourne'});
  try{
    const second=await other.newPage();
    const signedIn=await other.request.post(origin+'/api/login',{headers:{origin},data:{code:(await invite.json()).code}});
    expect(signedIn.ok()).toBe(true);
    await second.goto(origin);
    await second.getByRole('button',{name:'Mark as checked'}).click();
    await expect(second.getByText('Since you last checked',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Repeat bottle'}).click();
    await page.getByLabel('Volume (mL)').fill('52');
    await page.getByLabel('Details',{exact:true}).fill('Fictional shared bottle');
    await page.getByRole('button',{name:'Save entry'}).click();
    await expect(page.getByRole('button',{name:'Undo',exact:true})).toBeVisible();
    await second.getByRole('button',{name:'Refresh care handoff'}).click();
    await expect(second.locator('.handoff').getByRole('button',{name:/Bottle feed 52 mL.*Fictional shared bottle.*Alex Bennett/})).toBeVisible();
    await second.getByRole('button',{name:'Claim Pack tomorrow’s nappy bag',exact:true}).click();
    await expect(second.getByText('Claimed by Test Caregiver',{exact:true})).toBeVisible();
    await page.getByRole('button',{name:'Undo',exact:true}).click();
    await expect(page.getByRole('status')).toHaveText('Entry undone.');
    await page.reload();
    await expect(page.getByText('Fictional shared bottle',{exact:false})).toHaveCount(0);
    await expect(page.getByText('Claimed by Test Caregiver',{exact:true})).toBeVisible();
    await second.getByRole('button',{name:'Refresh care handoff'}).click();
    await expect(second.getByText('Fictional shared bottle',{exact:false})).toHaveCount(0);
  }finally{await other.close();}
});

test('responsive 320px layout, inline quiet hours, non-wrapping controls and stale offer threshold',async({page},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop-chromium','Layout, stale-offer and 320px checks on Chromium');
  await page.setViewportSize({width:320,height:640});
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Hazel Bennett'})).toBeVisible();
  const topbar=page.getByRole('banner');
  await expect(topbar.getByRole('button',{name:'Find a screen'})).toBeVisible();
  const headerBox=await topbar.boundingBox();
  expect(headerBox.height).toBeLessThan(64);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);

  await page.goto('/#Care%20planner');
  const quietLabel=page.locator('label.quiet-toggle');
  const quietBox=await quietLabel.boundingBox();
  expect(quietBox.height).toBeLessThan(38);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);

  await page.goto('/#Sleep%20tracker');
  const sleepSub=page.locator('.sleep-recent .rowtext small').first();
  const sleepEllipsis=await sleepSub.evaluate(el=>getComputedStyle(el).textOverflow);
  expect(sleepEllipsis).not.toBe('ellipsis');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);

  await page.setViewportSize({width:1280,height:860});
  await page.goto('/#Feeding%20lab');
  const lookupBtn=page.getByRole('button',{name:'Look up'});
  const lookupBox=await lookupBtn.boundingBox();
  expect(lookupBox.height).toBeLessThan(46);

  // Stale offers (> 1 hour old) must be excluded from On sale and lowest-price highlights
  await page.route('**/api/prices',route=>{
    const {product}=route.request().postDataJSON();
    const staleAt=new Date(Date.now()-65*60000).toISOString();
    const freshAt=new Date().toISOString();
    const rows=product==='avent-125-twin'?[
      {store:'babykingdom',offer:{price:21.00,referencePrice:34.99,available:true},url:'https://www.babykingdom.com.au/',checkedAt:staleAt},
      {store:'babyworth',offer:{price:29.50,available:true},url:'https://babyworth.com.au/',checkedAt:freshAt},
    ]:[];
    return route.fulfill({json:{rows}});
  });
  await page.goto('/#Baby%20catalogue');
  await page.getByRole('button',{name:'Check live prices for Philips Avent Natural Response Baby Bottles'}).click();
  const offers=page.locator('.live-products');
  await expect(offers.getByText('Price may be out of date')).toBeVisible();
  await expect(offers.getByText('Lowest verified in stock')).toBeVisible();
  await expect(offers.getByRole('link',{name:/Baby Kingdom.*Lowest verified in stock/})).toHaveCount(0);
  await page.getByRole('button',{name:'On sale',exact:true}).click();
  await expect(offers.getByRole('link',{name:/Baby Kingdom/})).toHaveCount(0);
});
test('sound playback, formula totals, and catalogue search', async({page})=>{
  const requests=[];
  page.on('request',request=>requests.push(request.url()));
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Hazel Bennett'})).toBeVisible();
  await nav(page,'Sleep sounds');
  await page.getByRole('button',{name:'Play sound'}).click();
  await expect(page.getByLabel('Time remaining')).toHaveText(/^(14:5\d|15:00)$/);
  await page.getByRole('button',{name:'Stop sound'}).click();
  await expect(page.getByRole('status')).toHaveText('Playback stopped.');
  await page.getByRole('button',{name:/Moonlight lullaby An original/}).click();
  await expect(page.getByRole('heading',{name:'Moonlight lullaby'})).toBeVisible();
  await page.getByRole('button',{name:'Play sound'}).click();
  await expect(page.getByLabel('Time remaining')).toHaveText(/^(14:5\d|15:00)$/);
  await nav(page,'Feeding lab');
  await expect(page.locator('video')).toHaveCount(0);
  await page.getByRole('button',{name:'Try a fictional formula barcode'}).click();
  await page.getByLabel('Volume drunk (mL)').fill('50');
  await page.getByRole('checkbox').check();
  await page.getByRole('button',{name:'Save formula feed'}).click();
  await expect(page.getByText('141 kJ',{exact:true})).toBeVisible();
  await nav(page,'Baby catalogue');
  await page.getByText('Browse the fictional demo catalogue',{exact:true}).click();
  await page.getByRole('button',{name:'Prams',exact:true}).click();
  await expect(page.locator('.product')).toHaveCount(1);
  await page.getByLabel('Public product search').fill('compact pram');
  await page.getByRole('button',{name:'Prepare search'}).click();
  await expect(page.getByRole('link',{name:'Google',exact:true})).toHaveAttribute('href',/google\.com\/search\?q=compact\+pram\+Australia/);
  expect(requests.every(url=>url.startsWith('http://127.0.0.1:4198/'))).toBe(true);
});


test('assistant previews fictional media locally and clears it on close',async({page},testInfo)=>{
  test.skip(!['desktop-chromium','iphone-webkit'].includes(testInfo.project.name),'Private preview on desktop web and standalone mobile');
  const native=testInfo.project.name==='iphone-webkit';
  await page.goto((native?'/mobile/':'/')+'#LifeLog%20assistant');
  await page.getByRole('button',{name:'Open private media preview'}).click();
  const panel=page.getByRole('region',{name:'Worried about your child?'});
  await expect(panel.getByRole('link',{name:/Healthdirect/})).toHaveAttribute('href','tel:1800022222');
  const calls=[];
  page.on('request',request=>{if(/^https?:/.test(request.url()))calls.push(request.url());});
  const file=panel.getByLabel('Choose a photo or short video to preview');
  const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3xoAAAAASUVORK5CYII=','base64');
  await file.setInputFiles({name:'fictional-test.png',mimeType:'image/png',buffer:pixel});
  const photo=panel.getByRole('img',{name:'Private photo preview'});
  await expect(photo).toHaveAttribute('src',/^blob:/);
  await expect.poll(()=>photo.evaluate(image=>image.naturalWidth)).toBe(1);
  await file.setInputFiles('public/LifeLog-Presentation.mp4');
  await expect(panel.getByLabel('Private video preview')).toHaveAttribute('src',/^blob:/);
  await expect(photo).toHaveCount(0);
  await panel.getByLabel('What did you notice?').fill('Fictional observation.');
  await panel.getByRole('button',{name:'Close private preview'}).click();
  await expect(photo).toHaveCount(0);
  await panel.getByRole('button',{name:'Open private media preview'}).click();
  await expect(panel.getByLabel('What did you notice?')).toHaveValue('');
  expect(calls).toEqual([]);
});

test('animated themes persist across screens and respect reduced motion',async({page},testInfo)=>{
  test.skip(!['desktop-chromium','iphone-webkit'].includes(testInfo.project.name),'Appearance on web and standalone mobile');
  const root=testInfo.project.name==='iphone-webkit'?'/mobile/':'/';
  await page.goto(root+'#Appearance');
  const pageMotif=page.locator('.page-atmosphere').first();
  const themeOptions=[
    ['Aurora','aurora','aurora-orbit','signature-spark'],
    ['Moonrise','moonrise','moonrise-grid','signature-scan'],
    ['Baby Days','nursery','nursery-clouds','signature-drift'],
    ['Tideline','tideline','tideline-wave','signature-tide'],
  ];
  await expect(page.locator('.palette-swatch .lifelog-mark[data-logo]')).toHaveCount(themeOptions.length);
  await expect(page.locator('.palette-swatch .land')).toHaveCount(themeOptions.length);
  await expect.poll(()=>page.locator('.palette-option').evaluateAll(options=>
    options.every(option=>option.scrollWidth<=option.clientWidth+1))).toBe(true);
  for(const [name,id,animation,banner] of themeOptions){
    await page.getByRole('radio',{name:new RegExp(name)}).check();
    await expect.poll(()=>pageMotif.evaluate(element=>getComputedStyle(element).animationName)).toBe(animation);
    await expect.poll(()=>pageMotif.locator('b').first().evaluate(element=>getComputedStyle(element).animationName)).toBe(banner);
    await expect(page.locator('.theme-emoji>[data-symbol="'+id+'"]:visible').first()).toBeVisible();
  }
  if(root==='/'){
    const rail=await page.getByRole('navigation',{name:'Workspace',exact:true}).boundingBox();
    expect(rail?.x).toBeGreaterThan(600);
  }
  await page.getByRole('button',{name:'Dark',exact:true}).click();
  await page.getByRole('checkbox',{name:/Interface animation/}).uncheck();
  await page.goto(root+'#Pregnancy%20studio');
  await expect(page.getByRole('heading',{name:'Pregnancy Studio',exact:true})).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-palette','tideline');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.locator('html')).toHaveAttribute('data-motion','off');
  await expect.poll(()=>page.locator('.gestation-display .growth-rings').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
  await page.goto(root+'#Appearance');
  await page.getByRole('checkbox',{name:/Interface animation/}).check();
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(root+'#Pregnancy%20studio');
  await expect.poll(()=>page.locator('.gestation-display .growth-rings').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');
});
