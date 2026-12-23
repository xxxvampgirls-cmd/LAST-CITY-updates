// English uses the same verified facts, counts, line references and timestamps.
const fs=require('node:fs');
const dictionary=require('./development-status-en-dictionary.json');
function translate(d, words=dictionary){
 const t=s=>{if(typeof s!=='string'||!/[А-Яа-яЁё]/u.test(s))return s;
  if(!Object.hasOwn(words,s))throw Error('Translate new verified status phrase: '+s);
  return words[s];
 };
 const fields=(o,keys)=>({...o,...Object.fromEntries(keys.map(k=>[k,t(o[k])]))});
 return {...d,release:fields(d.release,['label']),current:fields(d.current,['title','stage','progress']),estimate:t(d.estimate),tasks:d.tasks.map(o=>fields(o,['title','group','progress'])),history:d.history.map(t),tests:d.tests.map(t),blockers:d.blockers.map(t)};
}
if(require.main===module){const [src,dst]=process.argv.slice(2);fs.writeFileSync(dst,JSON.stringify(translate(JSON.parse(fs.readFileSync(src,'utf8'))),null,2)+'\n');}
module.exports={translate};
