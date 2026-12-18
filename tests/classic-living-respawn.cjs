const test=require('node:test'),a=require('node:assert/strict');
const K=require('../arena/classic-living-respawn.js');
test('all eight roster labels resolve to unique materialization profiles',()=>{
 const roster=['Скарабей','Плазмозверь','Киберволк','Энергоголем','Дрон-охотник','Рудный жук','Лорд','Хранитель'];
 a.equal(new Set(roster.map(name=>K.style({name}).id)).size,8);
});
test('actual deadline governs countdown, progress and warning; stable at pause',()=>{
 const x={hp:0,resp:34,kind:'camp'};
 K.arm(x,10,34);
 a.deepEqual(K.state(x,10),{seconds:24,fill:0,charge:0});
 a.deepEqual(K.state(x,22),{seconds:12,fill:.5,charge:0});
 a.deepEqual(K.state(x,22),K.state(x,22));
 a.equal(K.state(x,33.8).seconds,1);
 a.equal(K.shouldWarn(x,31),true);
 a.equal(K.shouldWarn(x,31.2),false);
 a.equal(K.state(x,34).fill,1);
 a.equal(K.isDue(x,33.999),false);
 a.equal(K.isDue(x,34),true);
 K.arrive(x,34);x.hp=130;
 a.equal(K.state(x,34),null);
 a.equal(K.arrival(x,34).elapsed,0);
 a.equal(K.arrival(x,43),null);
});
test('initial bosses, staggered match modes and rearm do not borrow 75-second duration',()=>{
 const x={hp:0,resp:65,kind:'lord'};
 K.arm(x,0,65);
 a.equal(K.state(x,15).fill,15/65);
 K.arm(x,0,20);
 a.equal(K.state(x,15).fill,.75);
 K.arm(x,80,155);
 a.equal(K.shouldWarn(x,152),true);
 K.arm(x,160,185);
 a.equal(K.shouldWarn(x,182),true);
 a.equal(K.state(x,181).seconds,4);
});
