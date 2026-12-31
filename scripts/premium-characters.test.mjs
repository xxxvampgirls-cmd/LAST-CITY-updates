import test from 'node:test'
import assert from 'node:assert/strict'
import B from 'babylonjs'
import {identify,compatible,poseRotation,frameAt,weightsOf,materialChoice} from '../arena/character-rig.mjs'
import {generate,validate,strikeClip} from '../arena/forge/recipe.mjs'
import {footPath,strideMotion} from '../arena/classic-feet.mjs'
test('no gameplay fields from saved or legacy recipes',()=>{
 const clean=generate('Fox')
 assert.deepEqual(validate({...clean,hero:[100,0,0],companion:[1,2,27],speed:5,hitbox:50,damage:300}),clean)
 assert.throws(()=>validate({...clean,Body:101}))
 assert.throws(()=>validate({...clean,weapon:'../../x'}))
 assert.throws(()=>validate({...clean,rig:'fox'}))
 assert.throws(()=>strikeClip({...clean,weapon:'2H_Sword',shield:'Round_Shield'}))
 assert.equal(strikeClip({...clean,weapon:'2H_Sword',shield:'—'}),'2H_Melee_Attack_Chop')
 assert.deepEqual(JSON.parse(JSON.stringify(clean)),clean)
 const a=materialChoice(12),b=materialChoice(12)
 for(let i=0;i<25;i++)assert.equal(a(),b())
})
test('editor interpolates across +/-179 degrees without swinging through zero',()=>{
 const a=179*Math.PI/180
 assert.ok(Math.abs(poseRotation(B,[0,a,0],[0,-a,0],.5).y)>.999)
 assert.equal(frameAt({from:30,to:75},2),75)
 assert.throws(()=>frameAt({from:0,to:75},NaN))
})
test('unknown skeleton and invalid influences fail closed',()=>{
 const s={skeletons:[{bones:[{name:'Hips'}]}]}
 assert.equal(identify(s).id,'unknown')
 assert.equal(compatible(s,s),false)
 const m={skeleton:s.skeletons[0],getTotalVertices:()=>1,getVerticesData:n=>({matricesWeights:[1,0,0,0],matricesIndices:[9,0,0,0]})[n]}
 assert.equal(weightsOf({meshes:[m]}).bad,1)
})
test('Classic planted foot cancels root travel and lateral steps stay lateral',()=>{
 for(const run of [0,1]){
   const p=footPath(.1,2,run,1),q=footPath(.2,2,run,1)
   assert.ok(p[2]&&q[2]&&Math.abs(q[0]-p[0]+.2)<1e-6)
 }
 const s=strideMotion({dx:0,dz:1,angle:0})
 assert.ok(Math.abs(s.side)>.99)
})
