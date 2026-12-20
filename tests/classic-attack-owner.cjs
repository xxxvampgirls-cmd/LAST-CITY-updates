const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2]||'arena/index.html','utf8');
const section=(a,b)=>{let x=html.indexOf(a),y=html.indexOf(b,x);assert.ok(x>=0&&y>x,a);return html.slice(x,y)};
function fixture(){
 const events={},windowEvents={},captures=new Set(),calls=[];
 const button={addEventListener:(n,fn)=>events[n]=fn,setPointerCapture:id=>captures.add(id)};
 const c=vm.createContext({document:{querySelector:()=>button},window:{addEventListener:(n,fn)=>windowEvents[n]=fn},$:()=>({hidden:true}),inMatch:true,menuOpen:false,exitOpen:false,rotateBlocked:false,over:false,paused:false,assetLoading:false,player:null,resetStick(){},ClassicHeroDrive:{reset(){}},fieldPointers:new Map(),pinchStart:null,gesturePinched:false,keys:{},act:s=>calls.push(s)});
 vm.runInContext(section('let lockedTarget=', '\n')+'\n'+section(html.includes('function resetAttackHold()')?'function resetAttackHold()':'function clearAttack()','function damageForPlayer')+section('function releaseControls()','function syncOrientation')+section("window.addEventListener('keydown',e=>{if(!inMatch", '// The lobby is a separate local progression layer.')+section("let attackButton=document.querySelector", 'if(window.LC_ART?.city)'),c);
 return {button,captures,calls,send:(event,pointerId)=>{if(['pointerup','pointercancel','lostpointercapture'].includes(event))captures.delete(pointerId);events[event]({pointerId,button:0,preventDefault(){}})}, held:()=>vm.runInContext('attackHeld',c), key:(n)=>windowEvents[n]({code:'Space',key:' ',target:{tagName:'BODY'},preventDefault(){},repeat:false}),reset:()=>vm.runInContext('releaseControls()',c)};
}
{
 const f=fixture();f.send('pointerdown',1);f.send('pointerdown',2);f.send('pointerup',2);
 assert.equal(f.held(),true,'non-owner release dropped active Attack hold');
 assert.deepEqual([...f.captures],[1]);assert.deepEqual(f.calls,['hit']);
 f.send('lostpointercapture',2);assert.equal(f.held(),true);
 f.send('pointercancel',1);assert.equal(f.held(),false);
 f.send('pointerdown',3);f.send('pointerup',3);assert.equal(f.held(),false);
 f.button.onclick({detail:1});assert.deepEqual(f.calls,['hit','hit'],'pointer tap must not dispatch duplicate click');
 f.button.onclick({detail:0});assert.deepEqual(f.calls,['hit','hit','hit'],'non-pointer activation must still work');
}
{
 const f=fixture();f.send('pointerdown',1);
 f.key('keydown');f.key('keyup');assert.equal(f.held(),true,'keyboard release dropped active touch');
 f.key('keydown');f.send('pointerup',1);assert.equal(f.held(),true,'touch release dropped active key');
 f.key('keyup');assert.equal(f.held(),false);
 f.send('pointerdown',2);f.key('keydown');f.reset();assert.equal(f.held(),false);
 f.send('pointerdown',3);f.send('lostpointercapture',2);assert.equal(f.held(),true);
 f.send('pointerup',3);assert.equal(f.held(),false);
}
console.log('PASS Attack ownership, keyboard/accessibility and release reset');
