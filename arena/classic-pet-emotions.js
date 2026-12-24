/* Select authored, existing companion clips. Visual only; no movement or combat state. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicPetEmotions=api})(globalThis,function(){
 'use strict';
 const victory=Object.freeze({fox:'jump',cat:'call',panda:'wave',polar:'shy',smile:'offer',shustrik:'greet',tigritsa:'greet',polosatik:'greet',buran:'victory',oreshek:'greet',pushinka:'greet',volchok:'jump',hohotala:'greet',persik:'jump',rychka:'greet',saharok:'jump'});
 function emotionClip(id,p={}){
  const clip=Object.hasOwn(victory,id)?victory[id]:null;if(!clip||p.preview||p.social)return null;
  if(p.pose==='victory'&&p.terminal===true)return p.age>=2.2?(id==='fox'?'idle_alt':'idle'):clip;
  if(id==='fox'||p.attacking||Number(p.speed)>3)return null;
  if(p.pose==='whimper')return id==='buran'?'sad':['volchok','persik','saharok'].includes(id)?'idle_alt':['hohotala','rychka'].includes(id)?'sleep':id==='oreshek'||id==='pushinka'?'idle':'sit';
  return p.pose==='reunion'?clip:null;
 }
 return Object.freeze({emotionClip});
});
