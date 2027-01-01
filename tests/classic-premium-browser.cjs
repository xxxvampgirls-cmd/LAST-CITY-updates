/* Checks the real landing page + Babylon match plus an offline peak test. */
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs');
const {chromium}=require('playwright-core');
const verifyRenderMode=require('./classic-premium-settings-browser.cjs');
const root=path.resolve(__dirname,'../arena');
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png'};
function testTrack(){
 const n=8000*14, b=Buffer.alloc(44+n*2);
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);
 b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);
 b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++)b.writeInt16LE(Math.round(800*Math.sin(2*Math.PI*220*i/8000)),44+i*2);
 return b;
}
const originalTrack=path.join(root,'dance_free.mp3');
const hasOriginal=fs.existsSync(originalTrack);
const tester=hasOriginal?fs.readFileSync(originalTrack):testTrack();
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname==='/dance_free.mp3'){res.setHeader('Content-Type',hasOriginal?'audio/mpeg':'audio/wav');return res.end(tester);}
 const f=path.resolve(root,'.'+u.pathname.replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}
 res.setHeader('content-type',mime[path.extname(f)]||'application/octet-stream');
 fs.createReadStream(f).pipe(res);
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 try{
  const base='http://127.0.0.1:'+server.address().port, issues=[];
  for(const mobile of [true,false]){
   const page=await browser.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:720},isMobile:mobile,hasTouch:mobile});
   page.on('pageerror',e=>issues.push(e.message));
   if(process.env.CLASSIC_VENDOR)await page.route('https://**/*',r=>{
    const f=path.join(process.env.CLASSIC_VENDOR,new URL(r.request().url()).pathname.split('/').pop());
    return fs.existsSync(f)?r.fulfill({path:f,contentType:'text/javascript'}):r.abort();
   });
   await page.addInitScript(()=>{
    window.audioProbe={short:0,media:0,playing:false,pausedAt:0,playClick:0,pausedStamp:0};
    const start=AudioBufferSourceNode.prototype.start;
    addEventListener('click',e=>{if(e.target.closest('#lobby [data-action=play]'))audioProbe.playClick=performance.now();},true);
    AudioBufferSourceNode.prototype.start=function(...args){
     if(this.buffer?.duration>0&&this.buffer.duration<.25)window.audioProbe.short++;
     return Reflect.apply(start,this,args);
    };
    const AudioBase=window.Audio;
    window.Audio=function(...args){
     if(String(args[0]).includes('dance_free'))audioProbe.media++;
     const el=new AudioBase(...args);
     if(String(args[0]).includes('dance_free')){
      el.addEventListener('playing',()=>audioProbe.playing=true);
      el.addEventListener('pause',()=>{audioProbe.playing=false;audioProbe.pausedAt=el.currentTime;audioProbe.pausedStamp=performance.now();});
     }
     return el;
    };
    window.Audio.prototype=AudioBase.prototype;
   });
   await page.goto(base+'/?quality=low',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>typeof soundOn==='boolean'&&!!audioCtx);
   assert.equal(await page.evaluate(()=>window.classicHUD.quality),'Low','explicit quality=low must select Low before testing premium audio');
   assert.equal(await page.evaluate(()=>soundOn),true);
   if(!(await page.evaluate(()=>classicAudioReady()))){
    await page.locator('#soundToggle').click();
    await page.waitForFunction(()=>soundOn&&classicAudioReady());
   }
   assert.equal(await page.locator('#soundToggle').getAttribute('data-audio-pending'),'false');
   await page.locator('#lobby [data-page="settings"]:visible').first().click({timeout:15000});
   assert.equal(await page.evaluate(()=>soundOn),true,'sound must be enabled by default');
   console.log(mobile?'touch':'desktop','sound enabled by default');
   await page.waitForFunction(()=>audioProbe.playing&&quietAudio.menuTime()>.15);
   await page.locator('#lobbyAudio').click();
   await page.waitForFunction(()=>!soundOn&&!quietAudio.menuPlaying());
   await page.locator('#lobbyAudio').click();
   await page.waitForFunction(()=>soundOn&&quietAudio.menuPlaying());
   const before=await page.evaluate(()=>quietAudio.menuTime());
   await page.locator('#lobby [data-page="home"]:visible').first().click({timeout:15000});
   await page.locator('#lobby [data-hero]:visible:not([aria-pressed=true])').first().click({timeout:15000});
   await page.waitForFunction(t=>quietAudio.menuTime()>t+.15,before);
   assert.equal(await page.evaluate(()=>audioProbe.media),1);
   await page.locator('#lobby [data-action="play"]').click({timeout:45000});
   await page.waitForFunction(()=>time>1&&modernRenderer?.info().riggedHeroes===10&&!$('artScene').hidden,null,{timeout:80000});
   assert.equal(await page.evaluate(()=>typeof classicPose),'function');
   assert.equal(await page.evaluate(()=>heroes.length),10);
   await page.waitForFunction(()=>audioProbe.pausedAt>0&&!audioProbe.playing);
   const fadeMs=await page.evaluate(()=>audioProbe.pausedStamp-audioProbe.playClick);
   assert.ok(fadeMs>=1900&&fadeMs<2800,'menu did not fade for 2s: '+fadeMs);
   const steps=await page.evaluate(()=>audioProbe.short);
   if(mobile){
    const box=await page.locator('#stick').boundingBox(), cdp=await page.context().newCDPSession(page);
    assert.ok(box,'mobile joystick visible');
    const x=Math.round(box.x+box.width*.5),y=Math.round(box.y+box.height*.5);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:0}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+Math.round(box.width*.34),y:y+Math.round(box.height*.1),id:0}]});
    try{await page.waitForFunction(n=>audioProbe.short>n,steps,{timeout:20000});}
    finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   }else{
    await page.keyboard.down('w');
    try{await page.waitForFunction(n=>audioProbe.short>n,steps,{timeout:20000});}
    finally{await page.keyboard.up('w');}
   }
   const levels=await page.evaluate(()=>[...document.querySelectorAll('[data-mix-channel]')].map(el=>el.dataset.mixChannel));
   assert.deepEqual(levels,['fx','music','ambience','ui']);
   await page.evaluate(()=>leave());
   await page.waitForFunction(()=>audioProbe.playing&&quietAudio.menuTime()>audioProbe.pausedAt);
   assert.equal(await page.evaluate(()=>audioProbe.media),1);
   console.log(mobile?'touch game':'desktop game','10 heroes, rigged render, footsteps, 2s fade and resume');
   if(!mobile){
    await page.goto(base+'/audio-studio.html',{waitUntil:'domcontentloaded'});
    await page.getByRole('button',{name:'Камень',exact:true}).click();
    assert.ok(await page.evaluate(()=>audioProbe.short>0),'Studio did not audition the runtime sample');
    await page.getByRole('button',{name:'Возрождение',exact:true}).last().click();
    const peak=await page.evaluate(async()=>{
     const ctx=new OfflineAudioContext(1,48000,48000);
     const mixer=createClassicMixer(ctx,{fx:1,music:1,ambience:1,ui:1});
     for(const bus of ['fx','music','ambience','ui'])for(let j=0;j<8;j++){
      const osc=ctx.createOscillator(),g=ctx.createGain();g.gain.value=.35;osc.frequency.value=170+j*205;
      osc.connect(g).connect(mixer.input(bus));osc.start(0);osc.stop(.8);
     }
     const samples=(await ctx.startRendering()).getChannelData(0);let peak=0,energy=0;
     for(const x of samples){peak=Math.max(Math.abs(x),peak);energy+=x*x;}
     return [peak,Math.sqrt(energy/samples.length)];
    });
    assert.ok(peak[0]<.93&&peak[1]>.03,JSON.stringify(peak));
    console.log('32-voice overload peak/RMS',peak);
   }
   await page.close();
  }
  assert.deepEqual(issues,[]);
  await verifyRenderMode(browser,base);
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
