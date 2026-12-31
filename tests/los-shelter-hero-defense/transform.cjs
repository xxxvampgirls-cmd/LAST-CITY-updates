// Isolated assembly: exact .11.5 base and three previously source-tested reversible transforms.
const fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const minion=require('./minion-transform.cjs'),pet=require('./shelter-transform.cjs'),hero=require('./hero-transform.cjs'),dual=require('./dual-transform.cjs');
const BASE_SHA=minion.BASE_SHA,BASE_BLOB=minion.BASE_BLOB,DUAL_SHA='40960551a2904636eafd84c290fe06997a635b9180ead449ce04135057f9f0ee',HERO_SHA='728b4e9f768fc3e373e3236a77967ffc3397b018f11f97e68e8ed17c40e7675f';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),blob=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function once(s,a,b){assert.equal(s.split(a).length,2,'exact anchor once');return s.replace(a,b)}
function reverse(s){return dual.reverse(hero.reverse(s))}
function transform(bytes){
 bytes=Buffer.from(bytes);assert.equal(sha(bytes),BASE_SHA);assert.equal(blob(bytes),BASE_BLOB);
 const d=dual.transform(bytes),h=hero.transform(bytes),m=minion.transform(bytes),p=pet.transform(bytes);
 assert.equal(sha(d),DUAL_SHA);assert.equal(blob(d),'f9709e308a351d67d7477dc89eee83bb48f06447');
 assert.equal(sha(h),HERO_SHA);assert.equal(blob(h),'7b503257e1d54b027d78b6d303bec941b7171450');
 const addHero=s=>once(once(s,hero.oldLists,hero.newLists),hero.oldLoop,hero.newLoop);
 const addPet=s=>once(s,pet.oldBlock,pet.newBlock);
 const triple=addHero(d.toString('utf8')),b=Buffer.from(triple);
 // Removing hero gives the exact already-dispatched dual candidate, not a fresh variant.
 assert.equal(hero.reverse(triple),d.toString('utf8'));
 // Removing either other patch leaves the other two untouched.
 assert.equal(pet.reverse(triple),addHero(m.toString('utf8')));
 assert.equal(minion.reverse(triple),addHero(p.toString('utf8')));
 assert.equal(minion.reverse(pet.reverse(triple)),h.toString('utf8'));
 assert.equal(pet.reverse(hero.reverse(triple)),m.toString('utf8'));
 assert.equal(minion.reverse(hero.reverse(triple)),p.toString('utf8'));
 assert.equal(addPet(addHero(m.toString('utf8'))),triple);
 // All six reverse orders yield exact original bytes.
 for(const order of [[minion,pet,hero],[minion,hero,pet],[pet,minion,hero],[pet,hero,minion],[hero,minion,pet],[hero,pet,minion]]){
  let s=triple;for(const mod of order)s=mod.reverse(s);assert.equal(s,bytes.toString('utf8'));
 }
 assert.equal(sha(Buffer.from(reverse(triple))),BASE_SHA);
 return b;
}
if(require.main===module){
 const [input,output]=process.argv.slice(2);assert.ok(input&&output&&input!==output);
 const b=transform(fs.readFileSync(input));fs.writeFileSync(output,b);console.log('PASS exact triple assembly, all reverse permutations',b.length,sha(b),blob(b));
}
module.exports={transform,reverse,BASE_SHA,BASE_BLOB,DUAL_SHA,HERO_SHA};
