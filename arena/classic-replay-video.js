/* Optional real rendered highlights. Never reruns the simulation or records hidden state. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicReplayVideo=api})(globalThis,root=>{
 'use strict';
 const KEY='classic.replay.video',DB='classic-replay-video-v1',MAX=12*1024*1024,SEGMENT=4,weights={kill:4,death:3,tower:5,bridge:6,lord:8,base:9};
 const rank=(a,b)=>weights[b.kind]-weights[a.kind]||b.t-a.t;
 function mark(events,t,kind){
  if(!Number.isFinite(t)||!Object.hasOwn(weights,kind))return events;
  if(events.some(e=>e.kind===kind&&Math.abs(e.t-t)<.05))return events;
  const near=events.find(e=>Math.abs(e.t-t)<=2);
  return (near?(weights[kind]>weights[near.kind]?events.filter(e=>e!==near).concat({t,kind}):events):events.concat({t,kind})).slice().sort(rank).slice(0,3);
 }
 function retain(segments,events,now){
  const keep=segments.filter(s=>s.end>=now-6||events.some(e=>s.end>=e.t-4&&s.start<=e.t+5));
  // Discard oldest unmarked data first under pressure, never exceed budget.
  let bytes=keep.reduce((n,s)=>n+s.blob.size,0);
  while(keep.length>15||bytes>MAX){let i=keep.findIndex(s=>!events.some(e=>s.end>=e.t-4&&s.start<=e.t+5));if(i<0)i=0;bytes-=keep[i].blob.size;keep.splice(i,1)}
  return keep;
 }
 function select(segments,record){
  return (record?.clips||[]).map(c=>({event:c.event,segments:segments.filter(s=>s.end>c.frames[0].t&&s.start<c.frames.at(-1).t).sort((a,b)=>a.start-b.start)})).filter(c=>c.segments.length);
 }
 const supported=()=>typeof root.MediaRecorder==='function'&&typeof root.HTMLCanvasElement?.prototype?.captureStream==='function'&&!!root.indexedDB;
 function open(){return new Promise((resolve,reject)=>{if(!root.indexedDB){reject(Error('Unavailable'));return}const q=root.indexedDB.open(DB,1);q.onupgradeneeded=()=>q.result.createObjectStore('matches');q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Storage blocked'))})}
 async function save(data){let db;try{db=await open();await new Promise((resolve,reject)=>{const tx=db.transaction('matches','readwrite');tx.objectStore('matches').put(data,'last');tx.oncomplete=resolve;tx.onerror=tx.onabort=()=>reject(tx.error)});return true}catch{return false}finally{db?.close()}}
 async function load(id){if(typeof id!=='string')return null;let db;try{db=await open();return await new Promise((resolve,reject)=>{const q=db.transaction('matches','readonly').objectStore('matches').get('last');q.onsuccess=()=>resolve(q.result?.id===id?q.result:null);q.onerror=()=>reject(q.error)})}catch{return null}finally{db?.close()}}
 function create(canvas){
  if(!supported()||!canvas?.captureStream)return null;
  const id=root.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2);
  let stream,active=null,segments=[],events=[],clock=0,closed=false,failed=false,closing=null;
  function release(){stream?.getTracks().forEach(t=>t.stop());stream=null}
  function end(){if(!active)return Promise.resolve();const a=active;active=null;clearTimeout(a.timer);closing=a.done;try{if(a.rec.state!=='inactive')a.rec.stop()}catch{a.resolve()}return a.done}
  function start(t){
   try{
    stream??=canvas.captureStream(15);
    const type=['video/webm;codecs=vp8','video/webm','video/mp4'].find(m=>root.MediaRecorder.isTypeSupported(m));
    const rec=new root.MediaRecorder(stream,{...(type?{mimeType:type}:{}),videoBitsPerSecond:1000000});
    const a={rec,start:t,chunks:[],done:null,resolve:null,timer:0};a.done=new Promise(r=>a.resolve=r);active=a;
    rec.ondataavailable=e=>{if(e.data.size)a.chunks.push(e.data)};
    rec.onerror=()=>{clearTimeout(a.timer);failed=true;closed=true;release();a.resolve()};
    rec.onstop=()=>{const blob=new Blob(a.chunks,{type:rec.mimeType});if(!failed&&blob.size>1000&&blob.size<MAX&&clock>a.start)segments=retain(segments.concat({start:a.start,end:clock,blob}),events,clock);a.resolve()};
    rec.start();a.timer=setTimeout(()=>{if(active===a)end()},6500);
   }catch{failed=true;closed=true;active=null;release()}
  }
  function tick(t,visible=true){
   if(closed||!Number.isFinite(t)||t<clock)return;clock=t;
   if(!visible){if(active)end();release();return}
   if(active&&t-active.start>=SEGMENT){end();return}
   if(!active&&!closing)start(t);
   if(closing){const p=closing;p.then(()=>{if(closing===p)closing=null})}
  }
  function event(t,kind){events=mark(events,t,kind);segments=retain(segments,events,clock)}
  const hidden=()=>{if(root.document?.hidden){end();release()}};root.document?.addEventListener('visibilitychange',hidden);
  function detach(){root.document?.removeEventListener('visibilitychange',hidden)}
  async function finish(record){closed=true;detach();await end();await closing;release();const clips=select(segments,record);segments=[];return clips.length?save({id,clips}):false}
  function cancel(){closed=true;failed=true;detach();end();release();segments=[]}
  return {id,tick,mark:event,finish,cancel};
 }
 function enabled(){try{return supported()&&root.localStorage.getItem(KEY)==='1'}catch{return false}}
 const labels={ru:{setting:'Запись 3D-повторов · следующий матч (доп. нагрузка)',title:'3D-повтор · реальные кадры боя',part:'Фрагмент',download:'Скачать фрагмент',note:'Видео с игровой камеры, без звука. Запись на этом устройстве может снизить FPS.'},en:{setting:'Record 3D highlights · next match (extra load)',title:'3D replay · actual match footage',part:'Part',download:'Download part',note:'Game camera footage, no audio. Recording on this device may reduce FPS.'}};
 const lang=()=>labels[root.document?.documentElement.lang==='en'?'en':'ru'];
 function install(){
  const doc=root.document,toolbar=doc?.querySelector('main .toolbar');if(!toolbar||!supported()||doc.getElementById('classicReplayVideoSetting'))return;
  const label=doc.createElement('label'),input=doc.createElement('input'),txt=doc.createTextNode(lang().setting);input.id='classicReplayVideoSetting';input.type='checkbox';input.checked=enabled();input.onchange=()=>{try{root.localStorage.setItem(KEY,input.checked?'1':'0')}catch{input.checked=false}};label.append(input,txt);toolbar.insertBefore(label,doc.getElementById('resumeMenu'));
  doc.addEventListener('classiclanguagechange',()=>txt.nodeValue=lang().setting);
 }
 let cleanup=null,mountVersion=0;
 function dispose(){mountVersion++;cleanup?.();cleanup=null}
 async function mount(host,record,pending){
  dispose();const version=mountVersion;if(!host||!record?.visualId)return;
  if(pending)await pending.catch(()=>false);const saved=await load(record.visualId);if(version!==mountVersion||!host.isConnected||!saved?.clips?.length)return;
  const doc=host.ownerDocument,box=doc.createElement('details'),title=doc.createElement('summary'),video=doc.createElement('video'),nav=doc.createElement('div'),dropdown=doc.createElement('select'),prev=doc.createElement('button'),next=doc.createElement('button'),part=doc.createElement('span'),download=doc.createElement('a'),note=doc.createElement('small');
  box.className='lcReplayVideo';box.style.cssText='margin:8px 0;max-width:100%;text-align:center';title.style.cssText='cursor:pointer;padding:8px;border:1px solid #b99b5e77;border-radius:6px;background:#15292c';
  title.textContent=lang().title;video.controls=true;video.playsInline=true;video.preload='metadata';video.muted=true;video.style.cssText='width:100%;max-height:30vh;object-fit:contain;background:#0b1819';
  nav.style.cssText='display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap';prev.type=next.type='button';prev.textContent='◀';next.textContent='▶';nav.append(prev,part,next,download);note.textContent=lang().note;box.append(title,dropdown,video,nav,note);host.append(box);
  const options=record.clips.map(c=>c.event);let clip=saved.clips[0],i=0,url=null;
  for(const c of saved.clips){const n=doc.createElement('option'),idx=options.findIndex(e=>e.kind===c.event.kind&&e.t===c.event.t);n.value=String(saved.clips.indexOf(c));n.textContent=host.querySelector('details select')?.options[idx]?.textContent||c.event.kind+' · '+Math.floor(c.event.t)+'s';dropdown.append(n)}
  function show(play=false){if(url)root.URL.revokeObjectURL(url);const s=clip.segments[i];url=root.URL.createObjectURL(s.blob);video.src=url;download.href=url;download.download='LAST-CITY-highlight-'+clip.event.kind+'-'+(i+1)+(s.blob.type.includes('mp4')?'.mp4':'.webm');part.textContent=lang().part+' '+(i+1)+' / '+clip.segments.length;download.textContent=lang().download;prev.disabled=i===0;next.disabled=i===clip.segments.length-1;if(play)video.play().catch(()=>{})}
  box.addEventListener('toggle',()=>{if(!box.open)video.pause()});
  dropdown.onchange=()=>{clip=saved.clips[+dropdown.value];i=0;show()};prev.onclick=()=>{if(i>0){i--;show()}};next.onclick=()=>{if(i<clip.segments.length-1){i++;show()}};video.onended=()=>{if(i<clip.segments.length-1){i++;show(true)}};
  const refresh=()=>{title.textContent=lang().title;note.textContent=lang().note;part.textContent=lang().part+' '+(i+1)+' / '+clip.segments.length;download.textContent=lang().download;for(const c of saved.clips){const idx=options.findIndex(e=>e.kind===c.event.kind&&e.t===c.event.t);dropdown.options[saved.clips.indexOf(c)].textContent=host.querySelector('details select')?.options[idx]?.textContent||c.event.kind}};
  doc.addEventListener('classiclanguagechange',refresh);
  const obs=new MutationObserver(()=>{if(!box.isConnected)dispose()});obs.observe(doc.body,{childList:true,subtree:true});
  cleanup=()=>{obs.disconnect();doc.removeEventListener('classiclanguagechange',refresh);video.pause();video.removeAttribute('src');video.load();if(url)root.URL.revokeObjectURL(url);box.remove()};
  show();
 }
 return {create,mark,retain,select,load,enabled,install,mount,dispose};
});
