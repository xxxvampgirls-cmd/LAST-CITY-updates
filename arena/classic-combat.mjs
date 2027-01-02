// Original double-sided LC mint. One mesh per batch, shared across drops.
function mint(B,scene){
 const parts=[];
 function add(mesh,y,shade){
  mesh.position.y=y;
  const c=B.Color3.FromHexString(shade),rgba=[];
  for(let i=0;i<mesh.getTotalVertices();i++)rgba.push(c.r,c.g,c.b,1);
  mesh.setVerticesData(B.VertexBuffer.ColorKind,rgba);
  parts.push(mesh);return mesh;
 }
 add(B.MeshBuilder.CreateCylinder('blank',{diameter:2,height:.25,tessellation:24},scene),0,'#d78b21');
 for(const sign of [-1,1]){
  add(B.MeshBuilder.CreateTorus('rim',{diameter:1.76,thickness:.14,tessellation:24},scene),.135*sign,'#ffdf68');
  for(const [x,z,w,d] of [[-.47,0,.14,.83],[-.32,.35,.42,.14],[.10,0,.14,.83],[.31,-.35,.54,.14],[.31,.35,.54,.14]]){
   const m=add(B.MeshBuilder.CreateBox('stamp',{width:w,height:.075,depth:d},scene),sign*.16,'#fff2a1');
   m.position.x=x*sign;m.position.z=z;
  }
 }
 return B.Mesh.MergeMeshes(parts,true,false);
}
export function treasury(B,scene,batch,put,mobile){
 const coins=batch('LC ducats',mint(B,scene),'#382104',256);
 coins.mat.disableLighting=false;coins.mat.diffuseColor=B.Color3.White();
 coins.mat.specularColor=new B.Color3(1,.92,.52);coins.mat.specularPower=22;
 const gem=batch('amber shards',B.MeshBuilder.CreatePolyhedron('amber',{type:1,size:1},scene),'#ff9d38',80);
 gem.mat.disableLighting=false;gem.mat.diffuseColor=new B.Color3(.8,.61,.12);
 const star=batch('mint glint',B.MeshBuilder.CreatePolyhedron('ray',{type:1,size:1},scene),'#fff4c1',mobile?100:220,.85);
 star.mat.alphaMode=B.Engine.ALPHA_ADD;
 return (v,height)=>{
  if(!v.treasure)return;
  const {drops,flights,now}=v.treasure;
  function draw(c,f){
   const age=now-c.born,u=Math.min(1,age/.55),t=Math.max(0,age-.55);
   const large=c.tier==='lord',crystal=c.tier==='guardian';
   const size=large?7.4:crystal?6.2:4.9;
   const k=f?Math.min(1,(now-f.start)/.29):0,e=k*k*(3-2*k);
   let x=c.x,z=c.y;
   if(f){x+=(f.hero.x-x)*e;z+=(f.hero.y-z)*e}
   if(Math.abs(x-v.cam.x)>v.cw/v.scale+120||Math.abs(z-v.cam.y)>v.ch/v.scale*2+120)return;
   const bounce=t<.18?9*4*t/.18*(1-t/.18):t<.30?3*4*(t-.18)/.12*(1-(t-.18)/.12):0;
   const y=height(x,z)+size+4*u*(1-u)*(large?68:37+c.seed%13)+bounce*(1-e)+23*4*k*(1-k)+e*17;
   const s=size*(1-.6*k),spin=c.seed+u*8+Math.min(t,.34)*3+Math.sin(t*2+c.seed)*.22;
   if(k<1){
    if(crystal)put(gem,x,y,z,s*.8,s*1.6,s*.8,.1,spin,.1);
    else put(coins,x,y,z,s,s,s,.9+u*Math.PI*2+.26*Math.cos(c.seed),spin,0);
   }
   const sparkle=Math.max(0,Math.cos(age*4+c.seed))**10;
   if(sparkle>.15||k>.72){
    const r=k>.72?Math.max(0,1-(now-f.start-.21)/.21)*10:sparkle*s;
    put(star,x,y+s*.52,z,r,.45,.45);put(star,x,y+s*.52,z,.45,r*1.45,.45);
   }
  }
  for(const c of drops)draw(c,null);
  for(const f of flights)draw(f.coin,f);
 };
}

