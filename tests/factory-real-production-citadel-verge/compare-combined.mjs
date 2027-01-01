import fs from 'node:fs';import {compareCitadel,compareWorld} from './capture-packages.mjs';
const [pa,pb,out]=process.argv.slice(2);
const read=p=>{try{return JSON.parse(fs.readFileSync(p,'utf8'));}catch{return null;}};
const A=read(pa),B=read(pb);
const ready=z=>z?.gates?.actualGame===true&&z.gates.exactRoutes===true&&z.gates.strictReady===true&&z.gates.noErrors===true;
const shared=()=>{if(!A||!B||A.base!==B.base||A.tree!==B.tree)return false;const rows=z=>Object.entries(z.sourceRows||{}).map(([k,v])=>[k.split('?')[0],v.sha256,v.bytes]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));return JSON.stringify(rows(A))===JSON.stringify(rows(B))&&JSON.stringify(A.externalRows)===JSON.stringify(B.externalRows);};
const scope=shared(),citadel=compareCitadel(A?.citadel,B?.citadel,ready(A)&&ready(B)&&scope),world=compareWorld(A?.world,ready(A));
const r={status:citadel.status==='TECHNICAL_PASS_ART_PENDING'&&world.status==='TECHNICAL_PASS_ART_PENDING'?'TECHNICAL_PASS_ART_PENDING':'HOLD',sharedRoutes:scope,citadel,world,limits:'Existing real engine controlled camera, no mobile FPS, no art acceptance. Citadel near/far separate A/B boots; per-boot same-frame no-op. World independent same boot A/B/A2, citadel off. Missing/changed render context, shader keys or routes HOLD.'}; fs.writeFileSync(out,JSON.stringify(r,null,2));console.log(JSON.stringify(r));if(r.status==='HOLD')process.exitCode=1;
