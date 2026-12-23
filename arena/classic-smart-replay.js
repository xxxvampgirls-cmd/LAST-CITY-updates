/* Actual owner-view positional replay. Never reruns or mutates game simulation. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.ClassicSmartReplay=a})(globalThis,()=>{
 const KEY='classic-smart-replay-v1',MAX_BYTES=160000,STEP=.2,PRE=4,POST=3,LIMIT=3;
 const weight=Object.freeze({kill:4,death:3,tower:5,bridge:6,lord:8,base:9});
 const num=n=>Math.round(n*1000)/1000,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const known=k=>Object.hasOwn(weight,k);
 function points(xs,max){return Array.isArray(xs)?xs.slice(0,max).filter(p=>Array.isArray(p)&&p.slice(0,2).every(Number.isFinite)).map(p=>p.slice(0,3).map(num)):[]}
 function mapCopy(m){return {size:clamp(Number(m?.size)||3000,200,10000),paths:(m?.paths||[]).slice(0,3).map(p=>points(p,48)),river:points(m?.river,48),bush:points(m?.bush,80)}}
 function rows(list,max){return (Array.isArray(list)?list:[]).slice(0,max).filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&[0,1,2].includes(x[1])&&typeof x[2]==='string'&&[x[3],x[4],x[5]].every(Number.isFinite)).map(x=>[x[0].slice(0,30),x[1],x[2].slice(0,12),Math.round(x[3]),Math.round(x[4]),clamp(Math.round(x[5]),0,100)])}
 const rank=(a,b)=>weight[b.event.kind]-weight[a.event.kind]||b.event.t-a.event.t;
 function create(map){
  const terrain=mapCopy(map);let ring=[],last=-Infinity,pending=null,clips=[];
  const complete=()=>{
   if(!pending)return;
   if(pending.frames.length>=2)clips.push({event:pending.event,frames:pending.frames});
   clips.sort(rank);clips=clips.slice(0,LIMIT);pending=null;
  };
  function capture(t,snapshot,force=false){
   if(!Number.isFinite(t)||t<=last||(t<last+STEP-.001&&!force))return false;
   const d=snapshot(),f={t:num(t),units:rows(d?.units,70),structures:rows(d?.structures,24)};
   last=t;ring.push(f);ring=ring.filter(k=>k.t>=t-PRE-.01);
   if(pending){if(f.t<=pending.end+.001)pending.frames.push(f);if(f.t>=pending.end-.001||pending.frames.length>=41)complete()}
   return true;
  }
  function mark(t,kind,x,y,team){
   if(!known(kind)||!Number.isFinite(t)||!Number.isFinite(x)||!Number.isFinite(y)||!ring.length)return false;
   const event={kind,t:num(t),x:Math.round(x),y:Math.round(y),team:[0,1,2].includes(team)?team:2};
   if(pending&&t-pending.event.t<=2){
    if(weight[kind]>weight[pending.event.kind])pending.event=event;
    pending.end=Math.min(pending.start+7.8,Math.max(pending.end,t+POST));return true;
   }
   if(pending)complete();
   pending={event,frames:ring.filter(f=>f.t>=t-PRE),start:Math.max(0,t-PRE),end:t+POST};return true;
  }
  function finish(t){complete();const result={v:1,map:terrain,clips:clips.slice().sort(rank),ended:num(t)};
   while(result.clips.length&&JSON.stringify(result).length>MAX_BYTES)result.clips.pop();return result;
  }
  return {capture,mark,finish,due:t=>Number.isFinite(t)&&t>=last+STEP-.001}
 }
 function at(clip,t){
  const fs=clip?.frames;if(!fs?.length)return null;
  let i=0;while(i+1<fs.length&&fs[i+1].t<=t)i++;
  const a=fs[i],b=fs[i+1];if(!b)return a;
  const mix=clamp((t-a.t)/(b.t-a.t),0,1),next=new Map(b.units.map(x=>[x[0],x]));
  return {t:num(t),structures:a.structures,units:a.units.map(u=>{const v=next.get(u[0]);return v&&v[1]===u[1]&&v[2]===u[2]?[u[0],u[1],u[2],u[3]+(v[3]-u[3])*mix,u[4]+(v[4]-u[4])*mix,u[5]]:u})};
 }
 function valid(r){
  const line=(p,max)=>Array.isArray(p)&&p.length<=max&&p.every(x=>Array.isArray(x)&&x.length>=2&&x.length<=3&&x.every(Number.isFinite));
  const units=(p,max)=>Array.isArray(p)&&p.length<=max&&p.every(x=>Array.isArray(x)&&x.length===6&&typeof x[0]==='string'&&[0,1,2].includes(x[1])&&typeof x[2]==='string'&&x.slice(3).every(Number.isFinite));
  return r?.v===1&&Number.isFinite(r.ended)&&Number.isFinite(r.map?.size)&&r.map.size>=200&&r.map.size<=10000&&Array.isArray(r.map.paths)&&r.map.paths.length<=3&&r.map.paths.every(x=>line(x,48))&&line(r.map.river,48)&&line(r.map.bush,80)&&Array.isArray(r.clips)&&r.clips.length<=LIMIT&&r.clips.every(c=>known(c.event?.kind)&&[c.event.t,c.event.x,c.event.y].every(Number.isFinite)&&Array.isArray(c.frames)&&c.frames.length>=2&&c.frames.length<=41&&c.frames.every((f,i)=>Number.isFinite(f.t)&&(!i||f.t>c.frames[i-1].t)&&units(f.units,70)&&units(f.structures,24)));
 }
 function save(storage,record){try{const raw=JSON.stringify(record);if(!valid(record)||!record.clips.length||raw.length>MAX_BYTES)return false;storage.setItem(KEY,raw);return true}catch{return false}}
 function load(storage){try{const raw=storage.getItem(KEY);if(!raw||raw.length>MAX_BYTES)return null;const r=JSON.parse(raw);return valid(r)?r:null}catch{return null}}
 const labels={ru:{title:'Тактический повтор · лучшие моменты',kill:'Устранение героя',death:'Гибель героя',tower:'Башня разрушена',bridge:'Мост разрушен',lord:'Захват Лорда',base:'Разрушение базы',play:'▶ Повтор',pause:'Ⅱ Пауза',note:'Реальные позиции в матче, без повторного начисления наград.'},en:{title:'Tactical replay · highlights',kill:'Hero takedown',death:'Hero defeated',tower:'Tower destroyed',bridge:'Bridge destroyed',lord:'Lord captured',base:'Base destroyed',play:'▶ Replay',pause:'Ⅱ Pause',note:'Recorded match positions, no duplicate rewards.'}};
 let disposeMount=null;
 function mount(host,record,language='ru'){
  disposeMount?.();disposeMount=null;
  if(!host||!valid(record)||!record.clips.length)return;
  const d=host.ownerDocument,win=d.defaultView,el=(tag,text)=>{const n=d.createElement(tag);if(text)n.textContent=text;return n};
  let L=labels[language==='en'?'en':'ru'];const box=el('details'),summary=el('summary',L.title);box.className='lcSmartReplay';box.append(summary);
  const select=el('select');select.setAttribute('aria-label',L.title);record.clips.forEach((c,i)=>{const n=el('option',L[c.event.kind]+' · '+stamp(c.event.t));n.value=String(i);select.append(n)});
  const canvas=el('canvas');canvas.width=336;canvas.height=236;canvas.setAttribute('aria-label',L.title);
  const tools=el('div');tools.className='lcReplayControls';const button=el('button',L.play);button.type='button';
  const slider=el('input');slider.type='range';slider.min='0';slider.max='1000';slider.value='0';slider.setAttribute('aria-label',L.title);
  const clock=el('span','');tools.append(button,slider,clock);const note=el('small',L.note);box.append(select,canvas,tools,note);host.append(box);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  let clip=record.clips[0],time=clip.frames[0].t,playing=false,prev=0,raf=0;
  const start=()=>clip.frames[0].t,end=()=>clip.frames.at(-1).t;
  const stop=()=>{playing=false;button.textContent=L.play;if(raf)win.cancelAnimationFrame(raf);raf=0;prev=0};
  function paint(){
   const f=at(clip,time),m=record.map,w=canvas.width,h=canvas.height,k=Math.min(w,h)/m.size,ox=(w-m.size*k)/2,oy=(h-m.size*k)/2;
   ctx.clearRect(0,0,w,h);ctx.fillStyle='#152d2c';ctx.fillRect(0,0,w,h);
   const line=(p,color,width)=>{if(!p.length)return;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();p.forEach((v,i)=>{const x=ox+v[0]*k,y=oy+v[1]*k;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()};
   for(const p of m.paths)line(p,'#a7a17c',6);
   line(m.river,'#42849b',12);
   ctx.fillStyle='#38664c';for(const p of m.bush){ctx.beginPath();ctx.arc(ox+p[0]*k,oy+p[1]*k,Math.max(1,p[2]*k||2),0,Math.PI*2);ctx.fill()}
   const team=['#74c7ff','#ff817b','#f4d88a'];
   for(const u of f?.structures||[]){ctx.globalAlpha=u[5]>0?1:.28;ctx.fillStyle=team[u[1]];ctx.fillRect(ox+u[3]*k-3,oy+u[4]*k-3,6,6)}ctx.globalAlpha=1;
   for(const u of f?.units||[]){const x=ox+u[3]*k,y=oy+u[4]*k,r=u[2]==='hero'?4.5:u[2]==='pet'?2.8:1.8;ctx.fillStyle=team[u[1]];ctx.globalAlpha=u[5]>0?1:.22;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();if(u[2]==='hero'){ctx.strokeStyle=u[0]==='player'?'#fff4cb':'#172d2c';ctx.lineWidth=u[0]==='player'?2:1;ctx.stroke()}}ctx.globalAlpha=1;
   const ev=clip.event;if(Math.abs(time-ev.t)<1.1){ctx.strokeStyle='#ffe5a2';ctx.lineWidth=2;ctx.beginPath();ctx.arc(ox+ev.x*k,oy+ev.y*k,8+Math.abs(time-ev.t)*4,0,Math.PI*2);ctx.stroke()}
   slider.value=String(Math.round((time-start())/Math.max(.01,end()-start())*1000));clock.textContent=stamp(time);box.dataset.replayTime=num(time);
  }
  function tick(now){if(!playing||!box.isConnected||!box.open){stop();return}if(prev)time=Math.min(end(),time+(now-prev)/1000);prev=now;paint();if(time>=end())stop();else raf=win.requestAnimationFrame(tick)}
  button.onclick=()=>{if(playing){stop();return}if(time>=end())time=start();playing=true;button.textContent=L.pause;raf=win.requestAnimationFrame(tick)};
  select.onchange=()=>{stop();clip=record.clips[Number(select.value)]||record.clips[0];time=start();paint()};
  slider.oninput=()=>{stop();time=start()+(end()-start())*Number(slider.value)/1000;paint()};
  box.addEventListener('toggle',()=>{if(!box.open)stop();else paint()});
  const refresh=()=>{L=labels[d.documentElement.lang==='en'?'en':'ru'];summary.textContent=L.title;for(let i=0;i<select.options.length;i++)select.options[i].textContent=L[record.clips[i].event.kind]+' · '+stamp(record.clips[i].event.t);for(const n of [select,canvas,slider])n.setAttribute('aria-label',L.title);button.textContent=playing?L.pause:L.play;note.textContent=L.note};
  d.addEventListener('classiclanguagechange',refresh);disposeMount=()=>{stop();d.removeEventListener('classiclanguagechange',refresh);};
  paint();return {stop};
 }
 function stamp(t){const s=Math.max(0,Math.floor(t));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
 return {create,at,save,load,mount,MAX_BYTES};
});