// A tapered blade ribbon with a bright leading bevel and translucent tail.
function ribbon(B,scene){
 const m=new B.Mesh('cut',scene),v=new B.VertexData(),p=[],c=[],ix=[];
 for(let i=0;i<=22;i++){
  const u=i/22,a=(u-.5)*1.94,w=Math.pow(Math.sin(u*Math.PI),.65);
  for(const r of [1-.21*w,1-.044*w,1]){
   p.push(Math.cos(a)*r,.21*Math.sin(a*2),Math.sin(a)*r);
   c.push(1,1,1,r===1?w:r>.91?.85*w:.03);
  }
  if(i)for(let j=i*3-3;j<i*3-1;j++)ix.push(j,j+1,j+3,j+1,j+4,j+3);
 }
 v.positions=p;v.colors=c;v.indices=ix;v.normals=[];B.VertexData.ComputeNormals(p,ix,v.normals);
 v.applyToMesh(m);m.hasVertexAlpha=true;return m;
}
// First accepted shrine panel fracture only. Reuse the existing ash/debris
// thin-instance pools, no new material, ring, light, texture or geometry.
export function planShrineFractureAccent(f,height,density){
 const a=f?.fracture,life=f?.life;if(f?.mode!=='shrine-fracture-accent'||!a||!Number.isSafeInteger(a.id)||typeof a.panel!=='string'||typeof height!=='function'||![a.x,a.z,a.height,a.dx,a.dz,f.a?.x,f.a?.y,life,density].every(Number.isFinite)||life<=0||life>1||f.max!==.46||Math.abs(Math.hypot(a.dx,a.dz)-1)>1e-5||Math.abs(f.a?.x-a.x)>1e-6||Math.abs(f.a?.y-a.z)>1e-6)return null;
 const p=1-life,pulse=Math.sin(p*Math.PI),quality=Math.max(0,Math.min(1,density)),out=[];
 for(const [kind,count] of [['smoke',Math.max(2,Math.ceil(4*quality))],['debris',Math.max(1,Math.ceil(3*quality))]]){
  for(let i=0;i<count;i++){
   const side=(i-(count-1)/2)*(kind==='smoke'?2.2:2.7),forward=1+p*(5+i*1.7),x=a.x+a.dx*forward-a.dz*side,z=a.z+a.dz*forward+a.dx*side,floor=height(x,z);
   if(!Number.isFinite(floor))continue;
   if(kind==='smoke'){const size=(1.8+4.6*pulse)*life;out.push({kind,values:[x,Math.max(floor+size,a.height+p*(6+i*1.2)),z,size,size*1.25,size,0,.4*i,p]});}
   else {const size=(1.2+i*.3)*life,y=Math.max(floor+size,a.height+pulse*(5+i*2)-p*p*17);out.push({kind,values:[x,y,z,size,size*.8,size*1.35,p*3+i,.7*i,p*2]});}
  }
 }
 return out;
}
// LAB. Rows: rays, angular drift, lift, width, delayed bands, contact flare.
// Petal, cyclone, aegis, raven, sun, shadow, sting, fortress, cascade, dragon.
const accents=[
 [5,.72,18,1.3,2,.72],[4,-2.3,28,.86,3,.91],[8,.28,35,1.1,2,.62],
 [3,0,17,.8,3,.8],[12,.36,30,1,2,1],[6,-1.55,14,1.38,3,.67],
 [2,0,9,.63,3,.92],[4,-.38,41,1.15,2,.65],[5,0,26,.95,4,.78],[7,1.47,46,1.02,3,1]
];
export function castAccent(put,b,f,j,n,k,light,height){
 const spec=accents[f.style];if(!spec||!(k>=0&&k<=1))return false;
 const [rays,drift,lift,scale,bands]=spec,i=j/3,lag=(i%bands)*.052;
 const u=Math.max(0,(k-lag)/(1-lag)),beat=Math.sin(Math.PI*u),a=f.angle||0;
 const side=j/n-.5,fan=f.cone?2*Math.acos(.2)*side:tauFull*side;
 const theta=a+fan+(f.cone?0:drift*u),lobe=.5+.5*Math.cos(rays*fan);
 const radius=f.reach*(.12+.79*u*(2-u))*(.68+.32*lobe);
 const X=f.a.x+radius*Math.cos(theta),Z=f.a.y+radius*Math.sin(theta),floor=height(X,Z);
 if(!Number.isFinite(floor))return false;
 const size=(.75+1.85*beat)*scale*(1-u),tail=(6+lift*(.23+.37*lobe))*light*(1-u);
 put(b,X,floor+4+lift*beat*(.45+.55*lobe),Z,size,tail,size,0,-theta,(f.cone?1.24:drift*.46)*beat);
 return true;
}
const tauFull=2*Math.PI;
// Two contact-bounded ballistic arcs. After the first bounce restitution
// shortens the flight and reduces height; the last fifth settles on the floor.
export function fragmentLift(t){
 if(t<=0||t>=.8)return 0;
 const u=t<.56?t/.56:(t-.56)/.24;
 return (t<.56?18:3.3)*4*u*(1-u);
}
// Reuse alternate ground slots. Each style has a distinct silhouette in
// polar coordinates. The authoritative windup still owns the outer rim.
export function waveFacet(put,b,f,j,n,u,light,height,crowd=0,dx,dz,crest){
 if(!(u>0&&u<1))return;
 const angle=f.angle||0,width=f.cone?2*Math.acos(.2):tauFull;
 const a=width*(j/n-.5),t=angle+a,beat=crest??Math.sin(Math.PI*u);
 const sweep=u*(2-u),turn=tauFull*u,side=Math.abs(a)*2/width;
 let r=.18+.73*sweep,h=2,roll=0,tilt=0;
 switch(f.style){
  case 0: {const petal=.5+.5*Math.cos(5*a-turn*.45);r*=.67+.33*petal;h+=16*petal;tilt=.47*Math.sin(5*a-turn*.45);break}
  case 1: r*=.75+.22*Math.sin(2*a+turn);h+=10*(1+Math.cos(2*a+turn));roll=.58;break;
  case 2: r=.54+.36*sweep;h+=27*Math.sqrt(1-sweep);roll=-.46;break;
  case 3: r*=1-.38*side;h+=17*(1-side);tilt=.67*Math.sign(a);break;
  case 4: r*=.87+.13*Math.cos(12*a);h+=26*Math.cos(6*a)**2;break;
  case 5: r*=.63+.35*Math.abs(Math.sin(3*a+turn));h+=7;tilt=-.76*Math.sin(3*a+turn);break;
  case 6: r*=.52+.48*Math.sin(side*Math.PI*.83);h+=17*side;roll=-.8;break;
  case 7: r*=.76+.23*Math.cos(4*a);h+=31*(1-side*.5);roll=.38;break;
  case 8: r*=.78+.20*Math.cos(9*a+turn);h+=26*(1-side);tilt=Math.sin(11*a)*.86;break;
  case 9: r*=.68+.3*Math.sin(a-turn);h+=37*sweep*(.5+.5*Math.cos(a-turn));roll=-.62;break;
 }
 const radius=f.reach*r,x=f.a.x+radius*(dx??Math.cos(t)),z=f.a.y+radius*(dz??Math.sin(t)),ground=height(x,z);
 if(!Number.isFinite(ground))return;
 const fade=beat/(1+.24*crowd),rise=h*fade*light;
 put(b,x,ground+1+rise*.82,z,(1.2+rise*.09)*fade,.65*fade+rise*.75,radius*width/n*.84*fade,tilt*.25,-t,roll*beat);
}
export function combat(B,scene,batch,put,sparks,debris,mobile){
 const next=new URLSearchParams(globalThis.location?.search).get('nextControls')==='1';
 const polish=next&&new URLSearchParams(globalThis.location?.search).get('phase3')==='1';
 const oniRimPolish=polish&&new URLSearchParams(globalThis.location?.search).get('oniPerimeterContrast')==='1';
 const pigmentProfile=new URLSearchParams(globalThis.location?.search);
 // Accepted post-hit Oni pigment is default in unified 190; explicit 0 keeps the A/B baseline.
 const oniImpactPigment=polish&&(pigmentProfile.has('oniImpactPigment')?pigmentProfile.get('oniImpactPigment')==='1':pigmentProfile.get('productionPreview')==='1');
 let oniShardBlendMode=B.Engine.ALPHA_ADD;
 const layered=polish&&new URLSearchParams(globalThis.location?.search).get('phase4')==='1';
 const signature=layered&&new URLSearchParams(globalThis.location?.search).get('phase9')!=='0';
 // Per-hero follow-through: elevation and roll at mid-swing.
 const sweepHeight=[5,8,2,-3,7,-5,4,10,-2,6],sweepRoll=[.20,-.32,.11,.04,-.18,.36,-.24,.44,-.06,.29];
 const cinematic=layered&&new URLSearchParams(globalThis.location?.search).get('phase8')!=='0';
 const colors=['#ff7fa2','#56eaff','#ffbc62','#c4fc8c','#ffcf5c','#c19aff','#ef68ce','#66ffcd','#51a6ff','#ff6748','#ffd67e'];
 const arcs=new Map(),bits=new Map();
 function pool(style,cut=false){
  const map=cut?arcs:bits;
  if(!map.has(style)){
   const mesh=cut?ribbon(B,scene):B.MeshBuilder.CreatePolyhedron('shard',{type:1,size:1},scene);
   const b=batch('fx '+style,mesh,colors[style]||colors[1],cut?12:80,.84);
   b.mat.alphaMode=oniImpactPigment&&!cut&&style===3?oniShardBlendMode:B.Engine.ALPHA_ADD;b.mat.alpha=cut?.73:.52;map.set(style,b);
  }
  return map.get(style);
 }
 const smoke=batch('ash',B.MeshBuilder.CreateIcoSphere('dust',{radius:1,subdivisions:1},scene),'#896f60',40,.24);
 const tau=Math.PI*2;
 const update=(v,height)=>{
  if(oniImpactPigment){
   // Preserve charging and unrelated same-style visuals. The actual Oni hit
   // also creates a stock heavy-contact cue (reach38/.48); it may share pigment
   // only if the factory recognized it and its time/location/direction match
   // this actual post-impact wave. The ribbon and all geometry stay stock.
   const events=v.combatFx||[],wave=events.find(f=>f?.style===3&&f.mode==='ultimate'&&f.cone===true&&v.premiumOniWaves?.has(f)&&f.life>0&&(1-f.life)*f.max>=f.windup&&(1-f.life)*f.max<f.max);
   let other=false;
   if(wave){
    const age=(1-wave.life)*wave.max-wave.windup;
    for(const f of events){
     if(f===wave||f?.style!==3||!f.mode&&!f.slash&&!f.destruction)continue;
     const dx=(f.a?.x??Infinity)-wave.a.x,dz=(f.a?.y??Infinity)-wave.a.y,d=Math.hypot(dx,dz);
     const linked=f.mode==='crush'&&f.reach===38&&f.max===.48&&v.premiumHeavyAccents?.has(f)&&f.life>0&&Math.abs((1-f.life)*f.max-age)<=1/30+1e-7&&d>1e-6&&d<=wave.reach&&dx*Math.cos(wave.angle)+dz*Math.sin(wave.angle)>=.2*d&&Math.cos(f.angle-wave.angle)>=.2;
     if(!linked){other=true;break}
    }
   }
   oniShardBlendMode=wave&&!other?B.Engine.ALPHA_COMBINE:B.Engine.ALPHA_ADD;
   const existing=bits.get(3)?.mat;
   if(existing&&existing.alphaMode!==oniShardBlendMode)existing.alphaMode=oniShardBlendMode;
  }
  const quality=({Low:.35,Medium:.57,High:.82,Ultra:1})[v.fxBudget]||.7;
  const density=quality*(mobile?.7:1)*(scene.getEngine().getFps()<43?.55:1);
  const light=v.quietLight?.38:1;
  const cam=v.cam;
  for(const f of v.combatFx||[]){
   if(f?.mode==='surface-reaction'&&f.surfaceReaction==='tanuki-solar')continue;
   if(f?.mode==='shrine-fracture-accent'){const shapes=planShrineFractureAccent(f,height,density);for(const q of shapes||[])put(q.kind==='smoke'?smoke:debris,...q.values);continue;}
   const {a,mode,style=1,reach:r=24,angle=0}=f;
   const p=1-f.life,life=f.life,x=a.x,z=a.y,y=height(x,z),age=p*f.max;
   if(cinematic&&f.healCue&&life>0){
    const u=1-life,amp=Math.sin(Math.PI*u)*light;
    const leaf=pool(7,true);
    for(let i=0;i<2&&leaf.n<leaf.max/2;i++){
     const r=(12+7*u)*amp;
     put(leaf,x,y+6+31*u,z,r,14*amp,r,0,i*Math.PI+u*4,.32);
    }
    continue;
   }
   if(!mode&&!f.slash&&!f.destruction)continue;
   const b=pool(style),count=Math.ceil(density*14);
   if(f.destruction){
    // Secondary pressure front and settling ash. Ground each parcel separately.
    const extent=f.radius||46;
    for(let j=0;j<count;j++){
     const t=j*2.39996,d=extent*(1-life**3)*(.52+.44*(j%3)/2);
     const X=x+d*Math.cos(t),Z=z+d*Math.sin(t),floor=height(X,Z);
     const size=(4+16*Math.sin(p*Math.PI))*life;
     put(smoke,X,floor+4+p*(13+2*j),Z,size,size*1.35,size,t,p,0);
     if(p<.52)put(sparks,X,floor+5+Math.sin(p*6)*40,Z,light,9*life,light,t,p,p*4);
    }
   }
   if(mode==='shell'||mode==='short'){
    const mechanical=mode==='short';
    for(let j=0;j<6;j++){
     const t=j*tau/6+p*.35,d=r*(1-life**3);
     const X=x+d*Math.cos(t),Z=z+d*Math.sin(t);
     put(mechanical?b:debris,X,height(X,Z)+2+life*(8+Math.sin(Math.PI*p)*16),Z,
       life*3,life*(mechanical?8:2),life*4,t,p*5,t+p*4);
    }
   }
   if(f.slash&&style!==1){
    const u=Math.min(1,age/f.windup),s=Math.min(1,Math.max(0,(u-.23)/.77));
    const size=Math.min(78,Math.hypot(f.b.x-x,f.b.y-z)+3);
    if(s>0){
     const follow=polish?Math.max(0,1-(age-f.windup)/.17):1;
     const stroke=polish?s*s*(3-2*s):s;
     if(follow>0){
      const edge=pool(style,true),yaw=-angle+1.09*(1-stroke);
      const lift=signature?Math.sin(stroke*Math.PI):0;
      const handY=y+23+(sweepHeight[style]||0)*lift;
      const bank=(layered?.13+.22*Math.sin(stroke*Math.PI):.13)+(sweepRoll[style]||0)*lift;
      put(edge,x,handY,z,size,22*stroke*follow,size*light,0,yaw,bank);
      if(layered&&stroke>.2&&edge.n<edge.max/2){
       const tip=.87*size;
       if(cinematic&&edge.n+1<edge.max/2){
        const lag=(1-stroke)*.38+.11,fade=follow*Math.sin(stroke*Math.PI);
        put(edge,x,handY-2,z,size*.73,11*fade*light,size*.73,lag*.3,yaw+lag,bank-.28);
       }
       put(edge,x,handY-1,z,tip,5*follow*stroke,tip*light,0,yaw+.16,bank-.1);
      }
     }
    }
   }
   if(mode==='ultimate'){
    const charging=age<f.windup,k=charging?age/f.windup:(age-f.windup)/.57;
    const width=f.cone?Math.acos(.2)*2:tau;
    const bloom=!charging&&v.premiumSakuraBlooms?.has(f);
    const oniWave=!charging&&v.premiumOniWaves?.has(f);
    // Post-impact cosmetic emphasis only. Preserve the original charging warning,
    // authoritative cone, radius, lifetime, material and interior energy front.
    const softRim=oniRimPolish&&oniWave&&style===3&&f.cone===true;
    // Codex PR230's existing live wave: capped cosmetic radius and eased
    // outward phase. The true full stock cone and warning remain untouched.
    const waveT=oniWave?Math.max(0,Math.min(1,k)):0;
    const waveR=oniWave?Math.min(225,r)*(.34+.66*waveT*(2-waveT)):0;
    // Keep all telegraphs and both endpoints. Thin only overlapping
    // post-impact arcs, without allocating a per-frame candidate list.
    let overlap=0;
    if(layered&&!charging)for(const other of v.combatFx){
     if(other===f||other.mode!=='ultimate'||!other.a||!((1-other.life)*other.max>=other.windup))continue;
     const dx=x-other.a.x,dz=z-other.a.y,span=r+other.reach;
     if(dx*dx+dz*dz<span*span&&++overlap===3)break;
    }
    const n=Math.ceil((22+density*19)/(1+.19*overlap));
    if(cinematic&&!charging&&k<1&&!overlap&&!f.cone&&accents[style]){
     const ring=pool(style,true),pulse=Math.sin(Math.PI*k),radius=r*(.19+.18*k);
     const count=style===0?5:style===7?4:3;
     if(ring.n+count<=ring.max/2)for(let i=0;i<count;i++){
      const arc=angle+i*tau/count+accents[style][1]*k;
      put(ring,x,y+2+2*pulse,z,radius,3*pulse*light,radius*(.62+.38*pulse),0,arc,.035);
     }
    }
    const u=Math.min(1,Math.max(0,k)),crest=Math.sin(Math.PI*u);
    for(let j=0;j<=n;j++){
     const t=angle+width*(j/n-.5),dx=Math.cos(t),dz=Math.sin(t);
     // Reuse alternate perimeter slots only after impact. No deformation of warning.
     if(layered&&!charging&&j%2===1&&j<n){
      if(cinematic)waveFacet(put,b,f,j,n,u,light,height,overlap,dx,dz,crest);
      else {
      const radius=r*(.14+.84*u*(2-u)),X=x+radius*dx,Z=z+radius*dz;
      put(b,X,height(X,Z)+1.2+crest,Z,1.3+crest,.65+1.25*crest*light,radius*width/n*.74*(1-u*u),0,-t);
      }
      if(j%3!==0)continue;
     }
     const R=charging?r:layered?r:r*(1+.04*k);
     if(!(layered&&!charging&&j%2===1&&j<n))put(b,x+R*dx,height(x+R*dx,z+R*dz)+3,z+R*dz,1.1,(charging?1+k:3.5*(1-k))*(softRim?.5:1),R*width/n*.34*(softRim?.6:1),0,-t);
     if(j%3===0){
      const d=r*(charging?.22+.68*(1-k):Math.sqrt(k));
      // After the original exact windup, the same inner shard instances
      // form a five-petal wave. Outer range ring and charging phase untouched.
      if(next&&!charging&&(!(bloom||oniWave)||j%6===3)&&castAccent(put,b,f,j,n,k,light,height))continue;
      if(bloom){
       const turn=t+k*.78,petal=(1+Math.cos(5*(turn-angle)))*.5;
       const rr=r*(.22+.53*Math.sqrt(k))*(.62+.38*petal);
       const pulse=Math.sin(k*Math.PI);
       put(b,x+rr*Math.cos(turn),y+5+pulse*(20+20*petal),z+rr*Math.sin(turn),2+petal*1.5,(11+12*petal)*light*(1-.65*k),2+petal*1.5,.35,-turn,.5*pulse);
      }else if(oniWave){
       // Existing interior particle slots only: directional energy front
       // with the original Codex narrower cosmetic arc and traveling sparks.
       const u=angle+Math.PI*.62*(j/n-.5),i=j/3;
       const rr=waveR*(.68+.3*Math.sin(i*7+v.time*4)),pulse=Math.sin(waveT*Math.PI);
       const X=x+rr*Math.cos(u),Z=z+rr*Math.sin(u);
       put(b,X,height(X,Z)+9+pulse*(9+i%5*3),Z,1.5+2*pulse,(5+12*pulse)*light*(1-.65*waveT),1.5+2*pulse,.18,-u,waveT);
      }else put(b,x+d*dx,y+4+(charging?k*17:Math.sin(k*Math.PI)*30),z+d*dz,2,(charging?6:16*light)*(1-.6*k),2,0,-t,k);
     }
    }
    if(!charging)for(let i=0;i<(f.cone?1:3);i++){
     const d=r*(.24+.74*Math.sqrt(k));
     if(bloom){
      // Three existing blade ribbons become successive rose-colored brush
      // strokes, held inside the authored attack reach. No additional draw.
      const size=d*(i===0?1:i===1?.87:.73);
      put(pool(style,true),x,y+16+i*3,z,size,(1-k)*48*light*(i===0?1.17:1),size,.12*(i-1),-angle+i*tau/3+k*2.55,.18*Math.sin(k*Math.PI));
     }else if(oniWave){
      // One existing cone ribbon, same pool/count; follow the Codex wave front
      // inside the actual original attack reach, not a replacement hit zone.
      put(pool(style,true),x,y+16,z,waveR,(1-waveT)*48*light,waveR,0,-angle,0);
     }else put(pool(style,true),x,y+16,z,d,(1-k)*48*light,d,0,f.cone?-angle:i*tau/3+k*3,0);
    }
   }else if(mode==='guard'){
    // Exact blocked-contact preview: turn the existing single feathered ribbon
    // into a brief upright parry stroke. This is not a persistent shield.
    if(cinematic&&p<.8){
     const pulse=Math.sin(Math.PI*p/.8),shield=pool(7,true);
     if(shield.n<shield.max/2)put(shield,x,y+21,z,19*pulse,12*pulse*light,19*pulse,1.35,Math.PI-angle-.4,.25);
    }
    if(v.premiumGuardAccents?.has(f)){
     const sweep=22*(.68+.32*Math.sin(Math.PI*p)),rise=4*Math.sin(Math.PI*p);
     put(pool(7,true),x,y+23+rise,z,sweep,22*(.65+.35*life),sweep,.92,Math.PI-angle+.36*(p-.5),.18);
    }else put(pool(7,true),x,y+23,z,22,22,22,0,Math.PI-angle,.2);
   }else if(mode==='dash'){
    for(let j=-1;j<=1;j++)put(b,x+p*r*Math.cos(angle)-j*8*Math.sin(angle),y+7+j*3,z+p*r*Math.sin(angle)+j*8*Math.cos(angle),r*life,1,1,0,-angle);
   }else if(mode||f.destruction){
    const rising=mode==='rise'||mode==='soul',heavy=mode==='crush'||mode==='fracture'||f.destruction;
    const recallAccent=mode==='rise'&&(r===36&&f.max===.72&&v.premiumRecallAccents?.has(f)||r===38&&f.max===.7&&v.premiumDuelArrivals?.has(f));
    const base=y+(rising?1:mode==='short'?12:19);
    for(let j=0;j<count;j++){
     const t=j*2.39996+angle;
     const span=polish&&heavy?Math.max(0,1-p/.8):life;
     const d=r*(.32+j/count*.6)*(1-span*span);
     const X=x+Math.cos(t)*d,Z=z+Math.sin(t)*d;
     const Y=rising?base+p*(35+j*3):base+Math.sin(Math.PI*p)*(9+j*1.2)-p*13;
     if(recallAccent){
      // Repose exactly the original rise shards: inward curl, then upward.
      // Same pool, count, material, original depth test and lifetime.
      const turn=t+p*.85,rr=r*(.28+.40*j/count)*life**1.45;
      const lift=base+12+p*(58+j*2),pulse=Math.sin(Math.PI*p);
      put(j%4?b:sparks,x+Math.cos(turn)*rr,lift,z+Math.sin(turn)*rr,
       (1+life*1.8)*light,life*(7+6*pulse),life*1.3,0,-turn,(j%3-1)*.27);
     }else put(j%4?b:sparks,X,Y,Z,(1+life*6)*light,life*1.5,life*1.3,0,-t,rising?1.45:.65-p);
     if(heavy&&j%3===0){
      const size=3+life*4;
      const floor=height(X,Z);
      put(smoke,X+(polish?p*p*6:0),(polish?floor:y)+3+p*13,Z,size*(1+p),size,size,0,t,p);
      const roll=polish?Math.min(p,.8):p;
      put(debris,X,floor+2+(polish?fragmentLift(p):Math.abs(Math.sin(p*5))*life*22),Z,2*life,3*life,4*life,t,roll*8,roll*5);
     }
    }
    if(heavy)for(let j=0;j<3;j++){
     const d=r*(1-life*life);
     // Three existing ground ribbons become an asymmetric fan of ink strokes
     // aligned to actual contact angle. Same count/pool, all heavy shards and
     // debris above remain untouched; heavy is not a critical hit.
     if(v.premiumHeavyAccents?.has(f)){
      const k=j===0?1:j===1?.82:.64,spread=j===0?0:j===1?-.95:.79;
      put(pool(style,true),x,y+3+j*.45,z,d*k,7*life*light,d*k,0,-angle+spread+.18*p,0);
     }else put(pool(style,true),x,y+3,z,d,7*life*light,d,0,j*tau/3,0);
    }
    if(p<.38&&!rising){
     const shine=light*(1-p/.38)*(next?(accents[style]?.[5]??1):1);
     put(b,x,base,z,15*shine,1,1,0,-angle,polish?.62+p*.9:.62);
     put(b,x,base,z,1,12*shine,1,0,-angle,.62);
    }
   }
  }
  for(const tower of v.towers||[]){
   if(tower.hp<=0||tower.hp>tower.max*.4||Math.hypot(cam.x-tower.x,cam.y-tower.y)>650)continue;
   const ground=height(tower.x,tower.y);
   for(let j=0;j<3;j++){
    const u=(v.time*.52+j/3+tower.x)%1,s=(3+u*5)*(next?1-.45*tower.hp/tower.max:1);
    put(smoke,tower.x+7*u+(next?u*u*14:0),ground+48+u*38,tower.y,s,s*1.35,s,0,u,0);
   }
  }
 };
 // Use the real ribbon batch to warm the shared vertex-alpha variant.
 update.prepare=()=>pool(7,true);
 return update;
}
