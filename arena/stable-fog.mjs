// Babylon 9.39 LINEAR uses length(viewPosition), not depth alone.
// Every clipped orthographic fragment is inside this view-space cuboid.
export function neutralFogRange(camera){
  const vals=[camera?.maxZ??13000,camera?.orthoLeft??0,camera?.orthoRight??0,camera?.orthoTop??0,camera?.orthoBottom??0];
  if(!vals.every(Number.isFinite)||vals[0]<=0)return null;
  const [far,l,r,t,b]=vals;
  const corner=Math.hypot(far,Math.max(Math.abs(l),Math.abs(r)),Math.max(Math.abs(t),Math.abs(b)));
  const start=Math.max(100000,Math.ceil(corner*1.1+1000));
  const end=start+Math.max(10000,start*.1);
  return Number.isFinite(end)?{start,end}:null;
}
export function stableFogScope({optIn,map,farview,thirdPersonEnabled,fortress,size}){
  return optIn===true&&map===0&&farview===true&&thirdPersonEnabled===true&&fortress===true&&Number.isFinite(size)&&size>0;
}
export function createStableFarFog(scene,{none,linear}){
  let owned=false;
  function mode(m){if(scene.fogMode!==m)scene.fogMode=m;}
  function range(r){scene.fogStart=r.start;scene.fogEnd=r.end;}
  function release(){if(owned){owned=false;mode(none);}}
  function prepare(enabled){
    if(!enabled){release();return;}
    owned=true;range(neutralFogRange());mode(linear);
  }
  function apply(view,shade,camera){
    if(!owned)return false;
    if(view.enabled){range(view.fog);scene.fogColor.set(...shade.slice(0,3));mode(linear);return true;}
    const neutral=neutralFogRange(camera);
    if(!neutral){mode(none);return false;}
    range(neutral);mode(linear);return true;
  }
  return {prepare,apply,release};
}
