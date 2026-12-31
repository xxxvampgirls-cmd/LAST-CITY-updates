import test from 'node:test'
import assert from 'node:assert/strict'
import B from 'babylonjs'
import {premiumEffects} from './premium-effects.mjs'

function sceneFX(){
 const engine=new B.NullEngine(),scene=new B.Scene(engine)
 scene.activeCamera=new B.FreeCamera('eye',new B.Vector3(0,80,-80),scene)
 return {scene,engine,fx:premiumEffects(B,scene)}
}
const hero={id:1,x:10,y:20,angle:.3,attack:.8}
const ult={a:{x:40,y:47},mode:'ultimate',reach:160,windup:.3,max:.86,life:.89}
test('events, socket lookup, hidden heroes, expiry and active stream sizes',()=>{
 const {fx,engine,scene}=sceneFX()
 try{
   const root=new B.TransformNode('rig',scene)
   for(const name of ['FX_BladeBase','FX_BladeTip']){
     const socket=new B.TransformNode(name,scene)
     socket.position.set(10,15,name.endsWith('Tip')?25:20);socket.parent=root
   }
   const render=(heroes,combatFx=[])=>fx.live({heroes,combatFx,time:2},new Map([[1,{root}]]),()=>0)
   assert.deepEqual(render([hero]).flags,['blade'])
   assert.deepEqual(render([{...hero,dead:true},{...hero,stealthAlpha:0}]).flags,[])
   assert.equal(fx.mesh.isEnabled(),false)
   const p=render([{...hero,dash:true,cast:.7,hit:.5}],[ult,{a:ult.a,b:{x:1,y:2},life:.7,w:3}])
   assert.deepEqual(p.flags,['windup','ray','cast','dash','hit','blade'])
   assert.equal(p.bytes,p.triangles*72)
   assert.deepEqual(render([],[{...ult,life:.3}]).flags,['ultimate'])
   assert.equal(render([],[{...ult,life:0}]).bytes,0)
   const max=render(Array(10).fill(hero),Array(48).fill(ult))
   assert.ok(max.bytes<=4096*36&&max.bytes>0)
   assert.equal(render([]).triangles,0)
 }finally{engine.dispose()}
})
