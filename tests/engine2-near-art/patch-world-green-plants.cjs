const fs=require('node:fs'),path=require('node:path'),base=require('./patch-world-ordinary-airy.cjs');
const needle='  return {prepare,setup,update,clear,preflightBridgeFragments,';
if(base.split(needle).length!==2)throw Error('green toggle seam');
module.exports=base.replace(needle,fs.readFileSync(path.join(__dirname,'green-toggle.txt'),'utf8')+'\n'+needle);
