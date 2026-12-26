import {expect,test} from '@playwright/test';

const projects=['desktop-chromium','iphone-webkit'];
const fits=page=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);

async function openPregnancy(page){
  await page.goto('/#Pregnancy%20studio');
  await page.getByRole('button',{name:/Baby Bennett/}).last().click();
  await expect(page.getByRole('heading',{name:'Contraction timer'})).toBeVisible();
}

test.beforeEach(({},testInfo)=>{
  test.skip(!projects.includes(testInfo.project.name),'Studio tools on desktop and phone');
});

test('contractions save in one tap, keep timing after leaving and show the gap between them',async({page})=>{
  await openPregnancy(page);
  await page.getByRole('button',{name:'Contraction started'}).click();
  // This demo pregnancy is at 24 weeks, so early contractions need urgent advice.
  await expect(page.getByRole('alert')).toContainText('go straight to hospital');
  await page.reload();
  await openPregnancy(page);
  await page.getByRole('button',{name:'Contraction ended'}).click();
  await expect(page.locator('.contraction-table tbody tr')).toHaveCount(1);
  await page.getByRole('button',{name:'Contraction started'}).click();
  await page.getByRole('button',{name:'Contraction ended'}).click();
  await expect(page.locator('.contraction-table tbody tr')).toHaveCount(2);
  await expect(page.locator('.contraction-table tbody tr').first()).toContainText('sec');
  await page.getByRole('button',{name:'Undo'}).click();
  await expect(page.locator('.contraction-table tbody tr')).toHaveCount(1);
  await page.getByRole('button',{name:'Contraction started'}).click();
  await page.getByRole('button',{name:'Discard this one'}).click();
  await expect(page.getByRole('button',{name:'Contraction started'})).toBeVisible();
  await expect(page.locator('.contraction-table tbody tr')).toHaveCount(1);
  expect(await fits(page)).toBe(true);
});

test('a movement concern shows who to call before anything is saved',async({page})=>{
  await openPregnancy(page);
  await expect(page.getByRole('button',{name:'Save check-in'})).toBeDisabled();
  await page.getByRole('radio',{name:'Fewer or weaker'}).check();
  await expect(page.getByRole('alert')).toContainText('Contact your midwife, birth unit or doctor now');
  await page.getByRole('button',{name:'Save check-in'}).click();
  await expect(page.getByRole('list',{name:'Recent movement records'})).toContainText('Fewer or weaker');
  await expect(page.getByRole('alert')).toContainText('Do not wait until tomorrow');
});

test('birth preferences and the hospital bag survive leaving the page',async({page})=>{
  await openPregnancy(page);
  await page.getByLabel('Comfort and environment preferences').fill('Dim lights\nQuiet music');
  await page.getByLabel('Comfort and environment preferences').blur();
  await expect(page.getByText('Saved',{exact:true})).toBeVisible();
  await page.getByRole('checkbox',{name:'Phone charger'}).check();
  await page.getByLabel('Add your own item').fill('Favourite pillow');
  await page.getByRole('button',{name:'Add to bag'}).click();
  await page.getByRole('checkbox',{name:'Favourite pillow'}).check();
  await expect(page.getByText('2 of 13 packed')).toBeVisible();
  await page.reload();
  await openPregnancy(page);
  await expect(page.getByLabel('Comfort and environment preferences')).toHaveValue('Dim lights\nQuiet music');
  await expect(page.getByText('2 of 13 packed')).toBeVisible();
});

test('sleep can start in the past, be discarded, and appear in the weekly rhythm',async({page})=>{
  await page.goto('/#Sleep%20tracker');
  await page.getByLabel('Fell asleep').selectOption('20');
  await page.getByRole('button',{name:'Start sleep',exact:true}).click();
  await expect(page.getByLabel('Elapsed sleep')).toHaveText(/^20:\d\d$/);
  await page.getByLabel('Woke up').selectOption('60');
  await page.getByRole('button',{name:'End sleep and save'}).click();
  await expect(page.getByRole('alert')).toContainText('before this sleep started');
  await page.getByLabel('Woke up').selectOption('5');
  await page.getByRole('button',{name:'End sleep and save'}).click();
  await expect(page.getByRole('button',{name:/15m · Timed sleep/})).toBeVisible();
  await page.getByRole('button',{name:'Start sleep',exact:true}).click();
  await page.getByRole('button',{name:'Started by mistake?'}).click();
  await page.getByRole('button',{name:'Discard this timer'}).click();
  await expect(page.getByRole('heading',{name:'Time a sleep'})).toBeVisible();
  expect(await fits(page)).toBe(true);
});

test('a finished story offers another and starts again next time',async({page})=>{
  await page.goto('/#Storybooks');
  await page.getByRole('button',{name:'Next page'}).click();
  await page.getByRole('button',{name:'Next page'}).click();
  const next=page.getByRole('group',{name:'After this story'}).getByRole('button',{name:/^Next:/});
  await expect(next).toBeVisible();
  await page.reload();
  await expect(page.getByText('Page 1 of 3')).toBeVisible();
});
