/* Classic: cosmetic, locally persisted mastery. No combat stats or currency. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ClassicMastery=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const XP=Object.freeze([0,100,250,450,700,1000,1400,1850,2400,3000]);
 const DAILY=Object.freeze([{id:'match1',name:'Первый бой',goal:1,key:'matches'},{id:'win1',name:'Победа дня',goal:1,key:'wins'},{id:'match2',name:'Два сражения',goal:2,key:'matches'}]);
 const WEEKLY=Object.freeze([{id:'weekly5',name:'Пять сражений',goal:5,key:'matches'},{id:'weekly3wins',name:'Три победы',goal:3,key:'wins'},{id:'weekly3heroes',name:'Три разных героя',goal:3,key:'heroes'},{id:'weekly2lord',name:'Два матча с захватом Лорда',goal:2,key:'lords'}]);
 const HERO_TITLES=Object.freeze([{id:'hero3',name:'Ученик сакуры',rank:3},{id:'hero6',name:'Страж цитадели',rank:6},{id:'hero10',name:'Легенда LAST CITY',rank:10}]);
 const GLOBAL_TITLES=Object.freeze([{id:'medal3',name:'Луч рассвета',medals:3},{id:'medal12',name:'Путь воина',medals:12},{id:'medal30',name:'Орден алого круга',medals:30},{id:'career5',name:'Ветеран арены',matches:5},{id:'career10',name:'Завоеватель цитадели',wins:10},{id:'career3hero',name:'Мастер трёх путей', mastered:3},{id:'week1',name:'Страж недели',weeks:1},{id:'week4',name:'Хранитель хроник',weeks:4}]);
 const ALL_TITLES=new Set([...HERO_TITLES,...GLOBAL_TITLES].map(x=>x.id));
 const object=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const number=(n,max=1000000)=>Number.isInteger(n)&&n>=0?Math.min(n,max):0;
 const heroId=x=>Number.isInteger(x)&&x>=0&&x<10;
 const blank=()=>({xp:0,matches:0,wins:0,title:''});
 const dayKey=()=>new Date().toISOString().slice(0,10);
 function validDay(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x}
 function weekKey(day=dayKey()){day=validDay(day)?day:dayKey();const d=new Date(day+'T00:00:00Z');d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return d.toISOString().slice(0,10)}
 const weeklyValue=(w,q)=>q.key==='heroes'?w.heroes.length:w[q.key];
 function level(xp){let rank=1;while(rank<XP.length&&xp>=XP[rank])rank++;return rank}
 function unlocked(s,h,t){
  if(t.rank)return level(h.xp)>=t.rank;
  if(t.medals)return s.medals>=t.medals;
  if(t.matches)return s.matches>=t.matches;
  if(t.wins)return s.wins>=t.wins;
  if(t.weeks)return s.weeklyCompleted>=t.weeks;
  return Object.values(s.heroes).filter(x=>level(x.xp)>=3).length>=t.mastered
 }
 function normalize(raw,day=dayKey()){
  raw=object(raw);day=validDay(day)?day:dayKey();
  const heroes={};
  for(const [id,v] of Object.entries(object(raw.heroes))){
   if(!/^[0-9]$/.test(id))continue;const h=object(v),matches=number(h.matches);
   heroes[id]={xp:number(h.xp,XP[9]),matches,wins:Math.min(matches,number(h.wins)),title:ALL_TITLES.has(h.title)?h.title:''};
  }
  const d=object(raw.daily),recorded=validDay(d.day)?d.day:day,keep=recorded>=day;
  const daily={day:keep?recorded:day,matches:keep?number(d.matches):0,wins:keep?number(d.wins):0,claimed:keep&&Array.isArray(d.claimed)?DAILY.filter(q=>d.claimed.includes(q.id)).map(q=>q.id):[]};daily.wins=Math.min(daily.matches,daily.wins);
  const w=object(raw.weekly),nowWeek=weekKey(day),recordWeek=validDay(w.week)&&weekKey(w.week)===w.week?w.week:nowWeek,keepWeek=recordWeek>=nowWeek;
  const weekly={week:keepWeek?recordWeek:nowWeek,matches:keepWeek?number(w.matches):0,wins:keepWeek?number(w.wins):0,lords:keepWeek?number(w.lords):0,heroes:keepWeek&&Array.isArray(w.heroes)?[...new Set(w.heroes.filter(heroId))].slice(0,10):[],claimed:keepWeek&&w.claimed===true};
  weekly.wins=Math.min(weekly.matches,weekly.wins);weekly.lords=Math.min(weekly.matches,weekly.lords);weekly.heroes=weekly.heroes.slice(0,weekly.matches);
  const s={version:1,heroes,weekly,weeklyCompleted:number(raw.weeklyCompleted),matches:Object.values(heroes).reduce((n,h)=>n+h.matches,0),wins:Object.values(heroes).reduce((n,h)=>n+h.wins,0),medals:number(raw.medals),daily,recent:Array.isArray(raw.recent)?[...new Set(raw.recent.filter(x=>typeof x==='string'&&x.length>0&&x.length<=100))].slice(-32):[]};
  for(const h of Object.values(heroes))if(h.title&&!unlocked(s,h,[...HERO_TITLES,...GLOBAL_TITLES].find(t=>t.id===h.title)))h.title='';
  return s
 }
 function hero(s,id){const h=s.heroes[String(id)]||blank(),rank=level(h.xp),def=[...HERO_TITLES,...GLOBAL_TITLES].find(t=>t.id===h.title);return {...h,level:rank,next:XP[rank]??XP[9],floor:XP[rank-1],titleName:def?.name||''}}
 function titles(s,id){const h=s.heroes[String(id)]||blank();return [...HERO_TITLES,...GLOBAL_TITLES].map(t=>({...t,unlocked:unlocked(s,h,t)}))}
 function dailyStatus(s,day=dayKey()){const a=normalize(s,day).daily;return DAILY.map(t=>({...t,value:Math.min(t.goal,a[t.key]),done:a[t.key]>=t.goal,claimed:a.claimed.includes(t.id)}))}
 function weeklyStatus(s,day=dayKey()){const a=normalize(s,day).weekly;return WEEKLY.map(t=>({...t,value:Math.min(t.goal,weeklyValue(a,t)),done:weeklyValue(a,t)>=t.goal}))}
 function award(raw,event){
  event=object(event);const s=normalize(raw,event.day),h0=heroId(event.hero)?hero(s,event.hero):null;
  const rejected=()=>({state:s,gain:0,medals:0,eligible:false,weeklyAward:false,newTitles:[]});
  if(!event.eligible||event.mode!=='classic'||event.map!==0||!event.baseDestroyed||!event.contributed||!Number.isFinite(event.seconds)||event.seconds<180||!h0||typeof event.id!=='string'||!event.id||event.id.length>100||s.recent.includes(event.id))return rejected();
  const previous=titles(s,event.hero).filter(x=>x.unlocked).map(x=>x.id),h=s.heroes[event.hero]??=blank(),gain=Math.min(XP[9]-h.xp,event.win?100:70);
  h.xp+=gain;h.matches=Math.min(1000000,h.matches+1);if(event.win)h.wins=Math.min(h.matches,h.wins+1);s.matches++;if(event.win)s.wins++;
  s.daily.matches=Math.min(1000000,s.daily.matches+1);if(event.win)s.daily.wins=Math.min(s.daily.matches,s.daily.wins+1);
  let medals=0;for(const q of DAILY)if(s.daily[q.key]>=q.goal&&!s.daily.claimed.includes(q.id)){s.daily.claimed.push(q.id);medals++}
  let weeklyAward=false;const w=s.weekly;w.matches=Math.min(1000000,w.matches+1);if(event.win)w.wins=Math.min(w.matches,w.wins+1);if(event.lordCapture===true)w.lords=Math.min(w.matches,w.lords+1);if(!w.heroes.includes(event.hero))w.heroes.push(event.hero);
  if(!w.claimed&&WEEKLY.every(q=>weeklyValue(w,q)>=q.goal)){w.claimed=true;s.weeklyCompleted=Math.min(1000000,s.weeklyCompleted+1);weeklyAward=true}
  s.medals=Math.min(1000000,s.medals+medals);s.recent.push(event.id);s.recent=s.recent.slice(-32);
  return {state:s,gain,medals,weeklyAward,eligible:true,levelBefore:h0.level,levelAfter:level(h.xp),newTitles:titles(s,event.hero).filter(t=>t.unlocked&&!previous.includes(t.id)).map(t=>t.name)}
 }
 function equip(raw,id,title,day=dayKey()){
  const s=normalize(raw,day);if(!heroId(id)||typeof title!=='string'||title!==''&&!titles(s,id).some(t=>t.id===title&&t.unlocked))return {state:s,ok:false};
  if(title||s.heroes[id]){const h=s.heroes[id]??=blank();h.title=title}
  return {state:s,ok:true}
 }
 return Object.freeze({XP,DAILY,WEEKLY,HERO_TITLES,GLOBAL_TITLES,dayKey,weekKey,normalize,hero,titles,dailyStatus,weeklyStatus,award,equip});
});
