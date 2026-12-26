import test from 'node:test';
import assert from 'node:assert/strict';
import {ago,careNow,dayTotals,milkOf,nightActive,sleepKindAt,stepVolume} from '../src/mobile/phoneCare.js';

const now=Date.parse('2026-12-26T03:00:00.000Z');
const before=minutes=>new Date(now-minutes*60000).toISOString();

test('time since care reads in the largest useful unit',()=>{
  assert.equal(ago(before(0),now),'Just now');
  assert.equal(ago(before(-3),now),'Just now');
  assert.equal(ago(before(134),now),'2h 14m');
  assert.equal(ago(before(1440),now),'1 day');
  assert.equal(ago(before(4400),now),'3 days');
});

test('automatic night view spans midnight and ends at six',()=>{
  assert.deepEqual([20,21,0,5,6].map(hour=>nightActive('auto',hour)),[false,true,true,true,false]);
  assert.equal(nightActive('on',12),true);
  assert.equal(nightActive('off',2),false);
  assert.deepEqual([5,6,18,19].map(sleepKindAt),['night','nap','nap','night']);
});

test('latest care skips removed entries and counts breastfeeds as feeds',()=>{
  const entries=[
    {id:'a',type:'feed',at:before(5),value:90,archived:true},
    {id:'b',type:'breastfeed',at:before(40),value:12,side:'left'},
    {id:'c',type:'feed',at:before(200),value:60,detail:'Formula'},
  ];
  const latest=careNow(entries);
  assert.equal(latest.feed.id,'b');
  assert.equal(latest.bottle.id,'c');
  assert.equal(latest.nappy,null);
});

test('milk type carries over only when the last bottle recorded one',()=>{
  assert.equal(milkOf({detail:'Expressed milk'}),'Expressed milk');
  assert.equal(milkOf({detail:'',bottle:{label:'Little Meadow Formula'}}),'Formula');
  assert.equal(milkOf({detail:'Settled well'}),'');
  assert.equal(milkOf(null),'');
});

test('bottle steps never leave the range the server accepts',()=>{
  assert.equal(stepVolume('',5),'5');
  assert.equal(stepVolume('3',-5),'0');
  assert.equal(stepVolume('4998',5),'5000');
});

test('day totals keep bottles and breastfeeding minutes apart',()=>{
  const day='2026-12-26';
  assert.deepEqual(dayTotals([
    {type:'feed',at:before(10),value:60},
    {type:'breastfeed',at:before(20),value:15},
    {type:'nappy',at:before(30)},
    {type:'sleep',at:before(60),value:45},
    {type:'feed',at:before(3000),value:80},
  ],day),{feeds:2,ml:60,nappies:1,sleep:45});
});
