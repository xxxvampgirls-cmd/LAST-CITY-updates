import test from 'node:test';
import assert from 'node:assert/strict';
import {createCastContext,updateCastContext} from '../arena/classic-cast-context.mjs';
const hero={x:30,y:50,angle:0,max:400,hp:400};
test('minor health changes do not flap wounded state; live player actions interrupt pet immediately',()=>{
 const c=createCastContext(1),h={...hero,walk:0},fox={x:52,y:50,pose:'sit',visible:true};
 updateCastContext(c,h,null,fox,0,false);updateCastContext(c,h,null,fox,17,false);
 assert.equal(c.intent,'pet');
 h.strikeEnd=25;updateCastContext(c,h,null,fox,17.01,false);
 assert.equal(c.intent,'strike');
 delete h.strikeEnd;h.hp=90;h.walk=26;h.speedX=70;
 updateCastContext(c,h,null,fox,25,false); assert.equal(c.intent,'hurt');
 h.hp=113;updateCastContext(c,h,null,fox,25.01,false);assert.equal(c.intent,'hurt');
 h.hp=135;updateCastContext(c,h,null,fox,25.02,false);assert.equal(c.intent,'walk');
});
test('context distinguishes alert, retreat, block, and non-gameplay celebration',()=>{
 const c=createCastContext(4),h={...hero,spec:{role:'Маг',range:190}};
 updateCastContext(c,h,{x:200,y:50},null,1,false); assert.equal(c.intent,'guard');
 h.speedX=-62;h.walk=3;updateCastContext(c,h,{x:200,y:50},null,1.5,false);assert.equal(c.intent,'retreat');
 h.shield=2;h.walk=0;updateCastContext(c,h,null,null,1.6,false);assert.equal(c.intent,'guard');
 h.castUntil=2;updateCastContext(c,h,null,null,1.7,true);assert.equal(c.intent,'cast');
 updateCastContext(c,h,null,null,2.1,true);assert.equal(c.intent,'victory');
 h.hp=0;updateCastContext(c,h,null,null,2.2,true);assert.equal(c.intent,'death');
});
