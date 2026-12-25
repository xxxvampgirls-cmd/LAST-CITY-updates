// Classic Neo Tokyo environment. No navigation, battle or simulation state.
const TAU=2*Math.PI;
export function neoMode(w,p){
 if(w.index!==1||p.get('neo')==='off')return 'off';
 return p.get('neo')==='full'?'full':p.get('neo')==='pilot'?'pilot':'districts';
}
export function neoCoverage(w,p,mode){
 if(w.index!==1||mode==='off')return 0;
 if(mode==='full')return 1;
 const d=Math.hypot(p.x-w.size/2,p.y-w.size/2)/survey(w);
 return Math.max(Math.max(0,Math.min(1,(550-d)/140)),mode==='districts'?neoOuterCoverage(w,p):0);
}
// Mirrored station blocks straddle the two outer portions of the mid-lane.
const survey=w=>w.size/2000;
export function neoOuterCenters(w){
 const x=w.size*.265,y=w.size*.735;
 return [{x,y},{x:y,y:x}];
}
export function neoOuterCoverage(w,p){
 if(w.index!==1)return 0;
 const d=Math.min(...neoOuterCenters(w).map(z=>Math.hypot(z.x-p.x,z.y-p.y)))/survey(w);
 return Math.max(0,Math.min(1,(291-d)/69));
}
export function neoOuterSites(w){
 const out=new Set(),[a,b]=neoOuterCenters(w),rocks=w.rocks??[];
 const d=(z,p)=>Math.hypot(z.x-p.x,z.y-p.y);
 const candidates=rocks.filter(z=>z.r>=22&&d(z,a)<240*survey(w)).sort((u,v)=>d(u,a)-d(v,a));
 for(const z of candidates){
  const mate=rocks.find(q=>q!==z&&q.r===z.r&&d(q,b)<240*survey(w)&&
   Math.hypot(q.x+z.x-w.size,q.y+z.y-w.size)<.1);
  if(mate){out.add(z);out.add(mate);break}
 }
 return out;
}
export const neoPad=(w,z,mode)=>neoCoverage(w,z,mode)>.31;
export function neoStationSites(w){
 const center=w.size/2,res=new Set();
 const pool=(w.rocks??[]).filter(z=>z.x+z.y<=w.size&&Math.hypot(z.x-center,z.y-center)<405);
 pool.sort((a,b)=>Math.hypot(a.x-center,a.y-center)-Math.hypot(b.x-center,b.y-center));
 const z=pool[0];if(!z)return res;
 const twin=w.rocks.find(q=>q!==z&&q.r===z.r&&Math.hypot(q.x+z.x-w.size,q.y+z.y-w.size)<.1);
 if(twin){res.add(z);res.add(twin)}
 return res;
}
const C={foot:'#293b50',stucco:'#a4bac6',steel:'#587c97',roof:'#263c53',
  window:'#577c8f',teal:'#57e7ff',brass:'#bc9456',red:'#d477a6',garden:'#527c80'};
