import {test,expect} from '@playwright/test';

// Automated browsers skip the app's own registration, so the test registers the worker.
const startWorker=page=>page.evaluate(async()=>{
  await navigator.serviceWorker.register('/sw.js');
  await navigator.serviceWorker.ready;
});

for(const [name,path,retry] of [['web','/','Try again'],['mobile','/mobile/','could not be reached']]){
  test(name+' app opens offline after a single visit',async({page,context},testInfo)=>{
    test.skip(testInfo.project.name!=='desktop-chromium','Offline worker integration on Chromium');
    await page.goto(path);
    await expect(page.locator('main h1').first()).toBeVisible();
    await startWorker(page);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText(retry)).toBeVisible();
    // Family records are never kept in the browser cache.
    expect(await page.evaluate(async()=>{
      const urls=[];
      for(const key of await caches.keys())for(const item of await (await caches.open(key)).keys())urls.push(new URL(item.url).pathname);
      return urls.filter(url=>url.startsWith('/api/'));
    })).toEqual([]);
  });
}

test('a screen not opened before still loads when the connection drops',async({page,context},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop-chromium','Offline worker integration on Chromium');
  await page.goto('/');
  await expect(page.locator('main h1').first()).toBeVisible();
  await startWorker(page);
  await expect.poll(()=>page.evaluate(()=>Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.evaluate(()=>{location.hash='Sleep%20sounds';});
  await expect(page.getByRole('button',{name:'Play sound'})).toBeVisible();
});
