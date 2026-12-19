const test=require('node:test'),a=require('node:assert/strict'),{create}=require('../arena/classic-tutorial');
const move=t=>{for(let i=0;i<6;i++)t.emit('move',{distance:10})};
test('actual distance advances movement; a teleport, invalid input, and actions out of order do not',()=>{
 const t=create();t.start();
 for(const distance of [500,'10',Infinity,-1,NaN])t.emit('move',{distance});
 t.emit('attack');a.equal(t.state.distance,0);move(t);a.equal(t.state.stage,'attack');a.equal(t.state.distance,55);
});
test('accepts the gold and tower path and a player who reaches a tower first',()=>{
 for(const shortcut of [false,true]){
  const history=[],t=create({onChange:s=>history.push(s)});
  t.start();move(t);t.emit('attack');t.emit('ability');a.equal(t.state.stage,'gold');
  if(!shortcut){t.emit('gold');a.equal(t.state.stage,'tower');}
  const count=history.length;t.emit('tower');a.equal(t.state.status,'completed');a.equal(history.length,count+1);a.ok(Object.isFrozen(t.state));
 }
});
test('dismissal is opt-in, can replay, and does not notify on every frame',()=>{
 let notifications=0;const t=create({onChange:()=>notifications++});
 t.emit('attack');a.equal(notifications,0);t.start();t.skip();const count=notifications;
 t.emit('move',{distance:12});t.skip();a.equal(notifications,count);a.equal(t.state.status,'dismissed');t.start();a.equal(t.state.stage,'move');
});

test('gold actually collected after the first hit is not requested twice',()=>{
 const t=create();t.start();t.emit('gold');move(t);t.emit('attack');
 t.emit('gold');a.equal(t.state.stage,'ability','the ability still needs to be taught');
 t.emit('ability');a.equal(t.state.stage,'tower','already collected actual loot');
 t.start();move(t);t.emit('attack');t.emit('ability');a.equal(t.state.stage,'gold','new match clears remembered loot');
});
