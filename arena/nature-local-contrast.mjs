// A cosmetic lift for fully visible native rig materials, not a new light.
// Any hidden, fading, dead or mutually shared material is restored/skipped.
// Amount is deliberately below the .032 trial that slightly washed out blue.
export function createNatureLocalContrast(){
 let entries=new Map(),known=-1;
 function restore(row){for(const [m,base] of row.colors)m.emissiveColor.copyFrom(base);row.level=0}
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
   }entries.set(id,{colors,level:0})
  }known=heroes.size
 }
 function update(id,h,moon,enabled){
  const row=entries.get(id);if(!row)return;
  const level=enabled&&h&&!h.dead&&(h.stealthAlpha??1)>=.999?Math.round(Math.max(0,Math.min(1,moon||0))*12)/12:0;
  if(level===row.level)return;
  for(const [m,c] of row.colors){
   const k=.018*level;m.emissiveColor.set(c.r+k*.86,c.g+k*.92,c.b+k)
  }row.level=level
 }
 return {prepare,update,reset,info:()=>Array.from(entries,([id,row])=>({id,materials:row.colors.size,level:row.level}))}
}
