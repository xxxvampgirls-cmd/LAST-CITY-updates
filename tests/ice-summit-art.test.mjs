import test from 'node:test';import assert from 'node:assert/strict';
import * as art from '../arena/ice-summit-art.mjs';
test('cloud sea is deterministic, seamless and has visible billow contrast',()=>{
 let l=255,h=0;for(let y=0;y<40;y++)for(let x=0;x<40;x++){const p=art.cloudPixel(x/40,y/40);assert.equal(p.length,3);assert.ok(p.every(v=>Number.isFinite(v)&&v>=0&&v<=255));l=Math.min(l,p[0]);h=Math.max(h,p[0]);}
 assert.ok(h-l>40);for(let v of [0,.11,.57,.99,1])assert.deepEqual(art.cloudPixel(0,v),art.cloudPixel(1,v));
});
test('continuous summit perimeter exactly joins the real terrain and descends below clouds',()=>{
 const S=3000,land=(x,z)=>80+x/100+Math.sin(z/400)*3,p=art.summitCliffs(S,land);
 assert.equal(p.ringSize%4,0);assert.ok(p.positions.length/3<2500);assert.equal(p.uvs.length,p.positions.length/3*2);assert.equal(p.colors.length,p.positions.length/3*4);
 for(let i=0;i<p.ringSize;i++){const [x,y,z]=p.positions.slice(i*3,i*3+3);assert.ok(x===0||x===S||z===0||z===S);assert.equal(y,land(x,z));}
 assert.ok(Math.min(...p.positions.filter((_,i)=>i%3===1))<-280);
 assert.equal(p.indices.length/3,p.ringSize*(p.rows-1)*2);
 assert.ok(p.indices.every(i=>i>=0&&i<p.positions.length/3));
});

test('winter shadow frustum follows both solar direction and raised camera target', async()=>{
 const {readFileSync}=await import('node:fs');const source=readFileSync(new URL('../arena/babylon-engine.mjs',import.meta.url),'utf8');
 const winter=source.match(/if\(ice&&sky\)\{const d=sky\.sunDirection;sun\.position\.set\(([^;]+)\);\}/)?.[1];assert.ok(winter);
 const place=new Function('v','camY','d','return ['+winter+']');
 for(const direction of [[.45,-.9,.35],[.92,-.32,.22],[-.93,-.34,.21],[-.48,-.74,-.4]]){
  const v={cam:{x:418,y:2096}},h=73,p=place(v,h,direction);
  assert.deepEqual(p,[v.cam.x-direction[0]*1000,h-direction[1]*1000,v.cam.y-direction[2]*1000]);
 }
 assert.match(source,/new B\.StandardMaterial\('winter-aligned-terrain',scene\)/);
 assert.match(source,/m\.diffuseTexture=tx;m\.diffuseColor=/);
 assert.match(source,/m\.bumpTexture=data\('normal'\)/);assert.match(source,/m\.ambientTexture=ambient/);
});
