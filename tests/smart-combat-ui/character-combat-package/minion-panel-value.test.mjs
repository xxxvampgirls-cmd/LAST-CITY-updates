import test from 'node:test';
import assert from 'node:assert/strict';
import {ALBEDO_BASE64,EYE_BASE64} from '../../../arena/minion-surface-data.mjs';
import * as M from '../../../arena/minion-texture.mjs';
const src=()=>Uint8Array.from(Buffer.from(ALBEDO_BASE64,'base64'));
const eye=()=>Uint8Array.from(Buffer.from(EYE_BASE64,'base64'));
const l=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
test('upper painted panels lift team value while all seams, steel, badge, lower panels, eyes and alpha stay authored',()=>{
 assert.equal(typeof M.applyMinionPanelValue,'function');
 const a=src(),b=a.slice(),e=eye(),copy=e.slice();
 const r=M.applyMinionPanelValue(b,e);assert.equal(r.ok,true);
 const changed=[0,0],delta=[[],[]];
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const i=(y*256+x)*4,t=y>=128?1:0,rr=a[i],gg=a[i+1],bb=a[i+2];
  const isPaint=t?rr>gg*1.5&&gg>=bb:bb>rr*1.18&&bb>gg*1.025;
  assert.equal(a[i+3],b[i+3]);
  if(a[i]===b[i]&&a[i+1]===b[i+1]&&a[i+2]===b[i+2])continue;
  assert.ok(y%128<64&&(x<64||x>=128),'only upper paint islands');
  assert.ok(isPaint&&l(a,i)>55&&!e[i]&&!e[i+1]&&!e[i+2],'preserve scratches, metal, badge and eyes');
  assert.ok(t?b[i]>b[i+1]*1.3:b[i+2]>b[i+1]&&b[i+1]>b[i],'preserve team hue');
  assert.ok(Math.max(b[i],b[i+1],b[i+2])<=248,'no white blowout');
  assert.ok(l(b,i)>l(a,i),'only increase paint value');
  changed[t]++;delta[t].push(l(b,i)-l(a,i));
 }
 assert.deepEqual(changed,r.changedByTeam);
 assert.ok(changed.every(n=>n>8500&&n<12288));
 assert.ok(delta[0].reduce((s,n)=>s+n,0)/changed[0]>20);
 assert.ok(delta[1].reduce((s,n)=>s+n,0)/changed[1]>7);
 assert.deepEqual(e,copy);
});
test('corrupt or already altered source is rejected with no mutation',()=>{
 assert.equal(typeof M.applyMinionPanelValue,'function');
 const a=src(),e=eye();a[0]^=1;const before=a.slice();
 assert.equal(M.applyMinionPanelValue(a,e).ok,false);assert.deepEqual(a,before);
 const valid=src();assert.equal(M.applyMinionPanelValue(valid,e).ok,true);
 const next=valid.slice();assert.equal(M.applyMinionPanelValue(valid,e).ok,false);assert.deepEqual(valid,next);
});
