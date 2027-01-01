import {test} from 'node:test';import assert from 'node:assert/strict';
import {buildReactor} from './classic-plasma-reactor.socket.candidate.mjs';
import {bindPlasmaQA,plasmaPair} from './plasma-qa-bind.mjs';
import {comparePlasma,PLASMA_SITES} from './capture-plasma.mjs';
const keys={position:'positions',normal:'normals',color:'colors'};
const B={VertexBuffer:{PositionKind:'position',ColorKind:'color'}};
const color={asArray:()=>[.1,.1,.1]},mat={name:'living-camps • single palette',diffuseColor:color,emissiveColor:color,specularColor:color,alpha:1};
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mesh(name,d){
 const buffers={},raw={position:Float32Array.from(d.positions),normal:Float32Array.from(d.normals),color:Float32Array.from(d.colors)};
 let m={name,geometry:{meshes:[]},material:mat,isPickable:false,checkCollisions:false,visibility:1,getVerticesData:k=>raw[k],getIndices:()=>Array.from(d.indices),getTotalVertices:()=>raw.position.length/3,getTotalIndices:()=>d.indices.length,getWorldMatrix:()=>({m:identity}),isEnabled:()=>true,isDisposed:()=>false,setVerticesData(k,v){raw[k]=Float32Array.from(v);buffers[k]={}},getVertexBuffer:k=>buffers[k],updateVerticesData(k,v){raw[k].set(v)}};
 m.geometry.meshes=[m];return m;
}
const actors=[{owner:0,x:830,y:712,name:'Плазмозверь',species:'plasmabeast',anchor:{x:902,y:537,r:42,zone:'ruins'}},{owner:1,x:2170,y:2288,name:'Плазмозверь',species:'plasmabeast',anchor:{x:2098,y:2463,r:42,zone:'ruins'}}];
const build=z=>{const options={height:(x,y)=>3+Math.sin(x*.007)*.5+Math.cos(y*.006)*.3,entryAngle:z.owner?-2.071237139942191:1.0703555136476028,anchor:z.anchor,outwardNormals:true,stoneBase:true,stoneGround:true,crystalSilhouette:true};return [buildReactor(z,options),buildReactor(z,{...options,socketTerrainArt:true})]};
const create=z=>{const [a,b]=build(z),floor=mesh('camp floor plasmabeast '+z.owner,a.floor),trim=mesh('camp trim plasmabeast '+z.owner,a.details),site={x:z.x,y:z.y,floor,details:trim};return {a,b,floor,trim,site,ctrl:bindPlasmaQA(B,{},site,a,b)}};
test('same-existing-buffer A/B/A2 exact original source, full trim preserved, fail closed drift',()=>{for(const z of actors){
 const {a,b,floor,trim,site,ctrl}=create(z);assert.ok(ctrl,'actual pair binds');assert.ok(ctrl.report().exactCurrent);const pb=floor.getVertexBuffer('position'),cb=floor.getVertexBuffer('color');
 assert.ok(ctrl.set('B'));assert.equal(ctrl.report().lane,'B');assert.ok(ctrl.report().identity&&ctrl.report().exactCurrent);assert.ok(ctrl.set('A'));assert.equal(floor.getVertexBuffer('position'),pb);assert.equal(floor.getVertexBuffer('color'),cb);assert.ok(ctrl.report().exactCurrent);
 const bad=structuredClone(b);bad.details.colors[0]+=.1;assert.equal(plasmaPair(a,bad,[z.x,z.y]),null);
 const badCue=structuredClone(b);badCue.floor.positions[0]+=1;assert.equal(plasmaPair(a,badCue,[z.x,z.y]),null);
 assert.equal(plasmaPair(a,b,[z.x+1,z.y]),null);
 trim.geometry={meshes:[trim]};assert.equal(ctrl.set('B'),false);
}});
test('strict synthetic gate fixture passes, draw/context/no-op/trim or authority drift hold (not game evidence)',()=>{
 const cs=actors.map(create),source=cs.map(x=>x.ctrl.source());
 const inspect=()=>({rows:cs.map(x=>x.ctrl.report()),resources:[4,1,0,0]});
 const before={source,inspect:inspect(),nav:Array.from({length:841},()=>[true,false]),heroRadius:9,actors:actors.map(z=>({owner:z.owner,home:{x:z.x,y:z.y}}))};
 const frame=(lane,id)=>{for(const c of cs)assert.ok(c.ctrl.set(lane==='A2'?'A':lane));return {native:true,commit:'a'.repeat(40),time:150,phase:'day',backend:'WebGL',quality:'balanced',dpr:1.44,zoom:.78,actor:{x:1,y:2},camera:{mode:1},light:{},resolution:[1198,552],viewport:[832,384],dayNight:{phase:'day'},animationsEnabled:false,poseMeshCount:10,poseSha256:'pose',draws:30,indices:999,sha256:lane==='B'?'new-'+id:'old-'+id,plasma:inspect()}};
 const groups=[];for(const site of PLASMA_SITES)for(const phase of ['day','night'])for(const third of [false,true]){const id=site.id+phase+third;groups.push({site:site.id,center:site.center,phase,third,frames:['A','B','A2'].map(x=>frame(x,id))});}
 const result={before,after:{...structuredClone(before),source:cs.map(x=>x.ctrl.source()),inspect:inspect()},groups,restored:true,readyMs:88e3};
 let cmp=comparePlasma(result);assert.equal(cmp.status,'TECHNICAL_PASS_ART_PENDING',JSON.stringify(cmp));
 for(const mutate of [r=>r.groups[0].frames[1].draws++,r=>r.groups[0].frames[2].sha256='drift',r=>r.groups[0].frames[1].poseSha256='drift',r=>r.groups[0].frames[1].plasma.rows[0].trim.visibility=.9,r=>r.after.nav[0][0]=false,r=>r.groups.pop(),r=>r.readyMs=91000]){const r=structuredClone(result);mutate(r);assert.equal(comparePlasma(r).status,'HOLD');}
});
