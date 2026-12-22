/* Real lawful animal field recordings + original short foley, through the current Classic mixer. */
(function(root,factory){root.ClassicNightHuntAudio=factory()})(globalThis,function(){
 const files={mountain:'mountain-howls.ogg',leader:'leader-howl.ogg',growl:'growl.ogg',foley:'foley.ogg'};
 const clip={
  warning:['mountain',0,7.5,.68,3200,2.0,'ambience'],howl:['leader',0,4.5,.62,950,2.0,'fx'],
  notice:['growl',0,1.65,.48,550,.8,'fx'],telegraph:['growl',.14,.80,.45,450,.31,'fx'],
  hurt:['growl',.7,.46,.31,360,.35,'fx'],impact:['foley',1.6,.22,.62,420,.09,'fx'],
  death:['foley',2.0,.30,.55,430,.25,'fx'],emerge:['foley',0,.21,.36,380,.14,'fx']
 };
 function create(read){
  let buffers=new Map(),pending=null,context=null,active=new Set(),last=new Map(),gait=new Map(),plays=0,limited=0,failed=0,retryAt=0;
  const stop=()=>{for(const a of active){try{a.src.stop()}catch{}}active.clear();last.clear();gait.clear()};
  function prepare(){
   const s=read();if(!s.on||!s.ctx)return Promise.resolve(false);
   if(context!==s.ctx){stop();buffers.clear();pending=null;retryAt=0;context=s.ctx}
   if(buffers.size===4)return Promise.resolve(true);if(pending)return pending;if(s.ctx.currentTime<retryAt)return Promise.resolve(false);
   const ctx=context;
   pending=Promise.all(Object.entries(files).map(async([k,f])=>{if(buffers.has(k))return;const r=await fetch('./classic-night-audio/'+f);if(!r.ok)throw Error('night audio '+f);const b=await ctx.decodeAudioData(await r.arrayBuffer());if(context===ctx)buffers.set(k,b)})).then(()=>true).catch(()=>{failed++;retryAt=ctx.currentTime+6;return false}).finally(()=>{pending=null});
   return pending
  }
  function play(name,emitter,param={}){
   const s=read(),def=clip[name]||param.def;if(!def||!s.on||!s.ctx||!s.player||!s.output)return false;
   const [key,from,length,gain,range,spacing,bus]=def,d=Math.hypot(emitter.x-s.player.x,emitter.y-s.player.y);
   if(d>range)return false;
   if(!buffers.has(key)){void prepare().then(ok=>{if(ok&&name==='warning'&&read().on)play(name,emitter,param)});return false}
   const c=s.ctx,now=c.currentTime,token=name==='warning'?name+emitter.packId:name==='foot'?'foot':name+':'+(name==='howl'?emitter.packId:'all');
   if(active.size>=5||now<(last.get(token)||-Infinity)+spacing){limited++;return false}
   const b=buffers.get(key),src=c.createBufferSource(),amp=c.createGain(),lp=c.createBiquadFilter(),pan=c.createStereoPanner?.();
   src.buffer=b;src.playbackRate.value=param.rate||1;lp.type='lowpass';lp.frequency.value=4500-3000*Math.min(1,d/range);
   const fall=Math.pow(Math.max(0,1-d/range),1.45);amp.gain.value=gain*(name==='warning'?Math.max(.22,fall):fall);
   src.connect(lp).connect(amp);if(pan){pan.pan.value=Math.max(-1,Math.min(1,s.pan?.(emitter)||0));amp.connect(pan).connect(s.output(bus));}else amp.connect(s.output(bus));
   const record={src};active.add(record);last.set(token,now);src.onended=()=>{active.delete(record);src.disconnect();lp.disconnect();amp.disconnect();pan?.disconnect();};
   src.start(now,from,Math.min(length,b.duration-from));plays++;return true
  }
  function observe(w){
   const s=read();if(!s.on||!w.exposed||w.hp<=0||!w.moving||Math.hypot(w.x-s.player.x,w.y-s.player.y)>380)return;
   const stride=w.action==='Gallop'?24:19,step=Math.floor((w.travel||0)/stride),old=gait.get(w.id);if(old===step)return;gait.set(w.id,step);if(old===undefined)return;
   const i=(step+w.i*3+w.packId)%4;
   play('foot',w,{def:['foley',i*.4,.20,w.leader?.39:.28,380,.095,'fx'],rate:1+(i-1.5)*.035});
  }
  return {prepare,play,observe,stop,info:()=>({loaded:buffers.size,voices:active.size,plays,limited,failed})}
 }
 return {create}
});
