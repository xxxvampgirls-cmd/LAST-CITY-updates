// Existing 2x2 fortress trim; no new textures. UV from physical world dimensions.
export function foundationMaterialUV(face,normal,kind,{worldScaleX=1,worldScaleY=1,worldScaleZ=1,seed=0,period=28,pad=.008}={}){
 const points=Array.isArray(face[0])?face:Array.from({length:face.length/3},(_,i)=>face.slice(i*3,i*3+3));
 const n=normal.map(Math.abs),axis=n.indexOf(Math.max(...n)),dims=axis===1?[0,2]:axis===0?[2,1]:[0,1],sc=[worldScaleX,worldScaleY,worldScaleZ].map(Math.abs);
 const base=kind==='sill'||kind==='wood'?.5:0,avail=.5-2*pad,projected=points.map(p=>dims.map(i=>p[i]*sc[i]));
 const opts=dims.map((_,j)=>{const coords=projected.map(p=>p[j]),lo=Math.min(...coords),span=Math.max(...coords)-lo,d=Math.max(period,span,1e-9),t=((Math.imul((seed|0)^((j+1)*1597),1664525)+1013904223)>>>0)/4294967296;return {lo,d,start:base+pad+avail*(1-span/d)*t}});
 return projected.flatMap(p=>p.map((v,j)=>opts[j].start+(v-opts[j].lo)/opts[j].d*avail));
}
