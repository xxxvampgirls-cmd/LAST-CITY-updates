const {test}=require('node:test'),assert=require('node:assert/strict');
const {make}=require('../scripts/generate-development-status.cjs'),viewer=require('../arena/classic-development-status.js');
test('generator output must satisfy actual shipped status viewer even as history grows',()=>{
 const queue='## Следом за текущей оптимизацией\n- [x] **DONE.** pass\n- [ ] **NEXT.** pending\n## Перспектива · ONLINE MULTIPLAYER';
 const facts={updatedAt:'2026-12-23T06:42:00.000Z',release:{version:'175.6',label:'Stable',commit:'sha'},current:{title:'Test',stage:'Run',progress:'Active'},active:{NEXT:'pending'},estimate:null,history:Array.from({length:40},(_,i)=>'release '+i),tests:Array.from({length:100},(_,i)=>'test '+i),blockers:[],sources:{}};
 const data=make(queue,'Full history preserved in PROGRESS.md',facts);
 assert.equal(viewer.valid(data),true,'status viewer rejects generated public data');
 assert.equal(data.history.length,12);assert.equal(data.tests.length,15);
 assert.equal(data.history[0],'release 0');assert.equal(data.tests[14],'test 14');
 assert.equal(data.tasks.length,2,'do not drop queue tasks');
});
test('committed public snapshot is accepted by the actual game reader',()=>{
 assert.equal(viewer.valid(require('../status-data.json')),true);
});
