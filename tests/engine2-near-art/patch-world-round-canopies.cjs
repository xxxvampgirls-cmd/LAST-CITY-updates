const base=require('./patch-world-mixed-trees.cjs'),needle='["ordinary-airy","ordinary-rich"].includes(assets[b.key]?.fringeCards)';
if(base.split(needle).length!==2)throw Error('round-canopy LOD seam');
module.exports=base.replace(needle,'(["ordinary-airy","ordinary-rich"].includes(assets[b.key]?.fringeCards)||String(assets[b.key]?.fringeCards).startsWith("round-canopy-"))');
