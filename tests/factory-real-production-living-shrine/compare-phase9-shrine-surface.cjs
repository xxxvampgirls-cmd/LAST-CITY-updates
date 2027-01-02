// Compare two exact arm receipts produced by run-phase9-shrine-surface.cjs.
// No images are generated or modified here. Any context/budget mismatch is HOLD.
const fs=require('node:fs'),assert=require('node:assert/strict');
const [aPath,bPath]=process.argv.slice(2);if(!aPath||!bPath)throw Error('Usage: node compare-phase9-shrine-surface.cjs BASELINE/receipt.json CANDIDATE/receipt.json');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8')),a=read(aPath),b=read(bPath);
const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y),all=q=>!!q&&Object.values(q).every(v=>v===true);
if(a.arm!=='baseline'||b.arm!=='candidate'||a.expectedArm!=='dcf2e39d13e5f6f13f022d7b3ce58e9958fbe0a5'||b.expectedArm!=='8333f989d1d065fa86c26c79b78e1844e01f45af')throw Error('exact baseline and candidate arm required');
const A=a.shrine||{},B=b.shrine||{};
const receipt=c=>({id:c.after.authority.last.id,incoming:c.after.authority.last.incoming,absorbed:c.after.authority.last.absorbed,residual:c.after.authority.last.residual,remaining:c.after.authority.remaining,broke:c.after.authority.last.broke,early:c.early,afterHp:c.after.hp,duplicate:c.duplicate});
const frames=q=>[...(q.settleFrames||[]),...(q.dayClose?[q.dayClose]:[]),...(q.nightClose?[q.nightClose]:[])];
const X=frames(A),Y=frames(B),near=(x,y,t=.0001)=>Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&x.every((v,i)=>Number.isFinite(v)&&Number.isFinite(y[i])&&Math.abs(v-y[i])<=t);
const rows=q=>q.surface?.rows?.map(r=>[r.id,r.kind,r.status,r.xzSHA,r.indexSHA]).sort((a,b)=>a[0].localeCompare(b[0]));
const pairs=X.map(x=>{const y=Y.find(f=>f.name===x.name);if(!y)return {name:x.name,matched:false};
 const sameContext=x.native&&y.native&&Math.abs(x.time-y.time)<1e-6&&x.phase===y.phase&&same(x.resolution,y.resolution)&&x.camera.mode===y.camera.mode&&near(x.camera.position,y.camera.position,.01)&&near(x.camera.view,y.camera.view,.001)&&near(x.camera.projection,y.camera.projection,.001)&&same(x.light,y.light);
 const surface=y.surface,baseline=x.surface,rowsEqual=same(rows(x),rows(y))&&x.surface?.moving===y.surface?.moving;
 const budget=Number.isFinite(x.draws)&&Number.isFinite(y.draws)&&y.draws<=x.draws&&Number.isFinite(x.indices)&&Number.isFinite(y.indices)&&y.indices<=x.indices&&x.shrine.visual.triangles===y.shrine.visual.triangles&&x.shrine.visual.batches===y.shrine.visual.batches&&['materials','textures','lights'].every(k=>x.shrine.resources[k]===y.shrine.resources[k]);
 return {name:x.name,matched:true,sameContext,rowsEqual,budget,distinctRawSHA:x.sha256!==y.sha256,baseline:{count:baseline.count,penetrating:baseline.penetrating,floating:baseline.floating,maxAbs:baseline.maxAbs,draws:x.draws,indices:x.indices},candidate:{count:surface.count,penetrating:surface.penetrating,floating:surface.floating,maxAbs:surface.maxAbs,draws:y.draws,indices:y.indices}};
});
const prep=q=>({passiveFirstVisible:q.prepObservation?.firstVisible??null,passivePreparing:q.prepObservation?.preparing??null,passiveReady:q.prepObservation?.ready??null,visibleToReadyMs:Number.isFinite(q.prepObservation?.ready)&&Number.isFinite(q.prepObservation?.firstVisible)?q.prepObservation.ready-q.prepObservation.firstVisible:null,warm:q.prepVisual?.rubbleSupportWarm??null,stockImpactCPUms:q.casts?.map(c=>c.impactCPUms)??[]});
const keys=['nav','footprints','towers','bases','camps','bosses','bridges','rocks','score','lineClear'];
const gate={
 arms:all(a.gates)&&all(b.gates)&&all(A.gates)&&all(B.gates),
 sameFixture:a.fixtureHead===b.fixtureHead,
 exactTerrain:typeof A.terrainNativeSHA==='string'&&A.terrainNativeSHA===B.terrainNativeSHA&&A.sourcePartCount===293&&B.sourcePartCount===293,
 authority:A.casts?.length===2&&B.casts?.length===2&&same(A.casts.map(receipt),B.casts.map(receipt)),
 strategy:keys.every(k=>same(A.before?.[k],B.before?.[k])&&same(A.after?.[k],B.after?.[k])&&same(A.postStock?.[k],B.postStock?.[k])),
 selected:!!A.selected?.id&&same(A.selected,B.selected),
 pairs:X.length===9&&Y.length===9&&pairs.every(q=>q.matched&&q.sameContext&&q.rowsEqual&&q.budget),
 baselineDefect:pairs.some(q=>q.baseline?.penetrating>0||q.baseline?.floating>0),
 exactCandidate:pairs.every(q=>q.candidate&&q.candidate.penetrating===0&&q.candidate.floating===0&&q.candidate.maxAbs<=.02)
};
const report={status:all(gate)?'NATIVE_AB_TECH_PASS_ART_DEVICE_HOLD':'HOLD',scope:'Native actual source A/B rendered shrine; measured software CPU prep/impact only, no physical phone FPS or artistic approval',gate,baselinePrep:prep(A),candidatePrep:prep(B),pairs};
console.log(JSON.stringify(report,null,2));if(!all(gate))process.exitCode=1;
