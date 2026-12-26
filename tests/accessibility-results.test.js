import test from 'node:test';
import assert from 'node:assert/strict';
import {failingAuditRows} from './accessibility-results.js';

test('accessibility sweep fails on overflow or automated violations',()=>{
  const good={profile:'desktop',route:'Overview',overflow:false,issues:[]};
  const wide={profile:'phone',route:'Overview',overflow:true,issues:[]};
  const issue={profile:'phone',route:'Daily log',overflow:false,issues:[{id:'label'}]};
  assert.deepEqual(failingAuditRows([good]),[]);
  assert.deepEqual(failingAuditRows([good,wide,issue]),[wide,issue]);
});
