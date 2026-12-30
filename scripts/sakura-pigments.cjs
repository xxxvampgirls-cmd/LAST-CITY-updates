// Offline only. Run from repo root: node scripts/sakura-pigments.cjs <fresh-output-dir>
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {gzipSync} = require('node:zlib');
const assert = require('node:assert/strict');

// Exact Classic source blobs. Re-review the layout and pigment transfer before updating.
const sources = {
  "Buildings/Temple1.glb": "184ef8bcf2a68681d7a572e5861d47f786a9f2a1",
  "Ruins/Temple1_Ruin.glb": "daa64a06759ec64549925c69b98c31dfc0e9236f",
  "Walls/Gate.glb": "6526b1e7a8317278c67621a421f0ad7801fc2ca5",
  "Walls/StoneWall.glb": "ed14d67cf1a8d927266ceeb4e164e221a88e57f7",
  "Props/Lantern.glb": "587d391c11f453c5c50ef66dc48647374235396d",
  "Paths/StoneBridge.glb": "283729a572e0599b2019c3c6d658bed0ec47ea26",
  "Stone/Crag1.glb": "c8d461de7c4b0249a2a63604af3a1ee7f71da5cb",
  "Stone/Peak1.glb": "31440ad9d75c7a16784c03e91adad0e68d1a67ef"
};
const digest = b => createHash('sha256').update(b).digest('hex');

function parse(b) {
  const size = b.readUInt32LE(12);
  assert.equal(b.readUInt32LE(8), b.length);
  assert.equal(b.readUInt32LE(20+size), b.length-28-size);
  return [JSON.parse(b.toString('utf8',20,20+size)), b.subarray(28+size)];
}

function convert(file, input) {
  assert(Object.hasOwn(sources,file));
  const hash = createHash('sha1').update('blob '+input.length+'\0').update(input).digest('hex');
  assert.equal(hash,sources[file],file+' changed');
  const [doc,bin] = parse(input);
  const chunks = doc.bufferViews.map(v => bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength));
  let maxError255 = 0, vertices = 0, triangles = 0;
  for (const mesh of doc.meshes) for (const p of mesh.primitives) {
    const a = doc.accessors[p.attributes.COLOR_0];
    const rgb = chunks[a.bufferView];
    assert(a.type==='VEC3' && a.componentType===5126 && rgb.length===12*a.count);
    const rgba = Buffer.alloc(a.count*8,255);
    for (let i=0;i<a.count;i++) for (let c=0;c<3;c++) {
      const x = rgb.readFloatLE(i*12+c*4);
      assert(x>=0 && x<=1);
      const q = Math.round(x*65535);
      rgba.writeUInt16LE(q,i*8+c*2);
      // classic-world.mjs pigment(): worst-case AO multiplier across all heights.
      maxError255 = Math.max(maxError255,255*1.01*Math.abs(x**.46-(q/65535)**.46));
    }
    vertices += a.count;
    triangles += doc.accessors[p.indices].count/3;
    Object.assign(a,{type:'VEC4',componentType:5123,normalized:true});
    chunks[a.bufferView] = rgba;
  }
  assert(maxError255<0.5);
  let size=0;
  doc.bufferViews.forEach((v,i)=>{
    assert.equal(size%4,0);
    Object.assign(v,{byteOffset:size,byteLength:chunks[i].length});
    size+=v.byteLength;
  });
  doc.buffers[0].byteLength=size;
  const json=Buffer.from(JSON.stringify(doc));
  const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
  const header=Buffer.from(input.subarray(0,20)), binary=Buffer.alloc(8);
  header.writeUInt32LE(28+padded.length+size,8);
  header.writeUInt32LE(padded.length,12);
  binary.writeUInt32LE(size);
  binary.write('BIN',4);
  const output=Buffer.concat([header,padded,binary,...chunks]);
  assert(output.length<input.length);
  return {output,report:{file,vertices,triangles,maxError255,
    before:input.length,after:output.length,gzipBefore:gzipSync(input).length,
    gzipAfter:gzipSync(output).length,source:digest(input),result:digest(output)}};
}

if(require.main===module){
  const dest=process.argv[2], root=process.argv[3]||'arena/assets/world';
  assert(dest,'Provide a new output directory');
  const batch=Object.keys(sources).map(file=>convert(file,fs.readFileSync(path.join(root,file))));
  fs.mkdirSync(dest);
  for(const {output,report} of batch){
    const target=path.join(dest,report.file);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    fs.writeFileSync(target,output,{flag:'wx'});
  }
  const reports=batch.map(x=>x.report);
  fs.writeFileSync(path.join(dest,'manifest.json'),JSON.stringify(reports,null,2)+'\n',{flag:'wx'});
  console.table(reports.map(({source,result,...metrics})=>metrics));
}
module.exports={convert,parse,sources};
