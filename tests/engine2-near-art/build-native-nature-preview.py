"""Build isolated native Sakura preview module from exact Classic181.0 source.
Opt-in nature2=1 only. Never edits public or production source."""
from pathlib import Path
p=Path(__file__).resolve().parent
s=(p.parent/'public-1810/classic-world.mjs').read_text()
def rep(a,b):
 global s
 if s.count(a)!=1:raise RuntimeError('native seam '+a[:130]+' count '+str(s.count(a)))
 s=s.replace(a,b)
rep("  let source='painted',worldInstances=0",'''  let naturePrepared=null,natureActive=null,natureStatus={enabled:false};
  let source='painted',worldInstances=0''')
rep("    if(!library.has('guardian'))library.set('guardian',pigment(guardianData(B),'guardian'));\n  }",'''    if(!library.has('guardian'))library.set('guardian',pigment(guardianData(B),'guardian'));
    if(naturePrepared){for(const t of Object.values(naturePrepared.textures))t.dispose();naturePrepared=null;}
    natureStatus={enabled:false};
    const params=new URLSearchParams(location.search);
    if(w.index===0&&params.get('nature2')==='1'){
      const start=performance.now(),made=[];
      try {
        const [loader,ground]=await Promise.all([import('./nature-pack.mjs?v=nature2-1'),import('./nature-ground-loader.mjs?v=nature2-1')]);
        const raw=await loader.fetchNaturePack(new URL('./classic-nature-pack.bin.gz?v=nature2-1',import.meta.url));
        const art={};
        for(const [key,item] of Object.entries(raw)){
          const base=key==='sakura-landmark'?'sakura':key.replace('-rich',''),src=library.get(['limestone','basalt'].includes(base)?'crag':base);
          if(!src)throw Error('nature source missing '+key);
          const d=new B.VertexData();d.positions=item.positions;d.normals=item.normals;d.colors=item.colors.slice();d.uvs=item.uvs;d.indices=item.levels[0];
          const info=pigment(d,base);
          if(['h','span','cx','cz','minY'].some(k=>Math.abs(info[k]-src[k])>1e-4))throw Error('nature art footprint drift '+key);
          art[key]={data:info.data,lods:item.levels};
        }
        const atlasNames={tree:'rounded-foliage-atlas.png',green:'green-foliage-atlas.png',rock:'stone-moss-albedo-atlas.jpg'};
        const atlases={};
        await Promise.all(Object.entries(atlasNames).map(async([name,file])=>{
          const tex=new B.Texture(new URL('./'+file+'?v=nature2-1',import.meta.url).href,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);made.push(tex);tex.name='Nature preview / '+name;tex.hasAlpha=name!=='rock';tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;tex.anisotropicFilteringLevel=4;
          await new Promise((ok,no)=>{if(tex.isReady())ok();else{tex.onLoadObservable.addOnce(ok);setTimeout(()=>tex.isReady()?ok():no(Error('nature atlas timeout '+name)),14000)}});
          atlases[name]=tex;
        }));
        const v=makeValley(w,mobile||fast||(params.get('battleground')!=='off'&&window.classicHUD?.quality==='Low'),params.get('battleground')||'full');
        const layout=layoutWorld(w,v,library,params),res=natureGroundRes(v),canvas=paintGroundCanvas(w,v,layout,res),img=new Image();
        img.src=new URL('./terrain-albedo-atlas.jpg?v=nature2-1',import.meta.url).href;await img.decode();
        const meanLuma=__NATURE_MEAN_LUMA__;
        const bake=await ground.prepareNatureGround(canvas,img,{S:w.size,meanLuma,strength:.82});
        if(disposed)throw Error('disposed while preparing nature');
        naturePrepared={id:w.id,art,textures:atlases,valley:v,layout,canvas,bake};
        natureStatus={enabled:true,prepareMs:performance.now()-start,assets:Object.keys(art).length,worker:bake};
      }catch(e){for(const t of made)t.dispose();naturePrepared=null;natureStatus={enabled:false,error:String(e.message||e)};console.warn('Nature preview fallback',e);}
    }
  }''')
