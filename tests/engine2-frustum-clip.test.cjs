const test=require('node:test'),assert=require('node:assert/strict'),outside=require('./engine2-frustum-clip.cjs');
const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],b={cx:0,cy:0,cz:0,ex:.1,ey:.1,ez:.1};
const planes=[[1,0,0,1],[-1,0,0,1],[0,1,0,1],[0,-1,0,1],[0,0,1,1],[0,0,-1,1]];
test('rejects wholly outside strict camera volume but retains crossing and guard',()=>{let m=I.slice();m[12]=1.5;assert.equal(outside(planes,b,m,0),true);m[12]=1.05;assert.equal(outside(planes,b,m,0),false);m[12]=1.3;assert.equal(outside(planes,b,m,.25),false);m[12]=0;m[14]=-1.3;assert.equal(outside(planes,b,m,0),true)});
