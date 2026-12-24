/* Select authored, existing companion clips. Visual only; no movement or combat state. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicPetEmotions=api})(globalThis,function(){
 'use strict';
 const victory=Object.freeze({fox:'jump',cat:'call',panda:'wave',polar:'shy',smile:'offer',shustrik:'greet',tigritsa:'greet',polosatik:'greet',buran:'victory',oreshek:'greet',pushinka:'greet',volchok:'jump',hohotala:'laugh',persik:'jump'});
 function emotionClip(id,p={}){
  const clip=Object.hasOwn(victory,id)?victory[id]:null;if(!clip||p.preview||p.social)return null;
  if(p.pose==='victory'&&p.terminal===true)return p.age>=2.2?(id==='fox'?'idle_alt':'idle'):clip;
  if(id==='fox'||p.attacking||Number(p.speed)>3)return null;
  if(p.pose==='whimper')return ['buran','oreshek','pushinka','volchok','hohotala','persik'].includes(id)?'sad':'sit';
  return p.pose==='reunion'?clip:null;
 }
 return Object.freeze({emotionClip});
});
