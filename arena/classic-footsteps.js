/* Original Classic footstep foley. Separate sole, terrain and equipment layers. */
(function(w){
 'use strict';
 const rate=32000,tau=Math.PI*2,clamp=(n,l,h)=>Math.max(l,Math.min(h,n)),cache=new WeakMap();
 // Length, calibrated prior v4 RMS at unit mass, roll-off, heel support, toe support.
 const terrain=Object.freeze({
  stone:[126,.018617,1,.93,.85],grass:[155,.015929,.69,.46,1.21],
  sand:[183,.022399,.92,.63,1.12],snow:[174,.023671,.79,.60,1.1],
  wood:[152,.015265,.88,1,.78],water:[205,.021707,.92,.44,1.24]
 });
 // Heel Hz, heel force, toe delay, sole damping, equipment material, equipment strength.
 const voices=Object.freeze(Object.fromEntries(Object.entries({
  'Сакура':[112,.54,.038,.91,'silk',.18], 'Ниндзя':[156,.23,.026,1.32,'wrap',.07],
  'Ронин':[103,.79,.045,1.06,'leather',.22], 'Лесной голем':[60,1.36,.061,.61,'stone',.31],
  'Они':[145,.95,.031,1.17,'metal',.24], 'Тануки':[120,.29,.048,.63,'silk',.24],
  'Серебряный ниндзя':[164,.36,.020,1.43,'wrap',.13], 'Хранитель леса':[85,.66,.059,.72,'wood',.25],
  'Кицунэ':[88,1.18,.049,1.04,'metal',.34], 'Лавовый голем':[54,1.54,.065,.53,'stone',.37],
  'Энергоголем':[77,.97,.043,.78,'energy',.29]
 }).map(([name,profile])=>[name,Object.freeze(profile)])));
 const surfaces=Object.freeze(Object.keys(terrain)), names=Object.keys(voices);
 function render(surface,hero,variant=0){
  const material=Object.hasOwn(terrain,surface)?surface:'stone',voiced=Object.hasOwn(voices,hero)?hero:'Ронин';
  const v=clamp(Math.trunc(variant)||0,0,5), sid=surfaces.indexOf(material), id=names.indexOf(voiced);
  const [ms,prior,damp,heelGot,toeGot]=terrain[material], [hz,weight,delay,sole,equip,energy]=voices[voiced];
  const length=(ms+(weight-.75)*13)/1000, n=Math.ceil(rate*length), samples=new Float32Array(n), toe=delay+(v-2.5)*.0017;
  const lowK=1-Math.exp(-tau*(190+hz)*damp/rate), midK=1-Math.exp(-tau*(790+sole*575)*damp/rate);
  const highK=1-Math.exp(-tau*(2800+sole*1300)*damp/rate);
  let seed=(0x218ade*(1+sid)+0x40e675*(2+id)+0x9817*(4+v))>>>0,low=0,mid=0,high=0,sum=0;
  function transient(t,at,a,d){
   const u=t-at;return u<0?0:Math.min(1,u/a)*Math.exp(-u/d);
  }
  function ring(t,at,f,decay,slide=0){
   const u=t-at;
   return u<0?0:transient(t,at,.004,decay)*Math.sin(tau*((1+(v-2.5)*.013)*f*u+slide*(1-Math.exp(-u*48))));
  }
  for(let i=0;i<n;i++){
   const t=i/rate;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   const noise=seed/2147483648-1;
   low+=(noise-low)*lowK;mid+=(noise-mid)*midK;high+=(noise-high)*highK;
   const bits=high-mid, rub=mid-low;
   const heel=transient(t,0,.003+.003*weight,.018+.010*weight);
   const push=transient(t,toe,.006,.026+.007/sole);
   let surfaceTone;
   if(material==='wood'){
    surfaceTone=.41*ring(t,0,145,.033)+.19*ring(t,.005,279,.045)+.21*ring(t,toe,211,.035)+.49*rub*heel+.43*bits*push;
   }else if(material==='grass'){
    surfaceTone=.51*rub*(heel*.48+push)+.43*bits*(transient(t,.011,.006,.018)+transient(t,toe+.022,.008,.027))
      +.27*low*push;
   }else if(material==='sand'){
    const spill=.67+.33*Math.sin(tau*(77*t-76*t*t));
    surfaceTone=(.35*rub+.54*bits)*spill*(.61*heel+1.26*push+.33*transient(t,toe+.038,.017,.029));
   }else if(material==='snow'){
    const crunch=.70+.30*Math.sin(tau*(89*t+210*t*t));
    surfaceTone=(.48*rub+.67*bits)*crunch*(.52*heel+.88*push)+.19*low*transient(t,toe+.016,.009,.040);
   }else if(material==='water'){
    surfaceTone=.51*ring(t,.010,167,.034,.28)+.19*ring(t,toe+.014,219,.038,.45)
      +.38*(.4*rub+bits)*(transient(t,.008,.010,.040)+.8*transient(t,toe+.02,.011,.038))
      +.15*ring(t,toe+.051+v*.003,484,.022,.17);
   }else{
    surfaceTone=.35*ring(t,0,226,.021)+.62*bits*heel+.47*rub*push+.15*ring(t,toe+.006,394,.021);
   }
   let clothing;
   switch(equip){
    case 'metal':clothing=.60*ring(t,toe*.75,1280,.024)+.45*ring(t,toe*1.08,1980,.027)+.18*bits*push;break;
    case 'stone':clothing=.58*ring(t,.018,102,.043)+.59*rub*(heel+push)+.26*ring(t,toe+.016,263,.030);break;
    case 'wood':clothing=.60*ring(t,toe*.90,276,.031)+.42*rub*push;break;
    case 'energy':clothing=.60*ring(t,toe+.012,510,.039,.4)+.31*ring(t,toe+.033,829,.028,.29);break;
    case 'silk':clothing=.69*rub*transient(t,toe+.025,.011,.026)+.46*bits*push;break;
    case 'leather':clothing=.61*ring(t,toe,318,.021)+.48*rub*push;break;
    default: clothing=.76*(.65*bits+.35*rub)*transient(t,toe*.58,.006,.018);
   }
   const body=heelGot*weight*(.53*ring(t,0,hz,.017+.022*weight,.19)+.45*low*heel)
     +toeGot*(.23+.20*sole)*rub*push;
   const terrainLevel=.56+.17*sole;
   const end=clamp((length-t)/.022,0,1);
   const sample=(body+terrainLevel*surfaceTone+energy*clothing)*Math.min(1,t/.004)*end*end;
   samples[i]=sample;sum+=sample*sample;
  }
  // Rein in hard clicks before matching a perceptually useful level per material.
  const threshold=Math.sqrt(sum/n)*4.65||1;sum=0;
  for(let i=0;i<n;i++){samples[i]=threshold*Math.tanh(samples[i]/threshold);sum+=samples[i]*samples[i];}
  const mix=.5*(1+(v-2.5)*.018)*prior/(.47*Math.max(.0001,Math.sqrt(sum/n)));
  for(let i=0;i<n;i++)samples[i]*=mix;
  return samples;
 }
 function buffer(c,surface,hero,variation){
  if(!cache.has(c))cache.set(c,new Map());
  const bank=cache.get(c),key=surface+':'+hero+':'+variation;
  if(!bank.has(key)){
   if(bank.size>=96)bank.delete(bank.keys().next().value);
   const pcm=render(surface,hero,variation),b=c.createBuffer(1,pcm.length,rate);
   b.getChannelData(0).set(pcm);bank.set(key,b);
  }
  return bank.get(key);
 }
 w.ClassicFootsteps=Object.freeze({surfaces,voices,render,buffer});
})(window);
