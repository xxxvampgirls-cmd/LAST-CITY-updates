// Rebuild the mobile Tanuki from the user-owned original and original diffuse atlas.
// Node dependencies: @gltf-transform/core and meshoptimizer.
import {NodeIO} from '@gltf-transform/core';
import {MeshoptSimplifier} from 'meshoptimizer';
import fs from 'node:fs/promises';
const [source,jpeg,out,ratio='0.63',maxError='0.005']=process.argv.slice(2);
if(!source||!jpeg||!out)throw Error('Use: node optimize-tanuki.mjs source.glb atlas.jpg output.glb');
await MeshoptSimplifier.ready;
const io=new NodeIO(),doc=await io.read(source),root=doc.getRoot(),m=root.listMeshes();
if(m.length!==1||m[0].listPrimitives().length!==1||root.listTextures().length!==1||root.listSkins().length||root.listAnimations().length)throw Error('Input must be original single-mesh Tanuki');
const prim=m[0].listPrimitives()[0],ia=prim.getIndices(),p=prim.getAttribute('POSITION'),original=ia.getArray();
const target=Math.floor(original.length/3*+ratio)*3;
const [indices,error]=MeshoptSimplifier.simplify(new Uint32Array(original),p.getArray(),3,target,+maxError,['LockBorder']);
if(indices.length<12000||indices.length>73000||indices.length%3||!Number.isFinite(error))throw Error('Bad simplified mesh');
const remap=new Map(),compact=new Uint16Array(indices.length);
for(let i=0;i<indices.length;i++){
 const vertex=indices[i];if(vertex>=p.getCount())throw Error('Invalid index');
 if(!remap.has(vertex))remap.set(vertex,remap.size);
 compact[i]=remap.get(vertex);
}
if(remap.size>65535)throw Error('Mobile index overflow');
for(const att of prim.listAttributes()){
 const old=att.getArray(),step=att.getElementSize(),out=new old.constructor(remap.size*step);
 for(const [index,mapped] of remap)out.set(old.subarray(index*step,(index+1)*step),mapped*step);
 att.setArray(out);
}
ia.setArray(compact);
root.listTextures()[0].setImage(new Uint8Array(await fs.readFile(jpeg))).setMimeType('image/jpeg');
await io.write(out,doc);
console.log({trianglesBefore:original.length/3,trianglesAfter:indices.length/3,error,vertices:remap.size,bytes:(await fs.stat(out)).size});
