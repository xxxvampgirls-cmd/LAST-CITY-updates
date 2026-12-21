(function (root) {
 'use strict';
 const source='https://raw.githubusercontent.com/xxxvampgirls-cmd/LAST-CITY-updates/main/status-data.json';
 const key='lc-development-status-v1';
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
  const auto=root.document,append=(n,tag,txt)=>{const a=auto.createElement(tag);a.textContent=txt;n.append(a);return a};
  const section=append(node,'details','');section.className='lc-development';
  append(section,'summary','Обновления и разработка');
  const main=append(section,'div','');main.className='lc-development-body';
  const local=append(main,'p','Установленная версия: '+(installed||'не определена'));
  local.className='lc-dev-installed';
  const refresh=append(main,'button','Обновить статус');refresh.type='button';refresh.className='lc-dev-refresh';
  const note=append(main,'p','');note.setAttribute('role','status');
  const out=append(main,'div','');out.className='lc-dev-report';
  const link=append(main,'a','Полная очередь на GitHub');link.href='https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md';link.target='_blank';link.rel='noopener noreferrer';
  let data,request;
  try{const value=JSON.parse(root.localStorage.getItem(key)||'null');if(valid(value))data=value}catch{}
  function draw(){
   out.replaceChildren();if(!data)return;
   const n=count(data.tasks), newer=compare(installed,data.release.version);
   append(out,'p','Опубликована: '+data.release.version+' · '+data.release.label);
   append(out,'p',newer===-1?'Доступно новое обновление':newer===0?'Версии совпадают':'Не удалось подтвердить наличие обновления');
   append(out,'h4',data.current.title);
   append(out,'p',data.current.stage+' '+data.current.progress);
   append(out,'p','Закрыто '+n.done+' из '+n.total+' · В работе '+n.active+' · Ожидают '+n.waiting);
   if(n.percent!==null){const m=append(out,'progress','');m.setAttribute('aria-label','Доля закрытых пунктов очереди');m.max=100;m.value=n.percent;append(out,'p',n.percent.toLocaleString('ru')+'% закрытых пунктов, не готовность игры.')}
   append(out,'p','Оценка времени: '+(data.estimate||'нет подтверждённой оценки'));
   const time=new Intl.DateTimeFormat('ru',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Jerusalem'}).format(new Date(data.updatedAt));append(out,'p','Данные на '+time+' (Израиль)');
   const labels={done:'Готово',active:'В работе',waiting:'Ожидает'};
   function list(title,entries){
    const d=append(out,'details','');append(d,'summary',title);const ul=append(d,'ul','');for(const e of entries)append(ul,'li',e);
   }
   list('Полная очередь',data.tasks.map(t=>t.group+' · '+t.title+' — '+labels[t.state]+(t.progress?' · '+t.progress:'')));
   list('История обновлений',data.history);
   list('Результаты проверок',data.tests);
   list('Блокеры и действия',data.blockers.length?data.blockers:['Требуемых действий не зафиксировано.']);
  }
  async function load(){
   if(!section.open||request)return;
   draw();note.textContent='Проверяю статус…';refresh.disabled=true;
   const c=new AbortController();request=c;const timeout=root.setTimeout(()=>c.abort(),5500);
   try{
    const res=await root.fetch(source,{credentials:'omit',cache:'no-store',signal:c.signal,referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error('status '+res.status);
    const raw=await res.text();
    if(raw.length>65_536)throw Error('large status');
    const next=JSON.parse(raw);if(!valid(next))throw Error('invalid status');
    if(!section.open||!section.isConnected)return;
    data=next;try{root.localStorage.setItem(key,JSON.stringify(data))}catch{}
    draw();note.textContent='Статус обновлён';
   }catch{
    if(section.open&&section.isConnected)note.textContent=data?'Нет связи. Показаны последние сохранённые данные.':'Не удалось загрузить статус. Попробуй ещё раз.';
   }finally{root.clearTimeout(timeout);request=null;refresh.disabled=false;}
  }
  section.addEventListener('toggle',()=>{if(section.open)load();else request?.abort()});
  refresh.addEventListener('click',load);
 }
 const api=Object.freeze({compare,count,valid,mount});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicDevelopmentStatus=api;
})(globalThis);
