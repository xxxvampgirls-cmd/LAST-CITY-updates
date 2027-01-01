import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import vm from 'node:vm';
const html=readFileSync(new URL('../../../arena/index.html',import.meta.url),'utf8');
function place(w,h,pw,ph,boxes,anchor){const i=html.indexOf('function compactBranchPosition('),j=html.indexOf('function positionCompactQuickBranches(',i);assert(i>=0&&j>i,'compact placement function must exist');const c=vm.createContext({});vm.runInContext(html.slice(i,j),c);return c.compactBranchPosition(w,h,pw,ph,boxes,anchor)}
const box=(left,top,width,height)=>({left,top,right:left+width,bottom:top+height});
const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
for(const [w,h,pw,ph,boxes,anchor] of [
 [832,384,266,128,[box(647,50,175,79),box(531,50,108,71),box(650,224,180,150),box(12,250,112,112),box(0,0,100,140)],box(598,224,48,48)],
 [640,320,244,126,[box(460,50,172,79),box(350,135,108,71),box(500,205,132,110),box(12,208,106,106),box(0,0,100,122)],box(460,206,40,40)],
 [915,412,293,126,[box(720,50,185,79),box(600,50,112,71),box(704,245,195,150),box(12,275,120,120),box(0,0,110,130)],box(650,238,48,48)]
])test('compact phase3 avoids existing HUD at '+w+'×'+h,()=>{
 const p=place(w,h,pw,ph,boxes,anchor),r=box(p.x,p.y,pw,ph);
 assert.ok(r.left>=8&&r.top>=8&&r.right<=w-8&&r.bottom<=h-8);
 assert.ok(boxes.every(b=>overlap(r,b)===0),'available collision-free position must be chosen');
});

test('Phase3 keeps the player and nearby combat visible when unused side space exists',()=>{
 const w=832,h=384,pw=Math.max(232,Math.min(270,w*.28)),ph=168,anchor=box(597,228,55,55);
 assert.match(html,/width:clamp\(232px,28vw,270px\)/);
 const boxes=[box(648,50,175,61),box(533,50,106,70),box(674,160,158,36),box(680,216,152,166),box(12,253,105,105),box(4,3,95,156),box(109,4,132,48),box(298,333,240,46)];
 const center=box(366,144,100,96),p=place(w,h,pw,ph,boxes,anchor),r=box(p.x,p.y,pw,ph);
 assert.ok(boxes.every(b=>overlap(r,b)===0),'no controls hidden');
 assert.equal(overlap(r,center),0,'must not hide camera-centered hero in available side space');
});

test('center-safe panel leaves zoom, reset, and camera flip reachable on owner viewport',()=>{
 const w=832,h=384,pw=Math.max(232,Math.min(270,w*.28)),ph=155,anchor=box(600,230,48,44),camera=[box(9,103,120,56),box(125,65,43,26),box(190,65,47,26)];
 const boxes=[box(648,50,175,78),box(532,50,108,60),box(674,160,148,38),box(680,216,152,166),box(24,263,94,94),box(9,7,89,89),box(110,7,137,51),box(343,329,146,46),box(337,7,158,34),...camera];
 for(const id of ['cameraControls','lcCompass','lcFlip'])assert.ok(html.includes("'#"+id+"'"));
 const p=place(w,h,pw,ph,boxes,anchor),r=box(p.x,p.y,pw,ph);
 assert.equal(overlap(r,box(366,144,100,96)),0,'central combat stays clear');
 assert.ok(camera.every(b=>overlap(r,b)===0),'real camera controls cannot be covered');
});
