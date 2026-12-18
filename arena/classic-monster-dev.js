(() => {
  'use strict';
  const node = (tag, text) => {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    return el;
  };
  const option = (select, value, label) => {
    const item = node('option', label);
    item.value = value;
    select.append(item);
  };
  let active;
  function mount(c = {}) {
    active?.destroy();
    const panel = node('details'), launch = node('summary', 'Тест существ'), form = node('div');
    panel.className = 'lc-monster-dev';
    panel.setAttribute('aria-label','Classic DEV: тест существ');
    panel.append(launch,form);
    const field=(title,tag='select')=>{
      const wrap=node('label',title), input=node(tag);
      wrap.append(input);form.append(wrap);
      return input;
    };
    const creatures=field('Существо'), pose=field('Анимация'), camera=field('Камера'), speed=field('Скорость матча (DEV)'), collision=field('Показать коллизии','input');
    collision.type='checkbox';
    const formats=[['model','Модель'],['clip','Текущий клип'],['behavior','Поведение'],['threat','Угроза']];
    const status=node('p'), stats=node('dl'), values=new Map();
    status.setAttribute('role','status');
    for(const [k,label] of formats){
      const value=node('dd','—'); values.set(k,value);stats.append(node('dt',label),value);
    }
    form.append(stats,status);
    for (const [id,label] of [['match','Игровая'],['front','Спереди'],['side','Сбоку'],['back','Сзади'],['close','Крупно']]) option(camera,id,label);
    for(const m of [1,.75,.5,.25])option(speed,String(m),m+'×');
    let id='', listKey='', clipKey='', poseId='', interval, dead=false;
    function refresh(){
      if(dead)return;
      try {
        const raw=c.getCreatures?.(), rows=Array.isArray(raw)?raw:[];
        const list=[...new Map(rows.filter(x=>x?.id!=null && String(x.id)!=='').map(x=>[String(x.id),x.label||String(x.id)]))];
        const key=JSON.stringify(list);
        if(key!==listKey){
          listKey=key;creatures.replaceChildren();option(creatures,'','Выбрать существо');
          for(const [k,label] of list)option(creatures,k,label);
          if(!list.some(([k])=>k===id)){id='';poseId='';}
          creatures.value=id;creatures.disabled=!list.length;
        }
        const data=id?c.inspect?.(id):null;
        const clips=[...new Map((Array.isArray(data?.clips)?data.clips:[]).map(x=>typeof x==='string'?{id:x,label:x}:x).filter(x=>x?.id!=null && String(x.id)!=='').map(x=>[String(x.id),x.label||String(x.id)]))];
        const next=JSON.stringify(clips);
        if(next!==clipKey){
          clipKey=next;pose.replaceChildren();option(pose,'','Авто: поведение матча');
          for(const [k,label] of clips)option(pose,k,label);
          if(!clips.some(([k])=>k===poseId))poseId='';
          pose.value=poseId;pose.disabled=!clips.length||typeof c.onPose!=='function';
        }
        camera.disabled=!id||typeof c.onCamera!=='function';
        speed.disabled=typeof c.onSpeed!=='function';
        collision.disabled=!id||typeof c.onCollision!=='function';
        for(const [k,value] of values){
          const v=data?.[k], text=typeof v==='string'||typeof v==='number'?String(v):'—';
          if(value.textContent!==text)value.textContent=text;
        }
        if(status.dataset.error==='read'){status.textContent='';delete status.dataset.error;}
      }catch{status.dataset.error='read';status.textContent='Не удалось прочитать состояние матча.';}
    }
    function call(name,...args){
      if(dead)return;
      delete status.dataset.error;status.textContent='';
      try { Promise.resolve(c[name]?.(...args)).catch(()=>{if(!dead)status.textContent='Не удалось применить настройку.';}); }
      catch { status.textContent='Не удалось применить настройку.'; }
    }
    creatures.onchange=()=>{
      const previous=id;
      id=creatures.value;poseId='';pose.value='';
      if(previous&&previous!==id){call('onPose',null,previous);if(collision.checked)call('onCollision',false,previous);}
      call('onSelect',id||null);
      if(id&&collision.checked)call('onCollision',true,id);
      refresh();
    };
    pose.onchange=()=>{poseId=pose.value;call('onPose',poseId||null,id);};
    camera.onchange=()=>call('onCamera',camera.value,id);
    speed.onchange=()=>call('onSpeed',Number(speed.value));
    collision.onchange=()=>call('onCollision',collision.checked,id);
    panel.addEventListener('toggle',()=>{
      clearInterval(interval);
      if(panel.open&&!dead){refresh();interval=setInterval(refresh,250);}
    });
    panel.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&panel.open){panel.open=false;launch.focus();}
      e.stopPropagation();
    });
    for(const name of ['keyup','pointerdown','pointermove','pointerup','mousedown','mouseup','touchstart','touchmove','touchend','click','wheel'])panel.addEventListener(name,e=>e.stopPropagation());
    (c.target||document.body).append(panel);refresh();
    const api={refresh,destroy(){
      if(dead)return;
      dead=true;clearInterval(interval);panel.remove();
      if(active===api)active=null;
    }};
    active=api;
    return api;
  }
  window.ClassicMonsterDev=Object.freeze({mount});
})();
