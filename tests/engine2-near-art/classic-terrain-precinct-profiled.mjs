import {buildBattleground, underpaintBattleground, stoneVerge} from "./classic-battleground.mjs?v=1";
import {paintPremiumTrails,paintPremiumLanes,paintPremiumPlazas} from "./classic-premium-terrain.mjs?v=1";

// The map is described in simulation XY. Babylon uses XZ and a positive Y elevation.
const TAU = Math.PI*2, clamp = t=>Math.max(0,Math.min(1,t));
const ease = t=>{ t=clamp(t);return t*t*(3-2*t); };
const random = seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);

export function makeValley(w, mobile, artMode="off") {
  const S=w.size;
  // Anti-symmetric stream: distances and cover on opposite banks agree after a half turn.
  // The two boss platforms sit on raised banks, with a continuous channel around them.
  const {stream,bank,bridges}=window.riverLayout(w);
  const battleground=buildBattleground(w,{bank},artMode);
  const sites=[...w.bosses,...w.camps,...w.bases,...(w.towers||[])].map(o=>({
    x:o.x,y:o.y,r:({base:92,camp:49,tower:36})[o.kind]||91,level:o.kind==='base'?8:2
  }));
  // Outside the roads the relief is continuous. Crossings use the same bridge coordinates as pathfinding.
  const n=mobile?128:176, step=S/n, samples=new Float32Array((n+1)**2);
  const at=(i,j)=>i+j*(n+1);
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
    const x=i*step,y=j*step,X=x-S*.5,Y=y-S*.5,d=Math.abs(bank(x,y));
    let h=7.8+4.3*Math.cos((X+Y)/82)+3.8*Math.cos((X-Y)/57)+Math.cos(X/33)*Math.cos(Y/36);
    h+=22*ease(1-Math.min(x,S-x,y,S-y)/88);
    h=-3+ease((d-30)/37)*(h+3);
    if(battleground)h+=battleground.relief(x,y);
    for(const p of sites){
      const dx=x-p.x,dy=y-p.y;
      if(Math.abs(dx)>p.r+44||Math.abs(dy)>p.r+44)continue;
      h+=(p.level-h)*ease((p.r+44-Math.hypot(dx,dy))/44);
    }
    for(const p of bridges){
      const dx=x-p.x,dy=y-p.y,l=Math.abs(dx*p.c+dy*p.s),r=Math.abs(dx*p.s-dy*p.c);
      if(l<132&&r<87){
        h+=(.65-h)*ease((132-l)/45)*ease((87-r)/34);
        // The bridge deck is a separate elevated mesh; the actual bed under
        // every Sakura crossing must remain submerged, not a second road.
        if(w.index===0&&d<49){
          const wet=1-ease((d-37)/12);
          h+=(Math.min(h,-3.3)-h)*wet*ease((132-l)/16)*ease((87-r)/9);
        }
      }
    }
    // Carve only the submerged Sakura river core; the walkable banks and
    // bridge deck support stay on the existing terrain and collision model.
    if(w.index===0&&battleground&&d<33)h-=8.5*(1-ease((d-9)/24));
    samples[at(i,j)]=h;
  }
  function land(x,y){
    const p=clamp(x/S)*n,q=clamp(y/S)*n,i=Math.min(n-1,Math.floor(p)),j=Math.min(n-1,Math.floor(q)),u=p-i,v=q-j;
    const a=at(i,j),b=at(i,j+1);
    return u+v<=1?samples[a]*(1-u-v)+samples[a+1]*u+samples[b]*v:
      samples[b+1]*(u+v-1)+samples[b]*(1-u)+samples[a+1]*(1-v);
  }
  function height(x,y){
    let h=land(x,y);
    for(const p of bridges){
      const dx=x-p.x,dy=y-p.y,l=Math.abs(dx*p.c+dy*p.s),r=Math.abs(dx*p.s-dy*p.c);
      if(l<86&&r<56)h=Math.max(h,.85+10.7*(1-(l/86)**2)*ease((56-r)/17));
    }
    return h;
  }
  return {S,n,step,samples,stream,bank,bridges,land,height,battleground};
}
// A continuous shore-aware water ribbon. Each control point covers the local
// terrain cell so its triangles never cut a visible triangular hole through water.
// This is render-only: terrain, actor support and river collision stay authoritative.
export function shorelineRiverGeometry(valley){
  const rows=[-38,-30,-22,-14,-7,0,7,14,22,30,38],segments=360,dt=(valley.S+150)/segments;
  const positions=[],indices=[],normals=[],uvs=[];
  for(let i=0;i<=segments;i++){
    const t=dt*i-75,o=valley.stream(t);
    for(let j=0;j<rows.length;j++){
      const side=rows[j],x=o.x+side,z=o.y-side;
      let h=-.85;
      // Neighbor coverage is deliberately conservative to avoid visible soil
      // shards where the regular water and ground triangles meet at different angles.
      const dr=Math.max(j?side-rows[j-1]:0,j+1<rows.length?rows[j+1]-side:0)*.75;
      for(const f of [-.75,0,.75]){
        const w=valley.stream(t+dt*f);
        for(const r of [-dr,0,dr])h=Math.max(h,valley.land(w.x+side+r,w.y-side-r)+.28);
      }
      positions.push(x,h,z);normals.push(0,1,0);uvs.push((side+38)/76,i/30);
      if(i&&j){const k=i*rows.length+j,a=k-rows.length-1,b=k-rows.length,c=k-1;indices.push(a,b,c,b,k,c);}
    }
  }
  return {positions,indices,normals,uvs};
}