import json
s=s.replace('__NATURE_MEAN_LUMA__',json.dumps(json.loads((p/'terrain-materials.json').read_text())['meanLuma']))
# Extract exact native canvas painting (including lair trails) so worker operates on the real semantic texture.
i=s.index('  function makeLand(w,layout){')
j=s.index('    tex.getContext().drawImage(canvas,0,0);tex.update(false);',i)
old=s[i:j];start=old.index('    const canvas=paintValley(w,valley,layout,res),tex=dynamic(');after=old.index('    // A feathered',start)
res=old[old.index('    const tier='):start].replace('const res=','return ')
# resulting expression includes trailing semicolon
canvas=old[after:]
new='''  function natureGroundRes(valley){
'''+res+'''  }
  function paintGroundCanvas(w,valley,layout,res){
    const S=valley.S,canvas=paintValley(w,valley,layout,res);
'''+canvas+'''    return canvas;
  }
  function makeLand(w,layout){
    const {n,step,samples,S}=valley,res=natureGroundRes(valley);
    const canvas=natureActive?.canvas||paintGroundCanvas(w,valley,layout,res),tex=dynamic('garden atlas',res,res);
    if(natureActive)natureActive.canvas=null;
'''
s=s[:i]+new+s[j:]
# setup cache prepared from exact native layout; clear former world before assigning texture ownership.
rep("    valley=makeValley(w,mobile||fast||(p.get('battleground')!=='off'&&window.classicHUD?.quality==='Low'),p.get('battleground')||'full');\n    bridgeState=w.index===0?w.river?.bridgeState||null:null;\n    const layout=layoutWorld(w,valley,library,p);",'''    const readyNature=naturePrepared?.id===w.id?naturePrepared:null;
    if(naturePrepared&&!readyNature)for(const t of Object.values(naturePrepared.textures))t.dispose();
    naturePrepared=null;natureActive=readyNature;
    if(natureActive)textures.push(...Object.values(natureActive.textures));
    valley=natureActive?.valley||makeValley(w,mobile||fast||(p.get('battleground')!=='off'&&window.classicHUD?.quality==='Low'),p.get('battleground')||'full');
    bridgeState=w.index===0?w.river?.bridgeState||null:null;
    const layout=natureActive?.layout||layoutWorld(w,valley,library,p);''')
rep("    valve=null;","    valve=null;") if '    valve=null;' in s else None
rep("    valley=null;worldInstances=0;","    valley=null;natureActive=null;worldInstances=0;")
# New materials instantiated once per native batch category, same atlas. No clone allocations for art fade.
rep("    const grouped=new Map();\n    const variantBases={limestone:'crag',basalt:'crag',cedar:'bush',vermilion:'bush'};",'''    const grouped=new Map();
    const natureMats={};
    if(natureActive){
      for(const [name,atlasName] of Object.entries({tree:'tree',green:'green',rock:'rock',limestone:'rock'})){
        const m=surface('Nature preview / '+name);m.diffuseTexture=natureActive.textures[atlasName];
        if(atlasName==='rock'){m.diffuseColor=name==='limestone'?rgb(.77,.82,.84):rgb(.90,.93,.94);m.specularColor=rgb(.023,.025,.026);m.specularPower=24;}
        else{m.specularColor=leaf.specularColor.clone();m.emissiveColor=leaf.emissiveColor.clone();m.useAlphaFromDiffuseTexture=true;m.alphaCutOff=.44;m.transparencyMode=B.Material.MATERIAL_ALPHATEST;}
        natureMats[name]=m;
      }
    }
    const variantBases={limestone:'crag',basalt:'crag',cedar:'bush',vermilion:'bush','sakura-rich':'sakura','maple-rich':'maple','sakura-landmark':'sakura'};''')
rep("      if(!grouped.has(key))grouped.set(key,[]);",'''      if(natureActive&&['sakura','maple'].includes(key)){
        if(key==='sakura'&&Math.hypot(a.x-1047.4931018714735,a.y-2279.8348831050707)<.001)key='sakura-landmark';
        else {const S=modernWorld.size,xx=Math.round(Math.min(a.x,S-a.x)),yy=Math.round(Math.min(a.y,S-a.y));if(((Math.imul(xx,73856093)^Math.imul(yy,19349663))>>>0)%100<43)key+='-rich';}
      }
      if(!grouped.has(key))grouped.set(key,[]);''')