export function neoSite(w,z){
 const reverse=z.x+z.y>w.size, x=reverse?w.size-z.x:z.x,y=reverse?w.size-z.y:z.y;
 const seed=Math.abs(Math.round(x*19+y*47)), kind=['market','garden','relay'][seed%3];
 return {kind,rot:Math.atan2(w.size/2-y,w.size/2-x)+(reverse?Math.PI:0),
   scale:(.91+(seed%7)*.025),tone:reverse?'amber':'teal'};
}
export function neoTransit(kind,tone='teal'){
 const lights=tone==='amber'?C.red:C.teal,roofTone=tone==='amber'?'#674f66':'#285365',a=[],part=(...args)=>a.push(args);
 part('box',C.foot,0,0,.06,1.30,1.21,.12);
 part('box',C.steel,0,0,.14,1.20,1.08,.08);
 const slab=(h,w,d,c=C.roof)=>part('box',c,0,0,h,w,d,.07);
 const eaves=(h,sz,w,d)=>part('roof',roofTone,0,0,h,w,d,sz);
 if(kind==='terminal'){
  // Twin roof decks over a low silhouette. No outer wall or additional pillar
  // is placed on a route; all points are within the original solid obstacle.
  part('box','#918a87',0,0,.27,1.17,.94,.16);
  part('box','#7a959e',0,.31,.65,1.04,.17,.65);
  for(const u of [-.44,-.15,.15,.44]){
   part('box','#303e52',u,-.29,.68,.074,.075,.76);
   part('box',C.brass,u,-.285,.93,.114,.11,.10);
   part('box',C.window,u,.215,.64,.15,.025,.35);
  }
  slab(1.1,1.2,1.09,roofTone);
  eaves(1.28,.34,.96,.71);
  part('box',C.steel,0,.11,1.51,.62,.46,.25);
  eaves(1.67,.26,.65,.52);
  for(const side of [-1,1]){
   part('box',lights,side*.349,-.43,.97,.29,.07,.065);
   part('box','#aa9b76',side*.24,-.359,.28,.22,.20,.11);
  }
  part('box',C.foot,0,-.438,.78,.28,.12,.23);
  part('box',lights,0,-.512,.79,.20,.036,.095);
  part('pillar',C.brass,0,.13,1.93,.085,.085,.24);
  return a;
 }
 if(kind==='station'){
  part('box','#b0a999',0,0,.25,1.20,.96,.19);
  for(const x of [-.39,.39])for(const y of [-.33,.33]){
    part('box','#4a5766',x,y,.98,.16,.14,1.48);
    part('box',lights,x,y,.77,.17,.15,.23);
    part('box',C.brass,x,y,1.55,.22,.19,.11);
  }
  part('box',C.stucco,0,.29,.86,.60,.15,1.03);
  part('box',C.window,0,.20,.94,.38,.04,.48);
  part('box',C.foot,0,-.40,1.48,1.02,.12,.17);
  part('box',lights,0,-.468,1.52,.61,.032,.057);
  slab(1.76,1.21,1.00,roofTone);
  eaves(1.99,.49,.82,.70);
  part('box',C.brass,0,0,2.29,.54,.08,.10);
  part('pillar',C.steel,0,0,2.44,.068,.068,.28);
 }else if(kind==='market'){
  part('box','#b6a897',0,0,.57,1.03,.82,.86);
  for(const s of [-1,1])for(const v of [-1,1]){
   part('box',C.foot,s*.49,v*.38,.57,.055,.065,.89);
   part('box',C.brass,s*.51,v*.40,.88,.10,.083,.17);
  }
  for(let i=-2;i<=2;i++){
   const u=i*.176;
   part('box',C.window,u,-.416,.63,.135,.035,.43);
   part('box',C.foot,u,.416,.54,.096,.030,.31);
  }
  part('box',C.window,0,-.438,.42,.255,.033,.46);
  part('box',lights,-.37,-.461,.76,.075,.030,.15);
  part('box',lights,.37,-.461,.76,.075,.030,.15);
  slab(1.01,1.27,1.04,C.steel);eaves(1.17,.39,.88,.72);
  part('box',C.stucco,0,0,1.39,.64,.55,.32);
  part('box',C.window,0,-.286,1.41,.44,.035,.18);
  eaves(1.69,.32,.60,.53);
  part('box',C.brass,0,0,1.88,.083,.085,.20);
 }else if(kind==='relay'){
  part('box',C.stucco,0,0,.59,1.04,.89,.88);
  part('box',C.foot,0,0,1.10,1.12,.96,.19);
  part('box',C.stucco,0,0,1.50,.84,.73,.72);
  for(const v of [-1,1])for(let i=0;i<4;i++){
   const f=i<2?.455:.373;
   part('box',C.window,0,v*f,.56+i*.32,i<2?.73:.58,.024,.12);
   for(const x of [-.24,.24])part('box',C.steel,x,v*(f+.014),.56+i*.32,.032,.021,.16);
  }
  for(const s of [-1,1]){
   part('box',C.roof,s*.48,0,.86,.12,.16,1.45);
   part('box',lights,s*.555,0,.87,.043,.15,.81);
  }
  slab(1.93,1.0,.84,roofTone);part('box',C.steel,0,0,2.03,.77,.69,.15);
  part('pillar',C.brass,0,0,2.26,.10,.10,.46);
  part('crystal',lights,0,0,2.51,.105,.105,.14);
 }else{
  part('box',C.stucco,0,0,.58,1.09,.88,.91);
  for(const s of [-1,1]){
   part('box',C.window,s*.27,-.455,.61,.37,.032,.48);
   part('box',C.steel,s*.53,.03,.86,.08,.78,.18);
  }
  slab(1.05,1.2,1.04,roofTone);
  slab(1.11,1.03,.89,C.garden);
  for(const s of [-1,1]){
   part('box',C.foot,s*.42,0,1.22,.065,.86,.19);
   part('box',C.steel,0,s*.40,1.22,.86,.06,.19);
  }
  part('box',C.stucco,.12,.12,1.35,.44,.42,.48);
  eaves(1.65,.25,.56,.52);
  for(const s of [-1,1]){
   part('leaf',C.garden,-.27,s*.22,1.28,.17,.16,.15);
   part('leaf',C.steel,-.25,s*.24,1.41,.11,.11,.11);
  }
  part('box',lights,0,-.485,.73,.17,.045,.066);
 }
 return a;
}
// The urban treatment is painted once into the existing atlas. A feathered
// mask lets the verified central pilot blend into unmodified districts.
export function paintNeoCrossing(g,w,mode){
 if(mode==='off')return;
 const full=mode==='full',span=full?w.size:Math.round(1120*survey(w)),center=w.size/2,origin=center-span/2;
 const zone=document.createElement('canvas');zone.width=zone.height=span;
 const h=zone.getContext('2d');h.translate(-origin,-origin);h.fillStyle='#596878';h.fillRect(origin,origin,span,span);
 const paper=h.createLinearGradient(origin,origin,origin+span,origin+span);
 paper.addColorStop(0,'#54677a');paper.addColorStop(.5,'#576471');paper.addColorStop(1,'#655b70');
 h.fillStyle=paper;h.fillRect(origin,origin,span,span);
 function stroke(ps,width,color){
   h.beginPath();ps.forEach((p,i)=>i?h.lineTo(p.x,p.y):h.moveTo(p.x,p.y));h.strokeStyle=color;h.lineWidth=width;h.stroke();
 }
 h.lineJoin='round';h.lineCap='round';
 function pathDistance(x,y,p){
   let best=Infinity;
   for(let i=1;i<p.length;i++){
    const a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y;
    const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
    best=Math.min(best,Math.hypot(x-a.x-t*dx,y-a.y-t*dy));
   }
   return best;
 }
 const lines=w.paths.concat(w.cross);
 const landmarks=w.bases.concat(w.camps,w.bosses);
 function junction(z){
  const r=z.r*.90;
  h.save();h.translate(z.x,z.y);h.rotate(neoSite(w,z).rot);
  h.fillStyle='#354552';h.fillRect(-r,-r*.82,r*2,r*1.64);
  h.lineWidth=1.4;h.strokeStyle='#829099';h.strokeRect(-r*.95,-r*.75,r*1.9,r*1.5);h.restore();
  const shadow=h.createRadialGradient(z.x+4,z.y+6,0,z.x+8,z.y+11,r*2);
  shadow.addColorStop(0,'#1e283997');shadow.addColorStop(1,'#293b5000');h.fillStyle=shadow;h.fillRect(z.x-r*2,z.y-r*2,r*4.5,r*4.5);
 }
 // Paved pocket courts and inset planters read differently from the main
 // motorways. They are painted; there is no new physics surface or prop.
 for(let y=origin+25;y<origin+span-25;y+=54)for(let x=origin+25;x<origin+span-25;x+=57){
  const gap=Math.min(...lines.map(p=>pathDistance(x,y,p)-(w.paths.includes(p)?78:42)));
  if(gap<34||landmarks.some(z=>Math.hypot(z.x-x,z.y-y)<110))continue;
  const seed=Math.floor(x*13+y*19),w0=22+(seed%27),d0=18+(seed%22);
  h.fillStyle=seed%4===0?'#74817d44':'#84909944';h.fillRect(x-w0/2,y-d0/2,w0,d0);
  h.strokeStyle='#87959d73';h.lineWidth=1.1;h.strokeRect(x-w0/2,y-d0/2,w0,d0);
  if(seed%3===0){h.fillStyle='#486266';h.fillRect(x-w0/2+3,y-d0/2+3,w0-6,d0-6);
    h.fillStyle='#80948e';for(let k=0;k<6;k++)h.fillRect(x-w0/3+(k*13%w0*.7),y-d0/3+(k*5%d0*.65),3,3);}
 }
 for(const z of w.rocks)junction(z);
 for(let i=0;i<10;i++){
   const a=i*TAU/10+.2,dist=244+(i%3)*44,x=center+Math.cos(a)*dist,y=center+Math.sin(a)*dist;
   if(Math.min(...lines.map(p=>pathDistance(x,y,p)-(w.paths.includes(p)?90:43)))<40)continue;
   h.save();h.translate(x,y);h.rotate(-Math.PI/4);const warm=i%2===0;
   h.fillStyle=warm?'#988a7855':'#81949c72';h.fillRect(-36,-28,72,56);
   h.strokeStyle=warm?'#bca98c70':'#9ca9a67b';h.lineWidth=1.8;h.strokeRect(-35,-27,70,54);
   for(let row=-2;row<=2;row++){
    h.strokeStyle='#4c5b6575';h.lineWidth=.7;h.beginPath();h.moveTo(-34,9.8*row);h.lineTo(34,9.8*row);h.stroke();
    for(let j=-1;j<=1;j++){const u=j*19+(row%2)*8;h.beginPath();h.moveTo(u,row*9.8);h.lineTo(u,(row+1)*9.8);h.stroke();}
   }
   h.restore();
 }
 for(let i=0;i<span*span/210;i++){
   const x=origin+((i*7519+81)%130127)/130127*span,y=origin+((i*15451+163)%121623)/121623*span;
   h.fillStyle=i%3===0?'#c3b8a62a':'#23384628';h.fillRect(x,y,i%7===0?2.2:1.15,i%7===0?2.15:1.12);
 }
 for(const p of w.cross)stroke(p,80,'#43576c');
 for(const p of w.paths)stroke(p,174,'#384c60');
 for(const p of w.cross)stroke(p,71,'#a09b8f');
 for(const p of w.paths)stroke(p,158,'#ae9e87');
 for(const p of w.cross)stroke(p,59,'#788993');
 for(const p of w.paths)stroke(p,128,'#62747e');
 for(const p of w.paths)stroke(p,114,'#5c6c7b');
 for(const p of w.paths.concat(w.cross)){
   const main=w.paths.includes(p),edge=main?72:31;
   for(let i=1;i<p.length;i++){
    const a=p[i-1],b=p[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    if(len<3)continue;
    h.save();h.translate(a.x,a.y);h.rotate(Math.atan2(dy,dx));
    for(const s of [-1,1]){
      h.fillStyle='#d0c3ac';for(let x=22;x<len-21;x+=29){const X=a.x+dx/len*x,Y=a.y+dy/len*x;if(!lines.some(q=>q!==p&&pathDistance(X,Y,q)<(w.paths.includes(q)?72:35)))h.fillRect(x,s*edge-1,14,1.1);}
      h.fillStyle='#334553';for(let x=12;x<len-12;x+=22)h.fillRect(x,s*(edge-4)-1,1,2.2);
    }
    h.fillStyle=main?'#a1b2b756':'#adbab73d';
    for(let x=36;x<len-28;x+=64){const X=a.x+dx/len*x,Y=a.y+dy/len*x;if(!lines.some(q=>q!==p&&pathDistance(X,Y,q)<(w.paths.includes(q)?68:31)))h.fillRect(x,-.8,22,1.6);}
    h.restore();
   }
 }


 for(const z of w.bush){
  if(neoCoverage(w,z,mode)<=.34)continue;
  const info=neoSite(w,z);h.save();h.translate(z.x,z.y);h.rotate(info.rot);
  h.fillStyle='#354b60';h.fillRect(-z.r*.47,-z.r*.25,z.r*.94,z.r*.50);
  h.fillStyle='#597176';h.fillRect(-z.r*.42,-z.r*.19,z.r*.84,z.r*.38);
  h.fillStyle=info.tone==='teal'?'#91b4ad':'#ba908d';
  for(const edge of [-1,1])h.fillRect(edge*z.r*.32-3,-z.r*.25,6,1.8);
  h.fillStyle='#91a398';
  for(let i=0;i<8;i++){
    const x=(((i*37)%105)/105-.5)*z.r*.71,y=(((i*67)%109)/109-.5)*z.r*.29;
    h.beginPath();h.ellipse(x,y,2.1,1.1,(i+1)*.8,0,TAU);h.fill();
  }
  h.restore();
 }
 // The physical camp remains at the old coordinates. Its lower foundation is
 // part of the atlas, so the game timer and real camp geometry stay visible.
 for(const z of w.camps.concat(w.bosses)){
  if(!neoPad(w,z,mode))continue;
  const major=z.kind!=='camp',r=major?97:55, o=Math.atan2(center-z.y,center-z.x);
  const fill=(radius,color)=>{h.beginPath();for(let i=0;i<8;i++){const a=i*TAU/8+TAU/16;
   const x=Math.cos(a)*radius,y=Math.sin(a)*radius;i?h.lineTo(x,y):h.moveTo(x,y)}
   h.closePath();h.fillStyle=color;h.fill();};
  h.save();h.translate(z.x,z.y);h.rotate(o);
  fill(r+8,'#384653');fill(r+3,major?'#98918c':'#7c8992');fill(r-3,'#575d6b');
  h.strokeStyle=major?(z.kind==='lord'?'#af9da6':'#8fa9ad'):'#aeb6ab';h.lineWidth=2.2;
  h.beginPath();h.arc(0,0,r-11,-Math.PI*.76,Math.PI*.76);h.stroke();
  for(const side of [-1,1])for(let i=0;i<6;i++){
   h.fillStyle=i%3?'#c2b29b':'#849d9b';h.fillRect(-r*.53+i*r*.20,side*r*.76,6.5,2.4);
  }
  h.restore();
 }
 // Station mark shares the actual lane center; no object or trigger is added.
 const c=w.paths[1]?.[2]??{x:center,y:center};
 h.save();h.translate(c.x,c.y);h.rotate(-Math.PI/4);
 h.fillStyle='#ada998';h.fillRect(-39,-36,78,72);
 h.fillStyle='#586579';h.fillRect(-37,-34,74,68);
 h.strokeStyle='#c0ac81';h.lineWidth=2;h.beginPath();h.arc(0,0,19,0,TAU);h.stroke();
 h.beginPath();h.arc(0,0,25,0,TAU);h.stroke();
 h.fillStyle='#a5c2c3';for(const i of [-1,0,1])h.fillRect(-10,i*5-1,20,2);
 h.restore();
 if(!full){h.globalCompositeOperation='destination-in';
  const mask=h.createRadialGradient(center,center,406*survey(w),center,center,550*survey(w));
  mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');h.fillStyle=mask;h.fillRect(origin,origin,span,span);}
 g.drawImage(zone,origin,origin,span,span);
 if(mode==='districts')paintNeoOuter(g,w);
}


// The two small atlas overlays share the same local station stencil, rotated
// 180 degrees. Existing roads are retraced exactly; all new signals are paint.
function paintNeoOuter(g,w){
 const k=survey(w),centers=neoOuterCenters(w),span=584*k,half=span/2;
 const paths=w.paths,all=paths.concat(w.cross);
 const yard=(h,x,y,angle,tone)=>{
   h.save();h.translate(x,y);h.rotate(angle);
   h.fillStyle='#2e4752';h.fillRect(-25,-18,50,36);
   h.fillStyle='#52716c';h.fillRect(-23,-15,46,31);
   h.fillStyle=tone;for(let i=0;i<5;i++)h.fillRect(-20+i*8.5,-12,5,22);
   h.strokeStyle='#aab5a076';h.lineWidth=1;h.strokeRect(-25,-18,50,36);
   h.restore();
 };
 function distance(x,y,arr){
  let best=Infinity;
  for(const road of arr)for(let j=1;j<road.length;j++){
   const a=road[j-1],b=road[j],dx=b.x-a.x,dy=b.y-a.y;
   const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1)));
   best=Math.min(best,Math.hypot(x-a.x-t*dx,y-a.y-t*dy));
  }
  return best;
 }
 for(let side=0;side<2;side++){
  const c=centers[side],ox=c.x-half,oy=c.y-half,accent=side?'#a1888e':'#7b9a98';
  const canvas=document.createElement('canvas');canvas.width=canvas.height=Math.ceil(span);
  const h=canvas.getContext('2d');h.translate(-ox,-oy);
  h.fillStyle=side?'#6b6070':'#556979';h.fillRect(ox,oy,span,span);
  const thermal=h.createLinearGradient(ox,oy,ox+span,oy+span);
  thermal.addColorStop(0,'#85948241');thermal.addColorStop(1,'#273a5866');
  h.fillStyle=thermal;h.fillRect(ox,oy,span,span);
  const flip=side?-1:1,angle=-Math.PI/4+side*Math.PI;
  for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++){
   const x=c.x+flip*(row*55+col*37)*k,
    y=c.y+flip*(-row*55+col*37)*k;
   if(Math.hypot(x-c.x,y-c.y)>half*.91||distance(x,y,all)<90*k||
    [...w.bases,...w.camps,...w.bosses].some(z=>Math.hypot(z.x-x,z.y-y)<94*k))continue;
   h.save();h.translate(x,y);h.rotate(angle);h.scale(k,k);
   h.fillStyle=(row+col)%2?'#84919062':'#93897c58';
   h.fillRect(-35,-21,70,42);h.strokeStyle='#c0b6a354';h.lineWidth=.85;h.strokeRect(-35,-21,70,42);
   h.strokeStyle='#253e5350';for(let q=-1;q<=1;q++){h.beginPath();h.moveTo(11*q,-20);h.lineTo(11*q,20);h.stroke()}
   h.restore();
  }
  for(const z of w.bush)if(Math.hypot(z.x-c.x,z.y-c.y)<=half*.89)yard(h,z.x,z.y,angle,accent);
  for(const z of w.rocks){
   if(Math.hypot(z.x-c.x,z.y-c.y)>half*.91)continue;
   h.save();h.translate(z.x,z.y);h.rotate(angle);
   h.fillStyle='#3b4852';h.fillRect(-z.r*.94,-z.r*.76,z.r*1.88,z.r*1.52);
   h.strokeStyle='#a6aaa073';h.lineWidth=1;h.strokeRect(-z.r*.88,-z.r*.71,z.r*1.76,z.r*1.42);h.restore();
  }
  h.lineJoin=h.lineCap='round';
  const stroke=(road,width,ink)=>{
   h.strokeStyle=ink;h.lineWidth=width*k;h.beginPath();
   road.forEach((p,i)=>i?h.lineTo(p.x,p.y):h.moveTo(p.x,p.y));h.stroke();
  };
  for(const road of w.cross){stroke(road,80,'#425262');stroke(road,71,'#969487');stroke(road,59,'#7c878b')}
  for(const road of paths){stroke(road,169,'#3c4c5a');stroke(road,155,'#a89d8c');stroke(road,135,'#777e82');stroke(road,116,'#64727c')}
  for(const road of all){
   const main=paths.includes(road),offset=(main?71:31)*k,otherRoads=all.filter(q=>q!==road);
   for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    h.save();h.translate(a.x,a.y);h.rotate(Math.atan2(dy,dx));
    for(let d=26*k;d<len-22*k;d+=38*k){
     const X=a.x+dx*d/len,Y=a.y+dy*d/len;
     if(Math.hypot(X-c.x,Y-c.y)>half+86*k||distance(X,Y,otherRoads)<(main?87:58)*k)continue;
     h.fillStyle='#c1b398a3';
     for(const s of [-1,1]){
      h.fillRect(d-4*k,s*offset-1.1*k,12*k,2.2*k);
      h.fillStyle='#5c6a767a';h.fillRect(d+12*k,s*offset-1.1*k,8*k,2.2*k);h.fillStyle='#c1b398a3';
     }
    }
    h.restore();
   }
  }
  // Thin, repeated transfer-sign bars follow the midpoint lane's true slope.
  h.save();h.translate(c.x,c.y);h.rotate(angle);h.scale(k,k);
  h.strokeStyle='#bdbaa278';h.lineWidth=1.4;h.setLineDash([18,13]);
  for(const d of [-36,36]){h.beginPath();h.moveTo(-115,d);h.lineTo(115,d);h.stroke()}
  h.setLineDash([]);h.fillStyle='#485d6d';h.fillRect(-25,-16,50,32);
  h.strokeStyle=accent;h.strokeRect(-25,-16,50,32);
  h.fillStyle='#adb5aa';for(let i=-2;i<=2;i++)h.fillRect(i*9-3,-8,6,16);h.restore();
  h.globalCompositeOperation='destination-in';
  const mask=h.createRadialGradient(c.x,c.y,222*k,c.x,c.y,291*k);
  mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');
  h.fillStyle=mask;h.fillRect(ox,oy,span,span);
  g.drawImage(canvas,ox,oy,span,span);
 }
}
