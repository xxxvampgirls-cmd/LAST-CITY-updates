// Visual ground-spill composition for four existing eastern bridge lanterns.
// Codex #226 local lighting + #229 directional warm accent; stays in one existing batch.
export function planEastLanternApproach(layout,valley,{enabled=false}={}){
 const no=reason=>({ok:false,applied:false,reason,sites:new Map()});
 if(!enabled)return {ok:true,applied:false,sites:new Map()};
 const bridge=valley.bridges?.[2],S=valley.S;
 if(S!==3000||!bridge||Math.hypot(bridge.x-2474.23828125,bridge.y-2544.609375)>.0001)return no('eastern bridge drift');
 const {c,s}=bridge,sites=new Map(),coords=[],unique=[];
 for(const a of layout){if(a.asset!=='lantern'||a.x<15||a.y<15||a.x>S-15||a.y>S-15||unique.some(k=>Math.hypot(k.x-a.x,k.y-a.y)<12))continue;unique.push(a);}
 for(const side of [-1,1])for(const lateral of [-1,1]){
  const x=bridge.x+side*c*88+lateral*s*48,y=bridge.y+side*s*88-lateral*c*48;
  const anchor=unique.find(a=>a.asset==='lantern'&&Math.hypot(a.x-x,a.y-y)<.001);
  if(!anchor)return no('missing authored lantern');
  const offsets=[];
  // Light spreads along the path axis; inner rings stay centered on the lamp.
  // Outer light reaches inward and follows ground, never into open water.
  for(let ring=0;ring<4;ring++)for(let j=0;j<16;j++){
   const a=j*Math.PI/8,r=[.3,11,24,39][ring],fraction=ring/3,
    forward=Math.cos(a)*r*(1+fraction*(side*Math.cos(a)>0?.12:-.52)),across=Math.sin(a)*r*(1+.12*fraction)-lateral*10*fraction*fraction;
   const px=x+c*forward+s*across,pz=y+s*forward-c*across,
    ground=valley.land(px,pz),bank=valley.bank(px,pz);
   if(!Number.isFinite(ground)||ground<0||Math.abs(bank)<35)return no('ground spill enters river');
   // Keep the existing core intensity. When facing the path the outer pool
   // becomes softer golden wash; the outward edge falls into cooler shadows.
   const inward=(1-lateral*Math.sin(a))/2,weight=fraction*inward;
   offsets.push({x:px,y:ground+.62,z:pz,color:[1,.63+.11*fraction+.035*weight,.23+.08*fraction+.04*weight,[.29,.24,.085,0][ring]]});
  }
  // Check each triangular footprint at edge midpoints and barycentric center.
  for(let ring=0;ring<3;ring++)for(let j=0;j<16;j++){
   const A=offsets[ring*16+j],B=offsets[ring*16+(j+1)%16],D=offsets[(ring+1)*16+j],E=offsets[(ring+1)*16+(j+1)%16];
   for(const tri of [[A,D,B],[B,D,E]])for(const weights of [[.5,.5,0],[.5,0,.5],[0,.5,.5],[1/3,1/3,1/3]]){
    const x=tri.reduce((sum,q,i)=>sum+q.x*weights[i],0),z=tri.reduce((sum,q,i)=>sum+q.z*weights[i],0);
    if(!Number.isFinite(valley.land(x,z))||valley.land(x,z)<0||Math.abs(valley.bank(x,z))<35)return no('triangle crosses river');
   }
  }
  sites.set(anchor,offsets);coords.push({x,y,capacity:offsets.length});
 }
 return {ok:true,applied:true,sites,report:{coords,triangles:384,vertices:256,addedDraws:0,addedTextures:0,addedLights:0,addedTriangles:0}};
}
