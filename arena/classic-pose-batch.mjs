// Classic-only thin instance uploads. Keep the exact Float32 matrices Babylon consumes.
export function createPoseBatches(poses, height, bufferGrew) {
  let active = new Set(), used = new Set();
  const f32 = Math.fround, same = Object.is;
  const totals = {count: 0, triangles: 0};
  return function updatePoseBatches(entries) {
    for (const p of active) { p.count = 0; p.matrixChanged = false; }
    totals.count = totals.triangles = 0;
    for (const e of entries) {
      const p = poses.get(e.key);
      if (!p) continue;
      used.add(p);
      if (p.count * 16 >= p.matrices.length) {
        const a = new Float32Array(p.matrices.length * 2);
        a.set(p.matrices);
        bufferGrew(a.byteLength - p.matrices.byteLength);
        p.matrices = a;
        p.mesh.thinInstanceSetBuffer('matrix', a, 16, false);
      }
      const k = p.count++ * 16, a = p.matrices;
      const t = e.angle || 0, scale = e.scale || 1, s = f32(scale);
      const c = f32(Math.cos(t) * scale), n = f32(Math.sin(t) * scale);
      const x = f32(e.x), y = f32(e.y), z = f32((e.z || 0) + (e.floorY ?? height(e.x, e.y)));
      if (!same(a[k], c) || !same(a[k+2], n) || !same(a[k+5], s) || !same(a[k+8], -n) ||
          !same(a[k+10], c) || !same(a[k+12], x) || !same(a[k+13], z) ||
          !same(a[k+14], y) || a[k+15] !== 1) {
        // Other cells stay zero in these buffers; only this writer mutates them.
        a[k] = c; a[k+2] = n; a[k+5] = s; a[k+8] = -n; a[k+10] = c;
        a[k+12] = x; a[k+13] = z; a[k+14] = y; a[k+15] = 1;
        p.matrixChanged = true;
      }
      totals.count++;
      totals.triangles += p.triangles;
    }
    for (const p of active) if (!used.has(p)) {
      p.mesh.thinInstanceCount = 0;
      p.mesh.setEnabled(false);
    }
    for (const p of used) {
      const countChanged = p.mesh.thinInstanceCount !== p.count;
      p.mesh.setEnabled(true);
      p.mesh.thinInstanceCount = p.count;
      if (p.matrixChanged || countChanged) p.mesh.thinInstanceBufferUpdated('matrix');
    }
    active.clear();
    const tmp = active;
    active = used;
    used = tmp;
    return totals;
  };
}

// Native jungle fragments use the existing renderer resources. Unit geometry
// is shared, materials are keyed by the exact stock species palette, and
// each visual instance retains independent transform/lifetime authority.
export function createJungleDebrisPool(B,scene,limit=80){
 const free=[],used=new Set(),all=new Set(),materials=new Map();let template=null,disposed=false;
 function material(type,rgb){if(!materials.has(type)){const m=new B.StandardMaterial('fragment',scene);m.diffuseColor=new B.Color3(...rgb);materials.set(type,m)}return materials.get(type)}
 function take(type,rgb,size,position){
  if(disposed||used.size>=limit||!Array.isArray(rgb)||rgb.length!==3||!Number.isFinite(size)||size<=0)return null;
  let m=free.pop();if(!m){if(!template){template=B.MeshBuilder.CreateBox('jungle-fragment-source',{size:1},scene);template.setEnabled(false)}m=template.clone('jungle-fragment');if(!m)return null;all.add(m)}
  const mat=material(type,rgb);m.material=mat;m.position.set(...position);m.rotation.set(0,0,0);m.scaling.setAll(size);m.setEnabled(true);used.add(m);return {m,material:mat,size};
 }
 function release(m){if(!used.delete(m))return false;m.setEnabled(false);free.push(m);return true;}
 function reset(){for(const m of [...used])release(m)}
 function dispose(){if(disposed)return;disposed=true;for(const m of all)m.dispose(false,false);template?.dispose(false,false);for(const m of materials.values())m.dispose();all.clear();used.clear();materials.clear();free.length=0;template=null;}
 return {take,release,reset,dispose,info:()=>({active:used.size,free:free.length,meshes:all.size,materials:materials.size,template:!!template})};
}

// Draw all visual samples up-front with an isolated deterministic seed.
// Babylon constructors may consume Math.random; pool reuse must not change
// the already selected size and impulse of any fragment.
export function sampleJungleFragments(seed,count=10){
 let state=seed>>>0;const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 return Array.from({length:Math.max(0,Math.min(80,Math.floor(count)))},()=>({size:3+rng()*5,vx:(rng()-.5)*85,vz:(rng()-.5)*85,vy:35+rng()*55}));
}

// Optional decorative ground support; no collision or gameplay authority.
// The boxes have no yaw, and Babylon composes roll then pitch.
export function jungleFragmentGroundSupport(x,z,rx,rz,half,height){
 const cx=Math.cos(rx),sx=Math.sin(rx),cz=Math.cos(rz),sz=Math.sin(rz);
 let floor=-Infinity;
 for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2)for(let k=-1;k<=1;k+=2){
  const lx=i*half,ly=j*half,lz=k*half,px=cz*lx-sz*ly,py=sz*lx+cz*ly;
  const oy=cx*py-sx*lz,oz=sx*py+cx*lz;
  floor=Math.max(floor,height(x+px,z+oz)-oy);
 }
 return floor;
}
export function stepJungleFragmentContact(d,dt,height){
 const m=d.m,p=m.position,r=m.rotation;
 d.life-=dt;
 const fade=d.life<.4?Math.max(.01,d.life/.4):1;
 if(d.life<.4)m.scaling.setAll((d.size??1)*fade);
 if(!d.grounded){d.vy-=dt*130;p.x+=d.vx*dt;p.z+=d.vz*dt;p.y+=d.vy*dt;r.x+=dt*4;r.z+=dt*3;}
 const floor=jungleFragmentGroundSupport(p.x,p.z,r.x,r.z,d.contactSize*fade/2,height)+.02;
 if(d.grounded||p.y<=floor){
  p.y=floor;
  if(d.grounded||d.vy<=0){d.grounded=true;d.vx=d.vy=d.vz=0;}
 }
}
