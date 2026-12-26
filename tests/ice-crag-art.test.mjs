import test from 'node:test';import assert from 'node:assert/strict';import * as M from '../arena/ice-crag-art.mjs';
test('four erosion silhouettes preserve original normalization and snow overlay follows matching rock triangles',()=>{
 const plans=[0,1,2,3].map(M.iceCragArt);
 assert.equal(new Set(plans.map(p=>JSON.stringify(p.rock.positions))).size,4);
 for(const {rock,snow} of plans){
   assert.ok(rock.indices.length/3<400&&snow.indices.length>0);
   assert.equal(rock.positions.length,snow.positions.length);
   for(let i=0;i<rock.positions.length;i+=3){
     assert.ok(Math.hypot(rock.positions[i],rock.positions[i+1])<=.96);
     assert.ok(rock.positions[i+2]>=-.50&&rock.positions[i+2]<=.62);
     assert.ok(Math.hypot(...snow.positions.slice(i,i+3).map((v,k)=>v-rock.positions[i+k]))<.026);
   }
   const tris=new Set(Array.from({length:rock.indices.length/3},(_,i)=>rock.indices.slice(i*3,i*3+3).join(',')));
   for(let i=0;i<snow.indices.length;i+=3)assert.ok(tris.has(snow.indices.slice(i,i+3).join(',')));
 }
});
test('visual variation remains paired between opposite camps',()=>{
 const w={size:3000};for(const [x,y] of [[100,200],[1320,730],[2990,2000]])assert.equal(M.iceCragVariant(w,{x,y}),M.iceCragVariant(w,{x:3000-x,y:3000-y}));
});
