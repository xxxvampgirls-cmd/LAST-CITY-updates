import {planMeadow,meadowClear} from './nature-meadow.mjs';
// Reuse the native grass and small flower batch only; no new collision, hidden
// cover, material, or shadow caster. Mid- & far-view original low LODs retained.
const randGen=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
export function planMeadowDecor(w,v){
 const patches=planMeadow(w,v),out=[],S=w.size;
 for(let i=0;i<patches.length;i+=2){
  const p=patches[i],rand=randGen(p.phase^0x3509ca);
  const count=2+(rand()<.42?1:0),angle=rand()*Math.PI*2;
  for(let j=0;j<count;j++){
   const a=angle+j*2.39,radius=4.5+rand()*5.5;
   const x=p.x+Math.cos(a)*radius,y=p.y+Math.sin(a)*radius*.69;
   const q={asset:j===2&&i%6===0?'flower':'grass',x,y,r:9+rand()*4,height:8.4+rand()*3.2,angle:a,seed:x*.4+y*.25,decorative:true};
   const mirror={...q,x:S-x,y:S-y,angle:a+Math.PI,seed:(S-x)*.4+(S-y)*.25};
   if(meadowClear(w,v,q)&&meadowClear(w,v,mirror))out.push(q,mirror);
  }
 }
 return out;
}
