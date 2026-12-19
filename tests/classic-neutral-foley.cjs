const t=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const g={},f=path.join(__dirname,'../arena/classic-neutral-foley.js');
if(fs.existsSync(f))vm.runInNewContext(fs.readFileSync(f,'utf8'),{window:g});
t('classify only the exact creature identities which use the base neutral AI',()=>{
 const b=g.ClassicNeutralFoley;a.ok(b);
 a.equal(b.species({kind:'camp',name:'Энергоголем',type:'blue'}),'golem');
 a.equal(b.species({kind:'guardian',name:'Хранитель'}),'guardian');
 a.equal(b.species({kind:'camp',name:'Рудный жук'}),null);
 a.equal(b.species({kind:'lord',species:'lord'}),null);
 a.equal(b.species({kind:'hero',name:'Энергоголем'}),null);
});
t('foley voice banks are distinct, finite and gently end',()=>{
 const b=g.ClassicNeutralFoley;a.ok(b);
 const expected={golem:{step:201,attack:276,death:579},guardian:{step:194,attack:316,warning:705,impact:547,death:641}};
 const signatures=new Set();
 for(const [id,entries] of Object.entries(expected))for(const [kind,ms] of Object.entries(entries)){
   const x=b.render(id,kind,0), y=b.render(id,kind,1);
   a.equal(x.length,ms*24);a.ok(x.every(Number.isFinite));
   a.ok(Math.max(...x.map(Math.abs))<.78);a.equal(Math.abs(x[0]),0);a.ok(Math.abs(x.at(-1))<.001);
   a.notDeepEqual(x,y);signatures.add(Array.from(x.slice(100,190)).join(','));
 }
 a.equal(signatures.size,8);a.equal(b.render('golem','warning').length,0);
});
