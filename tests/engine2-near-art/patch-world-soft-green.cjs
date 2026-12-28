let base=require('./patch-world-round-canopies.cjs');
const a='if(!b.engine2GreenOriginal){',b='b.engine2GreenOriginal={data:B.VertexData.ExtractFromMesh(m,true,true),lods:b.lods,diameter:b.diameter,level:b.level};';
if(base.split(a).length!==2||base.split(b).length!==2)throw Error('soft greenery variant seam');
const c='(b.lods?.[i]?.length||source.indices.length)';if(base.split(c).length!==2)throw Error('green budget seam');
module.exports=base.replace(c,'((b.engine2GreenOriginal?b.engine2GreenOriginal.lods:b.lods)?.[i]?.length||source.indices.length)').replace(a,'if(!b.engine2GreenOriginal||b.engine2GreenVariant!==raw.greenPlant){').replace(b,'b.engine2GreenOriginal??={data:B.VertexData.ExtractFromMesh(m,true,true),lods:b.lods,diameter:b.diameter,level:b.level};b.engine2GreenVariant=raw.greenPlant;');
