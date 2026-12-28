import assert from 'node:assert/strict';import {softenRidges} from './nature-ridge.mjs';
const steps=8,rows=4,P=[],C=[];
for(let s=0;s<4;s++)for(let i=0;i<=steps;i++)for(let j=0;j<=rows;j++){P.push(i*20,j===0||j===rows?-7:70+(i%2?60:0),s*80+j*15);C.push(.25+i%2*.05,.4,.36,1);}
const old=P.slice(),oldC=C.slice(),a=softenRidges(P,C,steps,rows);
assert.equal(a.positions.length,P.length);assert.equal(a.colors.length,C.length);
assert.deepEqual(P,old);assert.deepEqual(C,oldC);
for(let i=0;i<P.length;i+=3){assert.equal(a.positions[i],P[i]);assert.equal(a.positions[i+2],P[i+2]);const row=(i/3)%(rows+1);if(!row||row===rows)assert.equal(a.positions[i+1],P[i+1]);}
const j=2,i=3,k=(i*(rows+1)+j)*3;assert.ok(a.positions[k+1]<P[k+1]);assert.ok(a.positions[k+1]>70);
assert.deepEqual(a,softenRidges(P,C,steps,rows));console.log('PASS external ridgeline filter preserves all XZ, border elevation and vertex counts');
import {isExteriorRidgePeak,embedExteriorPeaks} from './nature-ridge.mjs';
assert.equal(isExteriorRidgePeak({asset:'peak',x:-127,y:850},3000),false);
assert.equal(isExteriorRidgePeak({asset:'peak',x:-325,y:850},3000),true);
assert.equal(isExteriorRidgePeak({asset:'crag',x:-325,y:850},3000),false);
const v=[-300,100,850,-350,90,850,-90,-7,850,0,6,900],colors=[.3,.4,.4,1,.3,.4,.4,1,.3,.4,.4,1,.3,.4,.4,1],peaks=[{asset:'peak',x:-325,y:850,r:160,height:230}];
const e=embedExteriorPeaks(v,colors,peaks,3000);
assert.equal(e.embedded,1);assert.ok(e.positions[1]>v[1]&&e.positions[4]>v[4]);assert.equal(e.positions[7],v[7]);assert.equal(e.positions[10],v[10]);assert.equal(e.positions[0],v[0]);console.log('PASS outer peak rises as continuous ridge without touching playable terrain or lair');
