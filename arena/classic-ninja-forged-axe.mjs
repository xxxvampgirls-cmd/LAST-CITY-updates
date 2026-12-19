// LAST CITY Classic, original fictional 3D prop. Local +Y is the haft;
// coordinates match the existing two-palm stance, regardless of model scale.
export const NINJA_AXE_EDGE=Object.freeze({
 tip:Object.freeze([0,.370,.233]),
 heel:Object.freeze([0,.207,.155])
});
const S=Math.PI*2;
const metal=(rgb)=>rgb;
const color={
 ink:metal([.12,.15,.22]), wood:[.23,.12,.17],woodHi:[.31,.17,.21],
 braid:[.13,.19,.29],braidHi:[.26,.33,.45],gold:[.77,.52,.28],goldHi:[.98,.75,.38],
 forge:[.16,.23,.38],forgeHi:[.31,.45,.58],bevel:[.74,.86,.91],edge:[.95,.99,1],
 teal:[.20,.62,.78],aqua:[.47,.84,.92],shadow:[.16,.23,.36],violet:[.35,.31,.56]
};
export function forgeNinjaAxeGeometry(){
 const p=[],c=[],i=[],vmap=new Map();
 function v(x,y,z,col,key='',id=''){
  // Split material / bevel smoothing islands; reuse vertices within each.
  const k=[x,y,z,...col,key,id].map(t=>typeof t==='number'?Math.round(t*1e6):t).join('/');
  if(vmap.has(k))return vmap.get(k);
  const out=p.length/3;p.push(x,y,z);c.push(...col,1);vmap.set(k,out);return out;
 }
 const tri=(a,b,d)=>{if(a!==b&&b!==d&&a!==d)i.push(a,b,d)};
 const q=(a,b,d,e,flip=false)=>flip?(tri(e,d,b),tri(e,b,a)):(tri(a,b,d),tri(a,d,e));
 function cylinder(rings,n,body,group){
  const r=rings.map(([y,rr],j)=>Array.from({length:n},(_,k)=>{
   const t=S*k/n,col=typeof body==='function'?body(j,k):body;
   return v(rr*Math.cos(t),y,rr*Math.sin(t),col,group);
  }));
  for(let j=0;j<r.length-1;j++)for(let k=0;k<n;k++)q(r[j][k],r[j+1][k],r[j+1][(k+1)%n],r[j][(k+1)%n]);
  for(const j of [0,r.length-1]){
   const a=v(0,rings[j][0],0,color.ink,group+'cap');
   for(let k=0;k<n;k++){
    const m=(k+1)%n;
    if(j===0)tri(a,r[j][k],r[j][m]);else tri(a,r[j][m],r[j][k]);
   }
  }
 }
 // Dark lacquer shaft, carved counterweight, and two wraps. Grip zone centers
 // stay at existing ±.076H; no visual geometry alters the IK contract.
 cylinder([[-.270,.010],[-.250,.017],[-.211,.016],[.225,.016],[.304,.018],[.395,.017],[.415,.012]],12,(_,k)=>k%3===0?color.woodHi:color.wood,'lacquer');
 cylinder([[-.281,.006],[-.269,.018],[-.247,.018],[-.239,.014]],12,color.forge,'end cap');
 for(const y of [-.227,-.150,.147,.393]){
  cylinder([[y-.008,.018],[y-.006,.022],[y+.006,.022],[y+.008,.018]],8,color.gold,'collar-'+y);
 }
 // Actual crossed cord surfaces, no procedural texture or separate meshes.
 const r=.0182,len=.264,steps=24;
 for(const hand of [-1,1]){
  const strips=[];
  for(let j=0;j<=steps;j++){
   const f=j/steps,a=hand*f*5.0*S+(hand>0?.7:0),y=-.132+f*len;
   strips.push([v(r*Math.cos(a),y-.004,r*Math.sin(a),color.braid,'cord'+hand),
    v((r+.0011)*Math.cos(a),y+.002,(r+.0011)*Math.sin(a),color.braidHi,'cord'+hand),
    v(r*Math.cos(a),y+.006,r*Math.sin(a),color.braid,'cord'+hand)]);
  }
  for(let j=0;j<steps;j++)for(let k=0;k<2;k++)q(strips[j][k],strips[j+1][k],strips[j+1][k+1],strips[j][k+1],hand<0);
 }
 // Crescent steel from heel to tip. The shallow bevel reads as a thin bright
 // continuous edge at game scale; darker forged web and restrained inlay.
 const sections=[
  // [y, outer Z, inside Z]
  [.207,.155,.149],[.235,.182,.111],[.250,.199,.065],
  [.281,.218,.033],[.320,.231,.024],[.370,.233,.024],
  [.404,.226,.051],[.432,.216,.090],[.454,.197,.141],[.473,.170,.165]
 ];
 function bladeRow(s,level,side){
  const [y,z,inZ]=s,w=z-inZ;
  const ds=[.024,.030,.021,.006,0],zs=[inZ,inZ+w*.28,inZ+w*.76,inZ+w*.96,z];
  const col=[color.shadow,color.forge,color.forgeHi,color.bevel,color.edge][level];
  return v(ds[level]*side,y,zs[level],col,level===4?'edge':'main'+side);
 }
 const sideRows=[];
 for(const side of [-1,1]){
  const rows=sections.map(s=>[0,1,2,3,4].map(k=>bladeRow(s,k,side)));
  sideRows.push(rows);
  for(let j=0;j<rows.length-1;j++)for(let z=0;z<4;z++)
   q(rows[j][z],rows[j+1][z],rows[j+1][z+1],rows[j][z+1],side<0);
 }
 for(let j=0;j<sections.length-1;j++)q(sideRows[0][j][0],sideRows[0][j+1][0],sideRows[1][j+1][0],sideRows[1][j][0]);
 for(const j of [0,sections.length-1])for(let z=0;z<4;z++)q(sideRows[0][j][z],sideRows[1][j][z],sideRows[1][j][z+1],sideRows[0][j][z+1],j===0);

 function jewel(profile,col,border,maxX,thickness,name){
  const ring=profile.length;
  for(const side of [-1,1]){
   const mid=profile.reduce((a,xy)=>[a[0]+xy[0]/ring,a[1]+xy[1]/ring],[0,0]);
   const a=profile.map(([y,z])=>v(maxX*side,y,z,border,name+side));
   const b=profile.map(([y,z])=>v((maxX+thickness)*side,mid[0]+(y-mid[0])*.82,mid[1]+(z-mid[1])*.82,col,name+side));
   for(let j=0;j<ring;j++)q(a[j],a[(j+1)%ring],b[(j+1)%ring],b[j],side<0);
   const center=v((maxX+thickness)*side,mid[0],mid[1],col,name+side);
   for(let j=0;j<ring;j++){const k=(j+1)%ring;side>0?tri(center,b[j],b[k]):tri(center,b[k],b[j])}
  }
 }
 // Symmetric dark crescent support against the silk-wrapped haft, maker's
 // weathered brass, enamel stone with glancing highlights.
 jewel([[.237,-.026],[.255,-.059],[.308,-.089],[.354,-.083],[.407,-.042],[.400,.031],[.379,.081],[.318,.109],[.276,.064],[.261,.014]],color.ink,color.gold,.017,.017,'core');
 jewel([[.295,-.036],[.335,-.053],[.378,-.032],[.384,.026],[.343,.065],[.299,.043]],color.gold,color.goldHi,.036,.006,'ring');
 jewel([[.309,-.015],[.342,-.028],[.368,-.012],[.369,.021],[.342,.042],[.316,.028]],color.teal,color.violet,.043,.009,'seal');
 jewel([[.335,-.009],[.351,.000],[.357,.015],[.341,.023]],color.aqua,color.teal,.053,.001,'glint');
 for(const [y,z] of [[.264,-.012],[.301,.075],[.372,.061],[.378,-.036]]){
  const pts=Array.from({length:7},(_,j)=>[y+.009*Math.cos(j*S/7),z+.009*Math.sin(j*S/7)]);
  jewel(pts,color.goldHi,color.gold,.035,.003,'rivet'+y+z);
 }
 const normals=new Float32Array(p.length);
 for(let k=0;k<i.length;k+=3){
  const a=i[k]*3,b=i[k+1]*3,d=i[k+2]*3,u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],w=[p[d]-p[a],p[d+1]-p[a+1],p[d+2]-p[a+2]];
  const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  for(const j of [a,b,d])for(let k=0;k<3;k++)normals[j+k]+=n[k];
 }
 for(let j=0;j<normals.length;j+=3){
  const r=Math.hypot(normals[j],normals[j+1],normals[j+2]);
  if(r>1e-8)for(let k=0;k<3;k++)normals[j+k]/=r;
  else normals[j]=1;
 }
 return {positions:new Float32Array(p),colors:new Float32Array(c),indices:new Uint16Array(i),normals};
}
export function createNinjaForgedAxe(B,scene){
 const m=new B.Mesh('ninja-forged-crescent',scene),geometry=new B.VertexData();
 Object.assign(geometry,forgeNinjaAxeGeometry());geometry.applyToMesh(m,false);
 const finish=new B.PBRMaterial('Ninja crescent • forged steel and lacquer',scene);
 finish.albedoColor=B.Color3.White();finish.metallic=.30;finish.roughness=.44;
 finish.backFaceCulling=false;finish.environmentIntensity=.61;
 m.material=finish;m.useVertexColors=true;m.isPickable=false;
 m.onDisposeObservable.addOnce(()=>finish.dispose());
 return m;
}
