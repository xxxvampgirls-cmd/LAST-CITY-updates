import {coherentQuarryFloor,buildQuarryLandmark} from './quarry-landmark-kit.mjs?v=1';
import {getQuarryKit,textureLegacyQuarryFloor,buildQuarryFloor,addQuarryAnchor} from './quarry-world-kit.mjs?v=1';
import {tintScarabGeometry} from './precinct-composition.mjs?v=1';
import {energyQuarryAnchors,energyQuarryCamp,buildEnergyQuarry} from './classic-energy-quarry.mjs?v=1';
import {reactorAnchors,buildReactor} from './classic-plasma-reactor.mjs?v=1';
import {applyCrystalPigment} from './crystal-pigment.mjs?v=1';
import {foundryAnchors,buildFoundry} from './classic-cyberwolf-foundry.mjs?v=1';
import {scarabRuinAnchors,buildScarabRuins} from './classic-scarab-ruins-normal.mjs?v=1';
import {buildLordSanctuary,lordShrineOpacity} from './classic-lord-sanctuary.mjs?v=sakura-world1';
/* Original Sakura Citadel jungle architecture. Visual only: no water, physics,
 * pathfinder or simulation mutations. Positions are sampled against existing terrain.
 */
const distTo=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const TAU=2*Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const S=(id,label,radius,facets,accent,floor,edge,trim,ink,interior)=>Object.freeze({
  id,label,radius,facets,accent,floor:Object.freeze(floor),edge,trim,ink,interior,
  // Matching orientation and radius for the projected dead-camp circuit.
  outline:Object.freeze({facets,rotationOffset:facets===4?Math.PI/4:0,radiusFactor:.965})
});
const STYLES=Object.freeze({
  scarab:S('scarab','Солнечный архив',42,8,'#ffd475',['#284561','#345675','#426582'],'#172c43','#e2ba72','#13273b','#294f70'),
  plasmabeast:S('plasmabeast','Керамический реактор',45,12,'#8ceaff',['#d9e8eb','#ebf0e7','#afcbd5'],'#365064','#6498ad','#233d55','#a8c4d3'),
  energygolem:S('energygolem','Лиловая жила',42,6,'#ffb7e7',['#a78a9f','#b69faf','#99839d'],'#624867','#e1bbbc','#50354d','#91788e'),
  cyberwolf:S('cyberwolf','Инеевый дозор',45,10,'#ade5ff',['#c5dde0','#dbe9e2','#a8c7d6'],'#495b76','#8db5d9','#263c56','#bcd4df'),
  drone:S('drone','Сигнальная станция',40,16,'#ffb99a',['#b97564','#c1846d','#d09a83'],'#4f3c46','#f0c2a6','#563b52','#ab6d65'),
  orebeetle:S('orebeetle','Нефритовая штольня',44,4,'#abffd4',['#45756b','#527e72','#729487'],'#293d44','#adb887','#244752','#3c665e'),
  lord:S('lord','Солнечный венец',81,12,'#fff2a1',['#e8d1a3','#f1deb6','#d6bc91'],'#635470','#be9e67','#764966','#c8ab8e'),
  guardian:S('guardian','Лунный реликварий',77,8,'#d1c1ff',['#8e91ba','#a5adcf','#babdd4'],'#353d62','#d1cce6','#484069','#939abf')
});
const byType={red:'plasmabeast',blue:'energygolem',xp:'cyberwolf',gold:'scarab'};
export function livingCampStyle(z={}){
  const kind=(z.kind||'').toLowerCase(),species=(z.species||'').toLowerCase().replace(/[^a-z]/g,''),n=(z.name||'').toLowerCase();
  const id=kind==='lord'||kind==='guardian'?kind:STYLES[species]?species:
    /дрон|drone/.test(n)?'drone':/рудн|orebeetle|ore beetle/.test(n)?'orebeetle':
    /плазм|plasma/.test(n)?'plasmabeast':/волк|wolf/.test(n)?'cyberwolf':
    /голем|golem/.test(n)?'energygolem':/скараб|scarab/.test(n)?'scarab':byType[z.type];
  return STYLES[id]??STYLES.orebeetle;
}
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const pin=z=>finite(z.home)?z.home:z;
export function livingCampEntrance(world,z){
  const p=pin(z),size=world?.size||3000;
  let tx=size/2, tz=size/2, best=Infinity;
  for(const path of [...(world?.paths||[]),...(world?.cross||[])]){
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j], dx=b.x-a.x,dz=b.y-a.y;
      const k=clamp(((p.x-a.x)*dx+(p.y-a.y)*dz)/(dx*dx+dz*dz||1),0,1);
      const x=a.x+k*dx,y=a.y+k*dz,d=(p.x-x)**2+(p.y-y)**2;
      if(d<best&&d>1){best=d;tx=x;tz=y;}
    }
  }
  return Math.atan2(tz-p.y,tx-p.x);
}
const mappedRivers=new WeakMap();
function worldRiver(w){
  if(!w)return null;
  if(w.river?.bank)return w.river;
  if(w.index!==0||typeof globalThis.riverLayout!=='function'||!w.paths)return null;
  let r=mappedRivers.get(w);
  if(!r){r=globalThis.riverLayout(w);mappedRivers.set(w,r);}
  return r;
}
// Keep floors out of moving water: clamp each footprint ray toward the dry bank.
// Safety clamp for footprints placed near the bank, including relocated sites.
function clipToBank(center,x,z,river){
  if(!river?.bank)return [x,z];
  const base=river.bank(center.x,center.y);
  if(!Number.isFinite(base)||Math.abs(base)<35||Math.abs(base)>240)return [x,z];
  const sign=Math.sign(base),limit=Math.min(47,Math.abs(base)-.20);
  if(sign*river.bank(x,z)>=limit)return [x,z];
  let lo=0,hi=1,dx=x-center.x,dz=z-center.y;
  for(let j=0;j<10;j++){
    const k=(lo+hi)/2;
    if(sign*river.bank(center.x+dx*k,center.y+dz*k)>=limit)lo=k;else hi=k;
  }
  return [center.x+dx*lo,center.y+dz*lo];
}
export function livingCampPerimeter(w,z){
  const c=pin(z),style=livingCampStyle(z),river=worldRiver(w),rr=style.radius*style.outline.radiusFactor;
  const phase=livingCampEntrance(w,z)+style.outline.rotationOffset;
  return Array.from({length:style.facets},(_,i)=>{
    const a=phase+i*TAU/style.facets;
    const [x,y]=clipToBank(c,c.x+Math.cos(a)*rr,c.y+Math.sin(a)*rr,river);
    return {x,y};
  });
}
const pigment=(col,t=1)=>{
  const p=parseInt(col.slice(1),16);
  return [clamp((p>>16)*t/255,0,1),clamp((p>>8&255)*t/255,0,1),clamp((p&255)*t/255,0,1),1];
};
function buffer(){return {positions:[],normals:[],colors:[],indices:[]}}
function normal(a,b,c){
  const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1;
  return n.map(x=>x/l);
}
function face(out,points,hex,shade=1,up=true){
  const c=pigment(hex,shade), start=out.positions.length/3,n=up?[0,1,0]:normal(points[0],points[1],points[2]);
  for(const p of points){out.positions.push(...p);out.normals.push(...n);out.colors.push(...c);}
  for(let j=1;j+1<points.length;j++)out.indices.push(start,start+j+1,start+j);
}
const arcFar=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
export function buildLivingCampGeometry(z,{height=()=>0,entryAngle=0,river=null}={}){
  const style=livingCampStyle(z), {x,y}=pin(z), r=style.radius, floor=buffer(),details=buffer(),n=style.facets;
  const a0=Number.isFinite(entryAngle)?entryAngle:0, phase=a0+style.outline.rotationOffset;
  const H=(xx,zz)=>{
    const f=height(xx,zz);
    return Number.isFinite(f)?f:0;
  };
  function place(xx,zz,h){const p=clipToBank({x,y},xx,zz,river);return [p[0],H(...p)+h,p[1]];}
  function local(a,radius,h){return place(x+Math.cos(a)*radius,y+Math.sin(a)*radius,h);}
  function ring(out,ri,ro,h,col,n0=n,shift=phase){
    for(let k=0;k<n0;k++){
      const a=shift+k*TAU/n0,b=a+TAU/n0;
      face(out,[local(a,ri,h),local(a,ro,h),local(b,ro,h),local(b,ri,h)],col, .95+.05*Math.sin((k+.5)*1.36));
    }
  }
  function radialLine(a,len,start,width,h,col){
    const u=(rr,lat)=>{
      const xx=x+Math.cos(a)*rr-Math.sin(a)*lat,zz=y+Math.sin(a)*rr+Math.cos(a)*lat;
      return place(xx,zz,h);
    };
    face(details,[u(start,-width),u(start+len,-width),u(start+len,width),u(start,width)],col);
  }
  function notch(a,rr,depth,w,h,col){
    face(details,[local(a-w,rr,h),local(a,rr+depth,h),local(a+w,rr,h),local(a,rr-depth,h)],col);
  }
  function trimBlock(a,at,w,d,h,c1,c2=style.edge){
    const u=(dx,dz,hh)=>{
      const rr=at+dx,xx=x+Math.cos(a)*rr-Math.sin(a)*dz,zz=y+Math.sin(a)*rr+Math.cos(a)*dz;
      return place(xx,zz,hh);
    };
    const A=[u(-d,-w,.14),u(d,-w,.14),u(d,w,.14),u(-d,w,.14)],B=[u(-d,-w,h),u(d,-w,h*.83),u(d,w,h*.83),u(-d,w,h)];
    face(details,B,c1);
    for(let k=0;k<4;k++){const j=(k+1)%4;face(details,[A[k],A[j],B[j],B[k]],c2,.76+k*.066,false);}
  }
  // An even bare floor. Every zone sits at <1 world unit under the actual actor.
  // Separate outer steps are never collision geometry and remain below the boots.
  const verts=Array.from({length:n},(_,i)=>phase+i*TAU/n),
    edge=r*.965, mid=r*.723, inner=r*.515;
  for(let j=0;j<n;j++){
    const a=verts[j],b=a+TAU/n,col=style.floor[j%style.floor.length];
    face(floor,[local(a,0,.41),local(a,inner,.45),local(b,inner,.45)],style.interior,.98+Math.sin(j*2.3)*.026);
    face(floor,[local(a,inner,.45),local(a,mid,.47),local(b,mid,.47),local(b,inner,.45)],col);
    face(floor,[local(a,mid,.47),local(a,edge,.43),local(b,edge,.43),local(b,mid,.47)],col,.91);
    face(floor,[local(a,edge,.43),local(a,edge,-.10),local(b,edge,-.10),local(b,edge,.43)],style.edge,.80+(j%3)*.08,false);
  }
  ring(floor,r*.891,r*.955,.51,style.edge);
  ring(floor,r*.852,r*.878,.54,style.trim);
  ring(details,r*.708,r*.726,.54,style.ink);
  // Open entry facing the closest mapped lane. Variants are architecture, not reward-color reskins.
  function isFlank(a){return arcFar(a,a0)>Math.PI*.25}
  if(style.id==='scarab'){
    for(let j=0;j<8;j++){
      const a=phase+(j+.5)*TAU/8;
      notch(a,r*.65,r*.10,.10,.58,style.trim);
      radialLine(a,r*.13,r*.25,.46,.57,style.trim);
      if(isFlank(a))trimBlock(a,r*.81,3.8,2.8,2.75,'#8095a0');
    }
    ring(details,r*.30,r*.32,.55,'#b89b69',24,0);
  }else if(style.id==='plasmabeast'){
    ring(details,r*.49,r*.511,.555,'#7294af',24,a0);
    for(let j=0;j<6;j++){
      const a=phase+(j+.5)*TAU/6;notch(a,r*.63,r*.083,.18,.59,'#7e9eaa');
      if(!isFlank(a))continue;
      for(let k of [-1,0,1])trimBlock(a+k*.068,r*.82,1.05,2.82,3.27+(k===0?.48:0),'#bfdbdd','#587d98');
    }
  }else if(style.id==='energygolem'){
    for(let j=0;j<6;j++){
      const a=phase+(j+.5)*TAU/6;
      notch(a,r*.63,r*.09,.10,.57,'#f0c9c3');notch(a,r*.45,r*.064,.19,.57,style.ink);
      if(isFlank(a))for(const k of [-1,1])trimBlock(a+.15*k,r*.74,2.25,2.12,3.15,'#bfa5bd','#6d586c');
    }
    ring(details,r*.19,r*.213,.56,style.trim,6,phase);
  }else if(style.id==='cyberwolf'){
    for(let j=0;j<5;j++){
      const a=phase+(j+.5)*TAU/5;
      for(const k of [-1,0,1])radialLine(a+k*.096,r*(.101+(k===0?.03:0)),r*.60,.52,.57,'#5889a6');
      if(isFlank(a))trimBlock(a,r*.846,3.4,2.1,2.7,'#d7ebee','#7085a3');
    }
    ring(details,r*.49,r*.511,.55,'#6f8aae',20,phase);
  }else if(style.id==='drone'){
    ring(details,r*.43,r*.464,.55,'#f0c7a5',16,a0);
    for(let j=0;j<3;j++){
      const a=phase+(j+.5)*TAU/3;
      for(const k of [-1,0,1])radialLine(a+k*.096,r*.14,r*.59,.48,.57,'#ffe0b5');
      if(isFlank(a))trimBlock(a,r*.794,3.5,2,3.12,'#db9a79','#684b57');
    }
    radialLine(a0,r*.23,r*.22,.71,.56,'#f0c7a5');
    for(const a of [a0-.40,a0+.40])radialLine(a,r*.133,r*.52,.64,.56,'#c29184');
  }else if(style.id==='orebeetle'){
    // Square quarry deck, with green ceramic bands and non-solid copper rail inlays.
    for(let j=0;j<4;j++){
      const a=phase+j*Math.PI/2;
      notch(a,r*.63,r*.13,.11,.57,style.trim);
      if(isFlank(a))for(const k of [-1,1])trimBlock(a+k*.134,r*.71,2.12,2.04,3.23,'#91aa90','#38584d');
      radialLine(a,r*.145,r*.41,.49,.57,'#283d42');
    }
    ring(details,r*.29,r*.31,.55,'#a7ae7a',4,phase);
  }else if(style.id==='lord'){
    for(let j=0;j<12;j++){
      const a=phase+(j+.5)*TAU/12;
      notch(a,r*.64,r*(j%2?.077:.135),.081,.60,j%2?'#d8b780':'#775268');
      radialLine(a,r*.10,r*.37,1.1,.57,j%2?'#c5a67a':'#7a6178');
      if(j%2===0&&isFlank(a))trimBlock(a,r*.845,5.7,3.6,3.8,'#ebd5a7','#7d6177');
    }
    ring(details,r*.331,r*.348,.57,'#ae8977',24,a0);
  }else{
    for(let j=0;j<8;j++){
      const a=phase+(j+.5)*TAU/8;
      notch(a,r*.64,r*.102,.128,.59,j%2?'#c6beec':'#586397');
      notch(a,r*.40,r*.051,.11,.57,'#625b93');
      if(isFlank(a))for(const k of [-1,1])trimBlock(a+k*.06,r*.827,2.85,3.4,3.45,'#b5bde0','#525c7d');
    }
    ring(details,r*.272,r*.296,.55,'#6e6997',8,phase);
  }
  // Thin tail marks visibly line up with the available walk-in approach.
  for(let j=0;j<3;j++)radialLine(a0+(j-1)*.078,r*.073,r*.735,.50,.56,style.trim);
  return {style,center:{x,y},entryAngle:a0,floor,details};
}

