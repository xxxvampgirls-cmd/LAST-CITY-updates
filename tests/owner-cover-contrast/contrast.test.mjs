import assert from 'node:assert/strict';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
const {createNatureLocalContrast}=await import(process.env.CONTRAST_SOURCE?pathToFileURL(process.env.CONTRAST_SOURCE):new URL('./contrast.candidate.mjs',import.meta.url));
const col=(r=0,g=0,b=0)=>({r,g,b,clone(){return col(this.r,this.g,this.b)},set(r,g,b){Object.assign(this,{r,g,b})},copyFrom(c){this.set(c.r,c.g,c.b)}});
const mat=()=>({name:'Material_0',emissiveColor:col(),alpha:1});
const mesh=(m,name='Mesh_0',idx=90000)=>({material:m,name,getTotalIndices:()=>idx,getTotalVertices:()=>30000});
const rig=(...meshes)=>({a:{meshes}});
const coords=m=>[m.emissiveColor.r,m.emissiveColor.g,m.emissiveColor.b];
test('only existing owner body at original .45 cover and moon; exact restore and no opacity change',()=>{
 const m=mat(),weapon=mat(),e=mat(),f=createNatureLocalContrast();f.prepare(new Map([[1,rig(mesh(m),mesh(weapon,'Sword',1200))],[6,rig(mesh(e))]]));
 const h={id:1,player:true,stealthAlpha:.45,dead:false};
 f.update(1,h,1,true,true);f.update(6,{...h,id:6,player:false},1,true,true);
 assert.ok(coords(m).every(x=>x>0&&x<=.026));assert.deepEqual(coords(weapon),[0,0,0]);assert.deepEqual(coords(e),[0,0,0]);assert.equal(h.stealthAlpha,.45);assert.equal(m.alpha,1);
 const full=coords(m);f.update(1,h,.5,true,true);assert.ok(coords(m).every((x,i)=>Math.abs(x-full[i]/2)<1e-7));
 f.update(1,h,0,true,true);assert.deepEqual(coords(m),[0,0,0]);f.update(1,h,1,true,true);f.update(1,null,1,false,true);assert.deepEqual(coords(m),[0,0,0]);
});
test('default original visible lift preserved; disabled/other coverage/death/shared skip',()=>{
 const m=mat(),s=mat(),f=createNatureLocalContrast();f.prepare(new Map([[1,rig(mesh(m),mesh(s))],[6,rig(mesh(s))]]));
 const h={id:1,player:true,stealthAlpha:.45,dead:false};
 for(const [actor,moon,on,flag] of [[h,1,true,false],[{...h,player:false},1,true,true],[{...h,dead:true},1,true,true],[{...h,stealthAlpha:.68},1,true,true],[h,1,false,true]]){f.update(1,actor,moon,on,flag);assert.deepEqual(coords(m),[0,0,0]);}
 f.update(1,{...h,stealthAlpha:1},1,true,true);assert.deepEqual(coords(m),[.018*.86,.018*.92,.018]);assert.deepEqual(coords(s),[0,0,0]);
 f.reset();assert.deepEqual(coords(m),[0,0,0]);
});
test('ambiguous multiple body materials fail closed',()=>{
 const a=mat(),b=mat(),f=createNatureLocalContrast();f.prepare(new Map([[1,rig(mesh(a),mesh(b))]]));f.update(1,{id:1,player:true,stealthAlpha:.45},1,true,true);assert.deepEqual(coords(a),[0,0,0]);assert.deepEqual(coords(b),[0,0,0]);
});
