// Class-aware adaptation of PR229 premium-materials.mjs wood grain / leaf grain.
// Existing Sakura hybrid pack: do NOT alter topology, UV, normal, wind or LOD.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function sourceFingerprint(item){
 let h=2166136261>>>0;
 for(const a of [item.positions,item.normals,item.colors,item.uvs,...item.levels]){
  const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);
  for(const v of bytes)h=Math.imul(h^v,16777619)>>>0;
 }
 return h.toString(16).padStart(8,'0');
}
const exact='3c20500f';
export function pineMaterial(item,{enabled=false}={}){
 if(!enabled)return {ok:true,applied:false,item};
 if(item.positions.length!==3763*3||item.colors.length!==3763*3||item.uvs.length!==3763*2||item.levels.map(a=>a.length/3).join(',')!=='990,724,448,302'||sourceFingerprint(item)!==exact)return {ok:false,applied:false,item,reason:'pine source drift'};
 const colors=item.colors.slice(),p=item.positions,u=item.uvs;
 let bark=0,needle=0,moss=0;
 for(let i=0;i<3763;i++){
  const j=i*3,x=p[j],y=p[j+1],z=p[j+2],tileX=Math.floor(u[2*i]*4),tileY=Math.floor(u[2*i+1]*4);
  if(tileX!==2||tileY<0||tileY>3)return {ok:false,applied:false,item,reason:'pine atlas drift'};
  if(tileY<2){
   bark++;
   // Longitudinal grain, from the PR229 wood recipe; orient to the tree,
   // not per-corner atlas seams. The existing bark atlas remains intact.
   const a=Math.atan2(z,x),b=y*.75;
   const grain=.8*Math.sin(a*15+Math.cos(b*2)*2+Math.sin(a*4+b))+.21*Math.sin(a*13+b*19)*Math.cos(a*11-b*7);
   const ribs=1+.12*grain;
   const m=clamp(1-y/.48,0,1)*(.40+.25*Math.sin(a*3+b));
   if(m>.05)moss++;
   const base=[.125,.22,.09]; // compressed moss pigment, not emission
   for(let k=0;k<3;k++) colors[j+k]=clamp(item.colors[j+k]*ribs*(1-m)+base[k]*m,0,1);
  }else{
   needle++;
   // Existing needles use the atlas alpha. Keep their opacity unchanged.
   // Distinguish exposed tips from shaded interior with cool deep-green
   // pigment / warm late-summer tips; no global brightness or extra light.
   const a=Math.atan2(z,x),b=y*.85,r=Math.hypot(x,z);
   const n=.22*Math.sin(a*13+b*19)*Math.cos(a*11-b*7)+.34*Math.sin(a*8+Math.cos(b));
   const outside=clamp((r-.45)/1.5,0,1),shade=(1-outside)*.19;
   const edge=.12*outside*(.5+.5*Math.cos(a*2+b));
   const scale=[1-shade+edge+n*.055,1-shade*.58+n*.055,1-shade*.38-edge*.55+n*.055];
   for(let k=0;k<3;k++) colors[j+k]=clamp(item.colors[j+k]*scale[k],0,1);
  }
 }
 return {ok:true,applied:true,item:{...item,colors},report:{bark,needle,moss,triangles:item.levels.map(a=>a.length/3),vertices:3763,addedDraws:0,addedTextures:0,addedGeometry:0,source:exact}};
}
