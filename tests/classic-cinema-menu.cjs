const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../arena/index.html'),'utf8');
test('Classic homepage uses the new isolated cinema layout and six real destination tiles',()=>{
 const home=source.split("if(page==='home'){").at(-1).split("if(page==='heroes')")[0];
 assert.match(source,/classic-cinema-menu\.css/);
 assert.match(home,/lc-cinema-home/);
 assert.match(home,/lobbyMaps\(\).*heroPreview\(h,lvl\).*homeCompanion\(\).*lc-roster-strip/);
 for(const [page,name] of [['heroes','Герои'],['pets','Спутники'],['chests','Инкубатор'],['challenge','Испытания'],['setup','Снаряжение'],['tasks','Задания']]){
  assert.ok(home.includes("['"+page+"','"+name+"']"),'missing live '+page+' destination');
 }
 assert.match(source,/if\(page==='tasks'\).*data-action="guide".*data-page="challenge"/);
});
