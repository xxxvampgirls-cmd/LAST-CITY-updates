import test from 'node:test';import assert from 'node:assert/strict';import {compareMonument} from './capture-packages.mjs';
const g=(i,b)=>({owner:i,anchor:{x:i,y:i,r:38,zone:'bamboo'},slot:i,nativeExact:true,expectedTriangles:640,detail:{name:'trim'+i,positionsSHA:b?'B':'A',normalsSHA:b?'NB':'NA',indices:1920,vertices:1000,colorsSHA:'same',indicesSHA:'same'},floor:{name:'floor'+i,positionsSHA:'F',normalsSHA:'N'},upperSHA:'upper',xzSHA:'XZ',changes:[1,4,7,10,13,16,19,22],changeY:[1,4,7,10,13,16,19,22].map(j=>[j,5,0,b?0:5]),contact:Array.from({length:260},(_,j)=>({x:j,z:j,y:b?0:5,nativeFloor:1,sourceFloor:1,nativeGap:b?-1:4,sourceGap:b?-1:4})),maxNativeGap:b?-1:4,maxSourceGap:b?-1:4});
const f=(b)=>({native:true,commit:'fixed',time:150,phase:'day',backend:'WebGL',quality:'Ultra',dpr:1.44,zoom:.78,poseMeshCount:10,poseSemanticSha256:'P',poseSha256:'P0',animationsEnabled:false,actor:{x:1,y:2},camera:[1],light:[2],resolution:[1198,552],viewport:[832,384],draws:100,indices:300,shaderVariants:7,shaderKeysSha256:'keys',shaderCount:10,sha256:b?'B':'A',monument:{name:'trim',visible:true,opacity:1,projected:[1,2],anchor:{x:1,y:2}}});
const fixture=b=>{const q={ok:true,groups:[g(0,b),g(1,b)],terrain:[{name:'garden sector',positionsSHA:'exact'}],nav:Array.from({length:841},()=>[true,false]),rocks:[1],footprints:[2],heroRadius:20,resources:{materials:3,meshes:4,textures:2,lights:1}};return {before:q,after:structuredClone(q),groups:[0,1,2,3].map(i=>({site:'site'+i,phase:'day',frames:[f(b),f(b)]})),groupErrors:[],restored:true};};
test('both mirrored source/native contact, exact no-op/context/budget and changed image needed',()=>{assert.equal(compareMonument(fixture(false),fixture(true),true).status,'TECHNICAL_PASS_ART_PENDING');assert.equal(compareMonument(fixture(false),fixture(true),false).status,'HOLD')});
test('native ground gap or missing exact sample cannot pass',()=>{let a=fixture(false),b=fixture(true);b.before.groups[1].maxNativeGap=.1;assert.equal(compareMonument(a,b,true).gates.contacts,false);b=fixture(true);b.before.groups[0].contact.pop();assert.equal(compareMonument(a,b,true).gates.contacts,false)});
test('exact context drift, additional draw or invisible monument holds',()=>{let a=fixture(false),b=fixture(true);b.groups[0].frames[0].camera=[7];assert.equal(compareMonument(a,b,true).gates.context,false);b=fixture(true);b.groups[0].frames[0].draws++;assert.equal(compareMonument(a,b,true).gates.budget,false);b=fixture(true);b.groups[0].frames[0].monument.visible=false;assert.equal(compareMonument(a,b,true).gates.context,false)});
test('terrain/floor/authority or unchanged native rendered image blocks pass',()=>{let a=fixture(false),b=fixture(true);b.before.terrain[0].positionsSHA='changed';assert.equal(compareMonument(a,b,true).gates.actualTerrain,false);b=fixture(true);b.before.groups[0].floor.positionsSHA='changed';assert.equal(compareMonument(a,b,true).gates.geometry,false);b=fixture(true);b.before.nav[0]=[false,false];assert.equal(compareMonument(a,b,true).gates.nav,false);b=fixture(true);b.groups[0].frames[0].sha256='A';assert.equal(compareMonument(a,b,true).gates.changed,false)});
import {streamWitness} from './capture-packages.mjs';
test('source-authored Babylon JS-number or packed float32 representation are same exact GPU stream; integer indices strict',()=>{
 const source=[557.8224650977588,0.123456789,1827.4645879417076];
 // Original one-sided comparison rejects raw source numbers, despite exact same GPU bytes.
 assert.equal(source.every((v,i)=>v===Math.fround(source[i])),false);
 const raw=streamWitness(source,source),packed=streamWitness(Float32Array.from(source),source);
 assert.equal(raw.equal,true);assert.equal(raw.rawVsPacked,3);assert.equal(packed.equal,true);assert.equal(packed.rawVsPacked,0);
 const altered=Float32Array.from(source);altered[1]+=0.00001;assert.equal(streamWitness(altered,source).equal,false);
 assert.equal(streamWitness([1,2.1],[1,2],true).equal,false);
 assert.equal(streamWitness([1,3],[1,2],true).equal,false);
 assert.equal(streamWitness([1],[1,2],true).equal,false);
 assert.equal(streamWitness([],[]).equal,false);
 assert.equal(streamWitness([NaN],[NaN]).equal,false);
});
