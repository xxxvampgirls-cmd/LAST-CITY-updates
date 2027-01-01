import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../arena/atmosphere.mjs',import.meta.url),'utf8');
test('Phase5 wreck batches are created in Sakura preflight before standard instance material compilation',()=>{
 const at=source.indexOf('async prepare(sakura=false)');
 assert.ok(at>=0);
 const prep=source.slice(at,source.indexOf('},dispose()',at));
 const create=prep.indexOf('if(jade)brokenHouse()'),compile=prep.indexOf('for(let b of groups)');
 assert.ok(create>=0&&compile>create,'existing lit roof/wood batches must exist before the existing shader preflight loop');
 assert.ok(prep.includes('forceCompilationAsync(b.mesh,{useInstances:true})'));
 assert.ok(prep.indexOf('if(sakura){')<create);
});


