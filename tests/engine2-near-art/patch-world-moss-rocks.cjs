let base=require('./patch-world-soft-green.cjs');
function rep(a,b){if(base.split(a).length!==2)throw Error('moss-rock seam '+a);base=base.replace(a,b)}
rep('raw=assets[base],source=library.get(base)','raw=assets[b.key]||assets[base],source=library.get(base)');
rep('if(!b.engine2RockOld){','if(!b.engine2RockOld||b.engine2RockVariant!==Boolean(raw.mossRock)){');
rep('b.engine2RockOld={data:B.VertexData.ExtractFromMesh(m,true,true),lods:b.lods,diameter:b.diameter,level:b.level};','b.engine2RockOld??={data:B.VertexData.ExtractFromMesh(m,true,true),lods:b.lods,diameter:b.diameter,level:b.level};b.engine2RockVariant=Boolean(raw.mossRock);');
rep("const tint=b.key==='limestone'?[1.16,1.14,.97]:b.key==='basalt'?[.84,.76,.91]:null;","const tint=raw.mossRock?null:b.key==='limestone'?[1.16,1.14,.97]:b.key==='basalt'?[.84,.76,.91]:null;");
module.exports=base;
