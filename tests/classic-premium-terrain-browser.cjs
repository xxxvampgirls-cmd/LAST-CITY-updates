/* Audit the actual baked terrain canvas for road markings and unchanged simulation geometry. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.glb':'model/gltf-binary','.svg':'image/svg+xml'};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--no-first-run']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const issues=[];p.on('pageerror',e=>issues.push(String(e)));
  // Browser, not a copied simulator: runs full index JS. Rendering is deliberately suppressed
  // here to keep the exact boundary deterministic and leave art QA independent.
  await p.addInitScript(()=>{window.requestAnimationFrame=()=>1;window.cancelAnimationFrame=()=>{}});
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
   if(u.hostname==='last-city-classic.pages.dev'&&f.startsWith(root+path.sep)&&fs.existsSync(f)&&fs.statSync(f).isFile())return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
   return r.fulfill({status:404,body:''});
  });
  const res=await p.goto('https://last-city-classic.pages.dev/',{waitUntil:'domcontentloaded'});assert.equal(res.status(),200);
  await p.waitForFunction(()=>!!window.LAST_CITY_TEST,null,{polling:10,timeout:15000});






 const rows=await p.evaluate(async()=>{
  const {makeValley,paintValley}=await import('/classic-terrain.mjs');
  const proto=CanvasRenderingContext2D.prototype,original={begin:proto.beginPath,line:proto.lineTo,arc:proto.arc,stroke:proto.stroke};let traces=[],arcs=[],paths=new WeakMap();
  proto.beginPath=function(){paths.set(this,{lines:0,arcs:0});return original.begin.call(this)};
  proto.lineTo=function(...a){const q=paths.get(this);if(q)q.lines++;return original.line.apply(this,a)};
  proto.arc=function(...a){const q=paths.get(this);if(q)q.arcs++;arcs.push(a.slice(0,3));return original.arc.apply(this,a)};
  proto.stroke=function(...a){const q=paths.get(this);if(q?.lines>0&&!q.arcs&&this.getLineDash().length)traces.push({width:this.lineWidth,color:String(this.strokeStyle)});return original.stroke.apply(this,a)};
  const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('');
  const out=[];
  try{for(const index of [0,1]){
   mode='classic';mapPick=index;selected=0;inMatch=true;reset(index);
   const w=worldForRender(),valley=makeValley(w,false,'full'),geometry=await hash(valley.samples.buffer),routeHash=await hash(new TextEncoder().encode(JSON.stringify([w.paths,w.cross,w.bases.map(b=>[b.x,b.y]),w.rocks.map(b=>[b.x,b.y,b.r])])));
   traces=[];arcs=[];const start=performance.now(),c=paintValley(w,valley,[],1024),paintMs=performance.now()-start;
   const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
   const stats={index,geometry,routeHash,roadDash:traces,plazaJunctions:w.bases.map((b,i)=>{const j=w.paths[1][i?w.paths[1].length-2:1];return arcs.some(a=>a[0]===j.x&&a[1]===j.y&&a[2]===121)}),paintMs:Math.round(paintMs),atlas:await hash(pixels.buffer),width:c.width,height:c.height};
   out.push(stats);
  }}finally{proto.beginPath=original.begin;proto.lineTo=original.line;proto.arc=original.arc;proto.stroke=original.stroke}
  return out;
 });
 const spawn=await p.evaluate(()=>{
 const out=[];
 for(const index of [0,1]){
   mode='classic';mapPick=index;selected=0;inMatch=true;paused=false;over=false;rotateBlocked=false;reset(index);fx=[];startKickoff();
   const anchors=heroes.map(h=>[h.x,h.y]);let steps=0;while(kickoffActive()&&steps++<800)update(1/60);
   const rises=fx.filter(e=>e.mode==='rise'),matched=rises.filter(e=>anchors.some(a=>Math.hypot(e.a.x-a[0],e.a.y-a[1])<.01));
   out.push({index,steps,rises:rises.length,matched:matched.length,anchors});
 }
 return out;
 });
 console.log(JSON.stringify({rows,spawn,issues}));
 assert.equal(spawn[0].matched,10,'Sakura opening should visibly illuminate all ten existing spawn positions');
 assert.equal(spawn[1].rises,0,'do not change opening visuals on other maps');
 assert.deepEqual(rows[0].plazaJunctions,[true,true],'stone crest is centered on each actual three-way junction, not the keep');
 assert.equal(rows[0].roadDash.length,0,'Sakura forest trails must not have dashed road markings');
 assert.ok(rows[1].roadDash.length>0,'unchanged non-Sakura paint path must be preserved');
 assert.deepEqual(issues,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
