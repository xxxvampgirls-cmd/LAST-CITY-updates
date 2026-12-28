const fs=require('node:fs'),path=require('node:path');let base=require('./patch-world-rocks.cjs');
const old='if(!b.engine2Old){b.engine2Old=b.lods;const raw=assets[b.key],p=raw.positions,n=raw.normals,c=raw.colors;';
const neu='if(!b.engine2Old||b.engine2Variant!==Boolean(assets[b.key].fringeCards)){b.engine2Old??=b.lods;b.engine2Variant=Boolean(assets[b.key].fringeCards);const raw=assets[b.key],p=raw.positions,n=raw.normals,c=raw.colors;';
if(base.split(old).length!==2)throw Error('unexpected canopy switch seam');base=base.replace(old,neu).replace('a.length>b.lods[i].length','a.length>b.engine2Old[i].length');
module.exports=base;
