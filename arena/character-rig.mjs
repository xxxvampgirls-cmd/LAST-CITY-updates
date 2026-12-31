// Shared inspection for existing Babylon editors. Unknown skeletons remain read-only.
export const profiles={
 'party-1':['human',['handslot.l','handslot.r','kneeIK.l','kneeIK.r','elbowIK.l','elbowIK.r']],
 ninja:['human',['IK_hand.R','socket.R','foot.L','foot.R']],
 sakura:['human',['Hips','LeftFoot','RightFoot','LeftHand','RightHand']],
 ronin:['human',['foot1','foot-1','hand1','hand-1']],
 retro:['robot',['UpperLeg.L','UpperLeg.R','Foot.L','Foot.R']],
 fox:['quadruped',['FrontLowerLeg_L','FrontLowerLeg_R','BackLowerLeg_L','BackLowerLeg_R','Tail_1']],
 beetle:['monster',Array.from({length:6},(_,i)=>['Tarsus'+i,'Tibia'+i,'Femur'+i]).flat()]
}
export function identify(asset){
 const rigs=(asset.skeletons||[]).map(sk=>new Set(sk.bones.map(b=>b.name)))
 for(const [id,[family,names]] of Object.entries(profiles))
   if(names.length&&rigs.some(set=>names.every(n=>set.has(n))))return {id,family}
 return {id:'unknown',family:'unclassified'}
}
export function describeRig(asset,element){
 const p=identify(asset)
 const audit=weightsOf(asset)
 element.title=[p.id,p.family,asset.skeletons.length+' rig',asset.animationGroups.length+' clips',audit.bad+' invalid weights / '+audit.vertices].join(' · ')
 element.dataset.profile=p.id
 return p
}
export function weightsOf(asset){
 let bad=0,vertices=0
 for(const m of asset.meshes){
   if(!m.skeleton||!m.getTotalVertices())continue
   const w=m.getVerticesData('matricesWeights'),x=m.getVerticesData('matricesWeightsExtra')
   const a=m.getVerticesData('matricesIndices'),b=m.getVerticesData('matricesIndicesExtra')
   const count=m.getTotalVertices(),limit=m.skeleton.bones.length
   vertices+=count
   if(w?.length!==count*4||a?.length!==count*4||x&&(!b||x.length!==count*4||b.length!==count*4)){bad+=count;continue}
   for(let i=0;i<w.length;i+=4){
     let sum=0,invalid=false
     for(let k=0;k<(x?8:4);k++){
       const j=i+k%4,value=(k<4?w:x)[j],index=(k<4?a:b)[j]
       if(value<0||value>0&&(!Number.isInteger(index)||index<0||index>=limit))invalid=true
       sum+=value
     }
     if(invalid||!Number.isFinite(sum)||Math.abs(sum-1)>.002)bad++
   }
 }
 return {bad,vertices}
}
// Copy only unambiguous tracks between identical bind poses. Never remap by order alone.
export function transferClip(source,target,group){
 if(!compatible(source,target)||!source.animationGroups.includes(group))throw Error('incompatible rig')
 const map=new Map()
 source.skeletons.forEach((sk,i)=>sk.bones.forEach((bone,j)=>{
   const dest=target.skeletons[i].bones[j]
   map.set(bone,dest)
   const node=bone.getTransformNode(),other=dest.getTransformNode()
   if(node&&other){
     if(map.has(node)&&map.get(node)!==other)throw Error('ambiguous joint')
     map.set(node,other)
   }
 }))
 if(!group.targetedAnimations.length||group.targetedAnimations.some(t=>!map.has(t.target)))throw Error('non-joint track')
 return group.clone(group.name,t=>map.get(t),true)
}
// Strict path only. Other retargets require the original calibrated Classic adapters.
export function compatible(a,b){
 const p=identify(a),q=identify(b)
 if(p.id==='unknown'||p.id!==q.id||a.skeletons.length!==b.skeletons.length)return false
 return a.skeletons.every((sk,i)=>{
   const other=b.skeletons[i]
   return sk.bones.length===other.bones.length&&sk.bones.every((bone,j)=>{
     const target=other.bones[j]
     return target.name===bone.name&&sk.bones.indexOf(bone.getParent())===other.bones.indexOf(target.getParent())
       &&bone.getRestMatrix().equalsWithEpsilon(target.getRestMatrix(),1e-5)
   })
 })
}
export function poseRotation(B,a,b,t){
 return B.Quaternion.Slerp(B.Quaternion.FromEulerAngles(...a),B.Quaternion.FromEulerAngles(...b),Math.min(1,Math.max(0,t))).normalize()
}
export function frameAt(group,t){
 if(!Number.isFinite(t))throw Error('nonfinite phase')
 return group.from+Math.min(1,Math.max(0,t))*(group.to-group.from)
}
export function materialChoice(seed){
 let state=Number(seed)>>>0
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state%3}
}
