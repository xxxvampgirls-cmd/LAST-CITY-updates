const {test}=require('node:test'),a=require('node:assert/strict'),api=require('../arena/classic-bush-life.js');
test('Lobby greeting uses each existing paired clip, with smooth hero gesture and return',()=>{
 for(const [id,clips] of Object.entries({fox:['idle_alt','sit'],cat:['eat','sit'],panda:['eat','wave'],polar:['sniff','shy'],smile:['blossom','offer'],shustrik:['lookout','greet'],tigritsa:['stretch','greet'],polosatik:['wash','greet']})){
  a.equal(api.lobbyGreeting(id,-1),null);
  const start=api.lobbyGreeting(id,0),reply=api.lobbyGreeting(id,1.8);
  a.equal(start.clip,clips[0]);a.equal(start.heroPhase,0);a.equal(reply.clip,clips[1]);a.ok(reply.heroPhase>0&&reply.heroPhase<1);a.equal(api.lobbyGreeting(id,3.3),null);
 }
 a.equal(api.lobbyGreeting('unknown',1),null)
});
