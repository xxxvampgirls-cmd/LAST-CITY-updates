/** One skeleton per skin. Use the simulation clock so pause and slow motion stay in sync. */
export async function loadClassicRonin(B,scene) {
  const skins=new Map(),pending=new Set(),failed=new Set();
  const actor=new B.TransformNode('ClassicRonin',scene);
  let disposed=false,current,prevTime=-1,prevX,prevY,phase=0,yaw,action='Idle';
  const stats={switches:0,level:1,clips:0};
  async function load(level) {
    pending.add(level);
    let model;
    try {
      model=await B.SceneLoader.LoadAssetContainerAsync('./classic/', 'Ronin_LVL'+level+'_v109_Lite.glb', scene);
      if(disposed||scene.isDisposed){model.dispose();return;}
      const clips=new Map(model.animationGroups.map(g=>[g.name,g]));
      if(clips.size!==26)throw Error('Ronin clip count '+clips.size);
      const pivot=new B.TransformNode('Ronin tier '+level,scene);
      pivot.parent=actor;pivot.setEnabled(false);
      
      let triangles=0;
      for(const mesh of model.meshes){
        mesh.isPickable=false;
        triangles+=mesh.getTotalIndices()/3;
      }
      for(const m of model.materials)if(m.albedoColor){
        m.metallic=Math.min(.65,m.metallic??.35);
        m.roughness=Math.max(.38,m.roughness??.6);
      }
      model.addAllToScene();for(const n of [...model.rootNodes])n.parent=pivot;for(const g of clips.values())g.stop();
      skins.set(level,{model,pivot,clips,triangles,level,active:null,fade:null,id:null});
    }catch(e){model?.dispose();failed.add(level);throw e}finally{pending.delete(level)}
  }
  try{await load(1)}catch(e){actor.dispose();throw e}
  actor.scaling.setAll(33);
  function stop(s){
    if(!s)return;
    s.active?.stop();s.fade?.stop();s.active=s.fade=null;s.pivot.setEnabled(false)
  }
  function update(h,height=0){
    const tier=h.evolved?100:1;
    if(!skins.has(tier)&&!pending.has(tier)&&!failed.has(tier)) load(tier).catch(e=>console.warn('Ronin tier',e));
    const s=skins.get(tier)||skins.get(1);
    if(s!==current){stop(current);current=s;s.pivot.setEnabled(true);stats.level=s.level;stats.clips=s.clips.size}
    const t=h.time,dt=prevTime<0?0:Math.min(.12,Math.max(0,t-prevTime));
    const dist=dt?Math.hypot(h.x-prevX,h.y-prevY):0;
    prevX=h.x;prevY=h.y;prevTime=t;
    const speed=dt?dist/dt:0,target=Math.PI/2-h.angle;
    if(!Number.isFinite(yaw)||!dt&&t<.1)yaw=target;
    yaw+=Math.atan2(Math.sin(target-yaw),Math.cos(target-yaw))*(1-Math.exp(-dt*(h.motion?28:16)));
    actor.rotation.y=yaw;actor.position.set(h.x,height,h.y);
    const move=h.walk||speed>10;
    action=h.dead?'Death':h.motion||(move?(speed>245?'Sprint':speed>70?'Run':'Walk'):h.guard?'CombatIdle':'Idle');
    const g=s.clips.get(action)||s.clips.get('Idle');
    const id=h.motion||h.dead?h.motionId:0;
    if(s.active!==g||id!==s.id){
      if(s.fade){s.fade.stop();s.fade=null}
      if(s.active&&s.active!==g)s.fade=s.active;
      s.active=g;s.id=id;s.changed=t;stats.switches++;
      if(!g.isStarted){g.start(false);g.pause()}
    }
    const fade=Math.min(1,(t-s.changed)/(h.motion?.09:.15));
    if(s.fade){s.fade.setWeightForAllAnimatables(1-fade);if(fade>=1){s.fade.stop();s.fade=null}}
    g.setWeightForAllAnimatables(s.fade?fade:1);
    const first=g.targetedAnimations[0].animation.getKeys()[0].frame;
    const duration=(g.to-first)/g.targetedAnimations[0].animation.framePerSecond;
    const stride={Walk:.96,Run:5.88,Sprint:8.88}[action];
    if(stride&&dist<60)phase+=dist/(33*stride*duration)*(action==='Walk'?1.15:action==='Run'?1.10:1);
    const u=h.motion||h.dead?Math.min(1,Math.max(0,1-h.left/h.duration)):stride?phase%1:(t-s.changed)/duration%1;
    g.goToFrame(first+(g.to-first)*u);
    // The game moves the actor. Cancel the clips' authored linear displacement at the pivot.
    const delta={Roll:[0,5],DodgeLeft:[.74,0],DodgeRight:[-.74,0],DodgeBackward:[0,-.753]}[action];
    s.pivot.position.set(delta?-delta[0]*u:0,0,delta?-delta[1]*u:0);
  }
  return {update,get action(){return action},get triangles(){return current?.triangles||0},get metrics(){return stats},
    hide(){stop(current);current=null;prevTime=-1;yaw=undefined},
    dispose(){disposed=true;for(const s of skins.values())s.model.dispose();actor.dispose();skins.clear()}};
}