export function createLivingCampArchitecture(B,scene,{height=()=>0,sanctuary=()=>false,scarab=()=>false,foundry=()=>false,reactor=()=>false,reactorNormals=()=>false,quarryPalette=()=>false,quarry=()=>false,sanctuaryTrim=()=>null,reactorEmission=()=>null}={}){
  const sites=[];
  const labNaturalQA=()=>typeof location!=='undefined'&&new URLSearchParams(location.search).get('plasmaNaturalGrowthQA')==='1';
  let material=null,quarryMaterial=null,shrineMaterial=null,reactorMaterial=null,worldId,worldRef,disposed=false,visible=0;
  function ensureMaterial(){
    if(material)return material;
    material=new B.StandardMaterial('living-camps • single palette',scene);
    material.diffuseColor=new B.Color3(.98,.98,.98);
    material.ambientColor=new B.Color3(.18,.18,.18);
    material.specularColor=new B.Color3(.02,.027,.03);
    material.emissiveColor=new B.Color3(.028,.030,.034);
    material.backFaceCulling=false;material.maxSimultaneousLights=2;
    return material;
  }
  function kitMaterial(texture){
    if(!quarryMaterial){quarryMaterial=ensureMaterial().clone('quarry • shared stone atlas');quarryMaterial.diffuseColor=new B.Color3(.97,.97,.97);quarryMaterial.specularColor=new B.Color3(.013,.016,.018);}
    quarryMaterial.diffuseTexture=texture;
    return quarryMaterial;
  }
  function shrineKitMaterial(texture,emission=null){
    if(!shrineMaterial){shrineMaterial=ensureMaterial().clone('Sunken Sun • shared fortress trim');shrineMaterial.specularColor=new B.Color3(.012,.014,.016);}
    shrineMaterial.diffuseTexture=texture;shrineMaterial.emissiveTexture=emission;return shrineMaterial;
  }
  function naturalReactorMaterial(texture){
    if(!reactorMaterial){reactorMaterial=ensureMaterial().clone('Living Night / natural plasma ore');reactorMaterial.emissiveColor=B.Color3.Black();}
    reactorMaterial.emissiveTexture=texture;return reactorMaterial;
  }
  function naturalRows(){return sites.filter(s=>s.naturalGrowth);}
  function switchNatural(row,lane){
    if(!row?.naturalGrowth||!['A','B'].includes(lane))return false;
    const n=row.naturalGrowth,m=row.details,d=lane==='B'?n.candidate:n.original;
    if(lane!==n.lane){
      if(lane==='A'&&m.isVerticesDataPresent(B.VertexBuffer.UVKind))m.removeVerticesData(B.VertexBuffer.UVKind);
      Object.assign(new B.VertexData(),d).applyToMesh(m);m.material=lane==='B'?reactorMaterial:ensureMaterial();m.refreshBoundingInfo(true);n.lane=lane;
    }
    return true;
  }
  function inspectNatural(){
    return naturalRows().map(row=>{
      const n=row.naturalGrowth,m=row.details,d=n.lane==='B'?n.candidate:n.original,keys={positions:B.VertexBuffer.PositionKind,normals:B.VertexBuffer.NormalKind,colors:B.VertexBuffer.ColorKind,uvs:B.VertexBuffer.UVKind};
      const exact=Object.entries(keys).every(([k,v])=>{const observed=m.getVerticesData(v),want=d[k];return want?!!observed&&observed.length===want.length&&Array.from(observed).every((x,i)=>Math.fround(x)===Math.fround(want[i])):!observed;})&&m.getIndices().length===d.indices.length&&Array.from(m.getIndices()).every((x,i)=>x===d.indices[i]);
      return {center:[row.x,row.y],anchor:[row.crystal.x,row.crystal.y],lane:n.lane,report:n.report,mesh:m.name,id:m.uniqueId,vertices:m.getTotalVertices(),indices:m.getTotalIndices(),originalVertices:n.original.positions.length/3,originalIndices:n.original.indices.length,enabled:m.isEnabled(),visibility:m.visibility,material:m.material.name,lit:!m.material.disableLighting,emission:m.material.emissiveTexture?.name??null,level:m.material.emissiveTexture?.level??0,floorId:row.floor.uniqueId,floorIndices:row.floor.getTotalIndices(),pickable:m.isPickable,collisions:m.checkCollisions,exact,world:Array.from(m.getWorldMatrix().m),warmup:n.warmup.slice()};
    });
  }
  function mesh(name,g,customMaterial=null){
    const m=new B.Mesh(name,scene),d=new B.VertexData();
    Object.assign(d,g);d.applyToMesh(m);
    m.material=customMaterial||ensureMaterial();m.isPickable=false;m.receiveShadows=true;
    m.freezeWorldMatrix();return m;
  }
  function clear(){
    for(const site of sites){site.floor.dispose();site.details.dispose();}
    sites.length=0;visible=0;worldId=worldRef=undefined;
    // The rock atlas belongs to the world; never retain it across world rebuilds.
    if(quarryMaterial)quarryMaterial.diffuseTexture=null;
    if(shrineMaterial){shrineMaterial.diffuseTexture=null;shrineMaterial.emissiveTexture=null;}
  }
  return {
    sync(w,actors){
      if(disposed||!w)return 0;
      if(worldId!==undefined?w.id===worldId:w===worldRef)return sites.length;
      clear();worldId=w.id;worldRef=w;
      const scarabMarks=scarabRuinAnchors(w);
      const ruins=scarab(w)?scarabMarks:new Map();
      const foundries=foundry(w)?foundryAnchors(w,new Set(scarabMarks.values())):new Map();
      const reactors=reactor(w)?reactorAnchors(w,new Set([...scarabMarks.values(),...foundryAnchors(w,new Set(scarabMarks.values())).values()])):new Map();
      const quarryActive=quarry(w);
      const quarryRocks=quarryActive?energyQuarryAnchors(w,new Set([...ruins.values(),...foundries.values(),...reactors.values()]),livingCampEntrance):new Map();
      const list=actors??[...(w.camps??[]),...(w.bosses??[])];
      for(const z of list){
        if(!finite(pin(z)))continue;
        const params={height,entryAngle:livingCampEntrance(w,z),river:worldRiver(w)};
        const style=livingCampStyle(z);
        const lab=typeof location!=='undefined'?new URLSearchParams(location.search):null;
        const shrineMode=lab?.get('shrineArt'),borrowed=style.id==='lord'&&['A','B','C'].includes(shrineMode)?sanctuaryTrim(w):null;
        const shrine=style.id==='lord'&&sanctuary(w)?buildLordSanctuary(pin(z),{...params,artMode:borrowed?.trim?.isReady()?shrineMode:'off'}):null;
        const anchor=ruins.get(z);
        const precinct=lab?.get('nature2')==='1'&&lab.get('worldArt')==='B'&&lab.get('precinctArt')==='C';
        const scarabArt=anchor?buildScarabRuins(z,{...params,anchor,outwardNormals:precinct}):null;
        if(scarabArt&&w.index===0&&lab?.get('nature2')==='1'&&lab.get('worldArt')==='B'&&['B','C'].includes(lab.get('precinctArt')))scarabArt.details=tintScarabGeometry(scarabArt.details,anchor,height,'B');
        const machine=foundries.get(z);
        const foundryArt=machine?buildFoundry(z,{...params,anchor:machine}):null;
        const crystal=reactors.get(z);
        const emitTexture=w.index===0&&lab?.get('plasmaNaturalGrowth')==='1'?reactorEmission():null;
        const reactorOptions={...params,anchor:crystal,outwardNormals:reactorNormals(w),stoneBase:w.index===0&&lab?.get('plasmaStoneBase')==='1',stoneGround:w.index===0&&lab?.get('plasmaStoneGround')==='1',crystalSilhouette:w.index===0&&lab?.get('plasmaCrystalSilhouette')==='1',crystalPigment:w.index===0&&lab?.get('plasmaCrystalSilhouette')==='1'&&lab?.get('plasmaCrystalPigment')==='1'?applyCrystalPigment:null};
        const reactorArt=style.id==='plasmabeast'&&reactor(w)?buildReactor(z,{...reactorOptions,naturalGrowth:!!emitTexture}):null;
        const quarryRock=quarryRocks.get(z),v=pin(z);
        const quarryArt=quarryActive&&energyQuarryCamp(z)?buildEnergyQuarry(z,{...params,anchor:quarryRock,naturalPalette:quarryPalette(w),clip:(x,y)=>clipToBank(v,x,y,params.river)}):null;
        const special=shrine||scarabArt||foundryArt||reactorArt||quarryArt;
        const g=special?{...special,center:pin(z),style}:buildLivingCampGeometry(z,params);
        const mode=lab?.get('quarryKit'),kit=quarryArt&&['A','B','C'].includes(mode)?getQuarryKit(w):null;
        let floorMat=shrine?.floor.uvs&&borrowed?.trim?.isReady()?shrineKitMaterial(borrowed.trim,shrineMode==='C'&&borrowed.emission?.isReady()?borrowed.emission:null):null,trimMat=floorMat,kitInfo=null,quarryNaturalRecord=null;
        if(kit){
          floorMat=kitMaterial(kit.atlas);
          if(mode==='A')g.floor=textureLegacyQuarryFloor(g.floor,z,params.entryAngle);
          else{
            g.floor=buildQuarryFloor(z,{...params,profile:'B',clip:(x,y)=>clipToBank(v,x,y,params.river)});
            if(mode==='C')g.floor=coherentQuarryFloor(g.floor);
            if(quarryRock){
              let result;
              if(mode==='C'&&kit.art.lamp&&kit.art.ore){
                const bare=buildEnergyQuarry(z,{...params,anchor:null,naturalPalette:true,clip:(x,y)=>clipToBank(v,x,y,params.river)});
                const oreOn=lab?.get('quarryNaturalOre')==='1',oreQA=lab?.get('quarryNaturalOreQA')==='1';
                result=buildQuarryLandmark(g.details,bare.details,z,quarryRock,height,kit,{naturalOre:oreOn||oreQA});
                if(oreQA&&result.naturalOre?.active){const original=buildQuarryLandmark(g.details,bare.details,z,quarryRock,height,kit);quarryNaturalRecord={original,candidate:result,lane:oreOn?'B':'A'};if(!oreOn)result=original;}
              }else result=addQuarryAnchor(g.details,z,quarryRock,height,kit.art);
              g.details=result.geometry;trimMat=floorMat;kitInfo={plan:result.plan,rockTriangles:result.rockTriangles,landmarkPlan:result.landmarkPlan||null,propTriangles:result.propTriangles||0,retainedTriangles:result.retainedTriangles||null,...(result.naturalOre?{naturalOre:result.naturalOre}:{})};
            }
          }
          kitInfo={...kitInfo,profile:mode,atlas:kit.atlas.name,anchor:quarryRock?{x:quarryRock.x,y:quarryRock.y,r:quarryRock.r}:null,site:{x:v.x,y:v.y},floorTriangles:g.floor.indices.length/3,trimTriangles:g.details.indices.length/3};
        }
        let naturalGrowth=null;
        if(reactorArt?.naturalGrowth?.active&&emitTexture){
          const original=buildReactor(z,reactorOptions).details;
          naturalGrowth={report:reactorArt.naturalGrowth,original,candidate:g.details,lane:'B',warmup:[]};
          trimMat=naturalReactorMaterial(emitTexture);
        }
        const id=g.style.id+' '+sites.length;
        sites.push({...g.center,radius:quarryRock?distTo(g.center,quarryRock)+quarryRock.r:crystal?distTo(g.center,crystal)+crystal.r:machine?distTo(g.center,machine)+machine.r:scarabArt?255:shrine?165:g.style.radius,shrine:shrine?.anchor,ruin:anchor,machine,crystal,reactor:Boolean(reactorArt),quarry:Boolean(quarryArt),quarryRock,opacity:1,visible:true,detailed:true,triangles:(g.floor.indices.length+g.details.indices.length)/3,
          kitInfo,naturalGrowth,quarryNatural:quarryNaturalRecord,floor:mesh('camp floor '+id,g.floor,floorMat),details:mesh('camp trim '+id,g.details,trimMat)});
      }
      if(typeof window!=='undefined'&&labNaturalQA()){
        window.plasmaNaturalGrowthInspect=inspectNatural;
        window.setPlasmaNaturalGrowthQA=lane=>naturalRows().length===2&&naturalRows().every(row=>switchNatural(row,lane));
      }
      if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('quarryNaturalOreQA')==='1'){
        const rows=()=>sites.filter(x=>x.quarryNatural);
        const exact=(m,d)=>Object.entries({positions:B.VertexBuffer.PositionKind,normals:B.VertexBuffer.NormalKind,colors:B.VertexBuffer.ColorKind,uvs:B.VertexBuffer.UVKind}).every(([k,v])=>{const a=m.getVerticesData(v),b=d[k];return a?.length===b.length&&Array.from(a).every((x,i)=>Math.fround(x)===Math.fround(b[i]))})&&m.getIndices().length===d.indices.length&&Array.from(m.getIndices()).every((x,i)=>x===d.indices[i]);
        window.quarryNaturalOreInspect=()=>rows().map(row=>{const q=row.quarryNatural,r=q.lane==='B'?q.candidate:q.original,m=row.details;return {lane:q.lane,center:[row.x,row.y],anchor:[row.quarryRock.x,row.quarryRock.y,row.quarryRock.r],plan:r.landmarkPlan,report:q.candidate.naturalOre.report,mesh:m.name,id:m.uniqueId,floorId:row.floor.uniqueId,floorIndices:row.floor.getTotalIndices(),materialId:m.material.uniqueId,material:m.material.name,lit:!m.material.disableLighting,indices:m.getTotalIndices(),vertices:m.getTotalVertices(),baselineIndices:q.original.geometry.indices.length,candidateIndices:q.candidate.geometry.indices.length,retainedTriangles:r.retainedTriangles,rockTriangles:r.rockTriangles,propTriangles:r.propTriangles,exact:exact(m,r.geometry),pickable:m.isPickable,collision:m.checkCollisions,enabled:m.isEnabled()};});
        window.setQuarryNaturalOreQA=lane=>['A','B'].includes(lane)&&rows().length===2&&rows().every(row=>{const q=row.quarryNatural,m=row.details;if(q.lane!==lane){const r=lane==='B'?q.candidate:q.original;Object.assign(new B.VertexData(),r.geometry).applyToMesh(m);m.refreshBoundingInfo(true);q.lane=lane;row.triangles=(row.floor.getTotalIndices()+m.getTotalIndices())/3}return true});
      }
      visible=sites.length;if(typeof window!=='undefined'&&new URLSearchParams(location.search).get('quarryKit'))window.quarryKitInspect=()=>sites.filter(x=>x.kitInfo).map(x=>({...x.kitInfo,material:x.floor.material.name,trimMaterial:x.details.material.name,texture:x.floor.material.diffuseTexture?.name,pickable:x.floor.isPickable||x.details.isPickable,collision:x.floor.checkCollisions||x.details.checkCollisions}));return sites.length;
    },
    update(target,radius,view,dt=1/60){
      if(!target||!Number.isFinite(radius)||radius<=0)return;
      visible=0;
      for(const p of sites){
        const d=(p.x-target.x)**2+(p.y-(target.z??target.y))**2;
        const show=d<=(radius+p.radius)**2;
        const detail=show&&(d<=Math.max(250,radius*.73+p.radius)**2);
        if(show!==p.visible){p.floor.setEnabled(show);p.visible=show;}
        if(detail!==p.detailed){p.details.setEnabled(detail);p.detailed=detail;}
        if(detail&&(p.shrine||p.ruin||p.machine||p.crystal||p.quarryRock)&&view){
          const boss=p.shrine?view.bosses?.find(z=>z.kind==='lord'):null, focus=boss?.hp>0?boss:p;
          const target=Math.min(lordShrineOpacity(p.shrine,focus,view),lordShrineOpacity(p.shrine||p.ruin||p.machine||p.crystal||p.quarryRock,view.player,view));
          p.opacity+=(target-p.opacity)*(1-Math.exp(-14*dt));
          if(Math.abs(target-p.opacity)<.009)p.opacity=target;
          p.details.visibility=p.opacity;
        }
        if(show)visible++;
      }
    },
    stats(){return {sites:sites.length,visible,sanctuaries:sites.filter(s=>s.shrine).length,batches:sites.length*2,materials:Number(Boolean(material)),scarabRuins:sites.filter(s=>s.ruin).length,plasmaReactors:sites.filter(s=>s.reactor).length,plasmaCrystals:sites.filter(s=>s.crystal).length,cyberwolfFoundries:sites.filter(s=>s.machine).length,energyQuarries:sites.filter(s=>s.quarry).length,energyQuarryRocks:sites.filter(s=>s.quarryRock).length,triangles:sites.reduce((t,s)=>t+s.triangles,0)};},
    async preflightNaturalGrowth(){
      const rows=naturalRows();if(!rows.length)return;
      const cam=scene.activeCamera,old=cam.mode,engine=scene.getEngine(),oldPass=engine.currentRenderPassId;
      try{for(const mode of [B.Camera.ORTHOGRAPHIC_CAMERA,B.Camera.PERSPECTIVE_CAMERA]){
        cam.mode=mode;cam.getProjectionMatrix(true);engine.currentRenderPassId=cam.renderPassId;
        for(const row of rows)for(const lane of labNaturalQA()?['A','B']:['B']){
          switchNatural(row,lane);const m=row.details;await m.material.forceCompilationAsync(m,{useInstances:false});row.naturalGrowth.warmup.push({mode,lane});
        }
      }}finally{for(const row of rows)switchNatural(row,'B');engine.currentRenderPassId=oldPass;cam.mode=old;cam.getProjectionMatrix(true);}
    },
    clear,
    dispose(){if(disposed)return;disposed=true;clear();quarryMaterial?.dispose();quarryMaterial=null;shrineMaterial?.dispose();shrineMaterial=null;reactorMaterial?.dispose();reactorMaterial=null;material?.dispose();material=null;}
  };
}
