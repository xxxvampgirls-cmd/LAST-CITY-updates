import test from 'node:test';
import assert from 'node:assert/strict';
import {fortressPlan as baseline} from '../arena/classic-fortress.mjs';
import {fortressPlan as textured} from './engine2-fortress-uv.mjs';
for(const team of [0,1])test('fortress '+team+' keeps original indexed geometry, colors, anchors and collapse sections',()=>{
 const a=baseline(team),b=textured(team);assert.equal(a.name,b.name);assert.equal(a.crest,b.crest);assert.deepEqual(a.banner,b.banner);assert.equal(a.forms.length,5);assert.equal(b.forms.length,5);
 let roof=0,neutral=0,window=0;
 for(let i=0;i<5;i++){
  const p=a.forms[i],q=b.forms[i];for(const k of ['positions','colors','indices','anchor'])assert.deepEqual(p[k],q[k]);
  assert.equal(q.uvs.length,q.positions.length/3*2);
  for(let j=0;j<q.uvs.length;j+=2){let u=q.uvs[j],v=q.uvs[j+1];assert.ok(Number.isFinite(u)&&Number.isFinite(v)&&u>=0&&u<=1&&v>=0&&v<=1);if(u<.5&&v>.5)roof++;if(u===.994&&v===.006)neutral++;if(u===.94&&v===.017)window++;}
 }
 assert.ok(roof>3000);assert.ok(neutral>300);assert.equal(window,team===0?1420:1700);
});
