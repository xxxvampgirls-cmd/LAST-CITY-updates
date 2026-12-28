const fs=require('node:fs'),path=require('node:path');
const base=fs.readFileSync(process.env.BASE_WORLD||path.resolve(__dirname,'../public-1810/classic-world.mjs'),'utf8');
const hook=fs.readFileSync(path.join(__dirname,'runtime-toggle.txt'),'utf8');
const needle='  return {prepare,setup,update,clear,preflightBridgeFragments,';
if(base.split(needle).length!==2)throw Error('unexpected source seam');
module.exports=base.replace(needle,hook+'\n'+needle);
