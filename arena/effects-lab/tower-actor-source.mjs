// Isolated effects-lab adapter, exact game-owned tower source. Input babylon-engine.mjs SHA256 5a49d3be17ad2736ea00704f34a91c02785974665cc04d638b6f9e3c3c7c0e07.
export async function createTowerActor(B,scene,assetBase){
 const [{pavilionShell,staticPavilionMaterial},{premiumTowerEaves,premiumPavilionMaterial},{premiumTowerCrown,compactCrownPart},{prepareNatureFortress},{replaceFortLabelTexture}]=await Promise.all(['tower-pavilion-shell.mjs','premium-pavilion.mjs','premium-pavilion-c.mjs','nature-fortress-art.mjs','fort-label-texture-attribution.mjs'].map(path=>import(new URL(path,assetBase).href)));
 const fortArt=await prepareNatureFortress(B,scene),textures=[],previewSakuraMap=true,mobile=true,ice=false,settings=new URLSearchParams('nature2=1&towerPavilion=Q');
 const natureTowerTiles=new Map();
 function applyNatureTowerPalette(m,n,team){
  if(!previewSakuraMap||!fortArt||settings.get('nature2')!=='1'||settings.get('natureTowerArt')==='0')return false;
  const palette={stone:[.67,.66,.62,2],edge:[.77,.72,.61,2],dark:team?[.42,.28,.26,1]:[.31,.42,.42,1],team:team?[.77,.31,.26,0]:[.31,.53,.75,0],trim:[.72,.58,.38,3]},v=palette[n];if(!v)return false;
  let t=natureTowerTiles.get(v[3]);if(!t){t=fortArt.trim.clone();t.name='Nature tower trim '+v[3];t.uScale=.476;t.vScale=.476;t.uOffset=(v[3]%2)*.5+.012;t.vOffset=Math.floor(v[3]/2)*.5+.012;natureTowerTiles.set(v[3],t);textures.push(t)}
  m.diffuseTexture=t;m.diffuseColor.set(v[0],v[1],v[2]);m.specularColor.set(.045,.045,.045);m.specularPower=22;return true;
 }
 function originalFort(key,team,base){
 const root=new B.TransformNode(key,scene),pivot=new B.TransformNode(key+'turret',scene);pivot.parent=root;
 const mat=(n,c,e=0)=>{let m=new B.StandardMaterial(key+n,scene);m.diffuseColor=B.Color3.FromHexString(c);m.emissiveColor=m.diffuseColor.scale(e*.55);m.specularColor=new B.Color3(.22,.22,.22);m.specularPower=48;if(!e&&!base&&applyNatureTowerPalette(m,n,team))return m;if(!e){let tex=new B.DynamicTexture(key+n+'painted',256,scene,true),ctx=tex.getContext();ctx.scale(.5,.5);ctx.fillStyle=c;ctx.fillRect(0,0,512,512);let seed=17;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}let grad=ctx.createLinearGradient(0,0,0,512);grad.addColorStop(0,'rgba(255,245,218,.24)');grad.addColorStop(.35,'rgba(255,255,255,.03)');grad.addColorStop(1,'rgba(10,20,32,.12)');ctx.fillStyle=grad;ctx.fillRect(0,0,512,512);for(let y=0;y<512;y+=128){ctx.fillStyle='rgba(15,24,35,.27)';ctx.fillRect(0,y,256,5);ctx.fillStyle='rgba(255,240,211,.35)';ctx.fillRect(0,y+5,256,3);for(let x=16;x<512;x+=96){ctx.fillStyle='rgba(10,20,30,.55)';ctx.beginPath();ctx.arc(x,y+17,5,0,7);ctx.fill();ctx.fillStyle='rgba(255,245,220,.5)';ctx.fillRect(x-2,y+14,4,2)}}for(let i=0;i<110;i++){let x=rand()*256,y=rand()*256;ctx.strokeStyle='rgba(230,220,195,.17)';ctx.lineWidth=1+rand()*2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+4+rand()*18,y-2-rand()*4);ctx.stroke()}for(let i=0;i<35;i++){let x=rand()*256,y=rand()*256,r=8+rand()*35,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(24,31,40,.13)');g.addColorStop(1,'rgba(24,31,40,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}tex.update();tex.anisotropicFilteringLevel=8;m.diffuseTexture=tex;m.diffuseColor=B.Color3.White()}return m};
 const stone=mat('stone',team===0?(base?'#9bc8d9':'#327eae'):(base?'#e5a59a':'#bd5146')),edge=mat('edge',base?'#fff0cf':'#e0cba1'),dark=mat('dark',team===0?(base?'#779eb8':'#24465f'):(base?'#bd8581':'#713b3c')),trim=mat('trim','#e8b95b'),flag=mat('team',team===0?'#25b9df':'#f16c50'),energy=mat('energy',team===0?'#78f2ff':'#ffad72',.8);
 if(base){for(const m of [stone,edge,dark,trim,flag]){m.emissiveColor=new B.Color3(.13,.13,.13);m.specularColor=new B.Color3(.12,.12,.12)}}
 const k=base?2.25:1;
 const pavilionProfile=previewSakuraMap&&!base&&fortArt&&settings.get('nature2')==='1'?settings.get('towerPavilion'):'off';
 const pavilionMats={stone,edge,dark,trim,team:flag};
 const pavilionStatic=(name,m)=>{const key=Object.entries(pavilionMats).find(([,v])=>v===m)?.[0];const standard=staticPavilionMaterial(name,key,['P','Q'].includes(pavilionProfile)?'B':pavilionProfile);return pavilionMats[pavilionProfile==='P'?premiumPavilionMaterial(name,standard):pavilionProfile==='Q'&&name==='belt'?'trim':standard]||m};

 function soften(o,w,h,d,r){let p=o.getVerticesData(B.VertexBuffer.PositionKind),norm=o.getVerticesData(B.VertexBuffer.NormalKind);for(let i=0;i<p.length;i+=3){let x=p[i],y=p[i+1],z=p[i+2],cx=Math.max(-w/2+r,Math.min(w/2-r,x)),cy=Math.max(-h/2+r,Math.min(h/2-r,y)),cz=Math.max(-d/2+r,Math.min(d/2-r,z)),dx=x-cx,dy=y-cy,dz=z-cz,l=Math.hypot(dx,dy,dz);if(l>1e-6){p[i]=cx+r*dx/l;p[i+1]=cy+r*dy/l;p[i+2]=cz+r*dz/l;norm[i]=dx/l;norm[i+1]=dy/l;norm[i+2]=dz/l}}o.setVerticesData(B.VertexBuffer.PositionKind,p);o.setVerticesData(B.VertexBuffer.NormalKind,norm);return o}
 function cyl(n,y,h,d1,d2,m,parent=root,x=0,z=0){let o;if(pavilionProfile==='Q'&&n==='turretCap'){const q=premiumTowerCrown(h*k,d1*k,d2*k);const part=(suffix,indices,material)=>{const mesh=new B.Mesh(key+n+suffix,scene),data=new B.VertexData();Object.assign(data,compactCrownPart(q,indices));data.applyToMesh(mesh);mesh.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;mesh.parent=parent;mesh.position.set(x*k,y*k,z*k);mesh.material=material;return mesh;};o=part('',q.roofIndices,flag);part('EaveTrim',q.trimIndices,trim);return o;}const shell=pavilionProfile==='P'&&(parent===root||n==='turretCap')?premiumTowerEaves(n,h*k,d1*k,d2*k):pavilionProfile==='C'&&parent===root?pavilionShell(n,h*k,d1*k,d2*k):null;if(shell){o=new B.Mesh(key+n,scene);const d=new B.VertexData();Object.assign(d,shell);d.applyToMesh(o);o.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;}else o=B.MeshBuilder.CreateCylinder(key+n,{height:h*k,diameterTop:d1*k,diameterBottom:d2*k,tessellation:24},scene);o.parent=parent;o.position.set(x*k,y*k,z*k);o.material=parent===root||pavilionProfile==='P'&&n==='turretCap'?pavilionStatic(n,m):m;return o}
 function box(n,x,y,z,w,h,d,m,parent=root){let o=B.MeshBuilder.CreateBox(key+n,{width:w*k,height:h*k,depth:d*k},scene);let rr=Math.min(w,h,d)*k*.14;if(rr>.35){o.dispose();let parts=[],pos=[],idx=[],uv=[],norm=[];let dims=[w*k,h*k,d*k],N=mobile?4:6;for(let axis=0;axis<3;axis++)for(let sign of [-1,1]){let u=(axis+1)%3,v=(axis+2)%3,start=pos.length/3;for(let a=0;a<=N;a++)for(let b=0;b<=N;b++){let p=[0,0,0];p[axis]=sign*dims[axis]/2;p[u]=(a/N-.5)*dims[u];p[v]=(b/N-.5)*dims[v];pos.push(...p);let nn=[0,0,0];nn[axis]=sign;norm.push(...nn);uv.push(a/N,b/N)}for(let a=0;a<N;a++)for(let b=0;b<N;b++){let q=start+a*(N+1)+b;if(sign<0)idx.push(q,q+N+1,q+1,q+1,q+N+1,q+N+2);else idx.push(q,q+1,q+N+1,q+1,q+N+2,q+N+1)}}o=new B.Mesh(key+n,scene);let vd=new B.VertexData();vd.positions=pos;vd.indices=idx;vd.normals=norm;vd.uvs=uv;vd.applyToMesh(o);soften(o,...dims,rr);o.overrideMaterialSideOrientation=B.Material.CounterClockWiseSideOrientation;}o.parent=parent;o.position.set(x*k,y*k,z*k);o.material=parent===root?pavilionStatic(n,m):m;return o}
 if(!base){cyl('foot',3,6,49,58,dark);cyl('plinth',8,5,48,54,edge);cyl('body',23,26,31,44,stone);cyl('belt',35,5,43,39,trim);cyl('deck',40,6,47,43,dark);
 for(let i=0;i<8;i++){let a=i*Math.PI/4,x=Math.cos(a)*20,z=Math.sin(a)*20;let p=box('armor'+i,x,22,z,10,24,5,i%2?edge:flag);p.rotation.y=-a+Math.PI/2;p.rotation.x=-.13;for(let side of [-1,1]){let bolt=cyl('bolt'+i+side,12,2,3,3,edge,root,x+Math.sin(a)*side*3,z-Math.cos(a)*side*3);bolt.rotation.z=Math.PI/2;bolt.rotation.y=-a;}let f=box('foot'+i,Math.cos(a)*24,7,Math.sin(a)*24,9,12,12,stone);f.rotation.y=-a;box('lamp'+i,Math.cos(a)*22,32,Math.sin(a)*22,2,2.5,1.5,energy)}
 for(let i=0;i<8;i++){let a=i*Math.PI/4;for(let y of [16,28]){let o=box('seam'+i+y,Math.cos(a)*21,y,Math.sin(a)*21,8,1.2,1.5,dark);o.rotation.y=-a+Math.PI/2}for(let j=0;j<3;j++){let o=box('rib'+i+j,Math.cos(a)*24,8+j*2,Math.sin(a)*24,7,1,2,edge);o.rotation.y=-a+Math.PI/2}}pivot.position.y=43*k;
 }
if(base){
const roofSnow=ice?mat("winter roofs","#c5d3d7"):null;if(roofSnow){roofSnow.specularColor.set(.055,.065,.07);roofSnow.emissiveColor.set(.045,.05,.055);}
pivot.position.y=12*k;
box('foundation',0,3,0,78,6,76,dark);box('plinth',0,8,0,74,5,72,edge);
function roof(n,y,w,h,parent,x=0,z=0){let pos=[],idx=[],uv=[],N=12;for(let j=0;j<=N;j++){let t=j/N,half=w/2*(1-.72*t);for(let i=0;i<4*N;i++){let side=Math.floor(i/N),u=(i%N)/N*2-1;let xx=side===0?u*half:side===1?half:side===2?-u*half:-half,zz=side===0?-half:side===1?u*half:side===2?half:-u*half;pos.push(xx*k,(h*(t*t-.5)+Math.pow(Math.abs(u),6)*2*(1-t))*k,zz*k);uv.push(i/(4*N),t)}}for(let j=0;j<N;j++)for(let i=0;i<4*N;i++){let a=j*4*N+i,b=j*4*N+(i+1)%(4*N),c=a+4*N,d=b+4*N;idx.push(a,b,c,b,d,c)}let o=new B.Mesh(key+n,scene),vd=new B.VertexData(),norm=[];B.VertexData.ComputeNormals(pos,idx,norm);vd.positions=pos;vd.indices=idx;vd.normals=norm;vd.uvs=uv;vd.applyToMesh(o);o.parent=parent;o.position.set(x*k,y*k,z*k);o.material=roofSnow||dark;o.material.backFaceCulling=false;for(let side=0;side<4;side++){let pts=[];for(let i=0;i<=N;i++){let u=i/N*2-1,half=w/2;pts.push(new B.Vector3((side===0?u*half:side===1?half:side===2?-u*half:-half)*k,(-h/2+Math.pow(Math.abs(u),6)*2)*k,(side===0?-half:side===1?u*half:side===2?half:-u*half)*k))}let e=B.MeshBuilder.CreateTube(key+n+'gold'+side,{path:pts,radius:.65*k,tessellation:6},scene);e.parent=o;e.material=trim;}return o}
box('keep',0,14,0,32,28,32,stone,pivot);box('keepUpper',0,36,0,23,15,23,flag,pivot);roof('lowerRoof',29,46,11,pivot);roof('upperRoof',47,34,11,pivot);cyl('crystalSocket',54,4,9,13,trim,pivot);
for(let side of [-1,1]){box('sideWall'+side,side*30,20,0,6,20,57,edge);box('sideTrim'+side,side*30,31,0,8,3,59,flag);box('rearWall'+side,side*15,20,-30,30,20,6,edge);box('frontWall'+side,side*21,20,30,20,20,6,edge);for(let x of [-9,9]){box('window'+side+x,x,16,side*16.5,4,8,1,energy,pivot)}}
box('gateFrame',0,22,31,22,24,6,trim);box('gate',0,21,34.5,16,20,2,dark);for(let x of [-6,-3,0,3,6])box('gateRib'+x,x,21,36,1,19,1,edge);roof('gateRoof',37,29,8,root,0,31);for(let i=0;i<5;i++)box('step'+i,0,1+i,42-i*2,24,2+i*2,5,edge);
for(let x of [-29,29])for(let z of [-29,29]){box('corner'+x+z,x,25,z,15,29,15,stone);box('cornerBand'+x+z,x,36,z,17,3,17,trim);roof('cornerRoof'+x+z,44,24,10,root,x,z);box('cornerUpper'+x+z,x,48,z,10,8,10,flag);roof('cornerTop'+x+z,55,17,8,root,x,z);box('cornerLight'+x+z,x,28,z+Math.sign(z)*8,3,8,1,energy);}
}
 else{cyl('bearing',3,6,32,36,edge,pivot);cyl('turretArmor',10,15,24,34,flag,pivot);cyl('turretCap',18,5,20,26,stone,pivot);box('rearMechanism',0,10,-13,19,12,10,dark,pivot);for(let x of [-12,12]){box('hinge'+x,x,9,0,5,9,15,edge,pivot);for(let j=0;j<3;j++)box('vent'+x+j,x,12,-8+j*5,6,2,2,dark,pivot);}for(let x of [-8,8]){let gun=cyl('barrel'+x,13,42,6,9,dark,pivot,x,18);gun.rotation.x=Math.PI/2;let muzzle=cyl('muzzle'+x,13,6,9,10,edge,pivot,x,38);muzzle.rotation.x=Math.PI/2;let hole=cyl('bore'+x,13,1,6,6,dark,pivot,x,42);hole.rotation.x=Math.PI/2}box('vent',0,21,-4,8,2,7,trim,pivot);for(let x of [-8,8]){let collar=cyl('collar'+x,13,5,11,11,stone,pivot,x,9);collar.rotation.x=Math.PI/2;let sleeve=cyl('sleeve'+x,13,12,8,10,edge,pivot,x,20);sleeve.rotation.x=Math.PI/2;}}
 if(!base){for(let x of [-8,8]){for(let z of [15,25,34]){let ring=cyl('ring'+x+z,13,1.5,9,9,trim,pivot,x,z);ring.rotation.x=Math.PI/2}for(let j=0;j<4;j++)box('cooling'+x+j,x,19,-8+j*3,5,1.5,1,dark,pivot)}for(let x of [-15,15]){let piston=cyl('piston'+x,8,17,3,4,edge,pivot,x,-4);piston.rotation.x=Math.PI/2;}}let banners=[];if(base){for(let x of [-29,29]){cyl('flagpole'+x,67,22,1,1,trim,root,x,29);let banner=box('banner'+x,x+4,72,29,8,13,.45,flag);banners.push(banner);box('bannerMark'+x,x+4,72,29.4,2,6,.5,trim);for(let z of [-29,29]){box('lanternFrame'+x+z,x,18,z+Math.sign(z)*9,5,7,4,trim);box('lantern'+x+z,x,18,z+Math.sign(z)*11,3,5,1,energy)}}}let upgrades=[];if(!base){for(let l=2;l<=5;l++){let group=new B.TransformNode(key+'upgrade'+l,scene);group.parent=root;for(let i=0;i<4;i++){let a=i*Math.PI/2+l*.2;let p=box('upgradePlate'+l+i,Math.cos(a)*(23+l),12+l*5,Math.sin(a)*(23+l),7+l,8+l*2,5,l%2?trim:flag,group);p.rotation.y=-a+Math.PI/2;}if(l>=4)cyl('upgradeRing'+l,37+l,2,48+l,48+l,trim,group);if(l>=3){let gunGroup=new B.TransformNode(key+'weaponUpgrade'+l,scene);gunGroup.parent=pivot;for(let x of [-8,8]){let sleeve=cyl('upgradeWeapon'+l+x,13,5+l,9+l,9+l, l===5?energy:trim,gunGroup,x,25+l*2);sleeve.rotation.x=Math.PI/2;}upgrades.push({group:gunGroup,l});}upgrades.push({group,l});}}let gem=B.MeshBuilder.CreatePolyhedron(key+'core',{type:1,size:base?7:4.2},scene);gem.parent=root;gem.position.y=(base?74:76)*k;let crystal=new B.StandardMaterial(key+'crystal',scene);gem.material=crystal;gem.scaling.y=1.35;let guns=pivot.getChildMeshes().filter(m=>/barrel|muzzle|bore|collar|sleeve|ring|upgradeWeapon/.test(m.name)).map(m=>({m,z:m.position.z}));let flashMat=new B.StandardMaterial(key+'flash',scene);flashMat.emissiveColor=new B.Color3(1,.65,.12);flashMat.disableLighting=true;let flashes=base?[]:[-8,8].map(x=>{let f=B.MeshBuilder.CreateSphere(key+'flash'+x,{diameter:12,segments:8},scene);f.parent=pivot;f.position.set(x,13,46);f.material=flashMat;f.setEnabled(false);return f});let label=B.MeshBuilder.CreatePlane(key+'level',{width:18,height:9},scene);label.parent=root;label.position.y=(base?85:87)*k;label.billboardMode=B.Mesh.BILLBOARDMODE_ALL;let lt=new B.DynamicTexture(key+'leveltex',{width:256,height:128},scene,true),lm=new B.StandardMaterial(key+'levelmat',scene);lm.diffuseTexture=lt;lt.hasAlpha=true;lm.useAlphaFromDiffuseTexture=true;lm.disableLighting=true;lm.emissiveColor=B.Color3.White();label.material=lm;return {root,pivot,gem,energy,base,crystal,guns,flashes,lt,label,lastLevel:0,upgrades,banners,parts:root.getChildMeshes().filter(x=>/armor|foot|seam|rib|bolt|lamp/.test(x.name)).map((mesh,i)=>({mesh,i,pos:mesh.position.clone(),rot:mesh.rotation.clone()}))};
 }
 // Assemble one detailed source per team. Only labels and health gems need individual materials.
 const fortTemplates=new Map();
 function makeFort(key,team,base){
   const src=fortTemplates.get(team);
   if(!src||base){
     const model=originalFort(key,team,base);
     const buckets=new Map();
     for(const mesh of model.root.getChildMeshes()){
       if(mesh.parent!==model.root||mesh===model.gem||mesh===model.label||model.banners.includes(mesh))continue;
       const id=mesh.material.uniqueId+'-'+mesh.sideOrientation;
       if(!buckets.has(id))buckets.set(id,[]);
       buckets.get(id).push(mesh);
     }
     for(const [id,meshes] of buckets){
       if(meshes.length<2)continue;
       const merged=B.Mesh.MergeMeshes(meshes,true,true);
       if(!merged)continue;merged.name=key+' shell '+id;merged.parent=model.root
     }
     // Merge rigid details in turret-local coordinates. Moving pieces retain their transforms.
     if(!base){
       const skip=new Set([...model.guns.map(g=>g.m),...model.flashes,...model.banners]);
       const y=model.pivot.position.y;
       model.pivot.position.y=0;model.pivot.computeWorldMatrix(true);
       buckets.clear();
       for(const mesh of model.pivot.getChildMeshes(true)){
         if(skip.has(mesh)||!mesh.material)continue;
         const id=mesh.material.uniqueId+'-'+mesh.sideOrientation;
         if(!buckets.has(id))buckets.set(id,[]);
         buckets.get(id).push(mesh)
       }
       for(const meshes of buckets.values())if(meshes.length>1){
         const merged=B.Mesh.MergeMeshes(meshes,true,true);
         if(merged)merged.parent=model.pivot
       }
       // Keep independent recoil transforms while grouping all fixed details on the same side.
       buckets.clear();
       for(const g of model.guns)if(g.m.parent===model.pivot){
         const id=[g.m.material.uniqueId,g.m.sideOrientation,Math.sign(g.m.position.x)].join('/');
         if(!buckets.has(id))buckets.set(id,[]);
         buckets.get(id).push(g.m)
       }
       for(const meshes of buckets.values())if(meshes.length>1){
         const side=Math.sign(meshes[0].position.x),merged=B.Mesh.MergeMeshes(meshes,true,true);
         if(!merged)continue;
         merged.parent=model.pivot;
         model.guns=model.guns.filter(g=>!meshes.includes(g.m));
         model.guns.push({m:merged,z:0,side})
       }
       model.pivot.position.y=y;model.pivot.computeWorldMatrix(true)
     }
     model.parts=[];
     if(!base){
       model.bindPose=new Map(model.root.getDescendants().map(n=>[n,[n.position.clone(),n.rotation.clone(),n.scaling.clone()]]));
       fortTemplates.set(team,model)
     }
     return model
   }
   const root=new B.TransformNode(key,scene),nodes=new Map([[src.root,root]]);
   function copy(o,parent){
     const unique=o===src.gem||o===src.label;
     const n=unique?o.clone(key+o.name,parent,true):o instanceof B.Mesh?o.createInstance(key+o.name):new B.TransformNode(key+o.name,scene);
     nodes.set(o,n);n.parent=parent;
     const [position,rotation,scaling]=src.bindPose.get(o);
     n.position.copyFrom(position);n.rotation.copyFrom(rotation);n.scaling.copyFrom(scaling);
     if(o.rotationQuaternion)n.rotationQuaternion=o.rotationQuaternion.clone();
     if(unique)n.material=o.material.clone(key+o.name);
     for(const child of o.getChildren())copy(child,n);
   }
   for(const child of src.root.getChildren())copy(child,root);
   const get=node=>nodes.get(node),label=get(src.label),gem=get(src.gem);
   const lt=new B.DynamicTexture(key+'leveltex',{width:256,height:128},scene,true);
   if(previewSakuraMap)replaceFortLabelTexture(scene,src.label.material,label.material,lt);else{lt.hasAlpha=true;label.material.diffuseTexture=lt;}
   const guns=src.guns.map(({m,z,side})=>({m:get(m),z,side}));
   for(const g of guns)g.m.position.z=g.z;
   return {root,base,pivot:get(src.pivot),gem,energy:src.energy,crystal:gem.material,guns,
     flashes:src.flashes.map(get),lt,label,lastLevel:0,parts:[],
     upgrades:src.upgrades.map(({group,l})=>({group:get(group),l})),banners:src.banners.map(get)}
 }

 const model=makeFort('effects-lab-tower-',0,false);for(const u of model.upgrades)u.group.setEnabled(false);model.label.setEnabled(false);
 for(const f of model.flashes)f.setEnabled(false);
 model.pivot.rotation.y=Math.PI/2;model.gem.rotation.y=0;model.crystal.diffuseColor=new B.Color3(.12,.85,1);model.crystal.emissiveColor=model.crystal.diffuseColor.scale(.65);model.energy.emissiveColor=model.energy.diffuseColor.scale(.65);
 return model;
}
