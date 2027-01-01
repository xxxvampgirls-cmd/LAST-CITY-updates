// Offline one coherent existing bridge/ruin terrain precinct, exact texture inputs.
// No strategic movement, new paths, geometry or objects. Existing steep hill
// carries its own stratified soil/stone; bank-to-grass transition uses same atlas.
const N=2048,S=3000,scale=N/S,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},D=(x,z,p)=>Math.hypot(x-p.x,z-p.y);
const A={x:578.7273629878212,z:747.1588283458128},B={x:525.8349609375,z:455.33203125};
const seg=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.y-a.y,t=clamp(((x-a.x)*dx+(z-a.y)*dz)/(dx*dx+dz*dz||1));return Math.hypot(x-a.x-t*dx,z-a.y-t*dz)};
const nearest=(x,z,ls)=>Math.min(...ls.flatMap(l=>l.slice(1).map((b,i)=>seg(x,z,l[i],b))));
const hash=(x,y)=>{let h=Math.imul(x,374761393)^Math.imul(y,668265263)^91314;h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j);return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
const reflect=x=>{x=((x%2)+2)%2;return x>1?2-x:x};
const tile=(rgb,id,x,z,period)=>{const u=Math.min(235,Math.floor(reflect((x+id*17)/period)*236))+10,v=Math.min(235,Math.floor(reflect((z-id*23)/period)*236))+10,k=((Math.floor(id/4)*256+v)*1024+(id%4)*256+u)*3;return [rgb[k],rgb[k+1],rgb[k+2]]};
export const SITES=[{id:'west',x0:405,z0:520,x1:725,z1:825},{id:'mirror',x0:S-725,z0:S-825,x1:S-405,z1:S-520}].map(q=>({...q,px:Math.floor(q.x0*scale),pz:Math.floor(q.z0*scale),w:Math.ceil(q.x1*scale)-Math.floor(q.x0*scale),h:Math.ceil(q.z1*scale)-Math.floor(q.z0*scale)}));
export function planPrecinct({world:w,valley:v,layout,groundRGBA,sourcePatches,stoneRGB}){
 if(w.index!==0||w.size!==S||v.n!==128||layout.length!==2193||(!groundRGBA||groundRGBA.length!==N*N*4)&&(!sourcePatches||SITES.some(s=>sourcePatches[s.id]?.length!==s.w*s.h*4))||stoneRGB.length!==1024*512*3)return {ok:false,reason:'source shape'};
 if(!w.rocks.some(q=>q.x===A.x&&q.y===A.z&&q.r===38&&q.zone==='ruins')||!w.rocks.some(q=>Math.abs(q.x-(S-A.x))<1e-8&&Math.abs(q.y-(S-A.z))<1e-8&&q.r===38)||v.bridges[0].x!==B.x||v.bridges[0].y!==B.z)return {ok:false,reason:'ruin/bridge source drift'};
 const vegetation=layout.filter(q=>/^(pine|sakura|maple|cedar|bamboo|grass|flower|bush|vermilion)/.test(q.asset)&&SITES.some(s=>q.x>s.x0-50&&q.x<s.x1+50&&q.y>s.z0-50&&q.y<s.z1+50));
 const reports=[],patches=[],objectives=[...w.bases,...w.towers,...w.camps,...w.bosses],bridges=v.bridges;
 for(const site of SITES){
  const patch=new Uint8ClampedArray(site.w*site.h*4);let changed=0,rock=0,bank=0,fan=0,maxDelta=0,rgbaSum=0,minBank=Infinity,minRoad=Infinity,maxMask=0;
  for(let j=0;j<site.h;j++)for(let i=0;i<site.w;i++){
   const gx=site.px+i,gz=site.pz+j,k=(j*site.w+i)*4,source=sourcePatches?.[site.id]||groundRGBA,from=sourcePatches?k:(gz*N+gx)*4;patch.set(source.slice(from,from+4),k);
   const x=(gx+.5)/scale,z=(gz+.5)/scale,X=site.id==='west'?x:S-x,Z=site.id==='west'?z:S-z;
   const dBank=Math.abs(v.bank(x,z)),dRoad=nearest(x,z,w.paths),dCross=nearest(x,z,w.cross);
   // No new trail painted inside navigation objects/cover, no changes to
   // main lane surfacing, crests, active bridge deck/shore water or objectives.
   if(dBank<45||dRoad<64||dCross<44||v.land(x,z)<-.25||objectives.some(q=>D(x,z,q)<(q.r||0)+(q.kind==='tower'?75:105))||bridges.some(q=>Math.abs((x-q.x)*q.c+(z-q.y)*q.s)<137&&Math.abs((x-q.x)*q.s-(z-q.y)*q.c)<80)||w.bush.some(q=>D(x,z,q)<q.r+5))continue;
   const rx=X-A.x,rz=Z-A.z,rad=Math.hypot(rx,rz),h=v.land(x,z),sx=(v.land(x+4,z)-v.land(x-4,z))/8,sz=(v.land(x,z+4)-v.land(x,z-4))/8,slope=Math.hypot(sx,sz);
   const rough=.65*noise(X/18,Z/21)+.35*noise(X/7,Z/8),irregular=10*(rough-.5);
   // Existing ruins hill: exposed strata are on actual slope, not a new
   // rectangular platform or a path into blocked ruin. Contact is footprint
   // relative, not centroid-painted circle. Lower erosion fan extends naturally
   // toward existing road shoulder, but never overwrites paved road.
   const exposed=smooth((1-Math.hypot((rx+17)/108,(rz-8)/77))/.56);
   const direction=.66+.34*smooth((-rx+22)/71);
   const contact=exposed*smooth((slope-.18)/.48)*smooth((h-2)/9)*direction*(.74+.26*rough);
   const erosion=rx<0?smooth((1-Math.hypot((rx+70)/78,(rz-3)/45))/.64)*smooth((dRoad-64)/20)*(.45+.55*rough)*.94:0;
   // Continuous dry-bank verge fading into actual outer hill, never changing
   // water geom or even pixels inside the playable river wet core.
   const shore=smooth((Z-535)/55)*smooth((815-Z)/85)*smooth((dBank-45)/11)*smooth((91-dBank+irregular)/25)*(.45+.55*rough)*.70;
   const envelope=Math.max(contact*.72,erosion*.72,shore*.58);
   if(envelope<.025)continue;
   const roots=vegetation.reduce((f,q)=>Math.min(f,.32+.68*smooth((D(x,z,q)-q.r*.23)/(q.r*.55+3))),1);
   const mask=envelope*roots*smooth((dRoad-64)/14)*smooth((dCross-44)/12);
   if(mask<.02)continue;
   const stone=tile(stoneRGB,4,X,Z,125),moss=tile(stoneRGB,6,X,Z,100),sediment=tile(stoneRGB,5,X,Z,95),green=smooth((.36-slope)/.4)*.58+rough*.25;
   const shoreMix=clamp((shore+erosion*.5)/(contact+erosion+shore+.001)),strataMix=.32+.34*rough,t=stone.map((c,k)=>(c*(1-strataMix)+sediment[k]*strataMix)*(1-green)+moss[k]*green),target=t.map((c,k)=>c*(1-shoreMix)+sediment[k]*shoreMix);
   // Retain exact source hue luminance/vegetation detail while introducing
   // actual existing material grain, not opaque broad tint/stamped pebbles.
   let delta=0;for(let c=0;c<3;c++){const orig=source[from+c],value=orig+(target[c]-orig)*mask;patch[k+c]=Math.round(value);delta=Math.max(delta,Math.abs(patch[k+c]-orig));}
   if(delta){changed++;rgbaSum+=delta;maxDelta=Math.max(maxDelta,delta);maxMask=Math.max(maxMask,mask);minBank=Math.min(minBank,dBank);minRoad=Math.min(minRoad,dRoad);if(contact>=Math.max(erosion,shore))rock++;else if(shore>=erosion)bank++;else fan++;}
  }
  reports.push({site:site.id,changed,rock,bank,fan,maxChannelDelta:maxDelta,meanMaxChannelDelta:rgbaSum/changed,minBank,minRoad,maxMask});patches.push({site,data:patch});
 }
 return {ok:true,patches,reports,addedObjects:0,addedGeometry:0,addedDraws:0,addedTextures:0};
}
