/* Persistent cosmetic friendship only. Combat progression remains ClassicPetBattleProgress. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicPetBond=api})(globalThis,function(){
 'use strict';
 const XP=Object.freeze([0,40,120,240,400,600,820,1080,1400,1800]);
 const TITLES=Object.freeze(['Знакомство','Первое доверие','Добрые друзья','Верный спутник','Родные души','Связь сакуры','Лисья радость','Хранитель друга','Испытанная дружба','Неразлучные']);
 const EMOTES=Object.freeze([{id:'',name:'Свободные движения',rank:1},{id:'sit',name:'Присесть',rank:2},{id:'idle_alt',name:'Внимание',rank:4},{id:'jump',name:'Радостный прыжок',rank:7}].map(Object.freeze));
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const valid=(id,species)=>Number.isInteger(id)&&id>=0&&id<10&&species==='fox';
 const key=(id,species)=>id+':'+species;
 const rank=xp=>XP.reduce((r,n,i)=>xp>=n?i+1:r,1);
 const blank=()=>({xp:0,emote:''});
 const allowed=(xp,e)=>EMOTES.some(m=>m.id===e&&rank(xp)>=m.rank);
 function normalize(raw){
  raw=object(raw);const bonds={};
  for(const [k,value] of Object.entries(object(raw.bonds))){
   if(!/^[0-9]:fox$/.test(k))continue;
   const v=object(value),xp=Number.isInteger(v.xp)&&v.xp>=0?Math.min(v.xp,XP[9]):0;
   bonds[k]={xp,emote:allowed(xp,v.emote)?v.emote:''};
  }
  const recent=Array.isArray(raw.recent)?[...new Set(raw.recent.filter(x=>typeof x==='string'&&x.length>0&&x.length<=100))].slice(-32):[];
  return {version:1,bonds,recent};
 }
 function view(s,id,species){const b=valid(id,species)?s.bonds[key(id,species)]||blank():blank(),level=rank(b.xp);return {...b,level,floor:XP[level-1],next:XP[level]??XP[9],title:TITLES[level-1]}}
 function emotes(s,id,species){const v=view(s,id,species);return EMOTES.map(e=>({...e,unlocked:valid(id,species)&&v.level>=e.rank}))}
 function award(raw,e){
  const s=normalize(raw);e=object(e);
  if(e.eligible!==true||!valid(e.hero,e.species)||typeof e.id!=='string'||!e.id||e.id.length>100||s.recent.includes(e.id)||typeof e.win!=='boolean')return {state:s,gain:0,eligible:false};
  const k=key(e.hero,e.species),b=s.bonds[k]??=blank(),before=rank(b.xp),gain=Math.min(XP[9]-b.xp,e.win?40:25);
  b.xp+=gain;s.recent.push(e.id);s.recent=s.recent.slice(-32);
  const level=rank(b.xp),newEmotes=EMOTES.filter(e=>e.rank>before&&e.rank<=level).map(e=>e.name);
  return {state:s,gain,eligible:true,level,before,title:TITLES[level-1],newEmotes};
 }
 function equip(raw,id,species,emote){
  const s=normalize(raw);if(!valid(id,species)||typeof emote!=='string'||!allowed(view(s,id,species).xp,emote))return {state:s,ok:false};
  const k=key(id,species);if(emote||s.bonds[k]){const b=s.bonds[k]??=blank();b.emote=emote}
  return {state:s,ok:true}
 }
 return Object.freeze({XP,TITLES,EMOTES,normalize,view,emotes,award,equip})
});
