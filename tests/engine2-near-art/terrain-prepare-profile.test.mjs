import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createRequire} from 'node:module';import {createHash} from 'node:crypto';import {prepareNatureGround as oldPrepare} from './nature-ground-loader-world.mjs';import {prepareNatureGround as profilePrepare} from './nature-ground-loader-profiled.mjs';import {bakeGroundPixels} from './nature-ground-kernel-world.mjs';
const require=createRequire(import.meta.url),{createCanvas,loadImage,ImageData}=require('@napi-rs/canvas');
const hash=b=>createHash('sha256').update(b).digest('hex');
test('loader profile default path keeps actual texels exactly with same real atlas and deterministic kernel; CPU canvas mock is not a native backend test',async()=>{
 const prev={Worker:globalThis.Worker,ImageData:globalThis.ImageData,document:globalThis.document,location:globalThis.location};
 globalThis.ImageData=ImageData;globalThis.document={createElement:()=>createCanvas(1,1)};globalThis.location={search:'?groundBakeHash=1'};
 globalThis.Worker=class {postMessage(d){const t=performance.now(),out=bakeGroundPixels({...d,rgba:new Uint8ClampedArray(d.rgba)});queueMicrotask(()=>this.onmessage({data:{ok:true,rgba:out.buffer,workerMs:performance.now()-t}}))}terminate(){}};
 try {
 const atlas=await loadImage(new URL('./terrain-albedo-atlas.jpg',import.meta.url).pathname),W=384,H=384,S=3000;
 const make=()=>{const c=createCanvas(W,H),g=c.getContext('2d',{alpha:false});g.fillStyle='#719555';g.fillRect(0,0,W,H);for(let i=0;i<300;i++){const x=(i*73)%W,y=(i*53)%H,gr=g.createRadialGradient(x,y,0,x,y,11+i%9);gr.addColorStop(0,'#dacfa977');gr.addColorStop(1,'#11223300');g.fillStyle=gr;g.fillRect(x-15,y-15,30,30)}return c};
 const a=make(),b=make(),source=a.getContext('2d').getImageData(0,0,W,H).data,opts={S,meanLuma:[.40882,.33733,.52188,.54992,.36856,.65224],strength:.82,chroma:.72},x=await oldPrepare(a,atlas,opts),y=await profilePrepare(b,atlas,opts),A=a.getContext('2d').getImageData(0,0,W,H).data,B=b.getContext('2d').getImageData(0,0,W,H).data;
 assert.equal(x.applied,true);assert.equal(y.applied,true);assert.deepEqual(A,B);assert.equal(y.profile.inputRGBA,hash(source));assert.equal(y.profile.outputRGBA,hash(B));assert.ok(y.profile.tileRGBA.every(x=>/^[a-f0-9]{64}$/.test(x)));assert.ok(Number.isFinite(y.profile.canvasReadbackMs)&&Number.isFinite(y.profile.atlasTilesMs));console.log({sourceSHA:y.profile.inputRGBA,resultSHA:y.profile.outputRGBA,pixelDifference:0,oldMs:x.totalMs,profileMs:y.totalMs,readbackMs:y.profile.canvasReadbackMs,atlasTilesMs:y.profile.atlasTilesMs});
 } finally {for(const [k,v] of Object.entries(prev)){if(v===undefined)delete globalThis[k];else globalThis[k]=v}}
});
test('terrain profiling source preserves every original draw statement and optional first-context attribute only',()=>{
 const old=fs.readFileSync(new URL('./classic-terrain-precinct.mjs',import.meta.url),'utf8'),p=fs.readFileSync(new URL('./classic-terrain-precinct-profiled.mjs',import.meta.url),'utf8');
 let normalized=p.replace(/  \/\/ Diagnostic only:[^\n]*\n  const paintStart=[^\n]*\n  const g=c\.getContext\('2d',profile\.cpuRequested\?\{alpha:false,willReadFrequently:true\}:\{alpha:false\}\),S=w.size,rand=random\(51223\+w.index\);\n  let last=[^\n]*\n/,"  const g=c.getContext('2d',{alpha:false}),S=w.size,rand=random(51223+w.index);\n");
 normalized=normalized.replace(/^  stamp\([^\n]*\n/gm,'').replace(/^  profile\.paintCallMs=[^\n]*\n  c\.__lcTerrainPaintProfile=profile;\n/gm,'');assert.equal(normalized,old);
});
