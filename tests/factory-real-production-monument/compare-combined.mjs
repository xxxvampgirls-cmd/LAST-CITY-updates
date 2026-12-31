import fs from 'node:fs';import path from 'node:path';import {compareMonument} from './capture-packages.mjs';
const [a,b,out]=process.argv.slice(2);if(!a||!b||!out)throw Error('A B receipt files and output directory required');const A=JSON.parse(fs.readFileSync(a)),B=JSON.parse(fs.readFileSync(b));
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const routes=r=>Object.entries(r.sourceRows||{}).map(([k,v])=>[k.split('?')[0],v.sha256,v.override??false]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
const source=A.base===B.base&&A.tree===B.tree&&A.pass==='A'&&B.pass==='B'&&A.gates?.exactRoutes===true&&B.gates?.exactRoutes===true&&same(routes(A),routes(B))&&A.gates.noErrors&&B.gates.noErrors;
const ready=A.gates?.strictReady===true&&B.gates?.strictReady===true;const result=compareMonument(A.monument,B.monument,ready);
const r={status:source&&result.status==='TECHNICAL_PASS_ART_PENDING'?'TECHNICAL_PASS_ART_PENDING':'HOLD',source,result,limits:'Actual independent A/B boots with exact in-boot no-op, source/native geometry/contact/nav/context/counters, software strict ready90; no physical FPS/art claim.'};
fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(r,null,2));console.log(JSON.stringify(r));if(r.status==='HOLD')process.exitCode=1;
