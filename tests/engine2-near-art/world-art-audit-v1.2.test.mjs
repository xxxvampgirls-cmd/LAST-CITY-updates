import assert from 'node:assert/strict';
import {auditWorldArtV12} from './world-art-audit-v1.2.mjs';
const items=[];for(let i=0;i<6;i++){const x=100+i*127,y=x+22;items.push({key:'crag',x,y,r:8,h:9,angle:0});for(let j=1;j<=3;j++)items.push({key:'grass',x:x+j*8,y:y+j*8,r:5,h:10+j,angle:j*.9})}
const size=1000,N=101,values=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)values.push((y-x)*10);
const s={w:{size},items,bank:{width:N,values}};
const r=auditWorldArtV12(s);assert.equal(r.version,'1.2.0');assert.ok(r.compositeMotifs.some(q=>q.count===6&&q.signature==='stone+3grass'));
const original=JSON.stringify(s);assert.deepEqual(r,auditWorldArtV12(s));assert.equal(original,JSON.stringify(s));
console.log('PASS detects repeated shoreline groups even with varying rotation');
