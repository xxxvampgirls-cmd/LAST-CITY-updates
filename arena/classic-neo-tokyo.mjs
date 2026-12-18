// Classic: central district artwork. No navigation, battle or simulation state.
const TAU=2*Math.PI;
export function neoMode(w,p){
 if(w.index!==1||p.get('neo')==='off')return 'off';
 return p.get('neo')==='full'?'full':'pilot';
}
export function neoCoverage(w,p,mode){
 if(w.index!==1||mode==='off')return 0;
 if(mode==='full')return 1;
 const d=Math.hypot(p.x-w.size/2,p.y-w.size/2);
 return Math.max(0,Math.min(1,(550-d)/140));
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
 if(kind==='market'){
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
// Marks tactical cover without making a visually solid wall.
export function neoCover(seed,tone='teal'){
 const a=[],c=tone==='amber'?C.red:C.teal,v=seed%2?.16:-.16;
 a.push(['box',C.foot,0,0,.034,1.18,.68,.069],['box',C.steel,0,0,.071,1.05,.56,.034]);
 for(let i=-3;i<=3;i++)a.push(['box',C.foot,i*.131,v,.091,.078,.2,.008]);
 for(const s of [-1,1])a.push(['box',c,s*.40,-v,.09,.18,.025,.008]);
 return a;
}
// The urban treatment is painted once into the existing atlas. A feathered
// mask lets the verified central pilot blend into unmodified districts.
export function paintNeoCrossing(g,w,mode){
 if(mode==='off')return;
 const full=mode==='full',span=full?w.size:1120,center=w.size/2,origin=center-span/2;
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
  const mask=h.createRadialGradient(center,center,406,center,center,550);
  mask.addColorStop(0,'#fff');mask.addColorStop(1,'#fff0');h.fillStyle=mask;h.fillRect(origin,origin,span,span);}
 g.drawImage(zone,origin,origin,span,span);
}
