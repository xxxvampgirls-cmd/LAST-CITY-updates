// Optional pass of the existing premium renderer, inside its renderer lease.
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {bake,generate,validate,strikeClip} from '../arena/forge/recipe.mjs'
const hash=data=>createHash('sha256').update(data).digest('hex')
export async function characters(page,root,out,manifest){
 const paths=JSON.parse(fs.readFileSync(manifest)),results={}
 const read=k=>fs.readFileSync(paths[k])
 const party=read('party')
 if(createHash('sha1').update('blob '+party.length+'\0').update(party).digest('hex')!=='ad9eb8135d953eaef86c41bc25df295bb274a9ed')throw Error('unreviewed party')
 const documentOf=b=>JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)))
 const original=documentOf(party)
 for(let i=0;i<32;i++){
   const r=validate({...generate('classic-'+i),attack:300,hero:[0,100,0],hitbox:20})
   if('attack'in r||'hero'in r||'hitbox'in r)throw Error('cosmetic leak')
   const b=Buffer.from(bake(party.buffer.slice(party.byteOffset,party.byteOffset+party.length),r))
   const doc=documentOf(b)
   if(JSON.stringify([original.animations,original.skins])!==JSON.stringify([doc.animations,doc.skins])||
      !party.subarray(20+party.readUInt32LE(12)).equals(b.subarray(20+b.readUInt32LE(12))))throw Error('recipe drift')
 }
 const bank=read('bank')
 await page.route('**/*',route=>{
   const url=new URL(route.request().url()),name=url.pathname.slice(1)
   if(url.origin!=='http://localhost')return route.abort()
   if(!name)return route.fulfill({contentType:'text/html',body:'<style>body{margin:0}</style><canvas width="720" height="720"></canvas>'})
   if(name==='premium-weights.mjs')return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(new URL('./premium-weights.mjs',import.meta.url))})
   if(name==='classic-final04/mayk-ual.bin')return route.fulfill({body:bank})
   if(!/^(character-rig|classic-[a-z0-9-]+)\.mjs$/.test(name))return route.abort()
   return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path.join(root,name))})
 })
 await page.goto('http://localhost/')
 for(const n of ['babylonjs','babylonjs-loaders'])await page.addScriptTag({path:require.resolve(n)})
 const clips={ninja:['Walk_Fwd_Loop','Sword_Attack_Standing','Death01'],sakura:['Walk','Sword slash','Sprint'],ronin:['Walk','Attack01','Death','Respawn'],retro:['Robot_Walking','Robot_Punch','Robot_Death'],fox:['walk','attack','death','run']}
 const variants={}
 for(const [key,weapon] of [['forge-one','1H_Axe'],['forge-two','2H_Sword']]){
   const r=validate({...generate('Fjord'),weapon,shield:'—'})
   variants[key]=Buffer.from(bake(party.buffer.slice(party.byteOffset,party.byteOffset+party.length),r))
   clips[key]=['Walking_A',strikeClip(r)]
 }
 for(const [key,actions] of [...Object.entries(clips),['ninja-relaxed',clips.ninja]]){
   const id=variants[key]?'party-1':key.split('-')[0]
   const bytes=variants[key]||read(id),doc=documentOf(bytes)
   if(doc.buffers.some(x=>x.uri)||doc.images?.some(x=>x.uri))throw Error('external data')
   const record=await page.evaluate(async([id,actions,data,relax])=>{
     const B=BABYLON,V=B.Vector3,{identify,frameAt,compatible,weightsOf,transferClip}=await import('/character-rig.mjs')
     const engine=new B.Engine(document.querySelector('canvas'),true,{preserveDrawingBuffer:true})
     const scene=new B.Scene(engine)
     try{
       scene.useRightHandedSystem=true
       scene.clearColor=new B.Color4(.09,.12,.16,1)
       const camera=new B.ArcRotateCamera('review',1.25,1.33,4,V.Zero(),scene)
       camera.minZ=.001;camera.maxZ=10000
       const light=new B.HemisphericLight('sky',new V(1,1,.5),scene);light.intensity=1.65
       const asset=await B.SceneLoader.LoadAssetContainerAsync('','data:base64,'+data,scene,null,'.glb')
       asset.addAllToScene();asset.animationGroups.forEach(g=>g.stop())
       const profile=identify(asset)
       if(profile.id!==id||!compatible(asset,asset))throw Error(id+' profile '+profile.id)
       const root=asset.meshes[0],{min,max}=root.getHierarchyBoundingVectors(),size=max.subtract(min).length()
       camera.target=min.add(max).scale(.5);camera.radius=size*1.6
       if(id==='party-1'){
         const sword=actions[1].startsWith('2H')?'2H_Sword':'1H_Axe'
         const prop=scene.getNodeByName(sword)
         if(!prop||!prop.getDescendants(false).concat(prop).some(m=>m.getTotalVertices?.()>0))throw Error('weapon not attached')
       }
       let rigs=[]
       if(id==='ninja'){
         const kit=await import('/classic-motion.mjs')
         rigs=kit.bindCast(B,scene,asset,min,max,await kit.loadFinal04MaykLibrary(),'mayk')
       }
       const meshes=asset.meshes.filter(m=>m.skeleton&&m.getTotalVertices())
       if(!meshes.length)throw Error('no skin')
       const adjusted=relax?(await import('/premium-weights.mjs')).relaxMayk(meshes[0]):0
       const {bad,vertices}=weightsOf(asset)
       const result={profile,vertices,bad,adjusted,actions:[],scarf:rigs.some(r=>!!r.scarf),frame:null}
       if(id==='fox'){
         const copy=await B.SceneLoader.LoadAssetContainerAsync('','data:base64,'+data,scene,null,'.glb')
         const walk=asset.animationGroups.find(g=>g.name==='walk')
         const cloned=transferClip(asset,copy,walk)
         result.transferred=cloned.targetedAnimations.length
         if(cloned.targetedAnimations.some((t,i)=>t.target===walk.targetedAnimations[i].target))throw Error('source leak')
         cloned.dispose();copy.dispose()
       }
       for(const action of actions){
         const g=asset.animationGroups.find(g=>g.name.split('|').pop()===action)
         if(!g)throw Error('missing '+action)
         g.start(false);g.pause()
         let first,peak=0,stretch=1,minY=Infinity,maxY=-Infinity,socketMin=Infinity,socketMax=0
         let gap=0,scarfMotion=0,scarfBase=null,worst=null
         const t0=performance.now()
         for(const phase of [0,.16,.32,.48,.64,.8,.98]){
           g.goToFrame(frameAt(g,phase))
           for(const r of rigs){
             r.slashing=action.includes('Attack')
             r.scarfMotion={time:phase,speed:action.includes('Walk')?.7:0,turn:0,strike:r.slashing,strikePhase:phase,dead:action==='Death01'}
           }
           if(phase===0)await scene.whenReadyAsync()
           scene.render()
           if(id==='ninja'){
             const prop=scene.getTransformNodeByName('Kitsune • crescent')
             gap=Math.max(gap,prop?.metadata?.gap||0)
             const tip=rigs[0].sk.bones.find(b=>b.name==='scarf-0-tip')
             if(tip){
               const q=tip.getRotationQuaternion()
               scarfBase??=q.clone()
               scarfMotion=Math.max(scarfMotion,1-Math.abs(B.Quaternion.Dot(q,scarfBase)))
             }
           }
           if(!scene.getActiveIndices())throw Error('blank '+id)
           if(action===actions[1]&&phase===.48)result.frame=engine.getRenderingCanvas().toDataURL()
           const pose=meshes.map(m=>m.getPositionData(true,true))
           if(!first)first=pose.map(p=>p.slice())
           let low=Infinity
           for(let k=0;k<meshes.length;k++){
             const p=pose[k],m=meshes[k],ix=m.getIndices(),rest=m.getVerticesData('position'),mat=m.getWorldMatrix().m
             if(!p.every(Number.isFinite))throw Error('invalid '+id)
             for(let i=0;i<p.length;i+=3){
               low=Math.min(low,p[i]*mat[1]+p[i+1]*mat[5]+p[i+2]*mat[9]+mat[13])
               peak=Math.max(peak,Math.hypot(p[i]-first[k][i],p[i+1]-first[k][i+1],p[i+2]-first[k][i+2]))
             }
             for(let i=0;i<ix.length;i+=3){
               for(let j=0;j<3;j++){
                 const a=3*ix[i+j],b=3*ix[i+(j+1)%3]
                 const length=v=>Math.hypot(v[a]-v[b],v[a+1]-v[b+1],v[a+2]-v[b+2])
                 const d=length(rest)
                 if(d>size*.002&&length(p)/d>stretch){stretch=length(p)/d;worst={mesh:k,edge:[a/3,b/3],phase}}
               }
             }
           }
           minY=Math.min(minY,low);maxY=Math.max(maxY,low)
           if(id==='ronin'){
             const span=V.Distance(...['FX_BladeBase','FX_BladeTip'].map(n=>scene.getNodeByName(n).absolutePosition))
             socketMin=Math.min(span,socketMin);socketMax=Math.max(span,socketMax)
           }
         }
         result.actions.push({action,peak,stretch,worst,...id==='ninja'?{gap,scarfMotion}:{},floorRange:(maxY-minY)/size,elapsedMs:performance.now()-t0,...id==='ronin'?{socketMin,socketMax}:{}})
         g.stop()
       }
       return result
     }finally{scene.dispose();engine.dispose()}
   },[id,actions,bytes.toString('base64'),key==='ninja-relaxed'])
   const png=Buffer.from(record.frame.split(',')[1],'base64');delete record.frame
   fs.writeFileSync(path.join(out,key+'.png'),png)
   results[key]={...record,sha256:hash(bytes),image:hash(png)}
   console.log(id,record.vertices,record.bad,record.actions.map(a=>a.peak.toFixed(3)))
 }
 fs.writeFileSync(path.join(out,'characters.json'),JSON.stringify({art:'HOLD',party:hash(party),bank:hash(bank),recipes:32,results},null,2))
}