function line(g,ps,width,c) {
  g.beginPath();ps.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));
  g.lineWidth=width;g.strokeStyle=c;g.stroke();
}
function disc(g,x,y,r,fill){
  g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=fill;g.fill();
}
function halo(g,x,y,w,h,c,angle=0){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(w,h);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  grad.addColorStop(0,c);grad.addColorStop(1,c.slice(0,7)+'00');
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
}

function flagstones(g,ps,rand,art){
  const colors=['#b4ae97','#bcb9a4','#b5b7a8','#babaa4','#c0b7a2','#bab19a','#bcbaa9'];
  for(let i=1;i<ps.length;i++){
    const p=ps[i-1],dx=ps[i].x-p.x,dy=ps[i].y-p.y,L=Math.hypot(dx,dy);
    g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(dy,dx));
    const count=Math.max(1,Math.round(L/24)),len=L/count;
    for(let j=0;j<count;j++){
      const x=len*j;
      for(const side of [-1,1]){
        g.fillStyle=j%4?'#929a8b':'#a9a591';
        g.fillRect(x+.5,side*52-3,len-1,6);
        g.fillStyle='#d7cbaa';g.fillRect(x+1,side*52-3,len-2,1.3);
      }
      for(let row=0;row<5;row++){
        const y=-47.5+row*19,shift=row%2?.5:0;
        const left=Math.max(0,x-shift*len),right=Math.min(L,x+(1-shift)*len);
        const s=Math.cos(Math.atan2(dy,dx)),t=Math.sin(Math.atan2(dy,dx));
        const wx=p.x+(left+right)*.5*s-y*t,wy=p.y+(left+right)*.5*t+y*s;
        const grade=art?.theme(wx,wy)||0,amount=art?.coverage(wx,wy)||0;
        function slab(u,v) {
          if(art&&v-u<3)return;
          const a=.6+rand(),b=.7+rand();
          g.beginPath();g.moveTo(u+a,y+1);g.lineTo(v-2,y+.7);g.lineTo(v-.3,y+3);
          g.lineTo(v-b,y+17);g.lineTo(v-3,y+18.6);g.lineTo(u+1,y+18);g.lineTo(u+.3,y+15);g.closePath();
          const shade=Math.floor(rand()*colors.length);
          g.fillStyle=colors[shade];g.fill();
          if(amount>.02){
            g.globalAlpha=amount*(.40+.28*Math.abs(grade));
            g.fillStyle=(grade>0?['#a19283','#a8998b','#96887c','#ae9d8a','#9c8977','#93877d','#a49889']:
              ['#c9c5ae','#c6c9b6','#bdc4ad','#d2c9ae','#c5c6b4','#c5c3b5','#b6bda8'])[shade];g.fill();g.globalAlpha=1;
          }
          g.fillStyle='#e9dfbb77';g.fillRect(u+2,y+1,v-u-4,1.2);
          if(rand()<.22) {
            g.strokeStyle='#68786f4a';g.lineWidth=.8;g.beginPath();
            g.moveTo(u+3,y);g.lineTo(u+6,y+4);g.lineTo(u+8,y+4);g.lineTo(u+11,y+8);g.stroke();
          }
        }
        slab(left,right);if(shift&&j===count-1)slab(right,L);
      }
    }
    g.restore();
  }
}

