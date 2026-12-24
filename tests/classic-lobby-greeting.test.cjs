const {test}=require('node:test'),a=require('node:assert/strict'),api=require('../arena/classic-bush-life.js');
test('Lobby greeting uses each existing paired clip, with smooth hero gesture and return',()=>{
 for(const [id,clips] of Object.entries({fox:['idle_alt','sit'],cat:['eat','sit'],panda:['eat','wave'],polar:['sniff','shy'],smile:['blossom','offer'],shustrik:['lookout','greet'],tigritsa:['stretch','greet'],polosatik:['wash','greet'],buran:['sniff','greet'],oreshek:['eat','greet'],pushinka:['sniff','greet'],volchok:['sniff','jump'],hohotala:['sniff','greet'],persik:['sniff','jump'],rychka:['sniff','greet'],saharok:['sniff','jump']})){
  a.equal(api.lobbyGreeting(id,-1),null);
  const start=api.lobbyGreeting(id,0),reply=api.lobbyGreeting(id,1.8);
  a.equal(start.clip,clips[0]);a.equal(start.heroPhase,0);a.equal(reply.clip,clips[1]);a.ok(reply.heroPhase>0&&reply.heroPhase<1);a.equal(api.lobbyGreeting(id,3.3),null);
 }
 a.equal(api.lobbyGreeting('unknown',1),null)
});
test('Lobby atmosphere preserves original warm mode, fixed night, reduced motion and smooth cyclic continuity',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),html=fs.readFileSync(require('node:path').resolve(__dirname,'../arena/index.html'),'utf8');
 const start=html.indexOf('function lobbyLightSample('),end=html.indexOf('function lobbyDanceEnabled(');
 a.ok(start>=0&&end>start,'lobby light sampler present');
 const c=vm.createContext({});vm.runInContext(html.slice(start,end),c);
 const sample=(...args)=>JSON.parse(JSON.stringify(c.lobbyLightSample(...args)));
 const warm=sample(0,'dynamic',false),night=sample(30,'dynamic',false);
 a.equal(warm.mix,0);a.equal(warm.key[0],2.05);a.equal(warm.sky[0],.68);a.equal(warm.fill[0],.76);a.equal(night.mix,1);a.ok(night.key[0]<warm.key[0]&&night.fill[0]>warm.fill[0]);
 a.deepEqual(sample(60,'dynamic',false),warm);a.deepEqual(sample(30,'day',false),warm);a.deepEqual(sample(0,'night',true),night);a.deepEqual(sample(30,'dynamic',true),warm);
 let last=warm;for(let t=.25;t<=60;t+=.25){const x=sample(t,'dynamic',false);a.ok(x.mix>=0&&x.mix<=1);a.ok(Math.abs(x.mix-last.mix)<.015);a.ok(x.key[0]>1.2&&x.fill[0]>=.76);last=x}
});
