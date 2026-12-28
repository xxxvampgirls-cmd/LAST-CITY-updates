import assert from 'node:assert/strict';
import {auditWorldArtV13} from './world-art-audit-v1.3.mjs';
const items=[];for(let i=0;i<6;i++){const x=100+i*127,y=x+22;items.push({key:'crag',x,y,r:8,h:9,angle:0});for(let j=1;j<=3;j++)items.push({key:'grass',x:x+j*8,y:y+j*8,r:5,h:10+j,angle:j*.9})}
const size=1000,N=101,values=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)values.push((y-x)*10);
const s={w:{size},items,bank:{width:N,values}};
const a=auditWorldArtV13(s);assert.equal(a.version,'1.3.0');assert.equal(a.compositeMotifs[0].visualSignatureCount,1);
const s2={...s,items:items.map((a,i)=>({...a,h:a.h+(i%4===1?Math.floor(i/4):0),angle:a.angle+(i%4===1?Math.floor(i/4)*.2:0)}))};
const b=auditWorldArtV13(s2);assert.equal(a.compositeMotifs[0].count,b.compositeMotifs[0].count);assert.ok(b.compositeMotifs[0].visualSignatureCount>1);
console.log('PASS repeated position motifs distinguished from actual visible shape variation');
