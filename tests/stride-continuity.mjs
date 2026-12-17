import assert from 'node:assert/strict';
import {footPath} from '../arena/classic-feet.mjs';
for(const run of [0,.25,.5,.75,1]){
 const duty=.55-.19*run;
 const stride=1.45+.99*run;
 const sample=p=>footPath((p+1)%1,stride,run,1);
 for(const p of [0,duty]){
  const [x,y]=sample(p);
  assert.ok(Math.abs(y)<1e-9);
  for(const dt of [-1e-5,1e-5]){
   const [dx,dy]=sample(p+dt);
   assert.ok(Math.abs((dx-x)/dt+stride)<.001);
   assert.ok(Math.abs((dy-y)/dt)<.001);
  }
 }
}
