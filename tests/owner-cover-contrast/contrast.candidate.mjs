// A cosmetic lift for fully visible native rig materials, not a new light.
// Any hidden, fading, dead or mutually shared material is restored/skipped.
// Amount is deliberately below the .032 trial that slightly washed out blue.
export function createNatureLocalContrast(){
 let entries=new Map(),known=-1;
 function restore(row){for(const [m,base] of row.colors)m.emissiveColor.copyFrom(base);row.level=0;row.coverLevel=0}
 function reset(){for(const row of entries.values())restore(row);entries.clear();known=-1}
 function prepare(heroes){
  if(known===heroes.size)return;
  reset();const ownership=new Map();
  for(const [id,u] of heroes)for(const mesh of u.a.meshes||[]){
   const m=mesh?.material;if(!m||!mesh.getTotalVertices?.())continue;
   let ids=ownership.get(m);if(!ids)ownership.set(m,ids=new Set());ids.add(id)
  }
  for(const [id,u] of heroes){
   const colors=new Map();for(const mesh of u.a.meshes||[]){
    const m=mesh.material,c=m?.emissiveColor;
    if(!c||!mesh.getTotalVertices?.()||ownership.get(m)?.size!==1||m.emissiveTexture||m.alpha<.99||Math.max(c.r,c.g,c.b)>.08||colors.has(m))continue;
    colors.set(m,c.clone())
   }
   const bodies=(u.a.meshes||[]).filter(mesh=>mesh?.name==='Mesh_0'&&mesh.getTotalIndices?.()===90000&&mesh.material?.name==='Material_0'&&colors.has(mesh.material));
   entries.set(id,{colors,level:0,coverLevel:0,ownerBody:id===1&&bodies.length===1?bodies[0].material:null})
  }known=heroes.size
 }
 function update(id,h,moon,enabled,ownerCoverContrast=false){
  const row=entries.get(id);if(!row)return;
  const level=enabled&&h&&!h.dead&&(h.stealthAlpha??1)>=.999?Math.round(Math.max(0,Math.min(1,moon||0))*12)/12:0;
  // Keep the original .45 transparency. Only the single exact existing body material,
  // no emissive texture, shared materials, extra lights, meshes or global exposure.
  const coverLevel=ownerCoverContrast&&enabled&&id===1&&h?.player===true&&!h.dead&&h.stealthAlpha===.45&&row.ownerBody?Math.round(Math.max(0,Math.min(1,moon||0))*12)/12:0;
  if(level===row.level&&coverLevel===row.coverLevel)return;
  for(const [m,c] of row.colors){
   const k=.018*level+(m===row.ownerBody? .026*coverLevel:0);m.emissiveColor.set(c.r+k*.86,c.g+k*.92,c.b+k)
  }row.level=level;row.coverLevel=coverLevel
 }
 return {prepare,update,reset,info:()=>Array.from(entries,([id,row])=>({id,materials:row.colors.size,level:row.level,coverLevel:row.coverLevel,ownerBody:!!row.ownerBody}))}
}
