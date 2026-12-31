// Exact narrowed source guard; no game simulation, no repeated FAST match.
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path'),crypto=require('node:crypto');
const prev=path.resolve(process.argv[2]||path.join(__dirname,'../index-minion-los.candidate.html'));
const scoped=path.resolve(process.argv[3]||path.join(__dirname,'index-minion-los-sakura.candidate.html'));
const a=fs.readFileSync(prev,'utf8'),b=fs.readFileSync(scoped,'utf8'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
assert.equal(sha(a),'aac6a52ff6423569ef3ea9146ec51e9906d20d812c8ad5058d9a83c6a39ba57a');
assert.equal(sha(b),'14aecf5680a03403da7a272507cb4522f78f3fc62956f521450d756f6f6c3e4c');
const old='if(duelSession||!Number.isFinite(a.x)',next='if(idx!==0||duelSession||!Number.isFinite(a.x)';
assert.equal(a.split(old).length,2);assert.equal(b,a.replace(old,next),'sole narrowed source change');
const start=b.indexOf('function minionLineClear(a,b){'),end=b.indexOf('\nfunction targetLegal',start);assert.ok(start>0&&end>start);
const helper=b.slice(start,end);const sentinel=Symbol('exact original LOS result');let calls=0;
const make=(idx,duelSession)=>new Function('idx','duelSession','lineClear','rocks','segmentDist',helper+'\nreturn minionLineClear;')(idx,duelSession,(a,b)=>{calls++;return sentinel},new Proxy([],{get(){throw Error('non-Sakura broadphase read')}}),()=>{throw Error('non-Sakura exact geometry read')});
const point=new Proxy({},{get(){throw Error('non-Sakura coordinate read')}});
for(const idx of [1,2,3,4])assert.equal(make(idx,null)(point,point),sentinel);
assert.equal(make(0,{})(point,point),sentinel);assert.equal(calls,5);
console.log('PASS sole source guard, exact prior Sakura helper, non-Sakura maps1-4 and duel direct original LOS fallback');
