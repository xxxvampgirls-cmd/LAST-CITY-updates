// Offline experiment on the disposable Final04 pose copy only.
// Weld coincident split vertices, never join nearby disconnected surfaces.
export function relaxMayk(m){
 const pos=m.getVerticesData('position'),ix=m.getIndices(),count=m.getTotalVertices()
 if(count!==24253||m.numBoneInfluencers!==8)throw Error('Final04 only')
 const keys=['matricesIndices','matricesWeights','matricesIndicesExtra','matricesWeightsExtra']
 const values=keys.map(k=>m.getVerticesData(k).slice())
 const joints=new Map(),nodes=[]
 for(let i=0;i<count;i++){
   const key=pos.slice(i*3,i*3+3).join(',')
   if(!joints.has(key))joints.set(key,{p:i,links:new Map(),w:new Map(),vertices:[]})
   const n=joints.get(key);nodes.push(n);n.vertices.push(i)
   for(let j=0;j<8;j++){
     const k=i*4+j%4,b=j<4?0:2,id=values[b][k],w=values[b+1][k]
     if(w>0)n.w.set(id,(n.w.get(id)||0)+w)
   }
 }
 for(const n of joints.values())for(const [k,v] of n.w)n.w.set(k,v/n.vertices.length)
 for(let i=0;i<ix.length;i+=3)for(let j=0;j<3;j++){
   const a=nodes[ix[i+j]],b=nodes[ix[i+(j+1)%3]]
   if(a===b)continue
   const x=a.p*3,y=b.p*3
   const d=Math.hypot(pos[x]-pos[y],pos[x+1]-pos[y+1],pos[x+2]-pos[y+2])
   if(d>.045)continue
   const f=.01/Math.max(.003,d)
   a.links.set(b,f);b.links.set(a,f)
 }
 const hot=new Set()
 for(const a of joints.values())for(const [b,f] of a.links){
   let total=0
   for(const [k,v] of a.w)total+=Math.max(0,v-(b.w.get(k)||0))
   if(total*f>.11){hot.add(a);hot.add(b)}
 }
 for(let pass=0;pass<3;pass++){
   for(const a of hot){
     const next=new Map()
     let sum=0
     for(const [b,f] of a.links){
       sum+=f
       for(const [k,v] of b.w)next.set(k,(next.get(k)||0)+v*f)
     }
     for(const [k,v] of a.w)next.set(k,(next.get(k)||0)+v*sum*.8)
     const best=[...next].sort((a,b)=>b[1]-a[1]).slice(0,8)
     const norm=best.reduce((s,x)=>s+x[1],0)
     a.next=new Map(best.map(([id,v])=>[id,v/norm]))
   }
   for(const a of hot)a.w=a.next
 }
 let changed=0
 for(const a of hot){
   const w=[...a.w]
   for(const i of a.vertices){
     changed++
     for(let j=0;j<8;j++){
       const k=i*4+j%4,b=j<4?0:2
       values[b][k]=w[j]?.[0]??0;values[b+1][k]=w[j]?.[1]??0
     }
   }
 }
 keys.forEach((k,i)=>m.setVerticesData(k,values[i],false,4))
 return changed
}
