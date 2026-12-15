// Evolution only. The pinned Babylon bundle registers the glTF 2.0 plugin.
window.EVO_ASSETS = function(B, scene) {
  const V = B.Vector3, cache = new Map(), batches = new Map(), levels = [];
  const stats = {loaded:0, instances:0, clips:0, errors:[], zoom:0};
  const paint = new B.StandardMaterial('World • vertex pigments', scene);
  paint.diffuseColor = new B.Color3(.95,.95,.95);
  paint.specularColor = B.Color3.Black();
  paint.freeze();
  const doors=[];
  let opening=0;
  const queue = [];
  let active = 0;
  function pump() {
    while (active < 4 && queue.length) {
      active++;
      queue.shift()().finally(()=>{active--;pump()});
    }
  }
  async function decode(path) {
    const container = await B.SceneLoader.LoadAssetContainerAsync('assets/world/',path+'.glb',scene,undefined,'.glb');
    const meshes = container.meshes.filter(m=>m.getTotalVertices());
    const lo = new V(Infinity,Infinity,Infinity), hi = lo.scale(-1);
    for (const m of meshes) {
      m.computeWorldMatrix(true);
      const box = m.getBoundingInfo().boundingBox;
      lo.minimizeInPlace(box.minimumWorld);
      hi.maximizeInPlace(box.maximumWorld);
      // StandardMaterial uses display-space colors, glTF stores linear RGB.
      const colors=m.getVerticesData('color');
      if(colors){
        const rgb=Float32Array.from(colors),stride=rgb.length/m.getTotalVertices();
        for(let i=0;i<rgb.length;i++)if(i%stride!==3)rgb[i]=Math.pow(rgb[i],1/2.2);
        m.setVerticesData('color',rgb,false,stride);
      }
      if(path==='Water/River' && m.name==='River_body'){
        // Tile the six-metre channel without the embedded rocks crossing bridge decks.
        const p=m.getVerticesData('position'), indices=m.getIndices(), surface=[];
        const corner=i=>Math.abs(p[3*i])===2&&Math.abs(p[3*i+2])===3;
        for(let i=0;i<indices.length;i+=3){
          const a=indices[i],b=indices[i+1],c=indices[i+2];
          if(corner(a)&&corner(b)&&corner(c))surface.push(a,b,c);
        }
        if(surface.length!==36)throw Error('Unexpected river topology');
        m.setIndices(surface);
      }
      m.material = paint;
      m.isPickable = m.isVisible = false;
      if (!scene.meshes.includes(m)) scene.addMesh(m);
    }
    if (!meshes.length) throw Error('Empty GLB');
    // One animation timeline per model. All copies share the local pose.
    for (const group of container.animationGroups) {
      group.start(true);
      if(path==='Walls/Gate')doors.push(group);
      stats.clips++;
    }
    const sources = meshes.map(m=>{
      const position=m.position.clone(), rotation=m.rotationQuaternion?.clone();
      if (container.animationGroups.length) scene.onBeforeRenderObservable.add(()=>{
        position.copyFrom(m.position);
        if(rotation) rotation.copyFrom(m.rotationQuaternion);
      });
      return {m,position,rotation};
    });
    scene.onDisposeObservable.addOnce(()=>container.dispose());
    stats.loaded++;
    if(path==='Water/River')return {sources,size:new V(4,.14,6),bottom:0};
    return {sources,size:hi.subtract(lo),bottom:lo.y};
  }
  function get(path) {
    if (!cache.has(path)) {
      cache.set(path,new Promise(resolve=>{
        queue.push(async()=>{
          try {resolve(await decode(path))}
          catch(err){stats.errors.push(path); console.error('Evolution GLB',path,err);resolve(null)}
        });
      }));
      pump();
    }
    return cache.get(path);
  }
  function spawn(model,path,[x,z,w,h,d,yaw=0,y=0],parent) {
    const root = new B.TransformNode(path,scene);
    root.parent = parent;
    const size=model.size, sy=h/size.y;
    root.position.set(x,y-model.bottom*sy,z);
    root.rotation.y=yaw;
    // Blender exports a flat, Y-up glTF. Reproduce the loader's handedness node.
    root.scaling.set((w?w/size.x:sy),sy,d?d/size.z:sy);
    const conversion=new B.TransformNode('glTF basis',scene);
    conversion.parent=root;
    const basis=model.sources[0].m.parent;
    if(basis){
      conversion.scaling.copyFrom(basis.scaling);
      conversion.rotationQuaternion=basis.rotationQuaternion?.clone()||null;
      conversion.rotation.copyFrom(basis.rotation);
    }
    for(const {m,position,rotation} of model.sources){
      const copy=m.createInstance(path);
      copy.parent=conversion;
      copy.position=position;
      if(rotation) copy.rotationQuaternion=rotation;
      copy.isVisible=true;
      copy.isPickable=false;
      if(parent?.name.startsWith('Near ')&&!rotation&&!path.startsWith('Water/'))copy.freezeWorldMatrix();
    }
    if(parent?.name.startsWith('Near ')){
      root.freezeWorldMatrix();
      conversion.freezeWorldMatrix();
    }
    stats.instances++;
    return root;
  }
  function record(path,pose,generate) {
    if(!batches.has(path))batches.set(path,{poses:[],chunks:new Map()});
    const batch=batches.get(path);
    batch.poses.push(pose);
    generate(batch.chunks);
  }
  function level(items,fallback,cutoff) {
    Promise.all(items.map(([path])=>get(path))).then(models=>{
      if(models.some(m=>!m)||scene.isDisposed)return;
      const group=new B.TransformNode('Near '+cutoff,scene);
      items.forEach(([path,poses],i)=>{
        for(const pose of poses)spawn(models[i],path,pose,group);
      });
      let previous;
      function update(zoom){
        const near=previous===undefined?zoom<cutoff:previous?zoom<cutoff+8:zoom<cutoff-8;
        if(previous===near)return;
        previous=near;
        group.setEnabled(near);
        for(const mesh of fallback)mesh.setEnabled(!near);
      }
      levels.push(update);
      update(scene.activeCamera.orthoTop||14);
    });
  }
  function install(bake,river){
    // Recombine distant geometry by spatial cell, regardless of GLB variant.
    const tiers=new Map();
    for(const [path,batch] of batches){
      const cutoff=path.startsWith('Flora/')?23:path.startsWith('Trees/')?160:180;
      if(!tiers.has(cutoff))tiers.set(cutoff,{items:[],cells:new Map()});
      const {items,cells}=tiers.get(cutoff);
      items.push([path,batch.poses]);
      for(const [key,data] of batch.chunks){
        if(!cells.has(key))cells.set(key,{p:[],i:[],c:[]});
        const cell=cells.get(key),offset=cell.p.length/3;
        for(const i of data.i)cell.i.push(i+offset);
        for(const n of data.p)cell.p.push(n);
        for(const c of data.c)cell.c.push(c);
      }
    }
    for(const [cutoff,{items,cells}] of tiers)level(items,bake('Far '+cutoff,cells),cutoff);
    batches.clear();
    const water=[];
    for(let x=-85;x<90;x+=10)water.push([x,0,7.6,.12,10,Math.PI/2,-.085]);
    level([['Water/River',water]],[river],180);
  }
  function actor(o,v){
    const core=o.kind==='core', tower=o.kind==='tower', wood=o.type==='wood';
    const spec={
      core:['Buildings/Temple2',6.3,7.8,5.6,'Ruins/Temple2_Ruin'],
      tower:['Defense/Tower'+(1+o.team+2*o.rank),4.5,6.1,4.3,'Walls/StoneRuin'],
      fence:['Walls/WoodFence',.26,1.12,2,'Walls/WoodRuin'],
      wall:['Walls/StoneWall',2,1.25,1,'Walls/StoneRuin'],
      gun:['Defense/Cannon5',2,1.55,2,'Walls/StoneRuin'],
      resource:[wood?'Resources/Timber':'Resources/Jade',1.9,wood?.9:1.28,1.4]
    }[o.kind];
    if(!spec)return;
    const [path,w,h,d,ruin]=spec;
    const original=v.root.getChildMeshes().filter(m=>m.name!=='Tower contact'&&m.name!=='Battlement seal');
    get(path).then(model=>{
      if(!model||v.root.isDisposed())return;
      const fence=o.kind==='fence';
      v.model=spawn(model,path,[0,0,fence?d:w,h,fence?w:d,fence?Math.PI/2:o.team?Math.PI:0],v.root);
      for(const mesh of original)mesh.setEnabled(false);
    });
    if(ruin)v.onDeath=()=>{
      v.onDeath=null;
      get(ruin).then(model=>{
        if(model&&!v.root.isDisposed()&&o.hp<=0)
          v.ruin=spawn(model,ruin,[o.x,o.z,o.kind==='fence'?d:w,core?2.4:tower?1.45:.48,o.kind==='fence'?w:d,v.root.rotation.y+(o.kind==='fence'?Math.PI/2:0)],null);
      });
    };
  }
  return {record,install,actor,stats,tick(player){
    if(doors.length&&player){
      const near=Math.abs(player.x)<6&&Math.abs(Math.abs(player.z)-64)<6;
      const target=near?1:0;
      opening+=(target-opening)*Math.min(1,scene.getEngine().getDeltaTime()*.007);
      for(const leaf of doors){
        leaf.pause();
        leaf.goToFrame(leaf.from+(leaf.to-leaf.from)*opening*.5);
      }
    }
    const zoom=scene.activeCamera.orthoTop||14;
    if(zoom!==stats.zoom){stats.zoom=zoom;for(const update of levels)update(zoom)}
  }};
};
