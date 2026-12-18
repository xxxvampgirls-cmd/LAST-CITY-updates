import test from 'node:test';
import assert from 'node:assert/strict';
import {livingCampStyle,buildLivingCampGeometry,livingCampEntrance,createLivingCampArchitecture} from '../arena/classic-living-camps.mjs';
const roster=[
 {kind:'camp',name:'Скарабей',type:'gold'},
 {kind:'camp',name:'Плазмозверь',type:'red'},
 {kind:'camp',name:'Энергоголем',type:'blue'},
 {kind:'camp',name:'Киберволк',type:'xp'},
 {kind:'camp',name:'Дрон-охотник',type:'xp'},
 {kind:'camp',name:'Рудный жук',type:'gold'},
 {kind:'lord',name:'Лорд'},
 {kind:'guardian',name:'Хранитель'}
].map((a,i)=>({...a,x:1000+i*120,y:1000}));
test('every roster identity has a distinct style, not only a camp reward color',()=>{
 const styles=roster.map(livingCampStyle);
 assert.equal(new Set(styles.map(s=>s.id)).size,8);
 assert.equal(new Set(styles.map(s=>s.accent)).size,8);
 assert.notEqual(livingCampStyle({type:'gold',name:'Скарабей'}),livingCampStyle({type:'gold',name:'Рудный жук'}));
 assert.equal(livingCampStyle({species:'plasmabeast'}).id,'plasmabeast');
});
test('each floor remains within its perimeter and low nominal clearance on mapped uneven terrain',()=>{
 for(const site of roster){
  const height=(x,z)=>2.7+(x-site.x)*.0015+Math.sin(z*.07)*.9;
  const g=buildLivingCampGeometry(site,{height,entryAngle:0});
  assert(g.floor.indices.length>75);assert(g.details.indices.length>45);
  for(const part of [g.floor,g.details]){
   assert(part.positions.length/3===part.colors.length/4);
   assert(part.positions.length===part.normals.length);
   for(let j=0;j<part.positions.length;j+=3){
    const [x,y,z]=part.positions.slice(j,j+3),foot=Math.hypot(x-site.x,z-site.y);
    assert(foot<=g.style.radius+.05,site.name+': footprint '+foot);
    assert(Number.isFinite(y)&&y-height(x,z)<=4.75,site.name+': height'); 
    if(foot<g.style.radius*.45)assert(y-height(x,z)<1.25,site.name+': open central floor');
   }
   assert(part.indices.every((i)=>i>=0&&i<part.positions.length/3));
  }
 }
});
test('site mesh uses fixed original home, not the patrolling or dead monster position',()=>{
 const site={...roster[0],home:{x:200,y:350},x:240,y:390,hp:0};
 const a=buildLivingCampGeometry(site),b=buildLivingCampGeometry({...site,x:170,y:290,hp:130});
 assert.deepEqual(a,b);
});
test('entrance points to nearest path projection and mirrors after map rotation',()=>{
 const world={size:300,paths:[[{x:30,y:10},{x:30,y:290}]]};
 assert(Math.abs(livingCampEntrance(world,{x:110,y:100})-Math.PI)<1e-8);
 const rotated={size:300,paths:[[{x:270,y:290},{x:270,y:10}]]};
 assert(Math.abs(livingCampEntrance(rotated,{x:190,y:200}))<1e-8);
});
test('creates two shared-material batches per visible site and clears them on world switch',()=>{
 class Mesh {constructor(name){this.name=name;this.visible=true;}freezeWorldMatrix(){}setEnabled(e){this.visible=e;}dispose(){this.disposed=true;}}
 class VertexData{applyToMesh(target){target.data=this;}}
 class StandardMaterial{dispose(){this.disposed=true;}}
 class Color3{constructor(...v){this.v=v;}}
 const B={Mesh,VertexData,StandardMaterial,Color3},a=createLivingCampArchitecture(B,{});
 const world={id:1,size:3000,camps:roster.slice(0,6),bosses:roster.slice(6),paths:[]};
 assert.equal(a.sync(world),8);
 assert.equal(a.stats().batches,16);assert.equal(a.stats().materials,1);
 a.update({x:1000,z:1000},150);assert(a.stats().visible>0&&a.stats().visible<8);
 world.camps[0].x+=20;assert.equal(a.sync(world),8);
 a.sync({...world,id:2,camps:[],bosses:[]});assert.equal(a.stats().batches,0);
 a.dispose();assert.equal(a.stats().materials,0);
});
test('projected boss perimeter and detailed meshes trim the river side without moving the spawn',async()=>{
 const {livingCampPerimeter}=await import('../arena/classic-living-camps.mjs');
 const z={kind:'lord',x:200,y:200},river={bank:x=>x-146};
 const w={size:3000,index:0,river,paths:[]};
 const outline=livingCampPerimeter(w,z),g=buildLivingCampGeometry(z,{river,entryAngle:livingCampEntrance(w,z)});
 assert.equal(outline.length,12);
 for(const p of outline)assert(river.bank(p.x,p.y)>=46.99);
 for(const part of ['floor','details'])for(let j=0;j<g[part].positions.length;j+=3)
  assert(river.bank(g[part].positions[j],g[part].positions[j+2])>=46.99);
 assert.equal(g.center.x,200);assert.equal(g.center.y,200);
});
