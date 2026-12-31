import {readFileSync,writeFileSync} from 'node:fs';
import {observedStaticPhoneOwners} from './phone-observed-owners.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const complete=o=>o?.supported===true&&o.before===o.after&&o.rows?.length===o.after&&['overflow','reportOverflow','orphans','pending','errors','observerMismatch','incompleteFrames'].every(k=>o[k]===0);
const fp=(mesh,material,camera,key,defines)=>[mesh,material,camera,key,defines].join('|');
const keyOf=r=>fp(r.owner?.mesh,r.owner?.material,r.cameraDefine,r.effectKeyHash,r.definesHash);
const direct=o=>(o?.rows??[]).filter(r=>r.ownership==='direct-stack'&&r.owner?.mesh&&r.owner?.material);
export function compareWarm(a,b){
 const A=a?.capture,B=b?.capture,ao=A?.trace?.shaderOwners,bo=B?.trace?.shaderOwners;
 if(a?.pass!=='A'||b?.pass!=='B'||!A||!B)return{status:'HOLD',reason:'two actual native passes required'};
 const rows=direct(ao),after=direct(bo);
 const staticRows=rows.filter(r=>observedStaticPhoneOwners.some(x=>x.mesh===r.owner?.mesh&&x.material===r.owner?.material&&x.cameraDefine===r.cameraDefine));
 const warmRows=[...(B.warm?.rows||[]),...(B.warm?.nativeQA?.rows||[])].filter(r=>r.status==='ready-exact');
 const pinned=new Set(warmRows.map(r=>fp(r.mesh,r.material,r.cameraDefine,r.actualKeyHash,r.actualDefinesHash)));
 const credited=staticRows.filter(r=>pinned.has(keyOf(r))&&!after.some(x=>keyOf(x)===keyOf(r)));
 const comparable=A.frames?.length===6&&B.frames?.length===6&&A.frames.every((x,i)=>{const y=B.frames[i];return x.native&&y.native&&x.checkpoint.site===y.checkpoint.site&&x.time===y.time&&x.phase===y.phase&&same(x.actor,y.actor)&&same(x.camera,y.camera)&&same(x.light,y.light)&&same(x.resolution,y.resolution)&&x.draws===y.draws&&x.indices===y.indices;});
 const gates={traceComplete:complete(ao)&&complete(bo),baselineObserved:staticRows.length>0,pinnedObservedRemoved:credited.length>0,contextCounters:comparable,onlyTargeted:B.warm?.rows?.length===16&&warmRows.every(r=>observedStaticPhoneOwners.some(x=>x.mesh===r.mesh&&x.material===r.material&&x.cameraDefine===r.cameraDefine)),ordinaryRetentionUnchanged:B.warm?.ordinaryEvictionsDelta===0&&B.warm?.nativeQA?.ordinaryEvictionsDelta===0,noErrors:!a.errors?.length&&!b.errors?.length};
 return {status:Object.values(gates).every(Boolean)?'SCOPED_NATIVE_CALIBRATION_PASS_DEVICE_PENDING':'HOLD',gates,baselineCompiles:ao?.after??null,candidateCompiles:bo?.after??null,baselineStatic:staticRows.length,credited:credited.map(r=>({owner:r.owner.mesh,material:r.owner.material,camera:r.cameraDefine,key:r.effectKeyHash,defines:r.definesHash,compileWallMs:r.compileWallMs})),pinned:warmRows.length,limits:'Software native calibration only, device-specific actual phone hashes not inferred; no FPS or pixel acceptance from this comparison. Strict readiness separately retained.'};
}
if(process.argv[2]){
 const [a,b,out]=process.argv.slice(2),r=compareWarm(JSON.parse(readFileSync(a,'utf8')),JSON.parse(readFileSync(b,'utf8')));writeFileSync(out,JSON.stringify(r,null,2));console.log(JSON.stringify(r));if(r.status==='HOLD')process.exitCode=1;
}
