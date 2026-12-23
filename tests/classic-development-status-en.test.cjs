const test=require('node:test'),assert=require('node:assert/strict');
const {translate}=require('../scripts/generate-development-status-en.cjs');
const render=require('../arena/classic-development-status.js');
const en=require('../status-data.en.json');
test('English snapshot is valid, localized, and preserves all queue facts',()=>{
 assert.ok(render.valid(en));
 assert.doesNotMatch(JSON.stringify(en),/[А-Яа-яЁё]/u);
 assert.ok(en.tasks.length>0);
 assert.ok(en.tasks.every(t=>Number.isInteger(t.line)));
 const ru={...en,release:{...en.release,label:'Опубликовано'},current:{title:'Тест',stage:'Стадия',progress:'Готово'},estimate:null};
 const next=translate(ru,{'Опубликовано':'Published','Тест':'Test','Стадия':'Stage','Готово':'Done'});
 assert.deepEqual(next.tasks,en.tasks);assert.deepEqual(next.sources,en.sources);
 assert.equal(next.current.progress,'Done');assert.equal(next.release.version,ru.release.version);
 assert.throws(()=>translate(ru,{}),/Translate new verified status phrase/);
});
test('locale caches and fetch paths stay separate',()=>{
 assert.notEqual(render.key('en'),render.key('ru'));
 assert.match(render.source('en'),/status-data\.en\.json$/);
 assert.match(render.source('ru'),/status-data\.json$/);
});
