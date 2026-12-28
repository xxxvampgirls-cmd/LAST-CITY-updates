const test=require('node:test'),assert=require('node:assert/strict'),outside=require('./engine2-shadow-clip.cjs');
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],bounds={cx:0,cy:0,cz:0,ex:.1,ey:.1,ez:.1};
function translate(x,y,z){const m=I.slice();m[12]=x;m[13]=y;m[14]=z;return m}
test('outside clip entirely rejected, near edge margin kept',()=>{assert.equal(outside(I,bounds,translate(1.5,0,0),0),true);assert.equal(outside(I,bounds,translate(1.05,0,0),0),false);assert.equal(outside(I,bounds,translate(1.2,0,0),.2),false);assert.equal(outside(I,bounds,translate(0,-1.5,0),0),true)});
test('z depth intentionally not rejected; rotated/scaled bounds conservative',()=>{assert.equal(outside(I,bounds,translate(0,0,999),0),false);const m=[0,1,0,0,-3,0,0,0,0,0,1,0,1.15,0,0,1];assert.equal(outside(I,bounds,m,0),false);m[12]=1.5;assert.equal(outside(I,bounds,m,0),true)});
test('perspective/non-finite projection fail open',()=>{const p=I.slice();p[3]=.01;assert.equal(outside(p,bounds,translate(9,0,0),0),false);const n=I.slice();n[0]=NaN;assert.equal(outside(n,bounds,translate(9,0,0),0),false)});
