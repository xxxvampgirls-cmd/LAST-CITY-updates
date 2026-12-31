import fs from 'node:fs';import {pathToFileURL} from 'node:url';
import {compareHouse3Passes} from './capture-house3.mjs';import {compareOrePasses} from './capture-ore-camp.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const HOUSE3='/assets/world/Buildings/House3.glb';
const ORE={
 '/classic-living-camps.mjs':'2bd31e38ae0216586d07f7fc0da8e3e09dc5d3b1524e6bc7948a6f8fff1977af',
 '/classic-world.mjs':'cc3de56fe15a7ee7dd60a068441992c7d1045575ee33663709f567cd40fc9a57',
 '/ore-camp-apron.mjs':'5d0ae01037b56f1299bd88dd433f00c8ce12aff1180c9d96f19e1da12d5826a4'
};
const sourceMap=rows=>{
 const M=new Map(),duplicates=[];
 for(const [raw,v] of Object.entries(rows||{})){
  const page=raw.split('?')[0];if(page===HOUSE3)continue;
  // A and B intentionally have different index query flags, not different index bytes.
  const k=page==='/index.html'?page:raw,row={sha256:v.sha256,blob:v.blob??null,bytes:v.bytes,override:!!v.override};
  if(M.has(k)&&!same(M.get(k),row))duplicates.push(k);M.set(k,row);
 }return {M,duplicates};
};
export function auditSharedBoots(a,b){
 if(!a||!b)return {ok:false,gates:{bothBoots:false},reason:'missing native boot receipt'};
 const x=sourceMap(a.sourceRows),y=sourceMap(b.sourceRows);
 const differences=[...new Set([...x.M.keys(),...y.M.keys()])].filter(k=>!same(x.M.get(k),y.M.get(k)));
 const exactOreRows=Object.entries(ORE).every(([k,sha])=>[a,b].every(r=>Object.entries(r.sourceRows||{}).some(([name,v])=>name.split('?')[0]===k&&v.override&&v.sha256===sha&&v.served>0)));
 const flags=[a,b].every((r,i)=>{try{const p=new URL(r.url).searchParams,v=i?'1':'0';return p.get('oreCampWeathered')===v&&p.get('oreCampApron')===v&&p.get('oreCampWeatheredQA')==='1'&&p.get('worldAudit')==='1'&&p.get('terrainPrebake')==='0'&&p.get('terrainPrebakeCapture')==='0';}catch{return false}});
 const gates={sameBase:a.base==='99845dc9666a31d954f2be2e3f982bb8c36d181b'&&a.base===b.base&&a.tree===b.tree&&a.pass==='A'&&b.pass==='B',actualGame:a.gates?.actualGame===true&&b.gates?.actualGame===true,exactHouseRoute:a.gates?.exactHouseRoute===true&&b.gates?.exactHouseRoute===true,exactOreRoutes:a.gates?.exactOreRoutes===true&&b.gates?.exactOreRoutes===true&&exactOreRows,routeResourceParity:x.M.size>0&&y.M.size>0&&differences.length===0&&x.duplicates.length===0&&y.duplicates.length===0,externalParity:Object.keys(a.externalRows||{}).length>0&&same(Object.entries(a.externalRows||{}).sort(),Object.entries(b.externalRows||{}).sort()),flags,noErrors:a.gates?.noErrors===true&&b.gates?.noErrors===true,strictReady:a.gates?.strictReady===true&&b.gates?.strictReady===true};
 return {ok:Object.values(gates).every(Boolean),gates,differences,duplicates:[...x.duplicates,...y.duplicates],sourceKeys:[x.M.size,y.M.size],limits:'Exact shared source & external route resources, excluding the intentional House3 asset route. Late source drift is a HOLD, not assumed parity.'};
}
export function compareCombined(a,b){
 const shared=auditSharedBoots(a,b),run=(key,compare)=>{
  try{
   if(!a?.[key]||!b?.[key])return {status:'HOLD',reason:'missing independent capture',captureErrors:{A:a?.captureErrors?.[key]||null,B:b?.captureErrors?.[key]||null}};
   return compare(a[key],b[key]);
  }catch(e){return {status:'HOLD',reason:String(e.message||e)}}
 };
 const house3=run('house3',compareHouse3Passes),ore=run('ore',compareOrePasses);
 const finalize=q=>({...q,independentNativeStatus:q.status,status:shared.ok?q.status:'HOLD',sharedContext:shared.ok,causalScope:'combined A/B package; not an isolated visual attribution where both candidates alter visible context'});
 const h=finalize(house3),o=finalize(ore);
 return {status:shared.ok&&h.status!=='HOLD'&&o.status!=='HOLD'?'COMBINED_NATIVE_PENDING_ART':'HOLD',shared,house3:h,ore:o,limits:'Two actual test boots. Each source package retains its own nav, pose, frozen no-op, geometry/resource and camera/counter gates. Source/cross-package resource drift or missing native captures is HOLD. Art and physical phone FPS remain pending.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const read=p=>{try{return JSON.parse(fs.readFileSync(p))}catch{return null}};
 const out=compareCombined(read(process.argv[2]),read(process.argv[3]));
 const output=process.argv[4];if(output)fs.writeFileSync(output,JSON.stringify(out,null,2));console.log(JSON.stringify(out,null,2));if(out.status==='HOLD')process.exitCode=1;
}