function courtyard(g,z) {
  const base=z.kind==='base',large=z.kind==='guardian'||z.kind==='lord';
  const r=base?106:large?92:z.kind==='tower'?41:50;
  const accent=base||z.kind==='tower'?(z.team?'#be7360':'#40989b'):large?'#a77699':'#c39655';
  g.save();g.translate(z.x,z.y);
  if(z.kind==='camp'){
    const tint={xp:'#8fc696',red:'#d891bc',blue:'#82d7d4',gold:'#efc477'}[z.type];
    halo(g,0,0,74,65,'#243438b0');
    const seed=random(Math.round(z.x+z.y*33));
    for(let j=0;j<19;j++){
      g.save();g.rotate(TAU*j/19);g.translate(0,29+seed()*20);g.rotate(seed());
      g.fillStyle=j%4===0?tint:'#566357';g.beginPath();g.ellipse(0,0,5+seed()*6,4,0,0,TAU);g.fill();g.restore()
    }
    g.strokeStyle=tint;g.lineWidth=2.2;
    const count={xp:3,blue:6,gold:4,red:5}[z.type];
    for(let k=0;k<count;k++){
      g.rotate(TAU/count);g.beginPath();g.moveTo(-6,19);g.lineTo(0,30);g.lineTo(6,19);g.stroke()
    }
    g.restore();return;
  }
  halo(g,3,6,r*1.4,r*1.32,'#162d36ad');
  for (const [k,c] of [[1,'#495763'],[.96,'#b8aa86'],[.93,'#767e7c'],[.8,accent],[.77,'#454f5c'],[.742,'#a8a795'],[.58,'#969787']]) disc(g,0,0,r*k,c);
  for(let i=0;i<24;i++) {
    g.rotate(TAU/24);
    g.fillStyle=i%3===0?'#e4cd96':'#aba890';g.fillRect(-1,.81*r,2,.12*r);
    if(i%3===0) {
      g.save();g.translate(0,.68*r);g.rotate(Math.PI/4);
      g.fillStyle=accent;g.fillRect(-.05*r,-.05*r,.1*r,.1*r);
      g.restore();
    }
  }
  if(base){
    g.fillStyle=accent;
    for(let i=0;i<8;i++){
      g.rotate(TAU/8);g.beginPath();
      g.moveTo(0,18);g.lineTo(-9,38);g.lineTo(0,57);g.lineTo(9,38);
      g.lineTo(0,31);g.lineTo(-4,36);g.closePath();g.fill();
    }
    disc(g,0,0,17,accent);disc(g,0,0,13,'#e4cd96');
  }
  if(large){
    for(let k=0;k<6;k++){
      g.rotate(TAU/6);g.beginPath();g.ellipse(0,.25*r,.088*r,.22*r,0,0,TAU);
      g.lineWidth=2;g.strokeStyle='#eddbaf';g.stroke();
    }
    disc(g,0,0,.088*r,'#dcc283');
  }
  g.restore();
}

