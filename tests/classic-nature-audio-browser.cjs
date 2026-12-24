/* Real Chromium OfflineAudioContext. Synth and parameters are the shipped runtime,
   not test copies; deterministic listener positions stand in for the game camera. */
const assert=require('node:assert/strict'),path=require('node:path');
const {chromium}=require('playwright-core');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addScriptTag({path:path.resolve(__dirname,'../arena/classic-nature-recordings.js')});
  await page.addScriptTag({path:path.resolve(__dirname,'../arena/classic-quiet-audio.js')});
  const result=await page.evaluate(async()=>{
   const rate=48000;
   async function render(positions,river,bushes){
    let time=0,tick=null;const ctx=new OfflineAudioContext(2,rate*6,rate),bus=ctx.createGain();bus.gain.value=.32;bus.connect(ctx.destination);
    // OfflineAudioContext normally stays suspended until startRendering. Expose
    // the intended scheduling instant to the production real-time controller.
    Object.defineProperty(ctx,'state',{configurable:true,value:'running'});
    Object.defineProperty(ctx,'currentTime',{configurable:true,get:()=>time});
    const p={x:600,y:positions[0][1],hp:100,spec:{name:'Ниндзя'}};
    const get=()=>({ctx,on:true,match:true,paused:false,map:0,environment:true,size:1600,river,bushes,player:p,pan:q=>Math.max(-1,Math.min(1,(q.y-p.y)/150)),output:k=>k==='ambience'?bus:null});
    const original=window.setInterval;window.setInterval=fn=>{tick=fn;return 1};window.createClassicQuietAudio(get);window.setInterval=original;
    for(const [t,y] of positions){time=t;p.y=y;tick();}
    delete ctx.state;delete ctx.currentTime;
    const rendered=await ctx.startRendering(),channels=[rendered.getChannelData(0),rendered.getChannelData(1)];
    function rms(a,b){return channels.map(x=>{let ss=0;const lo=Math.floor(a*rate),hi=Math.floor(b*rate);for(let i=lo;i<hi;i++)ss+=x[i]*x[i];return Math.sqrt(ss/(hi-lo))})}
    function detail(a,b){let ss=0,delta=0;const x=channels[0],lo=Math.floor(a*rate),hi=Math.floor(b*rate);for(let i=lo+1;i<hi;i++){ss+=x[i]*x[i];delta+=(x[i]-x[i-1])**2;}return Math.sqrt(delta/Math.max(ss,1e-12))}
    let peak=0;for(const c of channels)for(const x of c){if(!Number.isFinite(x))throw new Error('non-finite audio');peak=Math.max(peak,Math.abs(x))}
    return {rms,detail,peak};
   }
   const river={stream:t=>({x:t,y:300})};
   const w=await render([[0,820],[1,350],[2.5,250],[3.5,490],[4.5,850]],river,[]);
   const b=await render([[0,712],[.5,695],[1,695],[1.5,695],[2.0,680],[2.35,660],[3,660]],null,[{x:600,y:650,r:48}]);
   return {water:{far:w.rms(.45,.9),nearLeft:w.rms(1.65,2.3),nearRight:w.rms(3,3.35),mid:w.rms(4,4.35),farAgain:w.rms(5.3,5.8),detail:w.detail(1.65,2.3),peak:w.peak},bush:{quiet:b.rms(.18,.42),entry:b.rms(.54,.8),rest:b.rms(1.3,1.8),move:b.rms(2.40,2.7),detail:b.detail(.54,.8),peak:b.peak}};
  });
  const w=result.water,b=result.bush,total=x=>Math.hypot(...x);
  console.log(JSON.stringify(result,null,2));
  assert.ok(total(w.nearLeft)>total(w.far)*2.7,'river audible on approach');
  assert.ok(w.nearLeft[0]>w.nearLeft[1]*1.2&&w.nearRight[1]>w.nearRight[0]*1.2,'opposite banks give opposite stereo direction');
  assert.ok(total(w.mid)<total(w.nearLeft)&&total(w.mid)>total(w.far)*1.2,'natural mid-distance attenuation');
  assert.ok(total(w.farAgain)<total(w.nearLeft)*.4,'river disappears at distance');
  assert.ok(w.detail>.065&&w.peak<.018&&total(w.nearLeft)<.0045,'recorded stream remains distinct and quiet');
  assert.ok(total(b.entry)>total(b.quiet)*2&&total(b.move)>total(b.quiet)*1.7,'leaf entry and continued movement both audible');
  assert.ok(total(b.rest)<total(b.entry)*.45&&b.detail>w.detail,'leaf contact is transient and brighter than water');
  assert.ok(b.peak<.02&&b.peak>w.peak*.4&&total(b.entry)<.0055,'recorded leaf contact is audible without rough peaks');
  assert.deepEqual(errors,[]);
  console.log('PASS real stereo distance / bank panning / brush contact / silence while stationary');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
