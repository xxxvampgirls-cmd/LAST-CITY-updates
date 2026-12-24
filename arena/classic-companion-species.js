/* Cosmetic per-hero choices for Classic. Eggs, combat stats and rewards stay separate. */
(function (root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.ClassicCompanionSpecies=api;
})(globalThis,function(){
 'use strict';
 const entries=[
  {id:'fox',name:'Кицунэ',kind:'Лисёнок',text:'Верный и настороженный. Держится рядом с героем.'},
  {id:'cat',name:'Пельмешек',kind:'Котёнок',text:'Любопытный непоседа. Обнюхивает тропы, играет и быстро догоняет.'},
  {id:'panda',name:'Пончик',kind:'Панда',text:'Любит бамбук и короткий сон. Переваливается с лапы на лапу, а знакомым машет лапкой.'},
  {id:'polar',name:'Умка',kind:'Белый медвежонок',text:'Робкий следопыт. Принюхивается к новым местам, осторожно выглядывает и при встрече застенчиво поднимает лапку.'},
  {id:'smile',name:'Улыбашка',kind:'Лесной зверёк',text:'Весело прыгает, бережёт цветок сакуры и протягивает его встретившемуся другу.'},
  {id:'shustrik',name:'Шустрик',kind:'Сурикат',text:'Любопытный разведчик. Встаёт столбиком, осматривает тропы и салютует соседу лапкой.'},
  {id:'tigritsa',name:'Тигрица',kind:'Белая тигрица',text:'Любопытная и смелая. Потягивается перед прогулкой, изучает следы и приветствует других поднятой лапой.'},
  {id:'polosatik',name:'Полосатик',kind:'Енот',text:'Дотошный следопыт: принюхивается, моет лапы на привале и здоровается коротким поклоном.'},
  {id:'buran',name:'Буран',kind:'Щенок хаски',text:'Смелый снежный следопыт. Принюхивается, радостно подпрыгивает и любит угощения.'},
  {id:'oreshek',name:'Орешек',kind:'Бельчонок',text:'Шустрый лесной друг. Любит орехи, осторожно осматривается и приветствует хозяина лапками.'},
  {id:'pushinka',name:'Пушинка',kind:'Песец',text:'Нежная снежная путешественница. Заботится о хозяине и любит приветствовать друзей.'},
  {id:'volchok',name:'Волчок',kind:'Волчонок',text:'Смелый охотник. Изучает следы и защищает своего друга.'},
  {id:'hohotala',name:'Хохотала',kind:'Гиена',text:'Жизнерадостная проказница. Наблюдает за врагами и поднимает настроение.'},
  {id:'persik',name:'Персик',kind:'Шпиц',text:'Пылкий и пушистый. Любит весёлые прыжки и угощения.'}
 ].map(Object.freeze);
 Object.freeze(entries);
 const validId=id=>Number.isInteger(id)&&id>=0&&id<10;
 const byId=id=>entries.find(x=>x.id===id)||entries[0];
 const selected=(prefs,id,defaultId='fox')=>byId(validId(id)&&prefs&&Object.hasOwn(prefs,id)?prefs[id]:defaultId);
 function equip(prefs,id,kind,defaultId='fox'){
  if(!validId(id)||!entries.some(x=>x.id===kind))return prefs;
  const next={};
  for(let i=0;i<10;i++){if(!prefs||!Object.hasOwn(prefs,i))continue;const current=selected(prefs,i,defaultId);if(current.id!==defaultId)next[i]=current.id;}
  if(kind===defaultId)delete next[id];else next[id]=kind;
  return next;
 }
 const hyenaClips=new Set(['walk','run','jump','idle','attack','greet','sniff','eat','look','curious','sad','laugh','bark','howl','help_owner','idle_alt']);
 const hyenaAliases=Object.freeze({trot:'walk',land:'idle',victory:'laugh',groom:'eat',whimper:'sad',nosy:'curious','play-bow':'curious',play_bow:'curious',stretch:'curious',defend:'look',alert:'look',combat:'look',caution:'look',assist:'help_owner',scan:'look',reunion:'greet',wake:'greet'});
 function clip(kind,p){
  if(['hohotala','volchok','pushinka','persik'].includes(kind)){
   const select=k=>{
    if(kind==='volchok'&&k==='sit')return 'sit';
    if(k==='victory'&&kind!=='hohotala')return kind==='pushinka'?'greet':'jump';
    if(kind==='volchok'&&k==='laugh')return 'greet';
    return hyenaClips.has(k)?k:(Object.hasOwn(hyenaAliases,k)?hyenaAliases[k]:'idle');
   };
   if(p.testClip)return select(p.testClip);
   if(p.attack)return 'attack';
   if(p.summon)return 'jump';
   if(p.speed>3)return p.speed>70?'run':'walk';
   return select(p.state);
  }
  if(p.testClip)return p.testClip==='run'&&kind==='owl'?'fly':p.testClip;
  if(p.attack)return 'attack';
  if(p.summon)return kind==='owl'?'fly':'jump';
  if((kind==='buran'||kind==='oreshek')&&p.speed>=30&&p.speed<=70)return 'trot';
  if(p.speed>3)return p.speed>(kind==='owl'?76:70)?(kind==='owl'?'fly':'run'):'walk';
  if(kind==='buran'||kind==='oreshek'){
   if(['sleep','lie'].includes(p.state))return 'sleep';
   if(p.state==='whimper')return 'sad';
   if(p.state==='curious'||p.state==='nosy')return 'curious';
   if(p.state==='play-bow')return 'play_bow';
   if(['sniff','eat','greet','wake','look','jump','victory','stretch','bark','howl','laugh'].includes(p.state))return p.state;
   if(p.state==='groom')return 'eat';
   if(p.state==='assist')return 'help_owner';
   return ['alert','caution','combat'].includes(p.state)?'defend':'idle';
  }
  if(kind==='panda'&&p.state==='bamboo')return 'eat';
  if(kind==='panda'&&p.state==='greet')return 'wave';
  if(kind==='polar'&&p.state==='greet')return 'shy';
  if(kind==='polar'&&p.state==='curious')return 'sniff';
  if(kind==='smile'&&p.state==='blossom')return 'blossom';
  if(kind==='smile'&&p.state==='greet')return 'offer';
  if(kind==='polosatik'){
   if(p.state==='wash'||p.state==='groom')return 'wash';
   if(p.state==='greet')return 'greet';
   if(p.state==='nosy')return 'sniff';
  }
  if(kind==='tigritsa'){
   if(p.state==='greet'||p.state==='play-bow')return 'greet';
   if(p.state==='stretch')return 'stretch';
   if(p.state==='curious'||p.state==='sniff')return 'sniff';
  }
  if(kind==='shustrik'&&p.state==='greet')return 'greet';
  if(kind==='shustrik'&&p.state==='look')return 'lookout';
  if(p.state==='look')return 'idle_alt';
  if(p.state==='eat'&&kind==='owl')return 'idle_alt';
  if(['sleep','sit','eat','assist','jump'].includes(p.state))return p.state;
  return p.state==='combat'||p.state==='alert'||p.state==='caution'?'assist':'idle';
 }
 return {entries,selected,equip,clip};
});