export function paintValley(w,valley,layout,resolution,natureArt=null){
  const c=document.createElement('canvas');c.width=c.height=resolution;
  // Diagnostic only: first context options cannot be changed later by the loader.
  const paintStart=performance.now(),profile={start:paintStart,stages:{},cpuRequested:typeof location!=='undefined'&&new URLSearchParams(location.search).get('groundCanvasCPU')==='1'};
  const g=c.getContext('2d',profile.cpuRequested?{alpha:false,willReadFrequently:true}:{alpha:false}),S=w.size,rand=random(51223+w.index);
  let last=paintStart;const stamp=name=>{const now=performance.now();profile.stages[name]=now-last;last=now};
  g.scale(resolution/S,resolution/S);g.lineJoin='round';g.lineCap='round';
  const palettes=[
    ['#719555','#c3ce78','#234b43','#b8d08a'],
    ['#5a816e','#a8b88b','#203e4c','#8ecda7'],
    ['#938158','#d7af69','#473f43','#bdab76'],
    ['#83a89d','#d4e5d9','#416570','#cee5dd'],
    ['#65885c','#b0b773','#263e47','#b5c985']
  ];
  const pal=palettes[w.index]||palettes[0];
  const naturalFloor=w.index===0&&!!natureArt;
  g.fillStyle=pal[0];g.fillRect(0,0,S,S);
  for(let i=0;i<Math.min(1200,S*S/4200);i++){
    const r=45+rand()*94;
    halo(g,rand()*S,rand()*S,r,r*(.4+rand()*.67),pal[1+i%3]+'56',rand()*TAU);
  }
  stamp('initialHalos');
  underpaintBattleground(g,S,valley,w,halo,random(993));
  stamp('underpaintBattleground');
  if(naturalFloor&&natureArt.paintComposition)natureArt.compositionStats=natureArt.paintComposition(g);
  stamp('worldComposition');
  // Clusters of short grass follow the soil color beneath the roads and river.
  for(let i=0;i<Math.min(6000,S*S/590);i++){
    const x=rand()*S,y=rand()*S;
    g.fillStyle=pal[1+i%3]+'48';
    g.beginPath();
    for(let j=0;j<7;j++){
      const u=x+rand()*22,v=y+rand()*14;
      g.moveTo(u,v);g.lineTo(u+2+rand()*4,v-rand()*6);g.lineTo(u+2,v+1);
    }
    g.fill();
  }
  stamp('grassUnderpaint');
  for(const z of w.rocks)halo(g,z.x,z.y,z.r*(naturalFloor?2.45:3.3),z.r*(naturalFloor?1.92:2.6),naturalFloor?'#43533f75':pal[2]+'d8',z.x);
  if(w.rocks.some(o=>o.zone)){
    // Broad soil transitions are baked once. Never repaint the road or water layer.
    for(const o of w.rocks){
      const tone=({blossom:'#cc8d86',bamboo:'#237566',ruins:'#b99b65',canyon:'#926449',shrine:'#245050'})[o.zone];
      halo(g,o.x,o.y,255,170,tone+(valley.battleground?'57':'bb'),-.67);
      halo(g,o.x,o.y,naturalFloor?82:110,naturalFloor?68:91,naturalFloor?'#344b366b':'#223734b8');
    }
    for(const z of [...w.bosses,...w.camps,...w.bases]){
      const boss=z.kind==='lord'||z.kind==='guardian',base=z.kind==='base';
      const tone=base?(z.team?'#443650':'#e4a2ad'):boss?(z.kind==='lord'?'#684381':'#1b928e'):
        ({gold:'#cb9a4a',blue:'#bb5732',red:'#954570',xp:'#3a975b'})[z.type];
      const r=base?325:boss?162:102;
      halo(g,z.x,z.y,r*1.5,r*1.3,tone+(valley.battleground?'7b':'ed'));
      if(base)continue;
      g.save();g.translate(z.x,z.y);
      for(let i=0;i<3;i++){
        g.strokeStyle=i===1?tone+'dd':'#f5e0ac90';g.lineWidth=i===1?6:2;
        g.setLineDash([r*.18,r*.06]);g.beginPath();g.arc(0,0,r*(.51+.065*i),0,TAU);g.stroke();
      }
      g.restore();
    }
  }
  stamp('rockAndDistrictHalos');
  if(naturalFloor){natureArt.meadowPatches=natureArt.paintMeadow(g,w,valley,halo);if(natureArt.paintPrecincts)natureArt.precinctStats=natureArt.paintPrecincts(g);}
  stamp('meadowAndPrecinct');
  const premium=w.index===0&&!!valley.battleground;
  if(premium)paintPremiumTrails(g,w,valley.battleground);
  else for(const ps of w.cross) {
    line(g,ps,53,'#56674752');line(g,ps,44,'#cab17a85');line(g,ps,26,'#d9bf8b69');
    g.setLineDash([5,11]);line(g,ps,3,'#f4dba455');g.setLineDash([]);
  }
  const river=Array.from({length:181},(_,i)=>valley.stream(S*i/180));
  const drawChannel=()=>{
    const bands=premium?[[143,'#35443a36'],[128,'#42534566'],[115,'#716c55a0'],[105,'#a79d76ba'],[95,'#767d63'],[85,'#4b6b60'],[72,'#2a5d5f'],[53,'#174858'],[34,'#102e40']]:[[130,'#365f5d39'],[108,'#2c545859'],[91,'#d8bb7eaf'],[82,'#96bc99'],[74,'#518e87'],[62,'#276d73'],[42,'#185069']];
    if(premium&&naturalFloor&&natureArt.paintChannel)natureArt.paintChannel(g,valley);else for(const [d,col] of bands)line(g,river,d,col);
    if(!premium)return;
    // Wet stone and exposed silt: organic little patches on the bank shelf,
    // baked into the existing diffuse atlas, never physical obstacles.
    const r=random(43917);
    for(let i=0;i<760;i++){
      const t=r()*S,o=valley.stream(t),side=r()<.5?-1:1,across=side*(34+r()*12),x=o.x+across,y=o.y-across;
      g.save();g.translate(x,y);g.rotate(Math.PI/4+(r()-.5)*1.8);
      g.fillStyle=['#536a606e','#a7a48265','#494f4190','#d6c9a158'][i%4];
      g.beginPath();g.ellipse(0,0,1.2+r()*3.3,.7+r()*1.8,0,0,TAU);g.fill();g.restore();
    }
  };
  if(!premium)drawChannel();
  if(premium)paintPremiumLanes(g,w,valley.battleground);
  else for(const ps of w.paths){
    stoneVerge(g,ps,valley.battleground,random(943+ps.length));
    for(const [width,col] of [[134,'#77895055'],[126,'#c7ab7659'],[116,'#646f61'],[110,'#9d9984'],[98,'#7f8579']])line(g,ps,width,col);
    flagstones(g,ps,rand,valley.battleground);
    for(const p of ps.slice(1,-1)){
      disc(g,p.x,p.y,43,'#909484');disc(g,p.x,p.y,40,'#c1b59a');disc(g,p.x,p.y,37,'#b5b39d');
      g.save();g.translate(p.x,p.y);g.rotate(Math.PI/4);
      g.strokeStyle='#928d76';g.lineWidth=2;g.strokeRect(-15,-15,30,30);g.restore();
    }
  }
  if(premium){
    paintPremiumPlazas(g,w,valley.battleground);
    // Paint continuous river last over the lane/trail layer. The native stone
    // bridge supplies all paving across the water, including its own arches.
    drawChannel();
    if(naturalFloor&&natureArt.paintShoreVerge)natureArt.shorePoints=natureArt.paintShoreVerge(g,w,valley,halo);
  }
  stamp('lanesRiverAndShore');
  // Distinct recessed ambush areas and lantern light spill are baked into the diffuse atlas.
  for(const b of w.bush) {
    halo(g,b.x,b.y,b.r*1.29,b.r*1.22,'#22453edb');
    halo(g,b.x,b.y,b.r*.92,b.r*.86,'#90b455a0');
  }
  for(const z of [...w.bases,...(w.towers||[])])courtyard(g,z);
  stamp('bushAndCourtyards');
  for(let i=0;i<28500;i++){
    const x=rand()*S,y=rand()*S,h=.6+rand()*2;
    g.fillStyle=i%2?'#243d3020':'#eedba62d';g.fillRect(x,y,h*1.6,h);
  }
  stamp('microGroundNoise');
  for(const a of layout){
    const r=a.r;
    if(!r||a.x<-r||a.x>S+r||a.y<-r||a.y>S+r) continue;
    if(naturalFloor){
      for(const [dx,dy,rx,ry,color] of natureArt.contactProfile(a.asset))halo(g,a.x+r*dx,a.y+r*dy,r*rx,r*ry,color,.66);
      // Broken rings of litter just around existing tree/plant groups, not new
      // hiding places or terrain features. Preserve original random stream.
      if(['sakura','maple','pine','bamboo'].includes(a.asset)){
        const scatter=random((Math.round(a.x*191+a.y*73)^0x17653)>>>0);
        const forest=['#71765378','#a9ad6c79','#5c734a70','#98865d7d'];
        for(let i=0;i<30;i++){
          const ang=scatter()*TAU,d=r*(.38+scatter()*1.03),x=a.x+Math.cos(ang)*d,y=a.y+Math.sin(ang)*d;
          g.fillStyle=forest[i%4];g.beginPath();g.ellipse(x,y,.6+scatter()*2.8,.4+scatter()*1.1,ang,0,TAU);g.fill();
        }
      }
    }else{
      halo(g,a.x+r*.27,a.y+r*.36,r*1.66,r*1.20,'#18303783',.66);
      halo(g,a.x,a.y,r*1.15,r*.9,'#152f39bb');
    }
    if(a.asset==='lantern')halo(g,a.x,a.y,31,31,'#f6b955b2');
    if(a.asset==='sakura'||a.asset==='maple'){
      g.fillStyle=a.asset==='sakura'?'#f6bac8ba':'#eb874fae';
      for(let i=0;i<57;i++){
        const d=r*(.76+rand()*1.05),p=rand()*TAU;
        const x=a.x+d*Math.cos(p),y=a.y+d*Math.sin(p);
        if(naturalFloor){g.beginPath();g.ellipse(x,y,1.25+.65*Math.abs(Math.sin(p*3)),.7+.25*Math.abs(Math.cos(p)),p,0,TAU);g.fill();}
        else g.fillRect(x,y,2.2,1.7);
      }
    }
  }
  stamp('layoutContactAndLitter');
  profile.paintCallMs=performance.now()-paintStart;profile.end=performance.now();profile.context=g.getContextAttributes?.()||null;
  c.__lcTerrainPaintProfile=profile;
  return c;
}
