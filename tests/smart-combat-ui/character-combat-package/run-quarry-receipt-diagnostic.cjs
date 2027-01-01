// Inspect existing actual native receipt without repeating any game run.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process'),zlib=require('node:zlib');
const repo=path.resolve(process.env.QA_REPO_ROOT||path.join(__dirname,'../../..')),base='9c074d76377ff40b30c8735d66f5049782c31f2b',input=path.resolve('qa-quarry-native'),out=path.resolve(process.env.QA_ECONOMY_OUT||'qa-sync-evidence');
const git=(...a)=>execFileSync('git',a,{cwd:repo}).toString().trim(),hash=b=>crypto.createHash('sha256').update(b).digest('hex'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
assert.equal(git('diff','--name-only',base,'--','arena'),'');
if(process.argv.includes('--verify-routes')){console.log('Exact quarry art runtime, receipt-only diagnostic');process.exit(0)}
const r=JSON.parse(fs.readFileSync(path.join(input,'receipt.json'),'utf8'));assert.equal(r.integratedHead,base);assert.equal(r.quarry.captures.length,18);
for(const f of r.quarry.captures){const b=fs.readFileSync(path.join(input,f.name));assert.equal(hash(b),f.sha256)}
function rgb(file){
 const p=fs.readFileSync(file);assert.equal(p.readUInt32BE(0),0x89504e47);const w=p.readUInt32BE(16),h=p.readUInt32BE(20),depth=p[24],ct=p[25],interlace=p[28];assert.equal(depth,8);assert.equal(interlace,0);const ch=ct===6?4:ct===2?3:0;assert.ok(ch);
 let i=8,parts=[];while(i<p.length){const n=p.readUInt32BE(i),k=p.toString('ascii',i+4,i+8);if(k==='IDAT')parts.push(p.subarray(i+8,i+8+n));i+=12+n}const b=zlib.inflateSync(Buffer.concat(parts)),stride=w*ch,o=Buffer.alloc(h*stride);let at=0;
 const paeth=(a,b,c)=>{const pp=a+b-c,aa=Math.abs(pp-a),bb=Math.abs(pp-b),cc=Math.abs(pp-c);return aa<=bb&&aa<=cc?a:bb<=cc?b:c};
 for(let y=0;y<h;y++){const f=b[at++];assert.ok(f<=4);for(let x=0;x<stride;x++){const j=y*stride+x,a=x>=ch?o[j-ch]:0,c=y?o[j-stride]:0,d=x>=ch&&y?o[j-stride-ch]:0;let v=b[at++];if(f===1)v+=a;else if(f===2)v+=c;else if(f===3)v+=(a+c)>>1;else if(f===4)v+=paeth(a,c,d);o[j]=v&255}}
 return {w,h,ch,pixels:o};
}
function diff(a,b){const x=rgb(path.join(input,a.name)),y=rgb(path.join(input,b.name));assert.deepEqual([x.w,x.h,x.ch],[y.w,y.h,y.ch]);let changed=0,abs=0,max=0;for(let i=0;i<x.pixels.length;i+=x.ch){let c=false;for(let k=0;k<3;k++){const e=Math.abs(x.pixels[i+k]-y.pixels[i+k]);abs+=e;max=Math.max(max,e);if(e)c=true}if(c)changed++}return {pixels:x.w*x.h,changed,meanRGB:abs/(x.w*x.h*3),max}}
const keys=['time','phase','backend','quality','dpr','zoom','poseMeshCount','poseSemanticSha256','shaderCount','shaderVariants','shaderKeysSha256','actor','camera','light','resolution','viewport'];
const summarize=(a,b)=>keys.filter(k=>!same(a[k],b[k])).map(k=>({key:k,A:typeof a[k]==='object'?hash(Buffer.from(JSON.stringify(a[k]))):a[k],B:typeof b[k]==='object'?hash(Buffer.from(JSON.stringify(b[k]))):b[k]}));
const groups=r.quarry.groups.map(g=>{const [a,b,c]=g.frames;return {site:g.site,phase:g.phase,third:g.third,AB:summarize(a,b),AA2:summarize(a,c),diffAB:diff(a,b),diffAA2:diff(a,c),draws:[a.draws,b.draws,c.draws],indices:[a.indices,b.indices,c.indices],geometry:g.gates.geometry,authority:g.gates.authority,sourceRows:a.source.rows.map((x,i)=>({mesh:x.mesh,base:x.indices,candidate:b.source.rows[i].indices,restore:c.source.rows[i].indices,material:x.material,id:x.id}))}});
const report={scope:'Read exact original native artifact only; no rerun, no art/technical acceptance.',source:base,artifact:18429507580,groups};fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'receipt-diagnostic.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));
