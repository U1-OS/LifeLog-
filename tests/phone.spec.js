import {test,expect} from '@playwright/test';

test.beforeEach(async({page},testInfo)=>{
  test.skip(!['iphone-webkit','android-phone'].includes(testInfo.project.name),'The phone app runs at phone sizes');
  await page.goto('/mobile/');
  await expect(page.getByRole('group',{name:'Quick log'})).toBeVisible();
});
const quick=(page,name)=>page.getByRole('group',{name:'Quick log'}).getByRole('button',{name,exact:true});

test('a nappy takes two taps and can be undone',async({page})=>{
  await quick(page,'Nappy').click();
  await page.getByRole('button',{name:'10 min ago'}).click();
  await page.getByRole('button',{name:'Dirty',exact:true}).click();
  await expect(page.getByRole('status').filter({hasText:'Dirty nappy saved for'})).toBeVisible();
  const since=page.getByRole('group',{name:'Time since last care'});
  await expect(since).toContainText('Dirty');
  await page.getByRole('button',{name:'Undo',exact:true}).click();
  await expect(since).not.toContainText('Dirty');
});

test('a bottle starts at the last amount and saves the changed one',async({page})=>{
  await quick(page,'Bottle').click();
  const amount=page.getByLabel('Amount drunk in mL');
  await expect(amount).toHaveValue('45');
  await page.getByRole('button',{name:'5 mL more'}).click();
  await page.getByRole('button',{name:'Save 50 mL bottle'}).click();
  await expect(page.getByRole('group',{name:'Time since last care'})).toContainText('50 mL');
});

test('running timers follow you between screens and end from there',async({page})=>{
  await quick(page,'Breastfeed').click();
  await page.getByRole('button',{name:'Start left'}).click();
  await quick(page,'Sleep').click();
  await page.getByRole('button',{name:/^Start (nap|night sleep)$/}).click();
  await page.getByRole('navigation',{name:'Mobile navigation'}).getByRole('button',{name:'Log',exact:true}).click();
  const running=page.getByRole('group',{name:'Running timers'});
  await running.getByRole('button',{name:/Left side/}).click();
  await page.getByRole('button',{name:'Right',exact:true}).click();
  await expect(page.getByRole('dialog').getByText(/Now on the right side/)).toBeVisible();
  await page.getByRole('button',{name:'End feed and save'}).click();
  await running.getByRole('button',{name:/Asleep/}).click();
  await page.getByRole('button',{name:'End sleep and save'}).click();
  await expect(running).toHaveCount(0);
  await expect(page.locator('.m-rail-list')).toContainText('Breastfeed');
});

test('night view keeps the saved theme and survives a reload',async({page})=>{
  await page.getByRole('button',{name:'Night view',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  await expect(quick(page,'Bottle')).toBeInViewport();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-night','on');
  await page.locator('.m-night-leave').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
});

test('the full bottle form fits the screen',async({page})=>{
  await quick(page,'Bottle').click();
  await page.getByRole('button',{name:'Add brand, scoops or notes'}).click();
  await expect(page.getByLabel('Volume (mL)')).toBeVisible();
  const cut=await page.locator('dialog').evaluate(dialog=>{
    const edge=dialog.getBoundingClientRect().right;
    return [...dialog.querySelectorAll('input,select')].filter(field=>field.getBoundingClientRect().right>edge).length;
  });
  expect(cut).toBe(0);
});

test('the home-screen shortcut opens the logging sheet once',async({page})=>{
  await page.goto('/mobile/#Quick%20log');
  await expect(page.getByRole('dialog',{name:/^Log care for/})).toBeVisible();
  await page.getByRole('button',{name:'Close dialog'}).click();
  await page.reload();
  await expect(page.getByRole('group',{name:'Quick log'})).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('an owner without a saved key is asked to save one',async({page})=>{
  const prompt=page.getByRole('button',{name:/Save your access key/});
  await expect(prompt).toHaveCount(0);
  await page.route('**/api/state',async route=>{
    const response=await route.fetch();
    const body=await response.json();
    if(body.me)body.me.keyIssued=false;
    await route.fulfill({response,json:body});
  });
  await page.reload();
  await prompt.click();
  await expect(page.getByRole('button',{name:'Generate new key'})).toBeVisible();
});
