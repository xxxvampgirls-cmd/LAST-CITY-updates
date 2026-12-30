const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {convert,parse,sources} = require('./sakura-pigments.cjs');
const root = process.argv[2] || 'arena/assets/world';
if(process.argv[3]) require(path.resolve(process.argv[3]));
const B = globalThis.BABYLON;
if(process.argv[3]) assert.equal(B.Engine.Version,'9.39.0');
let count=0, max=0;
for(const file of Object.keys(sources)){
  const src=fs.readFileSync(path.join(root,file));
  const {output}=convert(file,src);
  assert.deepEqual(convert(file,src).output,output);
  assert.throws(()=>convert(file,output),/changed/);
  const [a,old]=parse(src),[b,bin]=parse(output);
  const pigments=new Set();
  const bytes=(doc,data,i)=>{
    const v=doc.bufferViews[i], start=v.byteOffset||0;
    assert.equal(start%4,0);
    assert(start+v.byteLength<=data.length);
    return data.subarray(start,start+v.byteLength);
  };
  for(const mesh of b.meshes) for(const p of mesh.primitives){
    const get=i=>bytes(b,bin,b.accessors[i].bufferView);
    const {POSITION,NORMAL,COLOR_0}=p.attributes;
    const attr=b.accessors[COLOR_0];
    assert(attr.normalized && attr.componentType===5123 && attr.type==='VEC4');
    pigments.add(attr.bufferView);
    const rgb=bytes(a,old,attr.bufferView), packed=get(COLOR_0);
    const colors=new Float32Array(attr.count*4);
    assert.equal(packed.length,8*attr.count);
    for(let i=0;i<attr.count;i++){
      for(let j=0;j<4;j++){
        const val=colors[i*4+j]=packed.readUInt16LE(i*8+j*2)/65535;
        if(j===3) assert.equal(val,1);
        else max=Math.max(max,255*1.01*Math.abs(rgb.readFloatLE(i*12+j*4)**.46-Math.fround(val)**.46));
      }
    }
    const indices=new Uint16Array(Uint8Array.from(get(p.indices)).buffer);
    assert(indices.every(i=>i<attr.count));
    if(B){
      const vd=new B.VertexData();
      vd.positions=new Float32Array(Uint8Array.from(get(POSITION)).buffer);
      vd.normals=new Float32Array(Uint8Array.from(get(NORMAL)).buffer);
      vd.indices=indices;
      vd.colors=colors;
      vd._validate();
    }
    b.accessors[COLOR_0]=a.accessors[COLOR_0];
    count++;
  }
  a.bufferViews.forEach((v,i)=>{
    if(!pigments.has(i)) assert.deepEqual(bytes(a,old,i),bytes(b,bin,i));
    b.bufferViews[i]=v;
  });
  b.buffers=a.buffers;
  assert.deepEqual(b,a);
}
assert(max<.01);
console.log({count,max,babylon:B?.Engine.Version});
