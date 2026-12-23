const path=require('node:path'), fs=require('node:fs'), http=require('node:http');
const root=path.resolve(__dirname,'../arena');
const server=http.createServer((req,res)=>{
 const filename=path.join(root,decodeURIComponent(req.url.split('?')[0]==='/'?'index.html':req.url.split('?')[0]));
 if(!filename.startsWith(root+path.sep)||!fs.existsSync(filename)){res.writeHead(404);return res.end()}
 const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp','.glb':'model/gltf-binary'};
 res.setHeader('Content-Type',types[path.extname(filename)]||'application/octet-stream');
 const match=path.basename(filename)==='LAST_CITY_anatomy_v2.zip'&&/^bytes=(\d+)-(\d+)$/.exec(req.headers.range||'');
 if(match){const size=fs.statSync(filename).size,start=+match[1],end=+match[2];
  if(start>end||end>=size){res.writeHead(416);return res.end()}
  res.writeHead(206,{'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1});
  return fs.createReadStream(filename,{start,end}).pipe(res);
 }
 fs.createReadStream(filename).pipe(res);
}).listen(0,'127.0.0.1');server.unref();
const {chromium}=require('playwright-core');
(async()=>{let b=await chromium.launch({headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader']});try{
const cases=[['desktop',1280,720,0,false],['portrait',390,844,1,true],['landscape',844,390,3,false],['touch-fallback',844,390,1,false],['touch-range',844,390,0,false]];
for(const [name,width,height,map,fail] of (process.argv.includes('--race-only')?[]:cases)){
let p=await b.newPage({viewport:{width,height},hasTouch:name!=='desktop'}); await p.addInitScript(m=>localStorage.setItem('last-city-profile-v03',JSON.stringify({map:m})),map);
p.on('console',m=>{if(m.type()==='error'&&m.text().includes('Asset preparation'))console.log(m.text())});
if(process.env.CLASSIC_VENDOR_DIR){for(const file of ['babylon.js','babylonjs.loaders.min.js','jszip.min.js'])await p.route('**/'+file,r=>r.fulfill({path:path.join(process.env.CLASSIC_VENDOR_DIR,file),contentType:'text/javascript'}));}
await p.route('**/babylon-engine.mjs*' ,async r=>{await new Promise(k=>setTimeout(k,3500));return fail?r.abort():r.continue()});
const heroRequests=[];p.on('request',req=>heroRequests.push(req.url()));
const isForestOath=url=>/\/classic-heroes\/forest-oath-mobile\.glb\.gz(?:\?|$)/.test(url);
const archiveStatuses=[];p.on('response',r=>{if(r.url().endsWith('LAST_CITY_anatomy_v2.zip'))archiveStatuses.push(r.status())});
let firstRange=null,rangeAborted=false,releaseRange=null;
if(name==='touch-range'){
 const hold=new Promise(resolve=>{releaseRange=resolve});
 p.on('requestfailed',r=>{if(r===firstRange&&r.failure()?.errorText.includes('ABORTED'))rangeAborted=true});
 await p.route('**/LAST_CITY_anatomy_v2.zip',async r=>{
  if(!firstRange&&r.request().headers().range){firstRange=r.request();await hold}
  await r.continue().catch(()=>{});
 });
}
if(name==='touch-fallback')await p.route('**/LAST_CITY_anatomy_v2.zip',r=>r.request().headers().range?r.fulfill({status:416,body:'test: byte ranges disabled'}):r.continue());
if(name==='touch-fallback')await p.route(/\/classic-hero-mobile\/oni\.glb(?:\?|$)/,r=>r.fulfill({status:404,body:'test: compact Oni unavailable'}));
// This case explicitly exercises the retained legacy ZIP-range cancellation path.
// Final04's default Sakura GLBs deliberately bypass that archive (covered separately).
await p.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0'+(name==='touch-range'?'&final04=0':''),{waitUntil:'domcontentloaded'});
await p.locator('#skipIntro').click({timeout:1800}).catch(()=>{});await p.locator('button.lc-v2-play').click();const loader=p.locator('#assetLoading');await loader.waitFor({state:'visible'});
if(await loader.getAttribute('data-arena')!==String(map))throw Error('map');
const art=['sakura-twilight.webp','tokyo.svg','chimera.svg','citadel.svg','last-city.svg'][map];
const paint=await loader.evaluate(async(el,art)=>{
 const style=getComputedStyle(el).backgroundImage;
 const img=new Image();img.src='lobby-art/'+art;await img.decode();
 return {match:style.includes(art),width:img.naturalWidth};
},art);
if(!paint.match||paint.width===0)throw Error('loader artwork not rendered '+JSON.stringify(paint));
const rect=await p.locator('#assetExit').boundingBox();if(!rect||rect.height<44||rect.y<0||rect.y+rect.height>height)throw Error('CTA not fit '+name);
await p.screenshot({path:'classic-loader-'+name+'.jpg'});console.log(name,'above fold',await p.locator('#assetMap').textContent(),await p.locator('#assetBar').getAttribute('aria-valuenow'));
if(name==='touch-range'){
 const deadline=Date.now()+45000;
 while(!firstRange&&Date.now()<deadline)await p.waitForTimeout(50);
 if(!firstRange)throw Error('Missing pending range for cancel');
 await p.locator('#assetExit').click();
 await p.locator('#lobby').waitFor({state:'visible'});
 releaseRange();
 await p.evaluate(()=>{mapPick=1});
 await p.locator('button.lc-v2-play').click();
 await p.waitForFunction(()=>inMatch&&!assetLoading&&!babylonFailed&&active3D&&idx===1&&modernRenderer?.info().classicJungleAssets===3,null,{timeout:90000});
 if(!rangeAborted)throw Error('Cancelled match kept its jungle download');
}
if(name==='landscape'){await p.locator('#assetExit').click();await loader.waitFor({state:'hidden'});await p.waitForTimeout(4000);if(!await p.locator('#lobby').isVisible()||await loader.isVisible())throw Error('exit');}
else {await loader.waitFor({state:'hidden',timeout:90000});if(!await p.evaluate(()=>inMatch&& !assetLoading))throw Error('match not ready');console.log(name,'fallback?',await p.evaluate(()=>babylonFailed));if(await p.evaluate(()=>babylonFailed)!==fail)throw Error('wrong fallback')}
if(name==='desktop'&&heroRequests.some(url=>url.includes('/classic-hero-mobile/')||isForestOath(url)))throw Error('Desktop downloaded compact hero assets');
if(name==='touch-fallback'){
 const originals=heroRequests.filter(url=>/\/oni\.glb(?:\?|$)/.test(url)&&!url.includes('/classic-hero-mobile/'));
 const compact=new Set(heroRequests.filter(url=>url.includes('/classic-hero-mobile/')));
 const models=await p.evaluate(()=>modernRenderer?.info().customHeroAssets);
 const oath=new Set(heroRequests.filter(isForestOath));
 if(compact.size!==8||oath.size!==1||!originals.length||models!==10)throw Error('Missing mobile model or fallback: '+JSON.stringify({compact:compact.size,oath:oath.size,original:originals.length,models}));
 console.log('Mobile: all ten original hero rigs, missing compact Oni recovered');
 if(!archiveStatuses.includes(416)||!archiveStatuses.includes(200))throw Error('Range failure did not recover original archive: '+archiveStatuses);
}
if(name==='touch-range'){
 const models=await p.evaluate(()=>modernRenderer?.info().classicJungleAssets);
 if(models!==3||archiveStatuses.length!==1||archiveStatuses[0]!==206)throw Error('Mobile jungle: '+JSON.stringify({models,archiveStatuses}));
 console.log('Mobile: partial archive supplied all three legacy slots and native Lord was retained');
}
await p.close()
}
const p=await b.newPage({viewport:{width:1280,height:720}});
if(process.env.CLASSIC_VENDOR_DIR){for(const file of ['babylon.js','babylonjs.loaders.min.js','jszip.min.js'])await p.route('**/'+file,r=>r.fulfill({path:path.join(process.env.CLASSIC_VENDOR_DIR,file),contentType:'text/javascript'}));}
await p.goto('http://127.0.0.1:'+server.address().port+'/?gpu=0',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.LCBabylon?.createAsync&&window.BABYLON);
await p.evaluate(()=>{
 const original=LCBabylon.createAsync;window.raceProbe={started:[],created:[],disposed:[]};
 LCBabylon.createAsync=async(canvas,...args)=>{
   const renderer=await original(canvas,...args),index=raceProbe.created.length;
   raceProbe.created.push({canvas,renderer});
   const prepare=renderer.prepare.bind(renderer),dispose=renderer.dispose.bind(renderer);
   renderer.dispose=()=>{raceProbe.disposed.push(index);return dispose()};
   renderer.prepare=async(world,...rest)=>{
     raceProbe.started.push({index,map:world.index});
     if(index===0&&raceProbe.started.length===1)await new Promise((_,reject)=>{raceProbe.rejectOld=()=>reject(new Error('Canceled old preparation probe'))});
     return prepare(world,...rest);
   };
   return renderer;
 };
 mapPick=0;begin('classic',1);
});
await p.waitForFunction(()=>typeof raceProbe.rejectOld==='function');
await p.locator('#assetExit').click();
await p.evaluate(()=>{mapPick=1;begin('classic',1)});
await p.waitForFunction(()=>raceProbe.started.length===2,null,{timeout:30000});
const distinct=await p.evaluate(()=>raceProbe.created.length===2&&raceProbe.created[0].canvas!==raceProbe.created[1].canvas&&raceProbe.started[0].map===0&&raceProbe.started[1].map===1);
if(!distinct)throw Error('Cancelled match renderer or canvas reused for new map');
await p.evaluate(()=>raceProbe.rejectOld());
await p.waitForFunction(()=>raceProbe.disposed.includes(0));
await p.locator('#assetLoading').waitFor({state:'hidden',timeout:90000});
if(!await p.evaluate(()=>inMatch&&!babylonFailed&&idx===1&&modernRenderer===raceProbe.created[1].renderer&&!raceProbe.disposed.includes(1)))throw Error('Cancelled preparation affected new renderer');
console.log('race: old renderer disposed, different map finished on fresh renderer');
await p.close();
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
