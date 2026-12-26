import {test,expect} from '@playwright/test';

const palettes=['nursery','aurora','moonrise','tideline'];
const choose=(page,palette,theme='light')=>page.addInitScript(([p,t])=>{
  localStorage.setItem('lifelog-palette-v','2');
  localStorage.setItem('lifelog-palette',p);
  localStorage.setItem('lifelog-theme',t);
},[palette,theme]);

test.beforeEach(({},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop-chromium','Desktop shell');
});

for(const palette of palettes){
  test(`${palette} rail shows every label in full and pages share one canvas`,async({page})=>{
    await choose(page,palette);
    await page.goto('/#Appearance');
    await expect(page.locator('main h1')).toHaveText('Appearance');
    await page.evaluate(()=>document.fonts.ready);
    const clipped=await page.locator('.side .nav').evaluateAll(links=>{
      const rail=document.querySelector('.side').getBoundingClientRect();
      return links.filter(link=>{
        const label=link.querySelector('span'),box=link.getBoundingClientRect();
        return label.scrollWidth>label.clientWidth||box.right>rail.right||box.left<rail.left;
      }).map(link=>link.textContent);
    });
    expect(clipped).toEqual([]);
    const painted=await page.locator('main').evaluate(main=>{
      const {backgroundColor,backgroundImage}=getComputedStyle(main);
      return {backgroundColor,backgroundImage};
    });
    expect(painted).toEqual({backgroundColor:'rgba(0, 0, 0, 0)',backgroundImage:'none'});
  });
}

test('a saved dark theme is applied before the app loads',async({page})=>{
  await choose(page,'moonrise','dark');
  await page.route('**/assets/index-*.js',route=>route.abort());
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(page.locator('html')).toHaveAttribute('data-palette','moonrise');
});

test('build files are compressed and cached while pages and family data are not',async({request})=>{
  const page=await request.get('/');
  expect(page.headers()['cache-control']).toBe('no-store');
  const script=/\/assets\/index-[\w-]+\.js/.exec(await page.text())[0];

  const asset=await request.get(script,{headers:{'Accept-Encoding':'gzip'}});
  expect(asset.headers()['content-encoding']).toBe('gzip');
  expect(asset.headers()['cache-control']).toContain('immutable');
  const plain=await request.get(script,{headers:{'Accept-Encoding':'br;q=0, identity'}});
  expect(plain.headers()['content-encoding']).toBeUndefined();
  expect(await plain.body()).toEqual(await asset.body());

  const art=await request.get('/art/lifelog-nursery.jpg');
  expect(art.headers()['cache-control']).toBe('private, no-cache');
  const again=await request.get('/art/lifelog-nursery.jpg',{headers:{'If-None-Match':art.headers().etag}});
  expect(again.status()).toBe(304);

  expect((await request.get('/sw.js')).headers()['cache-control']).toBe('no-store');
  const state=await request.get('/api/state');
  expect(state.headers()['cache-control']).toBe('no-store');
  expect(state.headers()['content-encoding']).toBeUndefined();
});
