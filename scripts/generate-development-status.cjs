// Usage: node generate-status.cjs TASK_QUEUE.md PROGRESS.md verified-facts.json output-directory
// verified-facts.json is an allowlisted public snapshot of facts checked against GitHub and live Cloudflare Pages.
const fs=require('node:fs'),path=require('node:path');
const clean=x=>String(x??'').replace(/[\r\n<>]/g,' ').trim();
function make(queue,progress,facts){
 const rows=queue.split(/\r?\n/),start=rows.findIndex(s=>s.startsWith('## Следом за текущей оптимизацией')),end=rows.findIndex(s=>s.startsWith('## Перспектива · ONLINE'));
 if(start<0||end<=start||!progress.trim())throw Error('Recheck source boundaries before changing status');
 const tasks=[];let group='';
 for(let i=start;i<end;i++){
  const l=rows[i];if(l.startsWith('## '))group=clean(l.slice(3));const r=l.match(/^- \[([xX ])\] \*\*(.+?)\*\*/);
  if(r){const title=clean(r[2].replace(/\.$/,'')),done=r[1].toLowerCase()==='x',active=Object.hasOwn(facts.active??{},title);tasks.push({title,group,state:done?'done':active?'active':'waiting',progress:done?'Проверено и выполнено.':active?clean(facts.active[title]):'',line:i+1});}
 }
 return {schema:1,updatedAt:facts.updatedAt,release:{version:clean(facts.release.version),label:clean(facts.release.label),commit:clean(facts.release.commit)},current:{title:clean(facts.current.title),stage:clean(facts.current.stage),progress:clean(facts.current.progress)},estimate:facts.estimate?clean(facts.estimate):null,tasks,history:facts.history.slice(0,12).map(x=>clean(x).slice(0,500)),tests:facts.tests.slice(0,15).map(x=>clean(x).slice(0,500)),blockers:facts.blockers.slice(0,15).map(x=>clean(x).slice(0,500)),sources:facts.sources};
}
function markdown(d){
 const buckets={done:0,active:0,waiting:0};
 for(const t of d.tasks)buckets[t.state]++;
 const f=new Intl.DateTimeFormat('ru',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Jerusalem'});
 const latest=f.format(new Date(d.updatedAt));
 const pct=d.tasks.length?(100*buckets.done/d.tasks.length).toLocaleString('ru',{maximumFractionDigits:1})+'%':'нет данных';
 const lines=(title,v)=>'\n## '+title+'\n\n'+v.map(x=>'- '+x).join('\n')+'\n';
 return '# LAST CITY Classic · статус разработки\n\n[Играть](https://last-city-classic.pages.dev/) · [Очередь](TASK_QUEUE.md) · [История проекта](PROGRESS.md) · [Данные игры](status-data.json)\n\n'+
 '**Опубликовано:** Classic '+d.release.version+' · '+d.release.label+'\n\n**Обновлено:** '+latest+' (Израиль)\n\n'+
 '**Очередь:** '+pct+' закрытых пунктов · '+buckets.done+' готово / '+buckets.active+' в работе / '+buckets.waiting+' ждут. Это не оценка готовности всей игры.\n\n'+
 '**Сейчас:** '+d.current.title+' · '+d.current.stage+' '+d.current.progress+'\n\n**Оценка времени:** '+(d.estimate??'нет подтверждённой оценки')+'\n'+
 lines('Очередь задач',d.tasks.map(t=>t.group+' · ['+t.title+'](https://github.com/xxxvampgirls-cmd/LAST-CITY-updates/blob/main/TASK_QUEUE.md#L'+t.line+') — '+({done:'готово',active:'в работе',waiting:'ожидает'}[t.state])+(t.progress?' · '+t.progress:'')))+
 lines('История обновлений',d.history)+lines('Проверки',d.tests)+lines('Блокеры и действия',d.blockers);
}
if(require.main===module){
 const [queue,progress,facts,dir]=process.argv.slice(2);
 const d=make(fs.readFileSync(queue,'utf8'),fs.readFileSync(progress,'utf8'),JSON.parse(fs.readFileSync(facts,'utf8')));
 fs.writeFileSync(path.join(dir,'status-data.json'),JSON.stringify(d,null,2)+'\n');
 fs.writeFileSync(path.join(dir,'STATUS.md'),markdown(d));
}
module.exports={make,markdown};
