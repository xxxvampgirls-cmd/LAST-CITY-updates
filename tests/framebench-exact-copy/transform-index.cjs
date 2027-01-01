const assert=require('node:assert/strict'),crypto=require('node:crypto');const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
module.exports=function(source){
 assert.equal(sha(source),'22706d3985f7ded72436b8d17f4a1e2716ec672a56639284ab16fa028b6ba8e7');
 let s=source.toString('utf8'),a=[["import('./classic-frame-bench.mjs?v=stalltrace2detail1').then(async ({installFrameBench})=>{","import('./classic-frame-bench.mjs?v=counterreset1').then(async ({installFrameBench,selectDrawWitness})=>{"],["   drawCalls:stat.drawCalls,triangles:Math.round((stat.activeIndices||0)/3),matchSeconds:Math.round(time),","   ...selectDrawWitness(stat),matchSeconds:Math.round(time),"]];
 for(const[x,y] of a){assert.equal(s.split(x).length,2);s=s.replace(x,y)}
 let rev=s;for(const[x,y]of a.slice().reverse()){assert.equal(rev.split(y).length,2);rev=rev.replace(y,x)}
 assert.equal(sha(Buffer.from(rev)),sha(source));const out=Buffer.from(s);assert.equal(sha(out),'e560279728d51ca23ac6107e2512dabb710db506618e06065fa3fbc490ff17bd');return out;
};
