const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../arena/index.html'),'utf8');
test('Classic home puts map selection ahead of the stage and hero strip after it',()=>{
 const home=html.split("if(page==='home'){").at(-1).split("if(page==='heroes')")[0];
 const [maps,stage,heroes]=['lobbyMaps()','lc-v2-scene','lc-roster-strip'].map(x=>home.indexOf(x));
 assert.ok(maps>=0&&maps<stage&&stage<heroes);
 assert.match(home,/data-selected-map/);
 assert.match(html,/if\(page==='home'\)syncLobbyMap\(\)/,'map taps should not destroy the preview');
});
