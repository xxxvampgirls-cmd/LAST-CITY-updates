import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as loader from '../arena/classic-jungle-loading.mjs';

test('an unanswered optional archive aborts its fetch and unblocks the match',async()=>{
 assert.equal(typeof loader.withJungleArchiveBudget,'function');
 const req=new AbortController(), runtime=new AbortController();
 let observed=0;
 await loader.withJungleArchiveBudget(req, async signal=>{
  assert.equal(signal,req.signal);
  signal.addEventListener('abort',()=>observed++,{once:true});
  return new Promise(()=>{});
 },12);
 assert.equal(observed,1);assert.equal(req.signal.reason.name,'TimeoutError');
 assert.equal(runtime.signal.aborted,false);
});
test('normal archive preserves its result and never aborts a completed load',async()=>{
 assert.equal(typeof loader.withJungleArchiveBudget,'function');
 const req=new AbortController();
 assert.equal(await loader.withJungleArchiveBudget(req,()=>42,12),42);
 await new Promise(r=>setTimeout(r,28));assert.equal(req.signal.aborted,false);
});
test('cancellation settles immediately and a late archive failure is handled',async()=>{
 assert.equal(typeof loader.withJungleArchiveBudget,'function');
 const req=new AbortController();let reject;
 const task=loader.withJungleArchiveBudget(req,()=>new Promise((_,no)=>reject=no),2000);
 await Promise.resolve();req.abort();
 await task;reject(new Error('late asset error'));
 const done=new AbortController();done.abort();
 assert.equal(await loader.withJungleArchiveBudget(done,()=>assert.fail('must not start'),12),undefined);
});
