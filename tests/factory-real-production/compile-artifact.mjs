import fs from 'node:fs';import {spawnSync} from 'node:child_process';import crypto from 'node:crypto';import {canonical,sourcePaths} from './terrain-prebake.mjs';
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const [capture,raw,outDir,receiptArg]=process.argv.slice(2);if(!capture||!raw||!outDir||!receiptArg)throw Error('usage: node compile-artifact.mjs capture.json canonical.rgba outdir native-receipt.json | --fixture');const fixture=receiptArg==='--fixture';
const m=JSON.parse(fs.readFileSync(capture,'utf8')),rgba=fs.readFileSync(raw),expected=sourcePaths();
if(m.version!==1||sha(canonical(m.paint))!==m.paintSHA||m.origin!=='canonical-native-worker'||m.W!==2048||m.H!==2048||sha(rgba)!==m.rgbaSHA||rgba.length!==m.W*m.H*4||typeof m.identityCanonical!=='string'||sha(m.identityCanonical)!==m.identitySHA||!Array.isArray(m.identityInputs.sources)||m.identityInputs.sources.length!==expected.length||!m.identityInputs.sources.every((r,i)=>r.path===expected[i]&&/^[0-9a-f]{64}$/.test(r.sha256)))throw Error('invalid canonical capture');
if(!fixture){const r=JSON.parse(fs.readFileSync(receiptArg,'utf8')),c=r.terrainPrebakeCapture;
 if(c?.identitySHA!==m.identitySHA||c?.rgbaSHA!==m.rgbaSHA||c?.bytes!==rgba.length||!r.startup?.world?.prebakeCaptureReady||r.startup.world.prebakeIdentity!==m.identitySHA)throw Error('native receipt does not attest capture');
 for(const p of m.identityInputs.sources){const row=r.sourceRows?.['/'+p.path];if(!row||row.sha256!==p.sha256||row.bytes!==p.bytes)throw Error('native source receipt mismatch '+p.path)}
}
for(let i=3;i<rgba.length;i+=4)if(rgba[i]!==255)throw Error('nonopaque legacy input');
fs.mkdirSync(outDir,{recursive:true});const png=outDir+'/sakura-ultra2048.png';
const py=spawnSync('python',['-c',"from PIL import Image\nimport sys\nraw=open(sys.argv[1],'rb').read()\nim=Image.frombytes('RGBA',(2048,2048),raw);im.save(sys.argv[2],format='PNG',compress_level=6)\nout=Image.open(sys.argv[2]);assert out.mode=='RGBA' and out.size==(2048,2048) and out.tobytes()==raw\nprint('exact PNG roundtrip')",raw,png],{encoding:'utf8'});
if(py.status!==0)throw Error(py.stderr||'PNG roundtrip failed');
const b=fs.readFileSync(png);const manifest={...m,fixtureOnly:fixture,pngSHA:sha(b),pngBytes:b.length};fs.writeFileSync(outDir+'/sakura-ultra2048.json',JSON.stringify(manifest));
console.log(JSON.stringify({identitySHA:m.identitySHA,rgbaSHA:m.rgbaSHA,pngSHA:manifest.pngSHA,pngBytes:b.length,rawBytes:rgba.length,compiler:'Pillow RGBA lossless exact verified'}));
