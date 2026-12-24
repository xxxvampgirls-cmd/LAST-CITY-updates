/* Persistent cosmetic friendship only. Combat progression remains ClassicPetBattleProgress. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicPetBond=api})(globalThis,function(){
 'use strict';
 const XP=Object.freeze([0,40,120,240,400,600,820,1080,1400,1800]);
 const TITLES=Object.freeze(['Знакомство','Первое доверие','Добрые друзья','Верный спутник','Родные души','Связь сакуры','Лисья радость','Хранитель друга','Испытанная дружба','Неразлучные']);
 const label=(id,name,rank)=>Object.freeze({id,name,rank});
 const catalog=Object.freeze({
  fox:Object.freeze([label('sit','Присесть',2),label('idle_alt','Внимание',4),label('jump','Радостный прыжок',7)]),
  cat:Object.freeze([label('sit','Присесть',2),label('eat','Угощение',4),label('call','Позвать друга',7)]),
  panda:Object.freeze([label('sit','Присесть',2),label('eat','Бамбук',4),label('wave','Помахать лапкой',7)]),
  polar:Object.freeze([label('sit','Присесть',2),label('sniff','Принюхаться',4),label('shy','Застенчивый привет',7)]),
  smile:Object.freeze([label('sit','Присесть',2),label('blossom','Цветок сакуры',4),label('offer','Подарить цветок',7)]),
  shustrik:Object.freeze([label('sit','Присесть',2),label('lookout','Осмотреться',4),label('greet','Салют лапкой',7)]),
  tigritsa:Object.freeze([label('sit','Присесть',2),label('stretch','Потянуться',4),label('greet','Приветствие',7)]),
  polosatik:Object.freeze([label('sit','Присесть',2),label('wash','Умыться',4),label('greet','Поклон',7)]),
  buran:Object.freeze([label('sniff','Принюхаться',2),label('eat','Угощение',4),label('jump','Радостный прыжок',7)]),
  oreshek:Object.freeze([label('sniff','Принюхаться',2),label('eat','Угощение',4),label('greet','Приветствие',7)]),
  pushinka:Object.freeze([label('sniff','Принюхаться',2),label('eat','Угощение',4),label('greet','Приветствие',7)]),
  volchok:Object.freeze([label('sniff','Принюхаться',2),label('eat','Угощение',4),label('jump','Радостный прыжок',7)]),
  hohotala:Object.freeze([label('sniff','Принюхаться',2),label('eat','Угощение',4),label('greet','Приветствие',7)]),
  persik:Object.freeze([label('sniff','Принюхаться',2),label('eat','Угощение',4),label('jump','Радостный прыжок',7)]),
  rychka:Object.freeze([label('sniff','Принюхаться',2),label('eat','Угощение',4),label('greet','Приветствие',7)]),
  saharok:Object.freeze([label('sniff','Принюхаться',2),label('eat','Угощение',4),label('jump','Радостный прыжок',7)])
 });
 const supports=species=>typeof species==='string'&&Object.hasOwn(catalog,species);
 const base=label('','Свободные движения',1);
 const options=species=>supports(species)?[base,...catalog[species]]:[];
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const valid=(id,species)=>Number.isInteger(id)&&id>=0&&id<10&&supports(species);
 const key=(id,species)=>id+':'+species;
 const rank=xp=>XP.reduce((r,n,i)=>xp>=n?i+1:r,1);
 const blank=()=>({xp:0,emote:''});
 const allowed=(xp,e,species)=>options(species).some(m=>m.id===e&&rank(xp)>=m.rank);
 function normalize(raw){
  raw=object(raw);const bonds={};
  for(const [k,value] of Object.entries(object(raw.bonds))){
   const m=/^([0-9]):([a-z]+)$/.exec(k);if(!m||!supports(m[2]))continue;
   const v=object(value),xp=Number.isInteger(v.xp)&&v.xp>=0?Math.min(v.xp,XP[9]):0;
   bonds[k]={xp,emote:allowed(xp,v.emote,m[2])?v.emote:''};
  }
  const recent=Array.isArray(raw.recent)?[...new Set(raw.recent.filter(x=>typeof x==='string'&&x.length>0&&x.length<=100))].slice(-32):[];
  return {version:1,bonds,recent};
 }
 function view(s,id,species){const b=valid(id,species)?s.bonds[key(id,species)]||blank():blank(),level=rank(b.xp);return {...b,level,floor:XP[level-1],next:XP[level]??XP[9],title:level===7&&species!=='fox'?'Радость встречи':TITLES[level-1]}}
 function emotes(s,id,species){const v=view(s,id,species);return options(species).map(e=>({...e,unlocked:valid(id,species)&&v.level>=e.rank}))}
 function award(raw,e){
  const s=normalize(raw);e=object(e);
  if(e.eligible!==true||!valid(e.hero,e.species)||typeof e.id!=='string'||!e.id||e.id.length>100||s.recent.includes(e.id)||typeof e.win!=='boolean')return {state:s,gain:0,eligible:false};
  const k=key(e.hero,e.species),b=s.bonds[k]??=blank(),before=rank(b.xp),gain=Math.min(XP[9]-b.xp,e.win?40:25);
  b.xp+=gain;s.recent.push(e.id);s.recent=s.recent.slice(-32);
  const level=rank(b.xp),newEmotes=options(e.species).filter(e=>e.rank>before&&e.rank<=level).map(e=>e.name);
  return {state:s,gain,eligible:true,level,before,title:level===7&&e.species!=='fox'?'Радость встречи':TITLES[level-1],newEmotes};
 }
 function equip(raw,id,species,emote){
  const s=normalize(raw);if(!valid(id,species)||typeof emote!=='string'||!allowed(view(s,id,species).xp,emote,species))return {state:s,ok:false};
  const k=key(id,species);if(emote||s.bonds[k]){const b=s.bonds[k]??=blank();b.emote=emote}
  return {state:s,ok:true}
 }
 return Object.freeze({XP,TITLES,catalog,supports,normalize,view,emotes,award,equip})
});
