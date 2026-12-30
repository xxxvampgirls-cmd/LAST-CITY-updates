import fs from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [kind,file,out]=process.argv.slice(2)
const input=fs.readFileSync(file)
const raw=kind==='retro'&&input[0]!==103?Buffer.from(input.toString().match(/LC_MINION_GLTF\s*=\s*["']([\w+/=]+)["']/)[1],'base64'):input
const hash=b=>createHash('sha256').update(b).digest('hex')
function parse(b){
 assert(b.toString('ascii',0,4)==='glTF'&&b.readUInt32LE(4)===2&&b.readUInt32LE(8)===b.length)
 const end=20+b.readUInt32LE(12)
 assert.equal(b.toString('ascii',end+4,end+8),'BIN\0')
 const doc=JSON.parse(b.toString('utf8',20,end))
 assert(doc.buffers.length===1&&!doc.buffers[0].uri)
 return [doc,b.subarray(end+8)]
}
const [doc,bin]=parse(raw),original=structuredClone(doc)
const blocks=[bin]
let size=bin.length
const types={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}
function get(i){
 const a=doc.accessors[i],v=doc.bufferViews[a.bufferView],T=types[a.componentType]
 assert(!a.sparse&&!v.byteStride&&T)
 const n=a.count*({SCALAR:1,VEC3:3,VEC4:4})[a.type]
 const start=(a.byteOffset||0)+(v.byteOffset||0)
 assert(start+n*T.BYTES_PER_ELEMENT<=bin.length)
 return Array.from(new T(bin.buffer,bin.byteOffset+start,n))
}
function add(values,n,index=false){
 const T=index?Uint32Array:Float32Array
 const data=new T(values)
 assert(values.length%n===0&&data.every(Number.isFinite))
 const view=doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:data.byteLength,target:index?34963:34962})-1
 size+=data.byteLength;blocks.push(Buffer.from(data.buffer))
 const a={bufferView:view,componentType:index?5125:5126,count:data.length/n,type:index?'SCALAR':'VEC3'}
 if(!index){
   a.min=[Infinity,Infinity,Infinity];a.max=a.min.map(x=>-x)
   data.forEach((x,i)=>{a.min[i%3]=Math.min(x,a.min[i%3]);a.max[i%3]=Math.max(x,a.max[i%3])})
 }
 return doc.accessors.push(a)-1
}
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
function geometry(){
 const pos=[],colors=[],normals=[],indices=[]
 function face(a,b,c,tint){
   const v=cross(sub(b,a),sub(c,a)),l=Math.hypot(...v)
   if(l<1e-13)return
   for(const [i,p] of [a,b,c].entries()){
     indices.push(pos.length/3);pos.push(...p);normals.push(...v.map(x=>x/l))
     colors.push(...(Array.isArray(tint[0])?tint[i]:tint))
   }
 }
 function quad(a,b,c,d,color){face(a,b,c,color);face(a,c,d,color)}
 function strip(low,high,c){
   for(let i=0;i<low.length;i++){
     const j=(i+1)%low.length
     quad(low[i],high[i],high[j],low[j],c)
   }
 }
 function solid(low,high,c){
   strip(low,high,c)
   for(let j=1;j<low.length-1;j++){
     face(low[0],low[j],low[j+1],c);face(high[0],high[j+1],high[j],c)
   }
 }
 function finish(material,paint=true){
   assert(indices.length>0)
   const attributes={POSITION:add(pos,3),NORMAL:add(normals,3)}
   if(paint)attributes.COLOR_0=add(colors,3)
   return {attributes,indices:add(indices,1,true),material}
 }
 return {face,quad,strip,solid,finish}
}
const report={kind,input:hash(input),review:'PENDING_ART',runtime:false}
function retro(){
 const heads=doc.nodes.filter(n=>n.name==='Head'&&n.mesh!=null)
 assert.equal(heads.length,1)
 const head=heads[0]
 assert.deepEqual(doc.meshes[head.mesh].primitives.map(p=>doc.accessors[p.attributes.POSITION].count),[302,876,564])
 assert(doc.nodes.some(n=>n.name==='Foot.L')&&doc.nodes.some(n=>n.name==='Foot.R'))
 // The first two disconnected solids of Black are the ORIGINAL two eyebrows.
 const black=doc.meshes[head.mesh].primitives[2],idx=get(black.indices)
 const points=get(black.attributes.POSITION),norm=get(black.attributes.NORMAL)
 assert(idx.length===588&&idx.slice(72).every(i=>i>=48))
 black.indices=add(idx.slice(72),1,true)
 const material=doc.materials.push({name:'Retro LED',doubleSided:true,
   emissiveFactor:[.12,.89,1],pbrMetallicRoughness:{baseColorFactor:[.02,.05,.08,1],metallicFactor:0}})-1
 const g=geometry(),w=.00222,h=.00152
 const ring=y=>[[-w,-h*.5],[-w*.72,-h],[w*.72,-h],[w,-h*.5],[w,h*.5],[w*.72,h],[-w*.72,h],[-w,h*.5]].map(([x,z])=>[x,y,z])
 g.solid(ring(-.00014),ring(.00065),[1,1,1])
 const led=doc.meshes.push({name:'LED',primitives:[g.finish(material,false)]})-1
 for(const side of [-1,1]){
   const offset=side<0?0:24
   const local=points.slice(offset*3,(offset+24)*3)
   assert(local.every((x,i)=>i%3===0?x*side>0:i%3===2?x>.0038:true))
   const center=[0,1,2].map(k=>local.reduce((a,x,i)=>a+(i%3===k?x:0),0)/24)
   const ids=idx.slice(offset*1.5,offset*1.5+36).map(n=>n-offset)
   assert(ids.every(n=>n>=0&&n<24))
   const brow=doc.meshes.push({name:'Original brow',primitives:[{material:black.material,
     attributes:{POSITION:add(local.map((x,i)=>x-center[i%3]),3),NORMAL:add(norm.slice(offset*3,(offset+24)*3),3)},
     indices:add(ids,1,true)}]})-1
   for(const [part,mesh,translation] of [['LED',led,[side*.0071,-.01312,-.00059]],['Brow',brow,center]]){
     const node=doc.nodes.push({name:part+side,mesh,translation,rotation:[0,0,0,1],scale:[1,1,1]})-1
     ;(head.children??=[]).push(node)
   }
 }
 report.originalMeshes=original.meshes.length
 report.clips=doc.animations.map(a=>a.name)
}
function environment(){
 assert((doc.meshes.length===1||kind==='pedestal'&&doc.nodes[0].name.endsWith('_body')&&doc.nodes[0].mesh===0)&&doc.meshes[0].primitives.length===1&&!doc.skins)
 const mesh=doc.meshes[0],p=mesh.primitives[0],a=p.attributes
 assert(!p.targets&&(p.mode??4)===4&&Object.keys(a).sort().join()==='COLOR_0,NORMAL,POSITION')
 const positions=get(a.POSITION),colors=get(a.COLOR_0),ix=get(p.indices)
 assert(positions.length===colors.length&&ix.length%3===0)
 const {max,min}=doc.accessors[a.POSITION],H=max[1]
 assert(H>0&&Math.abs(min[1])<.001)
 const g=geometry(),tau=Math.PI*2
 const seed=parseInt(report.input.slice(0,6),16)/0xffffff
 const shaft=kind==='pedestal'?Math.max(...positions.slice(0,144).filter((_,i)=>i%3===1)):0
 const v=i=>positions.slice(i*3,i*3+3),col=i=>colors.slice(i*3,i*3+3)
 const footX=Math.abs(positions[0]),footZ=Math.abs(positions[2])
 const warp=([x,y,z])=>{
   const t=y/H
   if(kind==='tree'){
     const q=t*t*(3-2*t)*(seed>.5?1:-1)
     return [x+H*q*(.064+.029*Math.sin(z*3)),y+q*.09*Math.sin(2*x+z),z+H*q*.045*Math.sin(t*5+x)]
   }
   if(kind==='rock'){
     const f=1+.053*Math.sin(x*4+z*3+y*5)+.042*Math.cos(9*y/H+z)
     return [x*f+.07*y,y*(1+.031*Math.sin(x*4-z*2)),z*f]
   }
   return [x,y,z]
 }
 let removed=0
 for(let i=0;i<ix.length;i+=3){
   const ids=ix.slice(i,i+3),pts=ids.map(v),cs=ids.map(col)
   if(kind==='pedestal'&&pts.every(q=>q[1]<.19||Math.abs(q[1]-shaft)<1e-4&&Math.hypot(q[0],q[2])<1.02)&&pts.some(q=>q[1]<.19)){removed++;continue}
   if(kind==='foundation'&&pts.every(([x,y,z])=>y<=.441&&Math.abs(Math.abs(x)-footX)<1e-4&&Math.abs(Math.abs(z)-footZ)<1e-4)){removed++;continue}
   if(kind!=='rock'){g.face(...pts.map(warp),cs);continue}
   // Displace identical edge samples identically, including duplicated colour seams.
   const halves=x=>x.map((p,k)=>p.map((u,j)=>(u+x[(k+1)%3][j])*.5))
   const q=pts.concat(halves(pts)).map(warp),c=cs.concat(halves(cs))
   for(const f of [[0,3,5],[1,4,3],[2,5,4],[3,4,5]])g.face(...f.map(j=>q[j]),f.map(j=>c[j]))
 }
 const ring=(n,r,y,phase=0)=>Array.from({length:n},(_,i)=>{
   const t=phase+i*tau/n
   return [r*Math.cos(t),y,r*Math.sin(t)]
 })
 const stone=[.21,.235,.26],moss=[.16,.26,.105]
 if(kind==='tree'){
   // Tapered, forked buttress roots with a raised ridge and buried tips.
   for(let j=0;j<7;j++){
     const angle=j*tau/7+.18*Math.sin(j*5),length=Math.min(.88,H*.19)*(.72+.27*Math.cos(j*9))
     const section=(r,w,h,bend)=>[[-w,0],[0,h],[w,0]].map(([d,y])=>
       [r*Math.cos(angle)-(d+bend)*Math.sin(angle),y,r*Math.sin(angle)+(d+bend)*Math.cos(angle)])
     const start=section(.11,.135,.56,0),mid=section(.34,.089,.165,.05*Math.sin(j))
     g.strip(start,mid,[.17,.078,.038])
     const turn=section(.34+length*.55,.041,.072,.14*Math.sin(j+2))
     g.strip(mid,turn,[.17,.078,.038])
     g.strip(turn,section(.34+length,.009,.006,.18*Math.sin(j+2)+.07),[.14,.055,.025])
     g.strip(mid,section(.37+length*.63,.006,.004,-.22),[.145,.068,.03])
   }
 }else if(kind==='foundation'){
   assert(removed===12,'unknown building footing')
   const base=[]
   for(let i=0;i<positions.length;i+=3)if(positions[i+1]===0&&Math.abs(positions[i])>1.25)base.push(positions.slice(i,i+3))
   const x=Math.max(...base.map(p=>p[0])),z=Math.max(...base.map(p=>p[2]))
   assert(Number.isFinite(x+z))
   const box=(x,z,y)=>[[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z]]
   g.solid(box(x-.055,z-.055,0),box(x-.075,z-.075,.44),stone)
   for(let side=0;side<4;side++){
     const u=side%2?z:x,d=side%2?x:z
     for(let course=0;course<2;course++){
       const count=Math.ceil(u*2/.57)+course
       for(let j=0;j<count;j++){
         const l=u*(2*j/count-1),r=l+2*u/count
         if(side===2&&l<.84&&r>-.84)continue
         const row=(y,t)=>[[l+.009,d-.13],[r-.009,d-.13],[r-.025,d+t],[l+.016,d+t]].map(([a,b])=>
           [[a,y,-b],[b,y,a],[-a,y,b],[-b,y,-a]][side])
         g.solid(row(course*.22,.033+.02*Math.sin(j)),row(course*.22+.217,.009),stone.map(n=>n*(.8+.18*Math.sin(j*4+course))))
       }
     }
   }
 }else if(kind==='pedestal'){
   assert(removed>0,'unknown plinth')
   const r=Math.max(...ix.filter(i=>v(i)[1]===0).map(i=>Math.hypot(v(i)[0],v(i)[2])))
   assert(r>0&&Number.isFinite(r))
   assert(shaft>=3&&shaft<=4.5&&Math.abs(r-1.53)<.01)
   // Recessed core behind staggered, inward-battered stone courses.
   const radius=t=>1.43-.44*t-.085*Math.sin(Math.PI*t)
   g.solid(ring(16,1.30,0),ring(16,.93,shaft),[.09,.10,.13])
   const courses=Math.round(shaft/.345)
   for(let j=0;j<courses;j++){
     const n=16-(j>courses*.6?2:0),phase=j%2*.5+seed
     for(let k=0;k<n;k++){
       const a=(k+phase)*tau/n+.006,b=(k+1+phase)*tau/n-.006
       const line=(t,trim)=>{
         const outer=radius(t)+.028*Math.sin(j*17+k*3)+trim
         return [[a,.78],[a,outer],[b,outer],[b,.78]].map(([ang,q])=>[q*Math.cos(ang),shaft*t,q*Math.sin(ang)])
       }
       const tint=j<3&&(k*3+j)%11===0?moss:stone.map(x=>x*(.75+.22*Math.cos(j*17+k*13)))
       g.solid(line(j/courses,.008),line((j+.96)/courses,-.01),tint)
     }
   }
   for(let j=0;j<17;j++){
     const a=tau*j/17,b=a+.35
     const edge=(y,k)=>[[a,.78],[a,k],[b,k],[b,.78]].map(([t,f])=>[r*f*Math.cos(t),y,r*f*Math.sin(t)])
     g.solid(edge(0,1+.026*Math.sin(j*4)),edge(.16+.05*Math.sin(j*7),.96),j%6?stone:moss)
   }
 }else if(kind==='rock'){
   // Broken bedding planes and embedded talus, scaled to the authored footprint.
   const r=Math.min(max[0]-min[0],max[2]-min[2])*.5
   for(let j=0;j<9;j++){
     const a=seed*tau+j*2.4,u=r*(.58+.18*Math.sin(j*7))
     const cx=(max[0]+min[0])*.5+u*Math.cos(a),cz=(max[2]+min[2])*.5+u*Math.sin(a)
     const extent=r*(.18+.115*Math.cos(2*j)),h=Math.min(H*.44,extent*2.3)
     const layer=(y,f)=>ring(7,extent*f,0,a).map(([x,,z])=>[
       cx+x-y*.14,y*(1+.22*Math.sin(5*x+z)),cz+z*.76])
     g.solid(layer(0,1),layer(h,.53),j%4===0?moss:stone.map(x=>x*(.69+.2*Math.cos(j))))
   }
 }else throw Error('unknown recipe')
 mesh.primitives=[g.finish(p.material)]
 Object.assign(report,{removed,trianglesBefore:ix.length/3,trianglesAfter:doc.accessors[mesh.primitives[0].indices].count/3})
}
if(kind==='retro')retro();else environment()
doc.buffers[0].byteLength=size
const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((-json.length)&3,32)
const h=Buffer.alloc(20),b=Buffer.alloc(8)
h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length+pad.length+size,8)
h.writeUInt32LE(json.length+pad.length,12);h.write('JSON',16)
b.writeUInt32LE(size);b.write('BIN',4)
const result=Buffer.concat([h,json,pad,b,...blocks])
const [check,payload]=parse(result)
assert(payload.subarray(0,bin.length).equals(bin))
assert.deepEqual(check.animations,original.animations)
assert.deepEqual(check.skins,original.skins)
if(kind!=='retro')assert.deepEqual(check.meshes.slice(1),original.meshes.slice(1))
if(kind==='retro'){
 const retained=structuredClone(check.meshes.slice(0,original.meshes.length))
 retained[2].primitives[2].indices=original.meshes[2].primitives[2].indices
 assert.deepEqual(retained,original.meshes)
 for(const [i,node] of original.nodes.entries()){
   const copy=structuredClone(check.nodes[i])
   if(node.name==='Head'&&node.mesh!=null)delete copy.children
   assert.deepEqual(copy,node)
 }
}
report.sha256=hash(result)
fs.writeFileSync(join(out,'candidate.glb'),result,{flag:'wx'})
fs.writeFileSync(join(out,'asset.json'),JSON.stringify(report,null,2),{flag:'wx'})
console.log(kind,report.sha256)
