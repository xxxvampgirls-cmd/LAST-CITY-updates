import assert from 'node:assert/strict';
import {auditWorldArtV11} from './world-art-audit-v1.1.mjs';
const snap={w:{size:1000,paths:[],cross:[]},items:[
 {key:'grass',x:200,y:200,r:5,h:10,decorative:true,clear:false,actualClear:true,authoredRadius:12},
 {key:'flower',x:400,y:400,r:8,h:12,decorative:true,clear:false,actualClear:false,authoredRadius:12},
 {key:'grass',x:600,y:600,r:3,h:9,decorative:true,clear:true,actualClear:true,authoredRadius:10},
 {key:'grass',x:800,y:800,r:3,h:9,decorative:true,clear:false}
]};
const a=auditWorldArtV11(snap);
assert.equal(a.version,'1.1.0');assert.equal(a.decorSafety.actualChecked,3);assert.equal(a.decorSafety.actualUnknown,1);
assert.equal(a.decorSafety.actualViolations.length,1);assert.equal(a.decorSafety.reserveOnlyWarnings.length,1);assert.equal(a.decorSafety.reserveUnknown.length,1);
assert.equal(a.decorSafety.violations.length,3);
console.log('PASS precise distinction between authored reserve, actual footprint and unknown');

const rows={w:{size:1000},items:Array.from({length:5},(_,i)=>({key:i%2?'sakura-rich':'sakura',x:250+i*40,y:300,r:20,h:45,angle:i*.37}))};
const rr=auditWorldArtV11(rows);
assert.ok(rr.arrangementCandidates.length>0);
assert.ok(rr.monotonyCandidates.length>0);
console.log('PASS detects regular natural row even when individual model angles differ');