rep("      let data=info.data;\n      if(tint&&data.colors){",'''      const art=natureActive?.art[key]||(['cedar','vermilion'].includes(key)?natureActive?.art.bush:null);
      let data=art?.data||info.data;
      if(tint&&data.colors&&!(art&&['limestone','basalt'].includes(key))){''')
rep("      const mesh=geometry('classic / '+key,data,key.includes('_flow')?spray:wind?leaf:\n        ['crag','peak','ruin','guardian','wall','fall'].includes(base)?stone:wood);",'''      const artMat=art?(['crag','basalt','limestone','peak'].includes(key)?natureMats[key==='limestone'?'limestone':'rock']:['sakura','maple'].includes(base)?natureMats.tree:natureMats.green):null;
      const mesh=geometry('classic / '+key,data,artMat||(key.includes('_flow')?spray:wind?leaf:['crag','peak','ruin','guardian','wall','fall'].includes(base)?stone:wood));''')
rep("      const batch={mesh,wind,matrices,items,shown:[],key,level:0};",'''      const direct=Boolean(art&&key==='sakura-landmark');
      const batch={mesh,wind,matrices,items,shown:[],key,level:0,engine2LandmarkDirect:direct,engine2RockActive:Boolean(art&&['crag','basalt','limestone','peak'].includes(key)),engine2OrdinaryAiryActive:Boolean(art&&['sakura','maple'].includes(base)&&!direct),engine2Landmark:direct};''')
rep("        const translucent=mesh.material.clone('screened '+key);\n        translucent.alpha=.24;translucent.transparencyMode=B.Material.MATERIAL_ALPHABLEND;\n        materials.push(translucent);objects.push(ghost);ghost.material=translucent;",'''        const translucent=art?surface('screened '+key):mesh.material.clone('screened '+key);
        if(art){translucent.diffuseTexture=mesh.material.diffuseTexture;translucent.diffuseColor=mesh.material.diffuseColor.clone();translucent.emissiveColor=mesh.material.emissiveColor.clone();translucent.specularColor=mesh.material.specularColor.clone();if(artMat===natureMats.tree||artMat===natureMats.green){translucent.useAlphaFromDiffuseTexture=true;translucent.alphaCutOff=.44;translucent.transparencyMode=B.Material.MATERIAL_ALPHATESTANDBLEND;}else translucent.transparencyMode=B.Material.MATERIAL_ALPHABLEND;}
        else{translucent.transparencyMode=B.Material.MATERIAL_ALPHABLEND;materials.push(translucent);}
        translucent.alpha=.24;objects.push(ghost);ghost.material=translucent;''')
rep("        ghost.thinInstanceSetBuffer('matrix',batch.faded,16,false);","        if(!direct)ghost.thinInstanceSetBuffer('matrix',batch.faded,16,false);")
rep("      if(asset&&asset.vertices===mesh.getTotalVertices()&&asset.indices===mesh.getTotalIndices()){","      if(art){batch.lods=art.lods;batch.diameter=Math.max(...items.map(a=>Math.max(a.r*2,a.height)));}else if(asset&&asset.vertices===mesh.getTotalVertices()&&asset.indices===mesh.getTotalIndices()){")
rep("      mesh.thinInstanceSetBuffer('matrix',matrices,16,false);\n      mesh.thinInstanceRefreshBoundingInfo(true);mesh.freezeWorldMatrix();",'''      if(direct){if(items.length!==1)throw Error('nature landmark should be unique');mesh.freezeWorldMatrix(B.Matrix.FromArray(matrices));mesh.refreshBoundingInfo(true);if(batch.ghost){batch.ghost.freezeWorldMatrix(B.Matrix.FromArray(matrices));batch.ghost.refreshBoundingInfo(true);} }
      else{mesh.thinInstanceSetBuffer('matrix',matrices,16,false);mesh.thinInstanceRefreshBoundingInfo(true);mesh.freezeWorldMatrix();}''')
