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
  {id:'persik',name:'Персик',kind:'Шпиц',text:'Пылкий и пушистый. Любит весёлые прыжки и угощения.'},
  {id:'rychka',name:'Рычька',kind:'Рысёнок',text:'Внимательная и отважная. Прислушивается и предупреждает об опасности.'},
  {id:'saharok',name:'Сахарок',kind:'Самоед',text:'Добрый снежный друг. Радуется встречам и спешит на помощь.'}
 ].map(Object.freeze);
 Object.freeze(entries);
 const validId=id=>Number.isInteger(id)&&id>=0&&id<10;
 const byId=id=>entries.find(x=>x.id===id)||entries[0];
 const selected=(prefs,id)=>byId(validId(id)&&prefs&&Object.hasOwn(prefs,id)?prefs[id]:null);
 function equip(prefs,id,kind){
  if(!validId(id)||!entries.some(x=>x.id===kind))return prefs;
  const next={};
  for(let i=0;i<10;i++){const current=selected(prefs,i);if(current.id!=='fox')next[i]=current.id;}
  if(kind==='fox')delete next[id];else next[id]=kind;
  return next;
 }
 function clip(kind,p){
  if(p.testClip)return p.testClip==='run'&&kind==='owl'?'fly':p.testClip;
  if(p.attack)return 'attack';
  if(p.summon)return kind==='owl'?'fly':'jump';
  if(kind==='buran'&&p.speed>=30&&p.speed<=70)return 'trot';
  if(p.speed>3)return p.speed>(kind==='owl'?76:70)?(kind==='owl'?'fly':'run'):'walk';
  if(['volchok','hohotala','persik','rychka','saharok'].includes(kind)){
   const feline=['hohotala','rychka'].includes(kind);
   if(['sleep','sit','lie','whimper'].includes(p.state))return feline?'sleep':'idle';
   if(['sniff','curious','nosy'].includes(p.state))return 'sniff';
   if(['eat','groom'].includes(p.state))return 'eat';
   if(p.state==='greet'||p.state==='play-bow')return feline?'greet':'jump';
   if(p.state==='jump'||p.state==='victory')return 'jump';
   return !feline&&['look','alert','caution','combat','assist'].includes(p.state)?'idle_alt':'idle';
  }
  if(kind==='buran'){
   if(['sleep','lie'].includes(p.state))return 'sleep';
   if(p.state==='whimper')return 'sad';
   if(p.state==='curious'||p.state==='nosy')return 'curious';
   if(p.state==='play-bow')return 'play_bow';
   if(['sniff','eat','greet','wake','look','jump','victory','stretch','bark','howl','laugh'].includes(p.state))return p.state;
   if(p.state==='groom')return 'eat';
   if(p.state==='assist')return 'help_owner';
   return ['alert','caution','combat'].includes(p.state)?'defend':'idle';
  }
  if(kind==='oreshek'||kind==='pushinka'){
   if(['sleep','sit','lie','whimper'].includes(p.state))return 'idle';
   if(['sniff','curious','nosy'].includes(p.state))return 'sniff';
   if(['eat','groom'].includes(p.state))return 'eat';
   if(p.state==='greet'||p.state==='play-bow')return kind==='buran'?'jump':'greet';
   if(p.state==='jump'||p.state==='victory')return 'jump';
   return kind==='buran'&&['look','alert','caution','combat','assist'].includes(p.state)?'idle_alt':'idle';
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
