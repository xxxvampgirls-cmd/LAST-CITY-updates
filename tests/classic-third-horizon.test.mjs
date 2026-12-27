import test from 'node:test';
import assert from 'node:assert/strict';
const api=await import('../arena/classic-third-horizon.mjs').catch(e=>{if(e.code==='ERR_MODULE_NOT_FOUND')return null;throw e});
test('full azimuth backdrop is seamless, deterministic and bounded in texture cost',()=>{
 assert.ok(api,'horizon module missing');
 const {width,height,data}=api.panoramaPixels();
 assert.equal(width,1024);assert.equal(height,512);assert.equal(data.byteLength,2*1024*1024);
 for(let l=0;l<3;l++){assert.ok(Math.abs(api.ridgeAt(0,l)-api.ridgeAt(1,l))<1e-12);for(let i=0;i<100;i++){const r=api.ridgeAt(i/100,l);assert.ok(r>.50&&r<.64);}}
 for(let y=0;y<height;y+=9){const a=(y*width)*4,b=(y*width+width-1)*4;for(let c=0;c<3;c++)assert.ok(Math.abs(data[a+c]-data[b+c])<12,'seam too visible');assert.equal(data[a+3],255)}
 assert.notDeepEqual(api.panoramaPixel(.15,.70),api.panoramaPixel(.15,.51));
});
test('camera panning rotates backdrop and lowering camera reveals horizon without target blur',()=>{
 const a=api.horizonView({forward:{x:1,y:0,z:0},fov:Math.PI/3},832,384);
 const b=api.horizonView({forward:{x:0,y:1,z:0},fov:Math.PI/3},832,384);
 assert.ok(Math.abs(b.uOffset-a.uOffset-.25)<1e-9);
 assert.ok(a.uScale>.2&&a.uScale<.35);assert.equal(a.vScale,1/3);
 const c=api.horizonView({forward:{x:Math.cos(.2),y:0,z:-Math.sin(.2)},fov:Math.PI/3},832,384);
 assert.ok(c.vOffset<a.vOffset);assert.ok(c.vOffset>=0&&c.vOffset+c.vScale<=1);
});
test('night atmosphere tint is darker than day; normal camera and other maps disable layer',()=>{
 const day=api.horizonTint({audioNight:0,sunColor:[1,.924,.792]});
 const night=api.horizonTint({audioNight:1,sunColor:[.57,.76,1]});
 assert.ok(night.every((x,i)=>x<day[i]));
 assert.equal(api.horizonEnabled(0,null),false);assert.equal(api.horizonEnabled(3,{forward:{}}),false);assert.equal(api.horizonEnabled(0,{forward:{}}),true);
});
test('atmospheric transition around mountain ridges is soft, not a hard color band',()=>{
 let max=0;
 for(let i=0;i<32;i++)for(let j=220;j<350;j++){
  const a=api.panoramaPixel(i/32,j/511),b=api.panoramaPixel(i/32,(j+1)/511);
  max=Math.max(max,...a.slice(0,3).map((c,k)=>Math.abs(c-b[k])));
 }
 assert.ok(max<=8,'maximum adjacent vertical channel contrast: '+max);
});
