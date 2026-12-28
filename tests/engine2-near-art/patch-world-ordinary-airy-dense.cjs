const base=require('./patch-world-fringe.cjs');
const needle='Boolean(assets[b.key].fringeCards)';
if(base.split(needle).length!==3)throw Error('canopy variant hook changed');
module.exports=base.split(needle).join('(assets[b.key].fringeCards||false)');
