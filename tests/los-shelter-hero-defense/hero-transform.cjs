const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const BASE_SHA='beeae776fd27061d819fbc41ed6fea9ef2dd744d9cef875ee85f65e85cfef930',BASE_BLOB='7ec21a7948733755956706f438a710865cec6042';
const oldLists=" const es=combatLists().legal[1-h.team],hp=h.hp/h.max,base=bases[h.team];";
const newLists=" const lists=combatLists(),es=lists.legal[1-h.team],hp=h.hp/h.max,base=bases[h.team];";
const oldLoop=" for(let t of towers){if(t.team!==h.team||!alive(t))continue;let threat=near(t,es,180,z=>z.kind==='hero');if(threat&&D(h,t)<550)add('fight',threat,62-D(h,t)*.05)}";
const newLoop=` // Sakura defense replan: the legal hero subset is already in this same combat snapshot.
 if(idx===0){
  const threats=lists.h[1-h.team];
  for(let t of towers){if(t.team!==h.team||!alive(t))continue;const d=D(h,t);if(!(d<550))continue;const threat=near(t,threats,180,z=>z.kind==='hero');if(threat)add('fight',threat,62-d*.05)}
 }else${oldLoop}`;
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function once(s,a,b){assert.equal(s.split(a).length,2,'exact source anchor once');return s.replace(a,b)}
function transform(bytes){bytes=Buffer.from(bytes);assert.equal(sha(bytes),BASE_SHA);assert.equal(blob(bytes),BASE_BLOB);const s=once(once(bytes.toString('utf8'),oldLists,newLists),oldLoop,newLoop);assert.equal(sha(Buffer.from(reverse(s))),BASE_SHA,'exact reverse bytes');return Buffer.from(s)}
function reverse(s){return once(once(s,newLoop,oldLoop),newLists,oldLists)}
if(require.main===module){const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);const b=transform(fs.readFileSync(input));fs.writeFileSync(output,b);console.log('candidate',b.length,sha(b),blob(b),'reverse bytes PASS')}
module.exports={transform,reverse,oldLoop,newLoop,oldLists,newLists,BASE_SHA,BASE_BLOB};
