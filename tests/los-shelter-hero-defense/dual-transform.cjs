// Exact disjoint source patches on immutable .11.5. No runtime write.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict'),minion=require('./minion-transform.cjs'),pet=require('./shelter-transform.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const BASE_SHA=minion.BASE_SHA,BASE_BLOB=minion.BASE_BLOB;
function one(s,a,b){assert.equal(s.split(a).length,2);return s.replace(a,b)}
function transform(bytes){
 bytes=Buffer.from(bytes);assert.equal(sha(bytes),BASE_SHA);assert.equal(blob(bytes),BASE_BLOB);
 const a=minion.transform(bytes),b=pet.transform(bytes);
 assert.equal(sha(a),'14aecf5680a03403da7a272507cb4522f78f3fc62956f521450d756f6f6c3e4c');assert.equal(sha(b),'e5001dbc4cc1919e22b7e9e61adefbc311475762afb1168fcefa43d75e80073d');
 const out=Buffer.from(one(a.toString('utf8'),pet.oldBlock,pet.newBlock));
 assert.equal(sha(Buffer.from(pet.reverse(out.toString('utf8')))),sha(a),'pet patch disjoint exact');
 assert.equal(sha(Buffer.from(minion.reverse(out.toString('utf8')))),sha(b),'minion patch disjoint exact');
 assert.equal(sha(Buffer.from(reverse(out.toString('utf8')))),BASE_SHA,'combined reverse exact');
 return out;
}
function reverse(s){return minion.reverse(pet.reverse(s))}
if(require.main===module){const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);const b=transform(fs.readFileSync(input));fs.writeFileSync(output,b);console.log('candidate',b.length,sha(b),blob(b),'disjoint reverse exact PASS')}
module.exports={transform,reverse,BASE_SHA,BASE_BLOB};
