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

test('Ice Citadel is second in every selector without changing stable IDs',()=>{
 const order=html.match(/const classicMapOrder=\[([\d,]+)\]/)?.[1].split(',').map(Number);
 assert.deepEqual(order,[0,3,1,2,4]);
 const maps=html.split('const MAPS=[')[1].split('];')[0];
 assert.deepEqual([...maps.matchAll(/name:'([^']+)'/g)].map(m=>m[1]),['Сад сакуры','Нео-Токио','Завод «Химера»','Ледяная цитадель','Последний город']);
 assert.match(html,/function mapCards\(\)[\s\S]{0,150}classicMapOrder\.map/);
 assert.match(html,/function lobbyMaps\(\)[\s\S]{0,550}classicMapOrder\.map/);
 assert.match(html,/classicMapOrder\.forEach\(\(i,order\)=>/);
});
