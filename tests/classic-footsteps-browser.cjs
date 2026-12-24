/* Verify actual Classic player footsteps and Studio surface variants and the same Studio bank on desktop and touch. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 const f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});

(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
 try{
  for(const touch of [false,true]){
  const page=await browser.newPage({viewport:touch?{width:844,height:390}:{width:1280,height:720},isMobile:touch,hasTouch:touch});
  const issues=[];page.on('pageerror',e=>{issues.push(e.message);console.error('Page error:',e.message)});
  if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
  });
  await page.addInitScript(()=>{
    window.footProbe=[];
    const connect=AudioNode.prototype.connect, gainFor=new WeakMap();
    const recordedGrass=b=>b?.sampleRate===22050&&b.duration>=.24&&b.duration<=.30;
    const footBuffer=b=>b?.sampleRate===32000||recordedGrass(b);
    AudioNode.prototype.connect=function(destination,...rest){
      if(destination===this.context?.destination&&!window.footAnalyser){
        const meter=this.context.createAnalyser();meter.fftSize=1024;
        connect.call(this,meter);window.footAnalyser=meter;
      }
      if(this instanceof AudioBufferSourceNode&&footBuffer(this.buffer))gainFor.set(this,destination.gain?.value??1);
      return connect.call(this,destination,...rest);
    };
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(footBuffer(this.buffer)){
       const x=this.buffer.getChannelData(0), gain=gainFor.get(this);
       let sum=0,peak=0,dx=0;
       for(let i=0;i<x.length;i++){sum+=x[i]*x[i];peak=Math.max(peak,Math.abs(x[i]));if(i)dx+=(x[i]-x[i-1])**2;}
       let surface=null;
       if(location.pathname==='/')surface=classicSoundSurface(player);
       footProbe.push({surface,rms:gain*Math.sqrt(sum/x.length),peak:gain*peak,edge:Math.sqrt(dx/sum),ms:1000*x.length/this.buffer.sampleRate,rate:this.buffer.sampleRate,recordedGrass:recordedGrass(this.buffer)});
      }
      return Reflect.apply(start,this,args);
    };
  });
  await page.goto('http://127.0.0.1:'+server.address().port+'/?quality=low',{waitUntil:'domcontentloaded'});
  // Rendering is independently gated; keep this audio timeline stable even on CI without a GPU.
  await page.evaluate(()=>{want3D=false;});
  await page.locator('#lobby [data-page="settings"]:visible').first().click();
  assert.equal(await page.evaluate(()=>soundOn),true,'sound must be enabled by default');
  await page.locator('#lobby [data-page="home"]:visible').first().click();
  await page.locator('#lobby [data-hero="0"][title="Сакура"]').click();
  const play=page.locator('#lobby [data-action="play"]');
  if(touch)await play.tap();else await play.click();
  await page.waitForFunction(()=>time>1&&inMatch&&heroes.length===10,null,{timeout:45000});
  const initial=await page.evaluate(()=>({x:player.x,y:player.y,steps:footProbe.length,hero:player.spec.name}));
  assert.equal(initial.hero,'Сакура');
  assert.equal(initial.steps,0,'standing still should not synthesize steps');
  if(touch){
    const box=await page.locator('#stick').boundingBox(), cdp=await page.context().newCDPSession(page);
    assert.ok(box,'touch joystick visible');
    const x=Math.round(box.x+box.width*.5),y=Math.round(box.y+box.height*.5);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+Math.round(box.width*.34),y:y+Math.round(box.height*.1),id:0}]});
    try{await page.waitForFunction(()=>footProbe.length>=2,null,{timeout:20000});}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  }else{
    await page.keyboard.down('w');
    try{await page.waitForFunction(()=>footProbe.length>=2,null,{timeout:20000});}
    finally{await page.keyboard.up('w');}
  }
  const engine=await page.evaluate(({x,y})=>({distance:Math.hypot(player.x-x,player.y-y),walkSteps:footProbe.slice(0,2)}),initial);
  assert.ok(engine.distance>=20);
  const legacy={stone:.018617,grass:.015929,sand:.022399,snow:.023671,wood:.015265,water:.021707};
  const walkDb=engine.walkSteps.map(s=>20*Math.log10(s.rms/(legacy[s.surface]*.88)));
  assert.ok(walkDb.every((n,i)=>engine.walkSteps[i].recordedGrass?n<=-8&&n>=-11:n<=-5&&n>=-7),JSON.stringify({engine,walkDb}));
  assert.notEqual(engine.walkSteps[0].peak,engine.walkSteps[1].peak);
  await page.goto('http://127.0.0.1:'+server.address().port+'/audio-studio.html',{waitUntil:'domcontentloaded'});
  const level=page.evaluate(()=>new Promise(resolve=>{
    const block=new Float32Array(2048),until=performance.now()+1100;
    let peak=0;
    function sample(){if(window.footAnalyser){footAnalyser.getFloatTimeDomainData(block);for(const n of block)peak=Math.max(peak,Math.abs(n));}
      if(performance.now()<until)setTimeout(sample,8);else resolve(peak);}
    sample();
  }));
  await page.locator('#hero').selectOption('Ниндзя');
  await page.getByRole('button',{name:'Камень',exact:true}).click();
  await page.waitForFunction(()=>footProbe.length===1);
  const studioPeak=await level;assert.ok(studioPeak>.002&&studioPeak<.17,'footstep Studio peak '+studioPeak);
  await page.locator('#hero').selectOption('Лесной голем');
  for(const name of ['Камень','Трава','Песок','Снег','Дерево','Вода']){
   const next=await page.evaluate(()=>footProbe.length+1),b=page.getByRole('button',{name,exact:true});
   if(touch)await b.tap();else await b.click();
   await page.waitForFunction(n=>footProbe.length===n,next);
  }
  const recorded=await page.evaluate(()=>footProbe.slice());
  assert.equal(recorded.length,7);
  assert.equal(recorded[2].recordedGrass,true,'Studio uses actual recorded grass variation');
  assert.ok(recorded.filter(s=>s.recordedGrass).length===1,'other Studio surfaces preserve original bank');
  assert.ok(Math.abs(recorded[0].edge-recorded[1].edge)>.1);
  assert.ok(new Set(recorded.slice(1).map(s=>s.ms)).size>=5);
  assert.deepEqual(issues,[]);console.log(JSON.stringify({touch,distance:engine.distance,walkDb,walkSteps:engine.walkSteps,heroes:10,studioPeak,studioPreviewCount:7}));
  await page.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