# Exact tested culling, fade, LOD and direct matrix behavior.
rep("          b.ghost.setEnabled(ghosts>0);b.ghost.thinInstanceCount=ghosts;\n          if(ghosts)b.ghost.thinInstanceBufferUpdated('matrix')","          b.ghost.setEnabled(ghosts>0);if(b.engine2LandmarkDirect){if(ghosts)b.ghost.freezeWorldMatrix(B.Matrix.FromArray(b.faded));}else{b.ghost.thinInstanceCount=ghosts;if(ghosts)b.ghost.thinInstanceBufferUpdated('matrix')}")
rep("        const size=b.diameter*v.scale,threshold=[96,53,27];",'''        let size=b.diameter*v.scale,threshold=[96,53,27];
        if(b.engine2Landmark||b.engine2RockActive){const cam=scene.activeCamera;threshold=b.engine2Landmark?[155,82,40]:[135,70,28];size=b.engine2Landmark?45:0;
          if(cam?.mode===B.Camera.PERSPECTIVE_CAMERA){const focal=scene.getEngine().getRenderHeight()/(2*Math.tan(cam.fov*.5));for(const a of b.shown){const height=Math.max(a.renderHeight,a.renderRadius*2),dist=Math.max(10,Math.hypot(a.x-cam.position.x,(a.renderGround||0)+a.renderHeight*.5-cam.position.y,a.y-cam.position.z));size=Math.max(size,height*focal/dist);}if(b.engine2RockActive&&b.shown.length>24)size=Math.min(size,120);}
        }
        if(b.engine2OrdinaryAiryActive){const cam=scene.activeCamera;if(cam?.mode===B.Camera.ORTHOGRAPHIC_CAMERA&&Number.isFinite(cam.orthoRight-cam.orthoLeft)&&cam.orthoRight>cam.orthoLeft)size=Math.min(94,b.diameter*scene.getEngine().getRenderWidth()/(cam.orthoRight-cam.orthoLeft));}''')
rep("b.mesh.setEnabled(count>0);b.mesh.thinInstanceCount=count;","b.mesh.setEnabled(count>0);if(!b.engine2LandmarkDirect)b.mesh.thinInstanceCount=count;")
rep("      b.mesh.thinInstanceBufferUpdated('matrix');","      if(b.engine2LandmarkDirect)b.mesh.freezeWorldMatrix(B.Matrix.FromArray(b.matrices));else b.mesh.thinInstanceBufferUpdated('matrix');")
rep("/^(sakura|maple|pine|bamboo|house|merchant|inn|villa|forge|castle|shrine|wall|gate|crag|limestone|basalt|peak|ruin|lantern)$/","/^(sakura|maple|sakura-rich|maple-rich|sakura-landmark|pine|bamboo|house|merchant|inn|villa|forge|castle|shrine|wall|gate|crag|limestone|basalt|peak|ruin|lantern)$/")
rep("info:()=>({bridgeVisuals:","info:()=>({naturePreview:{...natureStatus,active:!!natureActive},bridgeVisuals:")
# A diagnostic endpoint for actual preview counts/visibility; no gameplay changes.
rep("  return {prepare,setup,update,clear,preflightBridgeFragments,","  if(typeof window!=='undefined')window.naturePreviewInspect=()=>({status:natureStatus,active:!!natureActive,batches:batches.filter(b=>b.engine2Landmark||b.engine2RockActive||b.engine2OrdinaryAiryActive||['pine','bamboo','grass','flower','bush','cedar','vermilion'].includes(b.key)).map(b=>({key:b.key,items:b.items.length,visible:b.shown.length,ghost:b.ghost?.isEnabled()||false,level:b.level,triangles:b.mesh.getTotalIndices()/3,alphaTest:b.mesh.material.needAlphaTesting()})),total:batches.reduce((n,b)=>n+b.items.length,0)});\n  return {prepare,setup,update,clear,preflightBridgeFragments,")
(p/'classic-world-nature-preview.mjs').write_text(s)
print('built opt-in native preview',len(s))
