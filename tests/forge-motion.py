"""Run with arena/ served at http://localhost:8055."""

from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path="/usr/bin/chromium",
        args=["--no-sandbox", "--enable-unsafe-swiftshader"],
    )
    page = browser.new_page()
    page.goto("http://localhost:8055/forge/index.html")
    page.wait_for_selector("#editor")
    print(page.evaluate("""async()=>{
 const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js')
 const T=await import('../vendor/three.module.js')
 const {generate,bake,validate}=await import('./recipe.mjs')
 const buffer=await (await fetch('party.glb')).arrayBuffer()
 const r=generate('A')
 if(JSON.stringify(r)!==JSON.stringify(generate('A')))throw Error('seed')
 for(const bad of [{version:2},{weapon:'bogus'},{hero:[100,1,-1]},{companion:[15.5,14.5,0]},{Eyes:101}]){
 let rejected=false
 try{validate({...r,...bad})}catch{rejected=true}
 if(!rejected)throw Error(JSON.stringify(bad))
 }
 let log=[]
 for(const [suit,weapon] of [['Barbarian','1H_Axe'],['Knight','1H_Sword']]){
 const model=await new GLTFLoader().parseAsync(bake(buffer,{...r,armor:suit,head:suit,weapon,Eyes:100,Body:100,Face:100}),'')
 const root=model.scene,arm=root.getObjectByName(suit+'_ArmRight'),blade=root.getObjectByName(weapon),head=root.getObjectByName(suit+'_Head')
 const mixer=new T.AnimationMixer(root)
 root.updateMatrixWorld(true)
 const grip=blade.matrix.clone()
 const sample=()=>arm.getVertexPosition(0,new T.Vector3()).applyMatrix4(arm.matrixWorld)
 let movement=0,drift=0
 if(!arm.isSkinnedMesh||!head.material.map||!blade.material.map||!head.morphTargetInfluences.every(x=>x===1)||blade.parent.name!=='handslotr')throw Error(blade.parent.name+' '+head.morphTargetInfluences)
 for(const name of ['Idle','Walking_A','Running_A','1H_Melee_Attack_Chop','Hit_A','Death_A']){
 const clip=T.AnimationClip.findByName(model.animations,name)
 mixer.stopAllAction();mixer.clipAction(clip).play()
 let initial,delta=0
 for(let i=0;i<30;i++){
 mixer.update(clip.duration/30);root.updateMatrixWorld(true)
 const v=sample();initial??=v;delta=Math.max(delta,v.distanceTo(initial))
 const local=blade.parent.matrixWorld.clone().invert().multiply(blade.matrixWorld)
 drift=Math.max(drift,...local.elements.map((v,i)=>Math.abs(v-grip.elements[i])))
 }
 if(!(delta>.0001))throw Error(name+' static')
 movement=Math.max(movement,delta)
 }
 const eye=head.geometry.morphAttributes.position[0]
 const max=Math.max(...eye.array)
 if(!(drift<1e-5&&max>.001))throw Error('grip/morph '+drift+' '+max)
 log.push({suit,movement,drift,max,clips:model.animations.length})
 }
 return log
 }"""))
    browser.close()
