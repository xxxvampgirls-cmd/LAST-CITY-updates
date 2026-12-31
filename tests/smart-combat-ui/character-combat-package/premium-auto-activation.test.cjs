const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/atmosphere.integrated.mjs','utf8');
const match=src.match(/async function preparePremiumFactory\(\)\{[\s\S]*?\n function releasePremiumFactory/);
assert.ok(match,'actual factory startup function');
const code=match[0].replace(/\n function releasePremiumFactory$/,'').replace("await import('./premium-effect-factory.mjs')","await load()");
async function startup(requested,prepared=true){let events=[],f={prepare:async()=>prepared,setEnabled:(enabled)=>{events.push(enabled);return enabled},dispose:()=>events.push('dispose')};
 const run=new Function('premiumRequested','window','load', `let premiumFactory=null; const B={},scene={}; ${code}; return preparePremiumFactory().then(()=>premiumFactory)`);
 const window={};const result=await run(requested,window,async()=>({createPremiumEffectFactory:()=>f}));return {result,events,window};}
test('opt-in prepared shared factory activates without QA toggle',async()=>{const a=await startup(true);assert.deepEqual(a.events,[true]);assert.ok(a.result);assert.equal(typeof a.window.premiumEffectFactoryInspect,'function')});
test('opt-out and failed preparation do not activate',async()=>{const a=await startup(false);assert.deepEqual(a.events,[]);assert.equal(a.result,null);const b=await startup(true,false);assert.deepEqual(b.events,['dispose']);assert.equal(b.result,null)});
