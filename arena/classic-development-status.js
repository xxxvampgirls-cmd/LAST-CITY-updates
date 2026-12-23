(function (root) {
 'use strict';
 const source=lang=>'https://raw.githubusercontent.com/xxxvampgirls-cmd/LAST-CITY-updates/main/status-data'+(lang==='en'?'.en':'')+'.json';
 const key=lang=>'lc-development-status-v1'+(lang==='en'?'-en':'');
 const str=(v,n=500)=>typeof v==='string'&&v.length<=n;
 const version=/^\d+(?:\.\d+){1,3}$/;
 const compare=(a,b)=>{
  if(!version.test(a)||!version.test(b))return null;
  const x=a.split('.').map(Number),y=b.split('.').map(Number);
  for(let i=0;i<Math.max(x.length,y.length);i++)if((x[i]||0)!==(y[i]||0))return (x[i]||0)<(y[i]||0)?-1:1;
  return 0;
 };
 function count(tasks){
  const done=tasks.filter(t=>t.state==='done').length,active=tasks.filter(t=>t.state==='active').length,total=tasks.length;
  return {done,active,waiting:total-done-active,total,percent:total?Math.round(done*1000/total)/10:null};
 }
 const bounded=(x,n,valid)=>Array.isArray(x)&&x.length<=n&&x.every(valid);
 const valid=d=>d&&d.schema===1&&str(d.updatedAt,35)&&Number.isFinite(Date.parse(d.updatedAt))&&
  str(d.release?.version,30)&&version.test(d.release.version)&&str(d.release.label)&&
  str(d.current?.title)&&str(d.current.stage)&&str(d.current.progress)&&
  (d.estimate===null||str(d.estimate))&&
  bounded(d.tasks,120,t=>t&&str(t.title,150)&&str(t.group,130)&&str(t.progress,360)&&['done','active','waiting'].includes(t.state))&&
  bounded(d.history,12,v=>str(v,500))&&bounded(d.tests,15,v=>str(v,500))&&bounded(d.blockers,15,v=>str(v,500));
 function mount(node){
  if(!node)return;
  const installed=node.dataset.installed??'';
  let lang=root.document.documentElement.lang==='en'?'en':'ru';
  const tr=(ru,en)=>lang==='en'?en:ru;
  const auto=root.document,append=(n,tag,txt)=>{const a=auto.createElement(tag);a.textContent=txt;n.append(a);return a};
  const section=append(node,'details','');section.className='lc-development';section.setAttribute('data-i18n-skip','');
  const summary=append(section,'summary',tr('Обновления и разработка','Updates & development'));
  const main=append(section,'div','');main.className='lc-development-body';
  const local=append(main,'p',tr('Установленная версия: ','Installed version: ')+(installed||tr('не определена','unknown')));
  local.className='lc-dev-installed';
  const refresh=append(main,'button',tr('Обновить статус','Refresh status'));refresh.type='button';refresh.className='lc-dev-refresh';
  const note=append(main,'p','');note.setAttribute('role','status');
  const out=append(main,'div','');out.className='lc-dev-report';
  const link=append(main,'a',tr('Полная очередь на GitHub','Full queue on GitHub'));link.href='https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md';link.target='_blank';link.rel='noopener noreferrer';
  let data,request;
  function cached(){data=undefined;try{const value=JSON.parse(root.localStorage.getItem(key(lang))||'null');if(valid(value))data=value}catch{}}
  cached();
  function draw(){
   out.replaceChildren();if(!data)return;
   const n=count(data.tasks), newer=compare(installed,data.release.version);
   append(out,'p',tr('Опубликована: ','Published: ')+data.release.version+' · '+data.release.label);
   append(out,'p',newer===-1?tr('Доступно новое обновление','New update available'):newer===0?tr('Версии совпадают','Versions match'):tr('Не удалось подтвердить наличие обновления','Could not confirm update availability'));
   append(out,'h4',data.current.title);
   append(out,'p',data.current.stage+' '+data.current.progress);
   append(out,'p',tr('Закрыто ','Completed ')+n.done+tr(' из ',' of ')+n.total+tr(' · В работе ',' · Active ')+n.active+tr(' · Ожидают ',' · Waiting ')+n.waiting);
   if(n.percent!==null){const m=append(out,'progress','');m.setAttribute('aria-label',tr('Доля закрытых пунктов очереди','Completed share of queue'));m.max=100;m.value=n.percent;append(out,'p',n.percent.toLocaleString(lang)+tr('% закрытых пунктов, не готовность игры.','% of queue items completed, not overall game readiness.'))}
   append(out,'p',tr('Оценка времени: ','Estimated time: ')+(data.estimate||tr('нет подтверждённой оценки','No verified estimate')));
   const time=new Intl.DateTimeFormat(lang,{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Jerusalem'}).format(new Date(data.updatedAt));append(out,'p',tr('Данные на ','Updated ')+time+tr(' (Израиль)',' (Israel)'));
   const labels={done:tr('Готово','Done'),active:tr('В работе','Active'),waiting:tr('Ожидает','Waiting')};
   function list(title,entries){
    const d=append(out,'details','');append(d,'summary',title);const ul=append(d,'ul','');for(const e of entries)append(ul,'li',e);
   }
   list(tr('Полная очередь','Full queue'),data.tasks.map(t=>t.group+' · '+t.title+' — '+labels[t.state]+(t.progress?' · '+t.progress:'')));
   list(tr('История обновлений','Update history'),data.history);
   list(tr('Результаты проверок','Test results'),data.tests);
   list(tr('Блокеры и действия','Blockers and actions'),data.blockers.length?data.blockers:[tr('Требуемых действий не зафиксировано.','No required actions recorded.')]);
  }
  async function load(){
   if(!section.open||request)return;
   draw();note.textContent=tr('Проверяю статус…','Checking status…');refresh.disabled=true;
   const c=new AbortController(),requestedLang=lang;request=c;const timeout=root.setTimeout(()=>c.abort(),5500);
   try{
    const res=await root.fetch(source(requestedLang),{credentials:'omit',cache:'no-store',signal:c.signal,referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('status '+res.status);
    const raw=await res.text();
    if(raw.length>65_536)throw Error('large status');
    const next=JSON.parse(raw);if(!valid(next))throw Error('invalid status');
    if(!section.open||!section.isConnected||requestedLang!==lang||request!==c)return;
    data=next;try{root.localStorage.setItem(key(requestedLang),JSON.stringify(data))}catch{}
    draw();note.textContent=tr('Статус обновлён','Status updated');
   }catch{
    if(section.open&&section.isConnected&&requestedLang===lang&&request===c)note.textContent=data?tr('Нет связи. Показаны последние сохранённые данные.','Offline. Showing last saved data.'):tr('Не удалось загрузить статус. Попробуй ещё раз.','Could not load status. Try again.');
   }finally{root.clearTimeout(timeout);if(request===c){request=null;refresh.disabled=false;}}
  }
  section.addEventListener('toggle',()=>{if(section.open)load();else request?.abort()});
  refresh.addEventListener('click',load);
  function languageChanged(){
   if(!section.isConnected){auto.removeEventListener('classiclanguagechange',languageChanged);request?.abort();return;}
   const next=auto.documentElement.lang==='en'?'en':'ru';if(next===lang)return;
   request?.abort();request=null;lang=next;refresh.disabled=false;note.textContent='';cached();
   summary.textContent=tr('Обновления и разработка','Updates & development');
   local.textContent=tr('Установленная версия: ','Installed version: ')+(installed||tr('не определена','unknown'));
   refresh.textContent=tr('Обновить статус','Refresh status');link.textContent=tr('Полная очередь на GitHub','Full queue on GitHub');
   draw();if(section.open)load();
  }
  auto.addEventListener('classiclanguagechange',languageChanged);
 }
 const api=Object.freeze({compare,count,valid,mount,source,key});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicDevelopmentStatus=api;
})(globalThis);
