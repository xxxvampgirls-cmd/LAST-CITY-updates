import test from 'node:test';
import assert from 'node:assert/strict';
import {createStallTrace} from '../arena/classic-frame-bench.mjs';
const phase=(begin,preEnd,simEnd,drawEnd,end,context={mode:'overhead'})=>({begin,preEnd,simEnd,drawEnd,end,context});
test('decomposes completion interval without assigning browser gap to simulation',()=>{
 const t=createStallTrace();
 t.frame(10,phase(0,1,3,8,10));
 t.frame(1098,phase(1000,1002,1005,1090,1098,{mode:'third-person',resolution:'1200x554'}));
 let x=t.report().worstFrames[0];
 assert.equal(x.intervalMs,1088);assert.equal(x.outsideLoopMs,990);
 assert.equal(x.preMs,2);assert.equal(x.simMs,3);assert.equal(x.drawMs,85);assert.equal(x.uiMs,8);
 assert.equal(x.context.mode,'third-person');assert.equal(x.previousContext.mode,'overhead');
 assert.equal(x.intervalMs,x.outsideLoopMs+x.preMs+x.simMs+x.drawMs+x.uiMs);
});
test('bounded, sorted, drops malformed timing and retains actual interval',()=>{
 const t=createStallTrace({capacity:2,thresholdMs:50});
 t.frame(0,null);t.frame(55,null);t.frame(155,phase(60,62,70,140,155));t.frame(315,phase(160,161,162,300,315));
 const r=t.report();assert.equal(r.stalls50,3);assert.equal(r.worstFrames.length,2);assert.deepEqual(r.worstFrames.map(x=>x.intervalMs),[160,100]);assert.equal(r.unattributedStalls,1);
});
test('ignores repeated timestamp; no false attribution after absent/invalid phase',()=>{
 const t=createStallTrace();t.frame(10,null);t.frame(10,phase(0,1,2,3,10));t.frame(110,phase(8,20,50,70,110));
 const r=t.report();assert.equal(r.stalls50,1);assert.equal(r.worstFrames[0].outsideLoopMs,null);
});
