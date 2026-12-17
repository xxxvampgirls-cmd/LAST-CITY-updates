const fs=require('fs'),{chromium}=require('playwright-core'),assert=require('node:assert/strict');
const path=require('path'),root=path.resolve(__dirname,'../arena');
const server=require('http').createServer((req,res)=>{
 const f=path.resolve(root,'.'+decodeURI(req.url.split('?')[0]||'/').replace(/^\/$/,'/index.html'));
 if(!f.startsWith(root+path.sep)||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({js:'text/javascript',mjs:'text/javascript',html:'text/html',css:'text/css',glb:'model/gltf-binary',png:'image/png'})[f.split('.').pop()]||'application/octet-stream');
 fs.createReadStream(f).on('error',()=>res.destroy()).pipe(res)
}).listen(8783,'127.0.0.1');server.unref()

;(async()=>{
 const browser=await chromium.launch({channel:process.platform==='win32'?'msedge':undefined,args:['--enable-unsafe-swiftshader','--no-first-run']});
 try{
 const p=await browser.newPage({viewport:{width:768,height:432}});
 p.on('pageerror',e=>console.log('ERROR',e.stack?.slice(0,300)));
 p.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,150))});
 await p.goto(process.env.CLASSIC_URL||'http://127.0.0.1:8783/?gpu=0',{timeout:120000});
 p.setDefaultTimeout(45000);await p.evaluate(()=>begin('classic',1));
 await p.waitForFunction(()=>time>1,null,{timeout:90000});
 console.log(await p.evaluate(()=>[player.name,modernRenderer.info().roninAction]));
 await p.evaluate(view=>window.gaitView=view,process.env.GAIT_VIEW||'side');
 await p.evaluate(v=>window.measureSkin=v,!!process.env.SKIN);
 const label=process.argv[2]||'motion';
 const out=path.resolve(label);fs.mkdirSync(out,{recursive:true});
 await p.evaluate(()=>{
  player.hp=player.max=100000;const B=BABYLON,s=B.EngineStore.LastCreatedScene,V=B.Vector3;
  const cam=s.activeCamera,renderer=modernRenderer,render=renderer.render.bind(renderer);
  const sheet=document.createElement('canvas');sheet.width=8*180;sheet.height=2*184;
  const ctx=sheet.getContext('2d');
  let frame=null;
  window.trace=(id,speed)=>new Promise(resolve=>{frame={id,speed,resolve,k:-12,samples:[],z:null}});
  renderer.render=(world,v,data)=>{
   if(!frame)return render(world,v,data);
   const {k,id,speed}=frame,dist=(k+12)*Math.max(speed,0)/32;
   const x=player.x+dist-38,y=player.y+75;
   const clock=20+(k+12)/32;
   v.time=clock;v.cam={x,y};v.heroes=[];v.poses=[];v.contacts=[];v.fox=null;v.bosses=[];v.camps=[];
   if(id<10)v.heroes=[{...classicPose(heroes[id]),id,x,y,angle:0,walk:true,gait:dist*.09,hit:0,cast:0,attack:0,dead:false,motion:null}];
   if(id>0&&id<10&&speed===-1){
    Object.assign(v.heroes[0],{walk:false,strike:1-Math.max(0,k)/32,period:1,sequence:1,attack:1});
   }
   if(id===10)v.fox={x,y,angle:0,speed,walk:true,state:'follow',scale:1};
   if(id>=11&&id<=14){
    const z=frame.z??={kind:['camp','camp','lord','guardian'][id-11],name:['Скарабей','Энергоголем','Лорд','Хранитель'][id-11],hp:100};
    Object.assign(z,{x,y,angle:0,monsterAction:speed>55?'Run':'Walk'});v.camps=[z];
   }
   if(id>=16){
    const name=['Киберволк','Плазмозверь','Дрон-охотник','Рудный жук'][id-16];
    if(id===19){
     const z=frame.z??={kind:'camp',name,hp:100};
     Object.assign(z,{x,y,angle:0,monsterAction:speed>55?'Run':'Walk'});v.camps=[z]
    }else v.poses=[campPose({x,y,name,hp:100,monsterAction:speed>55?'Run':'Walk',angle:0,travel:dist})]
   }
   if(id===15)v.poses=[{key:minionPose({team:0,x,y,walk:time+1,speed,travel:dist}),x,y,angle:0}];
   for(const n of s.transformNodes)if(id!==19&&n.name.startsWith('jungle-')&&!n.parent&&n.name!=='jungle-'+['juk','cherepaha','lord','lord2'][id-11])n.setEnabled(false);
   frame.x=x;frame.y=y;frame.h=renderer.height(x,y);
   return render(world,v,data)
  };
  s.onBeforeRenderObservable.add(()=>{
   if(!frame)return;
   const {x,y,h,id}=frame,span=[70,65,69,69,64,69,67,68,72,68,34,56,112,174,182,42,54,54,52,56][id];
   const face=window.gaitView==='both'?(frame.k<16?1:-1):0;
   cam.position.set(x+face*span*1.7,h+span*.56,y+(face?0:span*1.7));cam.setTarget(new V(x,h+span*.39,y));
   cam.orthoTop=span*.5;cam.orthoBottom=-span*.5;
   cam.orthoRight=span*cam.getEngine().getAspectRatio(cam)/2;cam.orthoLeft=-cam.orthoRight;cam.getProjectionMatrix(true)
  });
  s.onAfterRenderObservable.add(()=>{
   if(!frame)return;
   const {id,x,y,h,k,samples}=frame;
   if(k>=0){
    const root=id===0?s.getMeshByName('hero-rig-0'):id>=11?s.transformNodes.find(n=>!n.parent&&n.name==='jungle-'+['juk','cherepaha','lord','lord2'][id-11]&&Math.abs(n.position.x-x)<.1):s.getTransformNodeByName(id===10?'fox-world':id>=11?'jungle-'+['juk','cherepaha','lord','lord2'][id-11]:'custom-hero-'+id);
    const mesh=root?.skeleton?root:root?.getChildMeshes().find(m=>m.skeleton);
    if(mesh&&id!==15){
     const sk=mesh.skeleton;sk.computeAbsoluteMatrices(true);
     const feet=sk.bones.filter(b=>/foot|ankle|paw|toe|shin|calf|leg|knee/i.test(b.name));
     const pos=feet.map(b=>{const q=b.getTransformNode()?.getAbsolutePosition()||b.getAbsolutePosition(mesh);return [b.name,q.x-x,q.y-h,q.z-y]});
     const group=s.animationGroups.find(g=>g.isStarted&&g.targetedAnimations.some(a=>a.target===sk.bones[0]||a.target===sk.bones[0].getTransformNode()));
     // Measure skinned vertices using the actual render palette, independent of the IK targets.
     const p=mesh.getVerticesData('position'),indices=mesh.getVerticesData('matricesIndices'),weights=mesh.getVerticesData('matricesWeights');
     const extraI=mesh.getVerticesData('matricesIndicesExtra'),extraW=mesh.getVerticesData('matricesWeightsExtra');
     const palette=sk.getTransformMatrices(mesh),world=mesh.getWorldMatrix().m;
     if(!frame.probes){
      let low=Infinity,top=-Infinity,left=Infinity,right=-Infinity;
      for(let i=0;i<p.length;i+=3){low=Math.min(low,p[i+1]);top=Math.max(top,p[i+1]);left=Math.min(left,p[i]);right=Math.max(right,p[i])}
      frame.probes=[];
      for(let i=0;i<p.length;i+=3)if(p[i+1]<low+(top-low)*.04){
       let side=p[i]<(left+right)/2?0:1;
       if(id===0)side=p[i+2]<0?0:1;
       if(id===10)side+=p[i+2]<0?2:0;
       frame.probes.push([i,side])
      }
     }
     const soles=Array.from({length:id===10?4:2},()=>[Infinity,0]);
     for(const [i,side] of frame.probes){
      let a=0,b=0,c=0;
      for(let layer=0;layer<(extraW?2:1);layer++)for(let j=i/3*4;j<i/3*4+4;j++){
       const n=(layer?extraI:indices)[j]*16,w=(layer?extraW:weights)[j];if(!w)continue;
       a+=w*(p[i]*palette[n]+p[i+1]*palette[n+4]+p[i+2]*palette[n+8]+palette[n+12]);
       b+=w*(p[i]*palette[n+1]+p[i+1]*palette[n+5]+p[i+2]*palette[n+9]+palette[n+13]);
       c+=w*(p[i]*palette[n+2]+p[i+1]*palette[n+6]+p[i+2]*palette[n+10]+palette[n+14])
      }
      const X=a*world[0]+b*world[4]+c*world[8]+world[12],Y=a*world[1]+b*world[5]+c*world[9]+world[13],Z=a*world[2]+b*world[6]+c*world[10]+world[14];
      const clearance=Y-renderer.height(X,Z);
      if(clearance<soles[side][0])soles[side]=[clearance,X]
     }
     let stretch;
     if(window.measureSkin && !(k%4)){
      const out=new Float32Array(p.length);
      let lo=Infinity,hi=-Infinity;
      for(let i=0;i<p.length;i+=3){
       lo=Math.min(lo,p[i+1]);hi=Math.max(hi,p[i+1]);
       for(let layer=0;layer<(extraW?2:1);layer++)for(let j=i/3*4;j<i/3*4+4;j++){
        const n=(layer?extraI:indices)[j]*16,w=(layer?extraW:weights)[j];if(!w)continue;
        for(let c=0;c<3;c++)out[i+c]+=w*(p[i]*palette[n+c]+p[i+1]*palette[n+4+c]+p[i+2]*palette[n+8+c]+palette[n+12+c]);
       }
      }
      const tri=mesh.getIndices(),len=(a,i,j)=>Math.sqrt((a[i]-a[j])**2+(a[i+1]-a[j+1])**2+(a[i+2]-a[j+2])**2);
      let peak=0,bad=0,pair=[];
      for(let e=0;e<tri.length;e++){
       const i=tri[e]*3,j=tri[e%3===2?e-2:e+1]*3;
       const growth=(len(out,i,j)-len(p,i,j))/(hi-lo);
       if(growth>.05)bad++;
       if(growth>peak){
        peak=growth;pair=[i,j].map(t=>[sk.bones[indices[t/3*4]].name,...Array.from(p.slice(t,t+3),v=>+(v/(hi-lo)).toFixed(2)),...Array.from(indices.slice(t/3*4,t/3*4+4)),...Array.from(weights.slice(t/3*4,t/3*4+4),v=>+v.toFixed(2))]);
       }
      }
      stretch={peak,bad,pair};
     }
     samples.push({stretch,x,h,clip:group?.name,pos,soles});
    }
    if(k%2===0){
     const src=s.getEngine().getRenderingCanvas(),w=src.height;
     ctx.drawImage(src,(src.width-w)/2,0,w,w,k/2%8*180,Math.floor(k/16)*184,180,184)
    }
   }
   if(++frame.k===32){const done=frame.resolve;frame=null;done({samples,image:sheet.toDataURL('image/jpeg',.94)})}
  })
 });
 for(const speed of (process.env.PACE||'42,98').split(',').map(Number))for(const id of (process.env.CAST||'1,0,2,3,4,5,6,7,8,9,10,11,12,13,14,15').split(',').map(Number)){
  const result=await p.evaluate(([id,speed])=>Promise.race([window.trace(id,speed),new Promise((_,reject)=>setTimeout(()=>reject(Error('render stalled '+id+' '+time)),12000))]),[id,speed]);
  fs.writeFileSync(path.join(out,id+'-'+speed+'.jpg'),Buffer.from(result.image.split(',')[1],'base64'));
  fs.writeFileSync(path.join(out,id+'-'+speed+'.json'),JSON.stringify(result.samples));
  console.log(id,speed,result.samples[10]?.clip,result.samples[10]?.pos.length)
 }
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
