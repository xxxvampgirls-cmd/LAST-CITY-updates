import {architecture} from './sakura-architecture-v2.mjs';
import {reviewGLB} from './sakura-review-glb.mjs';
import {fitCompatibility} from './refine-044-architecture.mjs';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
export function build(out,recipes,terrain){
  if(!Array.isArray(recipes)||recipes.length<1||recipes.length>32)throw Error('batch size 1..32');
  const occupied=[];
  const batch=recipes.map((recipe,i)=>{
    const model=architecture({...recipe,...terrain});
    const site=model.accepted[0];
    // Native envelope is an explicit gate, never a command to resize.
    if(recipe.nativeEnvelope&&!fitCompatibility(model,recipe.nativeEnvelope).ok)throw Error('native envelope incompatible; modular adapter only');
    if(occupied.some(p=>Math.hypot(p.x-site.x,p.z-site.z)<p.radius+site.radius))throw Error('overlapping buildings');
    occupied.push(site);
    return {file:model.accepted[0].kind+'-'+i+'.glb',data:reviewGLB(model),...model.accepted[0]};
  });
  mkdirSync(out);
  for(const {file,data} of batch)writeFileSync(join(out,file),data,{flag:'wx'});
  const manifest=batch.map(({data,...row})=>({...row,bytes:data.length}));
  writeFileSync(join(out,'manifest.json'),JSON.stringify(manifest,null,2));
  return manifest;
}

