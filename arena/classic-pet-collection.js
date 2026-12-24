/* Free earned Sakura talismans. Cosmetic collection only — no changes to legacy eggs or combat. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicPetCollection=api})(globalThis,function(){
 'use strict';
 const species=Object.freeze(['fox','cat','panda','polar','smile','shustrik','tigritsa','polosatik','buran','oreshek','pushinka','volchok','hohotala','persik','rychka','saharok']);
 const rarities=Object.freeze([{id:'common',name:'Обычный',seal:'Лепесток сакуры',chance:65},{id:'rare',name:'Редкий',seal:'Лунный нефрит',chance:28},{id:'legendary',name:'Легендарный',seal:'Алое энсо',chance:7}].map(Object.freeze));
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const number=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,1000000):0;
 const known=x=>species.includes(x),rare=x=>rarities.some(r=>r.id===x),hero=n=>Number.isInteger(n)&&n>=0&&n<10;
 const validId=x=>typeof x==='string'&&x.length>0&&x.length<=100;
 function hash(s){let n=2166136261;for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);return ((n^(n>>>16))>>>0)/4294967296}
 const rarityFor=u=>u<.65?'common':u<.93?'rare':'legendary';
 function draw(seed,index){const prefix=seed+'|'+index;return {species:species[Math.floor(hash(prefix+'|species')*species.length)],rarity:rarityFor(hash(prefix+'|rarity'))}}
 function normalize(raw){
  raw=object(raw);const owned={},equipped={};
  for(const [k,v] of Object.entries(object(raw.owned))){const [sp,r,...other]=k.split(':');if(!other.length&&known(sp)&&rare(r)&&number(v)>0)owned[k]=number(v)}
  for(const [k,r] of Object.entries(object(raw.equipped))){const [id,sp,...other]=k.split(':');if(!other.length&&/^[0-9]$/.test(id)&&known(sp)&&rare(r)&&owned[sp+':'+r])equipped[k]=r}
  const l=object(raw.last),last=known(l.species)&&rare(l.rarity)&&owned[l.species+':'+l.rarity]?{species:l.species,rarity:l.rarity,count:owned[l.species+':'+l.rarity]}:null;
  return {version:1,seed:validId(raw.seed)?raw.seed:'',pending:number(raw.pending),opened:number(raw.opened),owned,equipped,last,recent:Array.isArray(raw.recent)?[...new Set(raw.recent.filter(validId))].slice(-48):[]};
 }
 function earn(raw,e){const s=normalize(raw);e=object(e);if(e.eligible!==true||!validId(e.id)||s.recent.includes(e.id)||s.pending>=1000000)return {state:s,gained:0};s.seed||=e.id;s.pending++;s.recent.push(e.id);s.recent=s.recent.slice(-48);return {state:s,gained:1}}
 function open(raw){
  const s=normalize(raw);if(!s.pending||!s.seed||s.opened>=1000000)return {state:s,ok:false,item:null};
  const item=draw(s.seed,s.opened),k=item.species+':'+item.rarity;s.pending--;s.opened++;s.owned[k]=Math.min(1000000,(s.owned[k]||0)+1);s.last={...item,count:s.owned[k]};return {state:s,ok:true,item:s.last};
 }
 function equip(raw,id,sp,r){const s=normalize(raw);if(!hero(id)||!known(sp)||r!==''&&(!rare(r)||!s.owned[sp+':'+r]))return {state:s,ok:false};const k=id+':'+sp;if(r)s.equipped[k]=r;else delete s.equipped[k];return {state:s,ok:true}}
 const equipped=(state,id,sp)=>hero(id)&&known(sp)?state.equipped[id+':'+sp]||'':'';
 return Object.freeze({species,rarities,rarityFor,draw,normalize,earn,open,equip,equipped});
});
