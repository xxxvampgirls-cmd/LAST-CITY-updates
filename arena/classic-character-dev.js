(() => {
 "use strict";
 let active;
 const el = (tag, text) => {
   const node = document.createElement(tag);
   if (text != null) node.textContent = text;
   return node;
 };
 function mount(c = {}) {
   active?.destroy();
   const heroes = new Map((c.heroes || []).map(h => [String(h.id), h]));
   const panel = el("section"), body = el("div"), launch = el("button", "Тест героев");
   panel.className = "lc-character-dev";
   panel.setAttribute("aria-label", "Тестирование героев Classic DEV");
   body.id = "lc-character-dev-controls";
   body.hidden = true;
   launch.type = "button";
   launch.setAttribute("aria-controls", body.id);
   launch.setAttribute("aria-expanded", "false");
   function option(select, value, label) {
     const o = el("option", label);
     o.value = value;
     select.append(o);
     return o;
   }
   function field(label) {
     const l = el("label", label), input = el("select");
     l.append(input); body.append(l);
     return input;
   }
   const pick = field("Герой"), clip = field("Анимация"), camera = field("Камера"), speed = field("Скорость теста");
   const filterLabel=el("label","Поиск анимации"),filter=el("input"),count=el("small");
   filter.type="search";filter.placeholder="Название или ID клипа";filter.autocomplete="off";
   count.setAttribute("aria-live","polite");
   filterLabel.append(filter,count);body.insertBefore(filterLabel,clip.parentNode);
   option(pick, "", "Выбрать героя").disabled = true;
   for (const [side, text] of [["ally","Союзники"],["enemy","Противники"]]) {
     const group = el("optgroup"); group.label = text;
     for (const [id,h] of heroes) if ((h.side === "enemy" ? "enemy" : "ally") === side) option(group,id,h.label || h.name || id);
     if (group.children.length) pick.append(group);
   }
   for (const [id,label] of [["match","Игровая"],["front","Спереди"],["side","Сбоку"],["back","Сзади"],["close","Крупно"]]) option(camera,id,label);
   for (const v of [1,.75,.5,.25]) option(speed,String(v),v+"×");
   const phaseLabel=el("label","Кадр клипа"),phase=el("input"),resume=el("button","Проиграть");
   phase.type="range";phase.min="0";phase.max="100";phase.step="1";phase.value="0";phase.disabled=true;
   resume.type="button";resume.disabled=true;phaseLabel.append(phase,resume);body.append(phaseLabel);
   const foxClip=field("Движение лисёнка");
   const foxLabel=el("small");foxLabel.className="lc-character-dev-fox-label";
   foxLabel.setAttribute("aria-live","polite");foxClip.parentNode.insertBefore(foxLabel,foxClip);
   const oldFoxClips=[["idle","Ожидание"],["idle_alt","Смотрит"],["walk","Шаг"],["run","Бег"],["attack","Атака"],["jump","Прыжок"],["sit","Сидит"],["assist","Внимание"]].map(([id,label])=>({id,label}));
   function foxOptions(list, old) {
     foxClip.replaceChildren();
     option(foxClip,"","Авто: спутник в матче");
     const rows=clipRows(list);
     for (const row of rows) option(foxClip,row.id,row.label);
     if(rows.some(row=>row.id===old)) foxClip.value=old;
     foxClip.disabled=!rows.length;
   }
   let foxRevision=0;
   async function refreshFox(){
     const token=++foxRevision,current=hero, old=foxClip.value;
     foxLabel.textContent="";
     if(!c.foxFor){foxOptions(oldFoxClips,old);return}
     foxOptions([],old);
     if(!current||dead)return;
     try{
       const fox=await c.foxFor(current);
       if(dead||token!==foxRevision)return;
       foxLabel.textContent=fox?.label ? "Вариант: "+fox.label : "";
       foxOptions(fox?.clips,old);
       if(old&&!foxClip.value) await c.onFoxClip?.(null,current);
     }catch{if(token===foxRevision)notify("Не удалось получить движения лисёнка.");}
   }
   const toggles = el("div"), status = el("p");
   toggles.className = "lc-character-dev-toggles";
   status.setAttribute("role","status");
   let hero, dead = false, request = 0, revision = 0;
   const notify = text => { if (!dead) status.textContent = text };
   let clipId="",rows=[];
   function clipRows(list){
     const found=new Map();
     for(const item of Array.isArray(list)?list:[]){
       const id=typeof item==="string"?item:item?.id;
       if(id==null||id===""||found.has(String(id)))continue;
       found.set(String(id),{id:String(id),label:typeof item==="string"?item:item.label||String(id)});
     }
     return [...found.values()];
   }
   function drawClips(){
     const query=filter.value.trim().toLocaleLowerCase(), shown=rows.filter(r=>(r.label+" "+r.id).toLocaleLowerCase().includes(query));
     clip.replaceChildren();
     option(clip,"","Авто: движения матча");
     const selected=rows.find(r=>r.id===clipId);
     if(selected&&!shown.includes(selected))option(clip,selected.id,selected.label+" (текущая)");
     for(const row of shown)option(clip,row.id,row.label);
     clip.value=selected?clipId:"";
     clip.disabled=!rows.length;
     count.textContent=rows.length ? shown.length+" из "+rows.length+" клипов" : "";
   }
   filter.addEventListener("input",drawClips);
   async function refreshClips() {
     const rev=++revision,current=hero;
     rows=[];drawClips();
     if(!current||dead)return;
     try{
       const list=await c.clipsFor?.(current);
       if(dead||rev!==revision)return;
       rows=clipRows(list);drawClips();
     }catch{if(rev===revision)notify("Не удалось получить список анимаций.");}
   }
   function setHero(id) {
     if (dead || !heroes.has(String(id))) return false;
     ++request;
     hero = heroes.get(String(id));
     pick.value = String(hero.id);
     clipId="";filter.value="";phase.disabled=true;resume.disabled=true;
     refreshFox();
     refreshClips();
     return true;
   }
   pick.onchange = async () => {
     const next = heroes.get(pick.value), req = ++request;
     if (!next) return;
     ++revision;++foxRevision;
     clip.disabled = true;foxClip.disabled=true;
     try {
       const result = await c.onSelect?.(next);
       if (dead || req !== request) return;
       if (result === false) throw new Error("Unavailable");
       setHero(next.id); notify("");
     } catch {
       if (dead || req !== request) return;
       pick.value = hero ? String(hero.id) : "";
       refreshClips();refreshFox(); notify("Не удалось переключить героя.");
     }
   };
   const change = (input, callback, args) => input.addEventListener("change", async () => {
     if (dead) return;
     try { await c[callback]?.(...args()); }
     catch { notify("Параметр не применился."); }
   });
   change(clip,"onClip",() => {clipId=clip.value;phase.value="0";phase.disabled=!clip.value;resume.disabled=!clip.value;return [clip.value||null,hero];});
   phase.addEventListener("input",()=>{if(!dead&&clip.value)c.onPhase?.(Number(phase.value)/100,hero);});
   resume.onclick=()=>{if(!dead&&clip.value){c.onPhase?.(undefined,hero);c.onClip?.(clip.value,hero);}};
   change(foxClip,"onFoxClip",()=>[foxClip.value||null,hero]);
   change(camera,"onCamera",() => [camera.value]);
   change(speed,"onSpeed",() => [Number(speed.value)]);
   for (const [key,label] of [["skeleton","Скелет"],["collision","Коллизии"],["fox","Лисёнок"]]) {
     const wrap = el("label"), input = el("input");
     input.type = "checkbox"; input.checked = Boolean(c.toggles?.[key]);
     wrap.append(input,el("span",label)); toggles.append(wrap);
     change(input,"onToggle",() => [key,input.checked]);
   }
   function open(value) { body.hidden = !value; launch.setAttribute("aria-expanded", String(value)); }
   launch.onclick = () => open(body.hidden);
   panel.addEventListener("keydown", e => {
     if (e.key === "Escape" && !body.hidden) { open(false); launch.focus(); }
     e.stopPropagation();
   });
   for (const type of ["keyup","pointerdown","pointerup","pointermove","mousedown","mouseup","touchstart","touchmove","touchend","click","wheel"]) panel.addEventListener(type,e => e.stopPropagation());
   body.append(toggles,status); panel.append(launch,body);
   (c.target || document.body).append(panel);
   pick.value = "";
   if (c.initialHero == null || !setHero(c.initialHero)) {refreshClips();refreshFox();}
   const api = {setHero,refreshClips,destroy() { dead = true; panel.remove(); if (active === api) active = null; }};
   active = api;
   return api;
 }
 window.ClassicCharacterDev = Object.freeze({mount});
})();
